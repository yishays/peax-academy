#!/usr/bin/env node
/* Academy template · course checker
   Usage:  node tools/check.mjs [courseRoot]      (default: repo root, i.e. ./course)
           node tools/check.mjs examples/splunk-edge-processor
   Exit code 1 when there are errors. Warnings do not fail the check. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(process.argv[2] || '.');
const errors = [], warns = [];
const err = m => errors.push(m), warn = m => warns.push(m);

// ---- sandbox that mimics what the engine gives course files
const widgets = new Set(), pages = new Set();
const H = {
  ico: () => '', en: s => `<span class="en">${s}</span>`, tip: (s, k) => `<div class="callout ${k || ''}">${s}</div>`,
  code: s => `<div class="code"><pre><code>${s}</code></pre></div>`, yt: (id, t) => `<div class="yt" data-id="${id}" data-title="${t}"></div>`
};
const sandbox = { console, setTimeout, clearTimeout };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
sandbox.PI = { ico: () => '' };
sandbox.Academy = { H, widget: n => widgets.add(n), page: id => pages.add(id) };
sandbox.document = { querySelector: () => null, querySelectorAll: () => [] };
vm.createContext(sandbox);

function load(file) {
  const f = path.join(root, file);
  if (!fs.existsSync(f)) { err(`missing file: ${file}`); return; }
  try { vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: file }); }
  catch (e) { err(`${file}: ${e.message}`); }
}

// ---- config + brand
load('brand.js');
load('course/config.js');
const C = sandbox.COURSE;
if (!C) { console.log('No COURSE found in course/config.js'); process.exit(1); }
const langs = C.languages || [];
if (!C.id) err('config: id is missing');
if (!langs.length) err('config: languages is empty');
if (!langs.includes(C.defaultLang)) err(`config: defaultLang "${C.defaultLang}" is not in languages`);
for (const s of C.scripts || []) load(s);
for (const [lang, dir] of Object.entries(C.audio || {})) {
  if (!fs.existsSync(path.join(root, dir, 'manifest.js'))) warn(`audio.${lang}: ${dir}manifest.js not found (read-aloud will be hidden)`);
}
if (!sandbox.BRAND || !sandbox.BRAND.colors || !sandbox.BRAND.colors.primary) warn('brand.js: colors.primary is missing (default green is used)');

// ---- forbidden characters (default: the long dash)
const forbidden = C.forbidden || [String.fromCharCode(0x2014)];
const files = ['brand.js', 'course/config.js', ...(C.scripts || [])];
for (const f of files) {
  const p = path.join(root, f); if (!fs.existsSync(p)) continue;
  const lines = fs.readFileSync(p, 'utf8').split('\n');
  lines.forEach((ln, i) => forbidden.forEach(ch => { if (ln.includes(ch)) err(`${f}:${i + 1}: forbidden character "${ch}"`); }));
}

// ---- content per language
const CC = sandbox.COURSE_CONTENT || {};
const hebrew = /[֐-׿]/;
function checkQuiz(q, where) {
  if (!q || typeof q.q !== 'string' || !q.q.trim()) return err(`${where}: question text missing`);
  if (!Array.isArray(q.o) || q.o.length < 2) return err(`${where}: needs at least 2 options (o)`);
  if (!Number.isInteger(q.a) || q.a < 0 || q.a >= q.o.length) err(`${where}: answer index a=${q.a} is out of range 0..${q.o.length - 1}`);
  if (!q.e) warn(`${where}: no explanation (e)`);
  if (new Set(q.o).size !== q.o.length) warn(`${where}: duplicate options`);
}
const summary = {};
for (const lang of langs) {
  const A = CC[lang];
  if (!A) { err(`${lang}: no content (COURSE_CONTENT.${lang} was not set by any script)`); continue; }
  const M = A.MODULES || [];
  if (!M.length) err(`${lang}: MODULES is empty`);
  const ids = new Set();
  M.forEach((m, i) => {
    const w = `${lang}/${m.id || '#' + i}`;
    if (!m.id) err(`${w}: module id missing`); else if (ids.has(m.id)) err(`${w}: duplicate id`); ids.add(m.id);
    if (!m.title) err(`${w}: title missing`);
    if (!m.html) warn(`${w}: no html content`);
    if (!(m.quiz || []).length) warn(`${w}: no quiz (module can never be marked completed)`);
    (m.quiz || []).forEach((q, j) => checkQuiz(q, `${w} quiz ${j + 1}`));
    const used = [...String(m.html || '').matchAll(/<[a-z][^<>]*\sdata-widget="([^"]+)"/gi)].map(x => x[1]);
    used.forEach(u => { if (!widgets.has(u)) err(`${w}: data-widget="${u}" is not registered in plugins`); });
  });
  (A.PAGES || []).forEach(p => { if (!p.id || !p.title) err(`${lang}: every PAGES item needs id and title`); if (ids.has(p.id)) err(`${lang}: page id "${p.id}" clashes with a module`); });
  (A.EXAM_EXTRA || []).forEach((q, j) => checkQuiz(q, `${lang} EXAM_EXTRA ${j + 1}`));
  (A.EXAM || []).forEach((q, j) => checkQuiz(q, `${lang} EXAM ${j + 1}`));
  (A.GLOSSARY || []).forEach((g, j) => { if (!Array.isArray(g) || g.length !== 2) err(`${lang} GLOSSARY ${j + 1}: must be [term, definition]`); });
  const T = A.TERMINAL;
  if (T) (T.scenarios || []).forEach(s => {
    if (!s.id || !(s.steps || []).length) err(`${lang} TERMINAL: scenario needs id and steps`);
    (s.steps || []).forEach((st, k) => {
      if (!st.cmd || !st.say) err(`${lang} TERMINAL ${s.id} step ${k + 1}: needs cmd and say`);
      if (st.re && !(new RegExp(st.re)).test(st.cmd.trim().replace(/\s+/g, ' '))) err(`${lang} TERMINAL ${s.id} step ${k + 1}: its own cmd does not match re`);
    });
  });
  const pool = (A.EXAM || [...M.flatMap(m => m.quiz || []), ...(A.EXAM_EXTRA || [])]).length;
  const want = (C.exam && C.exam.count) || 15;
  if (pool && pool < want) warn(`${lang}: exam pool has ${pool} questions, fewer than exam.count=${want}`);
  if (lang !== 'he') {
    const fileGuess = (C.scripts || []).find(s => s.includes('.' + lang + '.'));
    if (fileGuess && hebrew.test(fs.readFileSync(path.join(root, fileGuess), 'utf8'))) warn(`${fileGuess}: contains Hebrew characters`);
  }
  summary[lang] = { modules: M.length, pages: (A.PAGES || []).length, questions: pool, terms: (A.GLOSSARY || []).length };
}

// ---- languages must be parallel
const [L0, ...rest] = langs.filter(l => CC[l]);
for (const l of rest) {
  const a = CC[L0], b = CC[l];
  const ma = (a.MODULES || []).map(m => m.id).join(), mb = (b.MODULES || []).map(m => m.id).join();
  if (ma !== mb) err(`${l}: module ids differ from ${L0} (${mb} vs ${ma})`);
  (a.MODULES || []).forEach((m, i) => {
    const n = (b.MODULES || [])[i]; if (!n) return;
    const qa = m.quiz || [], qb = n.quiz || [];
    if (qa.length !== qb.length) err(`${l}/${m.id}: ${qb.length} quiz questions, ${L0} has ${qa.length}`);
    qa.forEach((q, j) => { if (qb[j] && qb[j].a !== q.a) err(`${l}/${m.id} quiz ${j + 1}: correct answer differs from ${L0}`); });
    const wa = [...String(m.html).matchAll(/(?:data-widget|id)="([^"]+)"/g)].map(x => x[1]).join(), wb = [...String(n.html).matchAll(/(?:data-widget|id)="([^"]+)"/g)].map(x => x[1]).join();
    if (wa !== wb) warn(`${l}/${m.id}: widgets/ids differ from ${L0}`);
  });
  const pa = (a.PAGES || []).map(p => p.id).join(), pb = (b.PAGES || []).map(p => p.id).join();
  if (pa !== pb) err(`${l}: PAGES ids differ from ${L0}`);
  if ((a.GLOSSARY || []).length !== (b.GLOSSARY || []).length) warn(`${l}: glossary size differs from ${L0}`);
  const sa = ((a.TERMINAL || {}).scenarios || []).map(s => s.id + ':' + s.steps.length).join(), sb = ((b.TERMINAL || {}).scenarios || []).map(s => s.id + ':' + s.steps.length).join();
  if (sa !== sb) err(`${l}: TERMINAL scenarios differ from ${L0}`);
}

// ---- report
for (const w of warns) console.log('  warn  ' + w);
for (const e of errors) console.log('  ERROR ' + e);
const s0 = summary[langs[0]] || {};
console.log(`${errors.length ? 'FAILED' : 'OK'} · ${s0.modules || 0} modules · ${langs.length} languages · ${s0.questions || 0} questions · ${pages.size} plugin pages · ${widgets.size} widgets · ${errors.length} errors · ${warns.length} warnings`);
process.exit(errors.length ? 1 : 0);
