#!/usr/bin/env python3
"""Academy template · record read-aloud audio for a course.

Opens every module and extra page in a headless browser, collects the exact text of
each section (the same text the site hashes), and records missing sections with the
Kokoro TTS model. Sections that did not change keep their existing recording.

Usage:
  pip install kokoro-onnx soundfile playwright && python -m playwright install chromium
  python tools/build_audio.py --lang en                          # the main course
  python tools/build_audio.py --lang en --course examples/splunk-edge-processor
  python tools/build_audio.py --lang en --prune                  # also delete recordings no longer used

Model files (download once, put them in --models, default ~/.cache/kokoro):
  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
Needs ffmpeg on PATH. Set CHROME_PATH to use an installed Chrome instead of Playwright's Chromium. Kokoro speaks English (and a few other languages) but not Hebrew.
"""
import argparse, asyncio, functools, http.server, json, os, re, shutil, socketserver, subprocess, sys, tempfile, threading, time

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KOKORO_LANG = {'en': 'en-us', 'en-gb': 'en-gb', 'fr': 'fr-fr', 'it': 'it', 'es': 'es', 'pt': 'pt-br', 'ja': 'ja', 'zh': 'cmn', 'hi': 'hi'}

# Pronunciation fixes applied only to the spoken text (the hash uses the original text)
PRONOUNCE_EN = [
    (r'\$destination(\d)', r'destination \1'), (r'\$destination', 'destination'), (r'\$source', 'source'), (r'\$pipeline', 'pipeline'),
    (r'\bmTLS\b', 'm T L S'), (r'\bTLS\b', 'T L S'), (r'\bHEC\b', 'heck'), (r'\bNTP\b', 'N T P'), (r'\bvCPU\b', 'v C P U'),
    (r'\bCPU\b', 'C P U'), (r'\bGB\b', 'gigabytes'), (r'\bS3\b', 'S 3'), (r'\bUI\b', 'U I'), (r'\bDNS\b', 'D N S'),
    (r'\bIP\b', 'I P'), (r'\bJSON\b', 'jason'), (r'\bsudo\b', 'sue do'), (r'\bsystemd\b', 'system D'), (r'\bnohup\b', 'no hup'),
    (r'\bHTTP\b', 'H T T P'), (r'\bTCP\b', 'T C P'), (r'\bVPC\b', 'V P C'), (r'\bAWS\b', 'A W S'), (r'\bSOC\b', 'sock'),
    (r'\bCLI\b', 'C L I'), (r'\bAPI\b', 'A P I'), (r'\bURL\b', 'U R L'), (r'\bSSO\b', 'S S O'), (r'\bMFA\b', 'M F A'),
    (r'(\d)\s*×\s*(\d)', r'\1 times \2'), (r'\|', ' pipe '), (r'\bvs\b', 'versus'),
]


def load_pronounce(course_dir, lang):
    rules = list(PRONOUNCE_EN) if lang.startswith('en') else []
    f = os.path.join(course_dir, 'course', f'pronounce.{lang}.json')   # optional: [["regex", "replacement"], ...]
    if os.path.exists(f):
        rules = json.load(open(f, encoding='utf-8')) + rules
    return [(re.compile(a), b) for a, b in rules]


def serve(directory):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(Quiet, directory=directory)
    httpd = socketserver.TCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


async def collect(url, lang):
    from playwright.async_api import async_playwright
    texts = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None)
        pg = await b.new_page(viewport={'width': 390, 'height': 844})
        await pg.goto(f'{url}?lang={lang}#home')
        await pg.wait_for_function('window.Academy && window.Academy.ready', timeout=20000)
        ids = await pg.evaluate('(() => { const A = Academy.debug.content; return [...A.MODULES.map(m => m.id), ...(A.PAGES || []).map(p => p.id)]; })()')
        for pid in ids:
            await pg.evaluate(f'location.hash = "#{pid}"')
            await pg.wait_for_timeout(400)
            for t in await pg.evaluate('window.__readTexts ? window.__readTexts() : []'):
                texts[t['hash']] = t['text']
        await b.close()
    return texts


def sentences(t, limit=330):
    parts = re.findall(r'[^.!?]+[.!?]*', t) or [t]
    out, cur = [], ''
    for p in parts:
        if len(cur) + len(p) > limit and cur:
            out.append(cur); cur = p
        else:
            cur += p
    if cur.strip():
        out.append(cur)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--lang', default='en')
    ap.add_argument('--course', default='.', help='folder that holds index.html, brand.js and course/ (default: repo root)')
    ap.add_argument('--voice', default='af_heart')
    ap.add_argument('--speed', type=float, default=1.0)
    ap.add_argument('--bitrate', default='40k')
    ap.add_argument('--models', default=os.path.expanduser('~/.cache/kokoro'))
    ap.add_argument('--prune', action='store_true', help='delete mp3 files that no section uses anymore')
    ap.add_argument('--dry-run', action='store_true', help='only list what would be recorded')
    a = ap.parse_args()

    if a.lang == 'he':
        sys.exit('Kokoro has no Hebrew voice. Hebrew read-aloud stays hidden until you record it with a Hebrew TTS engine.')
    if a.lang not in KOKORO_LANG:
        sys.exit(f'Unsupported language for Kokoro: {a.lang}')
    if not shutil.which('ffmpeg'):
        sys.exit('ffmpeg is required (apt install ffmpeg / brew install ffmpeg)')

    course_dir = os.path.abspath(a.course)
    rel = os.path.relpath(course_dir, REPO).replace(os.sep, '/')
    out_dir = os.path.join(course_dir, 'course', 'audio', a.lang)
    os.makedirs(out_dir, exist_ok=True)

    httpd = serve(REPO)
    url = f'http://127.0.0.1:{httpd.server_address[1]}/' + ('' if rel == '.' else rel + '/') + 'index.html'
    print('Collecting texts from', url)
    texts = asyncio.run(collect(url, a.lang))
    httpd.shutdown()
    print(f'{len(texts)} sections, {sum(len(t) for t in texts.values())} characters')

    man_path = os.path.join(out_dir, 'manifest.json')
    man = json.load(open(man_path)) if os.path.exists(man_path) else {}
    todo = [h for h in texts if not (h in man and os.path.exists(os.path.join(out_dir, man[h])))]
    print(f'{len(todo)} to record, {len(texts) - len(todo)} already recorded')
    if a.dry_run:
        for h in todo:
            print(' ', h, texts[h][:80])
        return

    if todo:
        import numpy as np, soundfile as sf
        from kokoro_onnx import Kokoro
        model = os.path.join(a.models, 'kokoro-v1.0.int8.onnx'); voices = os.path.join(a.models, 'voices-v1.0.bin')
        if not (os.path.exists(model) and os.path.exists(voices)):
            sys.exit(f'Model files not found in {a.models}. See the download links at the top of this script.')
        k = Kokoro(model, voices)
        rules = load_pronounce(course_dir, a.lang)
        t0 = time.time()
        for n, h in enumerate(todo, 1):
            spoken = texts[h]
            for rx, rep in rules:
                spoken = rx.sub(rep, spoken)
            chunks, sr = [], 24000
            for s in sentences(re.sub(r'\s+', ' ', spoken).strip()):
                audio, sr = k.create(s, voice=a.voice, speed=a.speed, lang=KOKORO_LANG[a.lang])
                chunks += [audio, np.zeros(int(sr * 0.25), dtype=audio.dtype)]
            wav = tempfile.mktemp(suffix='.wav')
            sf.write(wav, np.concatenate(chunks), sr)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', a.bitrate, os.path.join(out_dir, h + '.mp3')], check=True)
            os.remove(wav)
            man[h] = h + '.mp3'
            json.dump(man, open(man_path, 'w'))
            print(f'  {n}/{len(todo)} {h}  {round(time.time() - t0)}s elapsed', flush=True)

    used = {h: man[h] for h in texts if h in man}
    if a.prune:
        for h, f in list(man.items()):
            if h not in texts:
                try: os.remove(os.path.join(out_dir, f))
                except FileNotFoundError: pass
        man = used
        json.dump(man, open(man_path, 'w'))
    with open(os.path.join(out_dir, 'manifest.js'), 'w') as f:
        f.write(f'(window.ACADEMY_AUDIO = window.ACADEMY_AUDIO || {{}}).{a.lang.replace("-", "_")} = ' + json.dumps(used) + ';\n')
    print('Done. Manifest:', os.path.relpath(os.path.join(out_dir, 'manifest.js'), REPO))


if __name__ == '__main__':
    main()
