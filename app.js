/* Peax Academy · Splunk Edge Processor · app */
(function () {
  'use strict';
  const A = window.ACADEMY;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = (type, section, item, detail) => { try { if (window.BPT) BPT.event(type, section, item, detail); } catch (e) {} };

  // ---------------------------------------------------------------- progress
  const KEY = 'peax-ep-academy-v1';
  let P = { modules: {}, quiz: {}, challenges: {}, install: {}, examBest: null, code: {} };
  try { P = Object.assign(P, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} updateTop(); };
  function pct() {
    const parts = [
      Object.values(P.modules).filter(Boolean).length / A.MODULES.length,
      Object.values(P.challenges).filter(Boolean).length / A.CHALLENGES.length,
      ((P.install.happy ? 1 : 0) + (P.install.broken ? 1 : 0)) / 2,
      P.examBest != null && P.examBest >= 80 ? 1 : (P.examBest || 0) / 100 * 0.8
    ];
    const w = [0.45, 0.25, 0.1, 0.2];
    return Math.round(100 * parts.reduce((a, v, i) => a + v * w[i], 0));
  }
  function updateTop() { const p = pct(); $('#top-pct').textContent = p + '%'; $('#top-bar').style.width = p + '%'; }
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }

  // ---------------------------------------------------------------- drawer
  function renderDrawer() {
    const cur = location.hash || '#home';
    $('#drawer-panel').innerHTML = `
      <a href="#home" class="${cur === '#home' ? 'active' : ''}">🏠 דף הבית</a>
      <h4>מודולים</h4>
      ${A.MODULES.map((m, i) => `<a href="#${m.id}" class="${cur === '#' + m.id ? 'active' : ''}">${m.icon} ${i + 1}. ${esc(m.title)}<span class="st">${P.modules[m.id] ? '✅' : ''}</span></a>`).join('')}
      <h4>תרגול</h4>
      <a href="#sim" class="${cur.startsWith('#sim') ? 'active' : ''}">🧪 סימולטור צינורות<span class="st">${Object.values(P.challenges).filter(Boolean).length}/${A.CHALLENGES.length}</span></a>
      <a href="#install" class="${cur === '#install' ? 'active' : ''}">🖥️ סימולטור התקנה<span class="st">${(P.install.happy ? 1 : 0) + (P.install.broken ? 1 : 0)}/2</span></a>
      <a href="#glossary" class="${cur === '#glossary' ? 'active' : ''}">🃏 כרטיסיות מונחים</a>
      <a href="#exam" class="${cur === '#exam' ? 'active' : ''}">🎓 מבחן מסכם<span class="st">${P.examBest != null ? P.examBest + '%' : ''}</span></a>
      <h4>מידע</h4>
      <a href="#sources">📚 מקורות ועדכניות</a>`;
  }
  $('#menu-btn').onclick = () => { renderDrawer(); $('#drawer').classList.add('open'); };
  $('#drawer').onclick = e => { if (e.target.id === 'drawer' || e.target.closest('a')) $('#drawer').classList.remove('open'); };

  // ---------------------------------------------------------------- router
  function route() {
    const h = (location.hash || '#home').slice(1);
    const [page, query] = h.split('?');
    const app = $('#app');
    window.scrollTo(0, 0);
    const mod = A.MODULES.find(m => m.id === page);
    if (mod) renderModule(app, mod);
    else if (page === 'sim') renderSim(app, new URLSearchParams(query || ''));
    else if (page === 'install') renderInstall(app);
    else if (page === 'glossary') renderGlossary(app);
    else if (page === 'exam') renderExam(app);
    else if (page === 'sources') renderSources(app);
    else renderHome(app);
    bindCopy(app);
    updateTop();
    T('view', 'page', page || 'home');
  }
  window.addEventListener('hashchange', route);

  function bindCopy(root) {
    $$('.code .copy', root).forEach(b => b.onclick = async () => {
      const txt = b.parentElement.querySelector('pre').innerText;
      try { await navigator.clipboard.writeText(txt); b.textContent = 'הועתק ✓'; } catch (e) { b.textContent = 'סמנו והעתיקו'; }
      setTimeout(() => (b.textContent = 'העתקה'), 1800);
    });
  }
  const footer = () => `<footer>הדרכה פנימית של Peax על מוצר של Splunk. זה לא חומר רשמי של Splunk. התוכן מבוסס על התיעוד הרשמי, נכון לדצמבר 2026. פרטים משתנים בין גרסאות, אז כדאי לבדוק מול התיעוד לגרסה שלכם. <a href="#sources">מקורות</a></footer>`;

  // ---------------------------------------------------------------- home
  function renderHome(app) {
    const done = Object.values(P.modules).filter(Boolean).length;
    const ch = Object.values(P.challenges).filter(Boolean).length;
    const next = A.MODULES.find(m => !P.modules[m.id]) || A.MODULES[0];
    app.innerHTML = `
      <section class="hero">
        <span class="kicker">Peax Academy · מסלול מקצועי</span>
        <h1><span class="en">Splunk Edge Processor</span></h1>
        <p>איך מתקינים, איך מפעילים ואיך כותבים צינורות SPL2 שמסננים, מסווים ומנתבים נתונים, כבר בקצה הרשת. עם תרשימים, דוגמאות אמיתיות, סימולטורים ומבחן מסכם.</p>
        <div class="cta">
          <a class="btn btn-primary" href="#${next.id}">${done ? 'להמשיך מאיפה שעצרתי' : 'להתחיל'} ←</a>
          <a class="btn btn-light" href="#sim">🧪 לקפוץ לסימולטור</a>
        </div>
        <div class="stats">
          <div class="stat"><b>${done}/${A.MODULES.length}</b><span>מודולים</span></div>
          <div class="stat"><b>${ch}/${A.CHALLENGES.length}</b><span>אתגרי צינורות</span></div>
          <div class="stat"><b>${(P.install.happy ? 1 : 0) + (P.install.broken ? 1 : 0)}/2</b><span>תרחישי התקנה</span></div>
          <div class="stat"><b>${P.examBest != null ? P.examBest + '%' : '–'}</b><span>מבחן מסכם</span></div>
        </div>
      </section>
      <div class="section-label">📘 המסלול</div>
      <div class="grid">${A.MODULES.map((m, i) => `
        <a class="card mod ${P.modules[m.id] ? 'done' : ''}" href="#${m.id}">
          <span class="ic">${P.modules[m.id] ? '✓' : m.icon}</span>
          <span><span class="t">${i + 1}. ${esc(m.title)}</span><br><span class="s">${esc(m.lead)} · ${m.time} דק׳</span></span>
        </a>`).join('')}
      </div>
      <div class="section-label">🛠️ תרגול מעשי</div>
      <div class="grid">
        <a class="card mod ${ch === A.CHALLENGES.length ? 'done' : ''}" href="#sim"><span class="ic">🧪</span><span><span class="t">סימולטור צינורות SPL2</span><br><span class="s">כותבים צינור, מריצים על אירועים אמיתיים ורואים לאן כל אירוע הגיע. 6 אתגרים, ועוד מצב חופשי</span></span></a>
        <a class="card mod ${P.install.happy && P.install.broken ? 'done' : ''}" href="#install"><span class="ic">🖥️</span><span><span class="t">סימולטור התקנה בטרמינל</span><br><span class="s">מתקינים מופע עם systemd, ופותרים תקלת 401 אמיתית</span></span></a>
        <a class="card mod" href="#glossary"><span class="ic">🃏</span><span><span class="t">כרטיסיות מונחים</span><br><span class="s">${A.GLOSSARY.length} מונחים שכל מהנדס צריך להכיר</span></span></a>
        <a class="card mod ${P.examBest >= 80 ? 'done' : ''}" href="#exam"><span class="ic">🎓</span><span><span class="t">מבחן מסכם</span><br><span class="s">15 שאלות. מ־80% ומעלה מקבלים תעודת Peax</span></span></a>
      </div>
      ${footer()}`;
  }

  // ---------------------------------------------------------------- module
  function renderModule(app, m) {
    const i = A.MODULES.indexOf(m);
    const prev = A.MODULES[i - 1], next = A.MODULES[i + 1];
    app.innerHTML = `
      <section class="page">
        <div class="crumb"><a href="#home">דף הבית</a> · מודול ${i + 1} מתוך ${A.MODULES.length}</div>
        <div class="mod-head"><span class="ic">${m.icon}</span><div><h2 class="page-title">${esc(m.title)}</h2><span class="pill ${P.modules[m.id] ? 'done' : ''}">${P.modules[m.id] ? 'הושלם ✓' : m.time + ' דקות'}</span></div></div>
        <p class="lead">${esc(m.lead)}</p>
        <div class="content">${m.html}</div>
        <div class="quiz" id="quiz"></div>
        <div class="pager">
          ${prev ? `<a class="btn btn-soft" href="#${prev.id}">→ ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a class="btn btn-dark" href="#${next.id}">${esc(next.title)} ←</a>` : `<a class="btn btn-primary" href="#exam">למבחן המסכם ←</a>`}
        </div>
      </section>${footer()}`;
    renderSpecials(app);
    renderQuiz($('#quiz', app), m);
  }

  function renderQuiz(box, m) {
    const ans = {};
    box.innerHTML = `<h3>✍️ בדיקת הבנה</h3><p class="muted" style="margin:0">ענו נכון על ${m.quiz.length - 1} מתוך ${m.quiz.length} כדי לסמן את המודול כהושלם.</p>
      ${m.quiz.map((q, qi) => `<div class="q" data-q="${qi}"><div class="qt">${qi + 1}. ${esc(q.q)}</div><div class="opts">${q.o.map((o, oi) => `<button type="button" class="opt" data-o="${oi}">${esc(o)}</button>`).join('')}</div><div class="exp hidden"></div></div>`).join('')}
      <div id="qres"></div>`;
    $$('.q', box).forEach(qel => {
      const qi = +qel.dataset.q, q = m.quiz[qi];
      $$('.opt', qel).forEach(b => b.onclick = () => {
        const oi = +b.dataset.o; ans[qi] = oi === q.a;
        $$('.opt', qel).forEach(x => { x.disabled = true; if (+x.dataset.o === q.a) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
        const e = $('.exp', qel); e.classList.remove('hidden'); e.innerHTML = (ans[qi] ? '✅ נכון. ' : '❌ לא בדיוק. ') + esc(q.e);
        T('answer', 'quiz_' + m.id, String(qi), ans[qi], null, { prompt: q.q });
        if (Object.keys(ans).length === m.quiz.length) {
          const right = Object.values(ans).filter(Boolean).length;
          const pass = right >= m.quiz.length - 1;
          P.quiz[m.id] = Math.max(P.quiz[m.id] || 0, right);
          if (pass && !P.modules[m.id]) { P.modules[m.id] = true; toast('🎉 המודול הושלם!'); T('module_complete', m.id, null, null, right); }
          save();
          $('#qres', box).innerHTML = `<div class="quiz-result ${pass ? 'pass' : 'fail'}">${right} מתוך ${m.quiz.length} נכונות. ${pass ? 'המודול סומן כהושלם ✓' : 'כמעט! אפשר לקרוא שוב ולנסות.'}</div>
            ${pass ? '' : `<button class="btn btn-soft btn-sm" type="button" id="retry" style="margin-top:8px">לנסות שוב</button>`}`;
          const r = $('#retry', box); if (r) r.onclick = () => renderQuiz(box, m);
        }
      });
    });
  }

  // ---------------------------------------------------------------- module visuals
  function renderSpecials(root) {
    const vol = $('#viz-volume', root);
    if (vol) {
      vol.innerHTML = `<b style="color:var(--peax)">המחשה: מה קורה לנפח היומי אחרי צינור טיפוסי</b>
        <div class="volbars" style="margin-top:10px">
          <div class="volbar"><span>לפני Edge Processor</span><span class="tr"><i data-w="100"></i></span><span class="v">100%</span></div>
          <div class="volbar"><span>אחרי סינון DEBUG</span><span class="tr"><i data-w="64"></i></span><span class="v">64%</span></div>
          <div class="volbar"><span>אחרי הסרת שדות</span><span class="tr"><i data-w="47"></i></span><span class="v">47%</span></div>
        </div><p class="muted" style="margin:8px 0 0;font-size:.8rem">המספרים להמחשה בלבד. החיסכון בפועל תלוי בנתונים של כל לקוח.</p>`;
      setTimeout(() => $$('.tr i', vol).forEach(i => (i.style.width = i.dataset.w + '%')), 120);
    }
    const arch = $('#viz-arch', root); if (arch) renderArch(arch, $('#arch-info', root));
    const calc = $('#disk-calc', root);
    if (calc) {
      calc.innerHTML = `<b>🧮 מחשבון דיסק (גרסה 1.11 ומעלה)</b>
        <div class="row"><label>מספר יעדים: <b id="dc-d">2</b></label><input type="range" min="1" max="6" value="2" id="dc-dr"></div>
        <div class="row"><label>Storage size ליעד: <b id="dc-q">5</b> GB</label><input type="range" min="1" max="20" value="5" id="dc-qr"></div>
        <div class="row"><span>נדרש לפחות:</span><output id="dc-out">30 GB</output></div>
        <span style="font-size:.82rem;opacity:.85" id="dc-f"></span>`;
      const upd = () => { const d = +$('#dc-dr').value, q = +$('#dc-qr').value; $('#dc-d').textContent = d; $('#dc-q').textContent = q; $('#dc-out').textContent = (20 + d * q) + ' GB'; $('#dc-f').textContent = `20 GB בסיס, ועוד ${d}×${q} GB לתורים`; };
      $('#dc-dr').oninput = upd; $('#dc-qr').oninput = upd; upd();
    }
    const setup = $('#viz-setup', root);
    if (setup) setup.innerHTML = `<div class="flowchips"><span><b>1</b> יעד</span><i>←</i><span><b>2</b> Edge Processor</span><i>←</i><span><b>3</b> התקנת מופע</span><i>←</i><span><b>4</b> Healthy ✓</span><i>←</i><span><b>5</b> מכוונים מקורות</span><i>←</i><span><b>6</b> צינור + Apply</span></div>`;
    const rt = $('#viz-routing', root); if (rt) renderRouting(rt);
    const rec = $('#recipes', root);
    if (rec) rec.innerHTML = A.RECIPES.map(r => `<div class="recipe"><h4>${esc(r.title)}</h4><p class="muted">${esc(r.why)}</p>${A.code(r.code)}<a class="btn btn-soft btn-sm" href="#sim?recipe=${r.id}">▶ להריץ בסימולטור</a></div>`).join('');
    const tr = $('#troubleshoot', root); if (tr) renderTrouble(tr);
  }

  function renderArch(box, info) {
    const nodes = {
      uf: ['Universal / Heavy Forwarder', 'שולחים ב־S2S לפורט 9997 (ברירת מחדל). ב־outputs.conf מכוונים לכל המופעים, ועדיף דרך רשומת DNS אחת.'],
      hec: ['HEC clients', 'אפליקציות וסוכנים ששולחים ב־HTTP לפורט 8088. כשיש כמה מופעים, מפזרים עומס עם load balancer.'],
      sys: ['Syslog', 'נתבים, חומות אש ומתגים. אין פורט ברירת מחדל: בוחרים פורט ו־RFC (3164, 5424, 6587). פורט מתחת ל־1024 דורש הרשאות.'],
      i1: ['Instance + Supervisor', 'מופע שרץ על שרת Linux שלכם: Receiver, אחריו Pipelines, אחריו Exporter. ה־supervisor שלידו מקבל עדכונים ושולח heartbeats.'],
      i2: ['Instance #2 (scale out)', 'עוד מופע על שרת אחר, באותו Edge Processor. מקבל את אותם צינורות אוטומטית.'],
      svc: ['Edge Processor service', 'ניהול ומעקב: מגדירים בו Edge Processors, יעדים, source types וצינורות. ב־Cloud הוא שירות של Splunk, וב־Enterprise הוא control plane. נתוני האירועים לא עוברים דרכו.'],
      spl: ['Splunk Cloud / Enterprise', 'יעד S2S (פורט 9997, ול־Cloud חובה mTLS) או HEC. אליו נשלחים גם הלוגים והמדדים של המופעים.'],
      s3: ['Amazon S3', 'ארכיון זול לטווח ארוך, בפורט 443. כל אירוע נעטף ב־JSON. מצוין עם thru, לעותק מלא.']
    };
    box.classList.add('scroll-x'); box.dir = 'ltr';
    box.innerHTML = `<svg viewBox="0 0 760 360" direction="ltr" role="img" aria-label="ארכיטקטורת Edge Processor">
      <defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#1FA463"/></marker></defs>
      <rect x="200" y="78" width="300" height="262" rx="18" fill="#E8F5EE" stroke="#BFE0CD" stroke-dasharray="6 5"/>
      <text x="350" y="100" text-anchor="middle" font-size="13" font-weight="800" fill="#014122">הרשת שלכם (on-prem / VPC)</text>
      ${[['uf', 20, 120], ['hec', 20, 200], ['sys', 20, 280]].map(([k, x, y]) => `<g class="node" data-k="${k}"><rect x="${x}" y="${y - 24}" width="150" height="48" rx="12" fill="#fff" stroke="#DCE7E0" stroke-width="2"/><text x="${x + 75}" y="${y + 5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0F2219">${{ uf: 'Forwarders · S2S', hec: 'HEC clients', sys: 'Syslog' }[k]}</text></g>`).join('')}
      ${[['i1', 240, 140], ['i2', 240, 250]].map(([k, x, y]) => `<g class="node" data-k="${k}"><rect x="${x}" y="${y - 34}" width="220" height="68" rx="14" fill="#014122" stroke="#014122" stroke-width="2"/><text x="${x + 110}" y="${y - 8}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${k === 'i1' ? 'Edge Processor instance' : 'Instance #2'}</text><text x="${x + 110}" y="${y + 14}" text-anchor="middle" font-size="11" fill="#7EE2A8">receiver → pipelines → exporter</text></g>`).join('')}
      <g class="node" data-k="svc"><rect x="240" y="8" width="220" height="46" rx="14" fill="#fff" stroke="#0B7A43" stroke-width="2" stroke-dasharray="5 4"/><text x="350" y="36" text-anchor="middle" font-size="13" font-weight="800" fill="#014122">☁ Edge Processor service</text></g>
      ${[['spl', 590, 150], ['s3', 590, 260]].map(([k, x, y]) => `<g class="node" data-k="${k}"><rect x="${x}" y="${y - 26}" width="150" height="52" rx="12" fill="#fff" stroke="#DCE7E0" stroke-width="2"/><text x="${x + 75}" y="${y + 5}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0F2219">${k === 'spl' ? 'Splunk Cloud / Ent.' : 'Amazon S3'}</text></g>`).join('')}
      <path d="M350 54 L350 106" stroke="#0B7A43" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="358" y="80" font-size="10" fill="#0B7A43">config · heartbeats</text>
      ${[['M170 120 C205 120 205 140 240 140', 'a'], ['M170 200 C205 200 205 150 240 150', 'b'], ['M170 280 C205 280 205 250 240 250', 'c'], ['M460 140 C525 140 525 150 590 150', 'd'], ['M460 250 C525 250 525 260 590 260', 'e'], ['M460 150 C525 150 525 255 590 255', 'f']].map(([d, id]) => `<path id="p${id}" d="${d}" fill="none" stroke="#1FA463" stroke-width="2.5" marker-end="url(#ar)" opacity=".7"/>`).join('')}
      ${['a', 'b', 'c', 'd', 'e', 'f'].map((id, n) => `<circle r="5" fill="#1FA463"><animateMotion dur="${2 + (n % 3) * 0.4}s" repeatCount="indefinite" begin="${n * 0.3}s"><mpath href="#p${id}"/></animateMotion></circle>`).join('')}
    </svg>`;
    box.insertAdjacentHTML('afterend', '<div class="scroll-hint">↔ גוללים הצידה כדי לראות את כל התרשים</div>');
    $$('.node', box).forEach(g => g.onclick = () => {
      $$('.node', box).forEach(x => x.classList.remove('sel')); g.classList.add('sel');
      const n = nodes[g.dataset.k]; info.innerHTML = `<b>${esc(n[0])}</b><br>${esc(n[1])}`;
    });
  }

  function renderRouting(box) {
    const lane = (title, desc, paths) => `
      <div style="margin-bottom:12px"><b style="color:var(--peax);font-family:'JetBrains Mono',monospace">${title}</b> <span class="muted" style="font-size:.88rem">${desc}</span>
      <svg viewBox="0 0 520 90" direction="ltr" style="margin-top:4px">
        <rect x="4" y="30" width="90" height="30" rx="8" fill="#014122"/><text x="49" y="50" text-anchor="middle" font-size="12" fill="#fff" font-weight="700">10 events</text>
        ${paths.map(p => `<path d="${p.d}" stroke="#1FA463" stroke-width="3" fill="none"/><rect x="${p.x}" y="${p.y}" width="140" height="28" rx="8" fill="${p.fill || '#E8F5EE'}" stroke="#1FA463"/><text x="${p.x + 70}" y="${p.y + 18}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#014122">${p.t}</text>`).join('')}
      </svg></div>`;
    box.innerHTML =
      lane('route', 'רק חלק מהאירועים יוצא לנתיב אחר', [{ d: 'M94 45 L300 45', x: 300, y: 31, t: '7 → $destination' }, { d: 'M150 45 C170 15 200 12 240 12 L300 12', x: 300, y: -1, t: '3 (match) → $destination2' }].map(p => (p.y < 0 ? Object.assign(p, { y: 0 }) : p))) +
      lane('thru', 'עותק מלא לנתיב נוסף, והמקור ממשיך', [{ d: 'M94 45 L300 45', x: 300, y: 31, t: '10 → $destination' }, { d: 'M150 45 C170 75 200 78 240 78 L300 78', x: 300, y: 62, t: '10 (copy) → $destination2' }]) +
      lane('branch', 'כל נתיב מקבל עותק מלא ועיבוד משלו', [{ d: 'M94 45 C150 45 170 14 300 14', x: 300, y: 0, t: '10 → $destination' }, { d: 'M94 45 L300 45', x: 300, y: 31, t: '10 → $destination2' }, { d: 'M94 45 C150 45 170 76 300 76', x: 300, y: 62, t: '10 → $destination3' }]);
  }

  function renderTrouble(box) {
    box.innerHTML = A.TROUBLE.map((t, i) => `<div class="q card" style="margin-top:10px" data-t="${i}"><div class="qt">🔎 ${esc(t.s)}</div><div class="opts">${t.o.map((o, oi) => `<button type="button" class="opt" data-o="${oi}">${esc(o)}</button>`).join('')}</div><div class="exp hidden"></div></div>`).join('');
    $$('[data-t]', box).forEach(el => {
      const t = A.TROUBLE[+el.dataset.t];
      $$('.opt', el).forEach(b => b.onclick = () => {
        $$('.opt', el).forEach(x => { x.disabled = true; if (+x.dataset.o === t.a) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
        const e = $('.exp', el); e.classList.remove('hidden'); e.innerHTML = (+b.dataset.o === t.a ? '✅ ' : '❌ ') + esc(t.e);
        T('answer', 'troubleshoot', String(el.dataset.t), +b.dataset.o === t.a);
      });
    });
  }

  // ---------------------------------------------------------------- pipeline simulator
  const SIM = { mode: 'challenge', chal: null, dataset: 'app', part: { field: 'sourcetype', op: 'include', values: [] }, def: true };
  function renderSim(app, params) {
    const recipe = A.RECIPES.find(r => r.id === params.get('recipe'));
    if (recipe) { SIM.mode = 'free'; SIM.dataset = recipe.dataset; SIM.chal = null; SIM.freeCode = recipe.code; SIM.part.values = []; }
    else if (!SIM.chal && SIM.mode === 'challenge') SIM.chal = (A.CHALLENGES.find(c => !P.challenges[c.id]) || A.CHALLENGES[0]).id;
    app.innerHTML = `
      <section class="page">
        <div class="crumb"><a href="#home">דף הבית</a> · תרגול</div>
        <h2 class="page-title">🧪 סימולטור צינורות SPL2</h2>
        <p class="lead">כותבים צינור, לוחצים ▶ ורואים לאן הגיע כל אירוע. המנוע מריץ תת־קבוצה של SPL2: <span class="en">where, eval, rex, fields, rename, route, thru, branch</span>.</p>
        <div class="chal-list" id="chals"></div>
        <div id="goal"></div>
        <div class="sim-grid">
          <div class="panel">
            <h4>⚙️ הגדרות ה־Edge Processor</h4>
            <div class="part" style="margin-bottom:8px">
              <span>נתונים נכנסים:</span>
              <select id="ds">${Object.entries(A.DATASETS).map(([k, d]) => `<option value="${k}">${esc(d.label)}</option>`).join('')}</select>
            </div>
            <div class="part" style="margin-bottom:6px"><span>Partition:</span>
              <select id="pop"><option value="include">Include</option><option value="exclude">Exclude</option></select>
              <span class="en">sourcetype =</span></div>
            <div class="part" id="pvals"></div>
            <label class="toggle" style="margin-top:8px"><input type="checkbox" id="defd"> יעד ברירת מחדל: <span class="en">$destination</span></label>
            <details class="sample"><summary>הצגת אירועי הדוגמה</summary><div id="sample"></div></details>
            <h4 style="margin-top:14px">📝 הצינור</h4>
            <textarea class="editor" id="ed" spellcheck="false" autocapitalize="off" autocorrect="off" aria-label="עורך SPL2"></textarea>
            <div class="row-btns">
              <button class="btn btn-primary" type="button" id="run">▶ הרצה</button>
              <button class="btn btn-soft btn-sm" type="button" id="hint">💡 רמז</button>
              <button class="btn btn-soft btn-sm" type="button" id="sol">פתרון</button>
              <button class="btn btn-ghost btn-sm" type="button" id="reset">איפוס</button>
            </div>
            <div id="err"></div>
          </div>
          <div class="panel"><h4>📤 התוצאה</h4><div id="res"><p class="muted">לחצו ▶ הרצה כדי לראות את התוצאה.</p></div></div>
        </div>
      </section>${footer()}`;
    drawChals();
    loadSim(recipe ? recipe.code : null);
    $('#ds').onchange = e => { SIM.dataset = e.target.value; SIM.part.values = []; drawPart(); drawSample(); };
    $('#pop').onchange = e => { SIM.part.op = e.target.value; };
    $('#defd').onchange = e => { SIM.def = e.target.checked; };
    $('#run').onclick = runSim;
    $('#ed').addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runSim(); }
      if (e.key === 'Tab') { e.preventDefault(); const t = e.target, s = t.selectionStart; t.value = t.value.slice(0, s) + '  ' + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = s + 2; }
    });
    $('#hint').onclick = () => { const c = curChal(); $('#err').innerHTML = `<div class="callout info">💡 ${c ? esc(c.hint) : 'במצב חופשי אין רמז. נסו את המתכונים במודול 6, או בחרו אתגר.'}</div>`; };
    $('#sol').onclick = () => { const c = curChal(); if (c) { $('#ed').value = c.solution; toast('הפתרון נטען. לחצו ▶'); } };
    $('#reset').onclick = () => { const c = curChal(); $('#ed').value = c ? c.start : '$pipeline = | from $source\n| into $destination;'; $('#res').innerHTML = '<p class="muted">לחצו ▶ הרצה.</p>'; $('#err').innerHTML = ''; };
  }
  const curChal = () => SIM.mode === 'challenge' ? A.CHALLENGES.find(c => c.id === SIM.chal) : null;
  function drawChals() {
    $('#chals').innerHTML = A.CHALLENGES.map((c, i) => `<button type="button" class="chal ${SIM.mode === 'challenge' && SIM.chal === c.id ? 'active' : ''} ${P.challenges[c.id] ? 'done' : ''}" data-c="${c.id}">${P.challenges[c.id] ? '✅' : '🎯'} ${i + 1}. ${esc(c.title)}<small>${'★'.repeat(c.level)}${'☆'.repeat(3 - c.level)}</small></button>`).join('') +
      `<button type="button" class="chal ${SIM.mode === 'free' ? 'active' : ''}" data-c="free">🧰 מצב חופשי<small>ארגז חול</small></button>`;
    $$('#chals .chal').forEach(b => b.onclick = () => {
      if (b.dataset.c === 'free') { SIM.mode = 'free'; SIM.chal = null; } else { SIM.mode = 'challenge'; SIM.chal = b.dataset.c; }
      if (location.hash !== '#sim') history.replaceState(null, '', '#sim');
      drawChals(); loadSim();
    });
  }
  function loadSim(code) {
    const c = curChal();
    if (c) { SIM.dataset = c.dataset; SIM.part.values = []; SIM.def = true; }
    $('#goal').innerHTML = c ? `<div class="goal">🎯 <b>אתגר:</b> ${c.goal}</div>` : `<div class="goal">🧰 <b>מצב חופשי:</b> בחרו נתונים, כתבו צינור ושחקו עם partition ויעד ברירת מחדל. יעדים זמינים: <span class="en">$destination</span> (Splunk), <span class="en">$destination2</span> (S3), <span class="en">$destination3</span> (HEC אבטחה).</div>`;
    $('#ds').value = SIM.dataset; $('#ds').disabled = !!c;
    $('#pop').value = SIM.part.op; $('#defd').checked = SIM.def;
    $('#ed').value = code || (c ? (P.code[c.id] || c.start) : (SIM.freeCode || '$pipeline = | from $source\n| into $destination;'));
    $('#res').innerHTML = '<p class="muted">לחצו ▶ הרצה כדי לראות את התוצאה.</p>'; $('#err').innerHTML = '';
    drawPart(); drawSample();
  }
  function drawPart() {
    const vals = [...new Set(A.DATASETS[SIM.dataset].events.map(e => e.sourcetype))];
    $('#pvals').innerHTML = vals.map(v => `<button type="button" class="tagchip ${SIM.part.values.includes(v) ? 'on' : ''}" data-v="${esc(v)}">${esc(v)}</button>`).join('') + `<span class="muted" style="font-size:.8rem">${SIM.part.values.length ? '' : '(לא נבחר: הצינור מקבל הכל)'}</span>`;
    $$('#pvals .tagchip').forEach(b => b.onclick = () => { const v = b.dataset.v; SIM.part.values = SIM.part.values.includes(v) ? SIM.part.values.filter(x => x !== v) : [...SIM.part.values, v]; drawPart(); });
  }
  function drawSample() {
    $('#sample').innerHTML = A.DATASETS[SIM.dataset].events.map(e => `<div class="evt"><div class="raw">${esc(e._raw)}</div><div class="flds"><span>sourcetype=${esc(e.sourcetype)}</span><span>host=${esc(e.host)}</span></div></div>`).join('');
  }
  function evtHtml(e, original) {
    const base = new Set(['_raw', 'sourcetype', 'host', '__path']);
    const extra = Object.entries(e).filter(([k]) => !base.has(k));
    let raw = esc(e._raw);
    if (original && e._raw !== original._raw) raw = raw.replace(/&lt;redacted&gt;|x\.x\.x\.x/g, m => `<mark>${m}</mark>`);
    return `<div class="evt"><div class="raw">${raw}</div><div class="flds"><span>sourcetype=${esc(e.sourcetype)}</span>${'host' in e ? `<span>host=${esc(e.host)}</span>` : ''}${extra.map(([k, v]) => `<span class="new">${esc(k)}=${esc(typeof v === 'string' && v.length > 24 ? v.slice(0, 22) + '…' : v)}</span>`).join('')}</div></div>`;
  }
  function runSim() {
    const src = $('#ed').value;
    const c = curChal();
    if (c) { P.code[c.id] = src; save(); }
    const events = A.DATASETS[SIM.dataset].events;
    $('#err').innerHTML = '';
    let r;
    try {
      r = SPL2Sim.run(src, events, SIM.part.values.length ? { field: 'sourcetype', op: SIM.part.op, values: SIM.part.values } : null, { destinations: A.DESTINATIONS, defaultDestination: SIM.def ? '$destination' : null });
    } catch (e) {
      $('#err').innerHTML = `<div class="err">⚠️ ${esc(e.message)}${e.hint ? `<small>${esc(e.hint)}</small>` : ''}</div>`;
      T('sim_error', 'sim', c ? c.id : 'free', false, null, { msg: String(e.message).slice(0, 120) });
      return;
    }
    const byRaw = new Map(events.map(e => [e.sourcetype + '|' + e.host + '|' + e._raw.slice(0, 12), e]));
    const orig = e => byRaw.get(e.sourcetype + '|' + e.host + '|' + String(e._raw).slice(0, 12));
    const pass = c ? c.check(r) : false;
    let html = '';
    if (pass) {
      html += `<div class="success">🎉 מעולה! האתגר הושלם.${A.CHALLENGES.indexOf(c) < A.CHALLENGES.length - 1 ? ' אפשר לעבור לאתגר הבא.' : ' סיימתם את כל האתגרים!'}</div>`;
      if (!P.challenges[c.id]) { P.challenges[c.id] = true; save(); drawChals(); T('challenge_pass', 'sim', c.id, true); }
    } else if (c) {
      html += `<div class="callout warn" style="margin-top:0">עוד לא. בדקו מול המטרה, ואם צריך לחצו 💡 רמז.</div>`;
    }
    html += `<div class="summary"><span>📥 נכנסו לצינור: ${r.inCount}</span><span>🚫 סוננו ב־where: ${r.filtered}</span>${r.defaultDelivered.length ? `<span>↪ ליעד ברירת מחדל: ${r.defaultDelivered.length}</span>` : ''}${r.dropped.length ? `<span style="background:var(--bad-bg);color:var(--bad)">🗑 נזרקו (אין יעד ברירת מחדל): ${r.dropped.length}</span>` : ''}</div>`;
    for (const [k, d] of Object.entries(A.DESTINATIONS)) {
      const list = (r.out[k] || []).concat(k === '$destination' ? r.defaultDelivered.map(e => Object.assign({ __default: true }, e)) : []);
      html += `<div class="dest ${list.length ? 'has' : ''}"><div class="dh"><span>${d.icon} ${esc(d.label)} <span class="en" style="font-weight:600;color:var(--ink-3)">${k}</span></span><span class="cnt">${list.length}</span></div>
        ${list.map(e => (e.__default ? '<div class="muted" style="font-size:.75rem;margin-top:6px">↪ מיעד ברירת המחדל (לא עבר בצינור)</div>' : '') + evtHtml(e, orig(e))).join('')}</div>`;
    }
    if (r.warnings.length) html += r.warnings.map(w => `<div class="callout warn">${esc(w)}</div>`).join('');
    $('#res').innerHTML = html;
    if (innerWidth < 900) $('#res').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------------------------------------------------------------- install simulator
  const INS = { scen: 'happy', i: 0, status: 'none', lines: [] };
  function renderInstall(app) {
    app.innerHTML = `
      <section class="page">
        <div class="crumb"><a href="#home">דף הבית</a> · תרגול</div>
        <h2 class="page-title">🖥️ סימולטור התקנה</h2>
        <p class="lead">מקלידים את הפקודות כמו בשרת אמיתי. אפשר לבקש רמז, או ללחוץ "הקלד בשבילי".</p>
        <div class="tabs"><button class="tab" data-s="happy" type="button">✅ התקנה עם systemd</button><button class="tab" data-s="broken" type="button">🧯 תרחיש תקלה: 401</button></div>
        <div class="term-wrap">
          <div class="task">
            <b style="color:var(--peax)">המשימה הנוכחית</b>
            <div class="now" id="now"></div>
            <div class="stepdots" id="dots"></div>
            <div class="ep-status"><span class="dot" id="st-dot"></span><span id="st-txt"></span></div>
            <div class="row-btns"><button class="btn btn-soft btn-sm" type="button" id="t-hint">💡 רמז</button><button class="btn btn-soft btn-sm" type="button" id="t-type">⌨️ הקלד בשבילי</button><button class="btn btn-ghost btn-sm" type="button" id="t-reset">התחלה מחדש</button></div>
          </div>
          <div class="terminal">
            <div class="term-bar"><i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i>&nbsp; admin@ep-node1 — bash</div>
            <div class="term-out" id="tout"></div>
            <form class="term-in" id="tform" autocomplete="off"><span class="p" id="tprompt"></span><input id="tin" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="פקודה"></form>
          </div>
        </div>
      </section>${footer()}`;
    $$('.tab', app).forEach(t => t.onclick = () => startScen(t.dataset.s));
    $('#t-hint').onclick = () => { const s = A.INSTALL[INS.scen][INS.i]; if (s) termLine(`# רמז: ${s.cmd}`, 'h'); };
    $('#t-type').onclick = () => { const s = A.INSTALL[INS.scen][INS.i]; if (s) { $('#tin').value = s.cmd; $('#tin').focus(); } };
    $('#t-reset').onclick = () => startScen(INS.scen);
    $('#tform').onsubmit = e => { e.preventDefault(); execCmd($('#tin').value); $('#tin').value = ''; };
    startScen(INS.scen);
  }
  function termLine(txt, cls) { const o = $('#tout'); const d = document.createElement('div'); if (cls) d.className = cls; d.dir = 'auto'; d.textContent = txt; o.appendChild(d); o.scrollTop = o.scrollHeight; }
  function startScen(s) {
    INS.scen = s; INS.i = 0; INS.prompt = 'admin@ep-node1:~$ ';
    INS.status = s === 'happy' ? 'none' : 'fail';
    $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.s === s));
    $('#tout').innerHTML = '';
    termLine(s === 'happy' ? '# שרת Ubuntu 22.04 חדש. נתקין עליו מופע Edge Processor שינוהל ע״י systemd.' : '# התקנתם מופע, אבל בממשק הוא לא מופיע כ־Healthy. בואו נבדוק למה.', 'h');
    drawIns();
  }
  function drawIns() {
    const steps = A.INSTALL[INS.scen];
    const s = steps[INS.i];
    $('#now').innerHTML = s ? `${INS.i + 1}/${steps.length} · ${s.say}` : '🎉 סיימתם את התרחיש!';
    $('#dots').innerHTML = steps.map((_, k) => `<i class="${k < INS.i ? 'd' : k === INS.i ? 'c' : ''}"></i>`).join('');
    $('#tprompt').textContent = INS.prompt;
    const st = { none: ['', 'Edge Processor: אין עדיין מופע'], busy: ['busy', 'מופע: מתקין...'], ok: ['ok', 'מופע: Healthy ✓'], fail: ['bad', 'מופע: לא מתחבר (401)'] }[INS.status];
    $('#st-dot').className = 'dot ' + st[0]; $('#st-txt').textContent = st[1];
  }
  function execCmd(raw) {
    const cmd = raw.trim().replace(/\s+/g, ' ');
    const steps = A.INSTALL[INS.scen];
    const s = steps[INS.i];
    termLine(INS.prompt + raw, 'p');
    if (!cmd) return;
    if (cmd === 'clear') { $('#tout').innerHTML = ''; return; }
    if (!s) { termLine('# התרחיש הסתיים. אפשר להתחיל מחדש או לבחור תרחיש אחר.', 'h'); return; }
    if (s.re.test(cmd)) {
      if (s.out) termLine(s.out);
      if (s.prompt) INS.prompt = s.prompt;
      if (/paste/.test(s.cmd) || /systemctl start|restart/.test(s.cmd)) INS.status = 'busy';
      INS.i++;
      if (s.done) {
        INS.status = 'ok';
        P.install[INS.scen] = true; save();
        termLine(INS.scen === 'happy' ? '# ✅ המופע רץ, ובדף Edge Processors הוא יופיע כ־Healthy בתוך כדקה.' : '# ✅ הבעיה נפתרה: השעון היה לא מסונכרן, אז אסימון ההתקנה (תקף ל־5 דקות) פג מיד.', 'h');
        toast('🎉 התרחיש הושלם!'); T('install_done', 'install', INS.scen, true);
      }
    } else {
      const known = /^(sudo |ls|pwd|whoami|cd|cat|tail|systemctl|timedatectl|useradd|groupadd)/.test(cmd);
      termLine(known ? `# זו לא הפקודה שצריך עכשיו. המשימה: ${s.say.replace(/<[^>]+>/g, '')}` : `bash: ${cmd.split(' ')[0]}: command not found`, 'e');
      T('install_miss', 'install', INS.scen + ':' + INS.i, false);
    }
    drawIns();
  }

  // ---------------------------------------------------------------- glossary
  function renderGlossary(app) {
    app.innerHTML = `<section class="page"><div class="crumb"><a href="#home">דף הבית</a> · תרגול</div>
      <h2 class="page-title">🃏 כרטיסיות מונחים</h2><p class="lead">לחצו על כרטיס כדי להפוך אותו.</p>
      <div class="grid" style="margin-top:12px">${A.GLOSSARY.map(([t, d]) => `<div class="flash" tabindex="0" role="button" aria-label="${esc(t)}"><div class="in"><div class="fc">${esc(t)}</div><div class="bc">${esc(d)}</div></div></div>`).join('')}</div>
      </section>${footer()}`;
    $$('.flash', app).forEach(f => { const flip = () => f.classList.toggle('flip'); f.onclick = flip; f.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } }; });
  }

  // ---------------------------------------------------------------- exam
  function renderExam(app) {
    const qs = A.EXAM.slice().sort(() => Math.random() - 0.5).slice(0, 15);
    let i = 0, right = 0;
    app.innerHTML = `<section class="page"><div class="crumb"><a href="#home">דף הבית</a> · מבחן מסכם</div>
      <h2 class="page-title">🎓 מבחן מסכם</h2><p class="lead">15 שאלות מכל המודולים. מ־80% ומעלה מקבלים תעודת Peax.${P.examBest != null ? ` השיא שלך: ${P.examBest}%.` : ''}</p>
      <div id="exam"></div></section>${footer()}`;
    const box = $('#exam');
    const show = () => {
      if (i >= qs.length) return finish();
      const q = qs[i];
      box.innerHTML = `<div class="exam-card"><div class="exam-top"><span>שאלה ${i + 1} מתוך ${qs.length}</span><span>✅ ${right}</span></div>
        <div class="exam-bar"><i style="width:${100 * i / qs.length}%"></i></div>
        <div class="qt" style="font-weight:800;font-size:1.08rem">${esc(q.q)}</div>
        <div class="opts" style="margin-top:12px">${q.o.map((o, oi) => `<button class="opt" type="button" data-o="${oi}">${esc(o)}</button>`).join('')}</div>
        <div class="exp hidden" id="ex"></div><div id="nx"></div></div>`;
      $$('.opt', box).forEach(b => b.onclick = () => {
        const ok = +b.dataset.o === q.a; if (ok) right++;
        $$('.opt', box).forEach(x => { x.disabled = true; if (+x.dataset.o === q.a) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
        const ex = $('#ex'); ex.classList.remove('hidden'); ex.textContent = (ok ? '✅ ' : '❌ ') + q.e;
        T('answer', 'exam', q.q.slice(0, 60), ok);
        $('#nx').innerHTML = `<button class="btn btn-dark" type="button" style="margin-top:12px;width:100%">${i + 1 < qs.length ? 'לשאלה הבאה ←' : 'לתוצאה 🏁'}</button>`;
        $('#nx button').onclick = () => { i++; show(); };
      });
    };
    const finish = () => {
      const score = Math.round(100 * right / qs.length);
      P.examBest = Math.max(P.examBest || 0, score); save();
      T('exam_finish', 'exam', null, score >= 80, score);
      box.innerHTML = score >= 80 ? `<div class="badge"><div class="seal">🎓</div><div class="score-big">${score}%</div><h3>Peax Certified · Edge Processor Fundamentals</h3><p style="opacity:.9;margin:0">עברת את המבחן המסכם של Peax Academy. כל הכבוד!</p>
        <div class="row-btns" style="justify-content:center"><button class="btn btn-light" type="button" id="again">עוד פעם</button><a class="btn btn-primary" href="#sim">לאתגרי הסימולטור</a></div></div>`
        : `<div class="exam-card" style="text-align:center"><div class="score-big" style="color:var(--warn)">${score}%</div><h3 style="margin:8px 0">עוד קצת!</h3><p class="muted">צריך 80% כדי לעבור. כדאי לחזור על המודולים שבהם טעית, ולנסות שוב.</p><button class="btn btn-dark" type="button" id="again">לנסות שוב</button></div>`;
      $('#again').onclick = () => renderExam(app);
    };
    show();
  }

  // ---------------------------------------------------------------- sources
  function renderSources(app) {
    const L = [
      ['About the Edge Processor solution (Splunk Cloud)', 'https://help.splunk.com/en/data-management/process-data-at-the-edge/use-edge-processors-for-splunk-cloud-platform'],
      ['System architecture', 'https://docs.splunk.com/Documentation/SplunkCloud/latest/EdgeProcessor/Architecture'],
      ['Installation requirements (Splunk Cloud)', 'https://help.splunk.com/en/splunk-cloud-platform/process-data-at-the-edge/use-edge-processors-for-splunk-cloud-platform/administer-edge-processors'],
      ['Set up an Edge Processor (install, systemd)', 'https://help.splunk.com/en/splunk-enterprise/process-data-at-the-edge/use-edge-processors-for-splunk-enterprise/10.6/administer-edge-processors/set-up-an-edge-processor'],
      ['Edge Processor pipeline syntax', 'https://help.splunk.com/en/splunk-cloud-platform/process-data-at-the-edge/use-edge-processors-for-splunk-cloud-platform/working-with-pipelines'],
      ['Filter and mask data', 'https://docs.splunk.com/Documentation/SplunkCloud/latest/EdgeProcessor/FilterPipeline'],
      ['Route, thru and branch', 'https://docs.splunk.com/Documentation/SplunkCloud/latest/EdgeProcessor/RouteCommand'],
      ['How data is transformed (receiver / exporter)', 'https://docs.splunk.com/Documentation/SplunkCloud/latest/EdgeProcessor/DataTransformations'],
      ['Add or manage destinations', 'https://help.splunk.com/en/splunk-cloud-platform/process-data-at-the-edge/use-edge-processors-for-splunk-cloud-platform/send-data-out-from-edge-processors/add-or-manage-destinations'],
      ['Troubleshooting', 'https://help.splunk.com/en/splunk-cloud-platform/process-data-at-the-edge/use-edge-processors-for-splunk-cloud-platform/troubleshooting/troubleshoot-the-edge-processor-solution'],
      ['Splunk Validated Architectures: Edge Processor', 'https://docs.splunk.com/Documentation/SVA/latest/Architectures/EdgeProcessor']
    ];
    app.innerHTML = `<section class="page"><div class="crumb"><a href="#home">דף הבית</a></div><h2 class="page-title">📚 מקורות ועדכניות</h2>
      <div class="callout info">התוכן נכתב בדצמבר 2026 על בסיס התיעוד הרשמי של Splunk. Edge Processor מתעדכן לעיתים קרובות, ויש הבדלים בין Splunk Cloud ל־Splunk Enterprise ובין גרסאות (למשל רשימת מערכות ההפעלה וסוגי היעדים). לפני פרויקט אצל לקוח, בודקים את התיעוד לגרסה שלו.</div>
      <div class="callout">הסימולטורים הם כלי לימוד ולא המוצר האמיתי. סימולטור הצינורות מריץ תת־קבוצה פשוטה של SPL2, וסימולטור ההתקנה מדמה את התהליך. את פקודות ההתקנה האמיתיות מעתיקים תמיד מהממשק.</div>
      <div class="card"><ul style="margin:0;padding-inline-start:20px">${L.map(([t, u]) => `<li style="margin-bottom:6px"><a href="${u}" target="_blank" rel="noopener" dir="ltr">${esc(t)}</a></li>`).join('')}</ul></div>
      <div class="row-btns"><button class="btn btn-ghost btn-sm" type="button" id="wipe">איפוס כל ההתקדמות שלי</button></div>
      </section>${footer()}`;
    $('#wipe').onclick = e => {
      const b = e.target;
      if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'בטוחים? לחצו שוב'; return; }
      P = { modules: {}, quiz: {}, challenges: {}, install: {}, examBest: null, code: {} }; save(); toast('ההתקדמות אופסה'); location.hash = '#home';
    };
  }

  route();
})();
