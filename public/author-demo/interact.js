/* Instracta Author interactive runtime: gamification (points, levels, badges, HUD), interactive video cues,
   simulations (branching scenarios + formula models) and VR (360 photo / 360 video / 3D model / embed). Loaded before runtime.js. */
(function (root) {
  let X = null; // context supplied by runtime.js: { C, st, el, toast, BUILD, save, fire, tpl, refresh, go }

  // ---------- safe expression evaluator (no eval) ----------
  // numbers, + - * / % ^, comparisons, && || !, ?:, parentheses, variables, functions min max abs round floor ceil sqrt pow if clamp
  function evalExpr(src, vars) {
    const s = String(src == null ? '' : src); let i = 0;
    const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
    const peek = t => { ws(); return s.substr(i, t.length) === t; };
    const eat = t => { if (peek(t)) { i += t.length; return true; } return false; };
    const FN = { min: Math.min, max: Math.max, abs: Math.abs, round: (a, d) => { const k = Math.pow(10, d || 0); return Math.round(a * k) / k; }, floor: Math.floor, ceil: Math.ceil, sqrt: Math.sqrt, pow: Math.pow, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), if: (c, a, b) => c ? a : b, log: Math.log, exp: Math.exp };
    function ternary() { const c = or(); if (eat('?')) { const a = ternary(); if (!eat(':')) throw 0; const b = ternary(); return c ? a : b; } return c; }
    function or() { let a = and(); while (eat('||')) { const b = and(); a = (a || b) ? 1 : 0; } return a; }
    function and() { let a = cmp(); while (eat('&&')) { const b = cmp(); a = (a && b) ? 1 : 0; } return a; }
    function cmp() { let a = add(); for (;;) { if (eat('>=')) a = a >= add() ? 1 : 0; else if (eat('<=')) a = a <= add() ? 1 : 0; else if (eat('==')) a = a == add() ? 1 : 0; else if (eat('!=')) a = a != add() ? 1 : 0; else if (peek('>') ) { i++; a = a > add() ? 1 : 0; } else if (peek('<')) { i++; a = a < add() ? 1 : 0; } else return a; } }
    function add() { let a = mul(); for (;;) { if (peek('+')) { i++; a += mul(); } else if (peek('-')) { i++; a -= mul(); } else return a; } }
    function mul() { let a = pow(); for (;;) { if (peek('*')) { i++; a *= pow(); } else if (peek('/')) { i++; const b = pow(); a = b === 0 ? 0 : a / b; } else if (peek('%')) { i++; const b = pow(); a = b === 0 ? 0 : a % b; } else return a; } }
    function pow() { const a = unary(); if (eat('^')) return Math.pow(a, pow()); return a; }
    function unary() { if (eat('-')) return -unary(); if (eat('+')) return unary(); if (peek('!') && !peek('!=')) { i++; return unary() ? 0 : 1; } return atom(); }
    function atom() {
      ws();
      if (eat('(')) { const v = ternary(); if (!eat(')')) throw 0; return v; }
      const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (m) { i += m[0].length; return parseFloat(m[0]); }
      const id = /^[A-Za-z_]\w*/.exec(s.slice(i)); if (!id) throw 0; i += id[0].length; const name = id[0];
      if (peek('(')) { i++; const args = []; if (!eat(')')) { do { args.push(ternary()); } while (eat(',')); if (!eat(')')) throw 0; } const f = FN[name]; if (!f) throw 0; return f.apply(null, args); }
      if (name === 'true') return 1; if (name === 'false') return 0; if (name === 'pi') return Math.PI;
      const v = vars ? vars[name] : 0; return typeof v === 'number' ? v : (v === true ? 1 : (v === false || v == null || v === '') ? 0 : (isNaN(Number(v)) ? 0 : Number(v)));
    }
    try { const v = ternary(); ws(); if (i < s.length) return NaN; return typeof v === 'number' && isFinite(v) ? v : NaN; } catch (e) { return NaN; }
  }

  // ---------- gamification ----------
  const DEF_LEVELS = [{ name: 'Beginner', at: 0 }, { name: 'Learner', at: 50 }, { name: 'Practitioner', at: 150 }, { name: 'Expert', at: 300 }, { name: 'Master', at: 500 }];
  const G = () => (X && X.C.gamify && X.C.gamify.enabled) ? X.C.gamify : null;
  const gs = () => { const v = X.st.vars; if (!v._g || typeof v._g !== 'object') v._g = { q: 0, c: 0, s: 0, sl: 0, streak: 0, best: 0, b: [], cd: [] }; return v._g; };
  function levels() { const g = G(); const l = (g && g.levels && g.levels.length ? g.levels : DEF_LEVELS).slice().sort((a, b) => a.at - b.at); return l; }
  function levelOf(pts) { const L = levels(); let i = 0; L.forEach((l, k) => { if (pts >= l.at) i = k; }); return { i, name: L[i].name, at: L[i].at, next: L[i + 1] || null }; }
  function syncVars() { if (!G()) return; const v = X.st.vars, lv = levelOf(+v.Points || 0), g = gs(); v.Level = lv.i + 1; v.LevelName = lv.name; v.Badges = g.b.length; }
  function hudUpdate() {
    const hud = document.getElementById('gm-hud'); if (!hud) return; const g = G(); if (!g) { hud.hidden = true; return; }
    const pts = +X.st.vars.Points || 0, lv = levelOf(pts), span = lv.next ? lv.next.at - lv.at : 1, pct = lv.next ? Math.round((pts - lv.at) / span * 100) : 100;
    { const pe = hud.querySelector('.gm-pts'), from = +pe.dataset.v || 0; pe.dataset.v = pts; const t0 = performance.now(), red = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; if (red || from === pts) pe.textContent = pts + ' pts'; else { const tick = now => { const k = Math.min(1, (now - t0) / 500); pe.textContent = Math.round(from + (pts - from) * k) + ' pts'; if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); } } hud.querySelector('.gm-lv').textContent = 'Lv ' + (lv.i + 1) + ' · ' + lv.name;
    hud.querySelector('.gm-fill').style.width = pct + '%'; hud.querySelector('.gm-bd').textContent = '🏅 ' + gs().b.length + '/' + (g.badges || []).length;
  }
  function hudBuild() {
    const g = G(); let hud = document.getElementById('gm-hud'); if (!g || g.hud === false) { if (hud) hud.hidden = true; return; }
    if (!hud) {
      const el = X.el; hud = el('div', 'gm-hud'); hud.id = 'gm-hud'; hud.setAttribute('role', 'status'); hud.setAttribute('aria-live', 'polite');
      const top = el('div', 'gm-top'); top.append(el('span', 'gm-pts', '0 pts'), el('span', 'gm-lv', '')); const bar = el('div', 'gm-bar'); bar.appendChild(el('div', 'gm-fill'));
      const bd = el('button', 'gm-bd', ''); bd.type = 'button'; bd.setAttribute('aria-label', 'Show badges'); bd.onclick = showBadges; hud.append(top, bar, bd);
      (document.getElementById('stage') || document.body).appendChild(hud);
    }
    hud.hidden = false; hud.dataset.pos = g.hudPos || 'tr'; hudUpdate();
  }
  function showBadges() {
    const g = G(); if (!g) return; const el = X.el, earned = gs().b, box = el('div', 'gm-shelf'); const wrap = el('div', 'gm-modal'); wrap.onclick = e => { if (e.target === wrap) wrap.remove(); };
    box.appendChild(el('h3', null, 'Your badges'));
    (g.badges || []).forEach(b => { const on = earned.includes(b.id), r = el('div', 'gm-badge' + (on ? ' on' : '')); r.append(el('span', 'gm-ic', b.icon || '🏅'), el('div', null)); r.lastChild.append(el('b', null, b.name || 'Badge'), el('small', null, b.desc || ruleText(b.rule))); box.appendChild(r); });
    if (!(g.badges || []).length) box.appendChild(el('p', null, 'No badges are set up for this course.'));
    const c = el('button', null, 'Close'); c.onclick = () => wrap.remove(); box.appendChild(c); wrap.appendChild(box); (document.getElementById('stage') || document.body).appendChild(wrap);
  }
  function ruleText(r) { r = r || {}; const v = r.value; return ({ points: 'Earn ' + v + ' points', slides: 'Visit ' + v + ' slides', quiz: 'Answer ' + v + ' questions correctly', streak: v + ' correct answers in a row', cues: 'Answer ' + v + ' video questions correctly', sims: 'Finish ' + v + ' simulations', level: 'Reach level ' + v, var: (r.name || 'Variable') + ' ' + (r.op || '>=') + ' ' + v }[r.type]) || ''; }
  function ruleMet(r) {
    r = r || {}; const g = gs(), v = X.st.vars, n = +r.value || 0;
    switch (r.type) {
      case 'points': return (+v.Points || 0) >= n; case 'slides': return g.sl >= n; case 'quiz': return g.q >= n; case 'streak': return g.best >= n; case 'cues': return g.c >= n; case 'sims': return g.s >= n;
      case 'level': return (+v.Level || 1) >= n;
      case 'var': { const a = isNaN(Number(v[r.name])) ? v[r.name] : Number(v[r.name]), b = isNaN(Number(r.value)) ? r.value : Number(r.value), op = r.op || '>='; return op === '>=' ? a >= b : op === '<=' ? a <= b : op === '>' ? a > b : op === '<' ? a < b : op === '!=' ? a != b : a == b; }
    } return false;
  }
  function confetti(force) {
    if (!force && G() && G().confetti === false) return; if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const host = document.getElementById('stage') || document.body, box = X.el('div', 'gm-conf'); box.setAttribute('aria-hidden', 'true'); const cols = ['#E8A44D', '#1CADCC', '#7BC8A4', '#F2D49B', '#E0546F'];
    for (let k = 0; k < 28; k++) { const p = X.el('i'); p.style.left = Math.round(Math.random() * 100) + '%'; p.style.background = cols[k % cols.length]; p.style.animationDelay = (Math.random() * .4) + 's'; p.style.setProperty('--dx', Math.round(Math.random() * 120 - 60) + 'px'); box.appendChild(p); }
    host.appendChild(box); setTimeout(() => box.remove(), 2200);
  }
  function checkBadges() {
    const g = G(); if (!g) return; const s = gs();
    (g.badges || []).forEach(b => { if (!s.b.includes(b.id) && ruleMet(b.rule)) { s.b.push(b.id); syncVars(); toastBadge(b); const pb = +b.points || 0; if (pb) { X.st.vars.Points = (+X.st.vars.Points || 0) + pb; syncVars(); } } });
    levelCheck();
  }
  let lastLv = null;
  function levelCheck() { const g = G(); if (!g) return; const lv = levelOf(+X.st.vars.Points || 0); if (lastLv !== null && lv.i > lastLv) { toastBox('⬆ Level ' + (lv.i + 1) + ': ' + lv.name, 'gm-lvup'); confetti(); } lastLv = lv.i; }
  function toastBox(msg, cls) { const host = document.getElementById('stage') || document.body, t = X.el('div', 'gm-toast ' + (cls || ''), msg); t.setAttribute('role', 'status'); host.appendChild(t); setTimeout(() => t.remove(), 3200); }
  function toastBadge(b) { sfx('badge'); buzz([20, 30, 40]); toastBox((b.icon || '🏅') + ' Badge earned: ' + (b.name || 'Badge'), 'gm-bdg'); confetti(); }
  function award(n, why) {
    const g = G(); if (!g) return 0; n = Math.round((+n || 0) * 100) / 100; if (n) { X.st.vars.Points = Math.round(((+X.st.vars.Points || 0) + n) * 100) / 100; if (g.toasts !== false && n > 0) toastBox('+' + n + ' pts' + (why ? ' · ' + why : ''), 'gm-pt'); }
    syncVars(); checkBadges(); hudUpdate(); X.refresh(); X.save(); return n;
  }
  function onQuiz(ok, score, points, survey) {
    const g = G(); if (!g || survey) return; const s = gs(); let n = 0;
    if (ok) { s.q++; s.streak++; s.best = Math.max(s.best, s.streak); n = Math.round((score || points || 1) * (g.perQuizPoint != null ? +g.perQuizPoint : 10)); if (g.streakBonus && s.streak > 1) n += (+g.streakBonus) * (s.streak - 1); } else s.streak = 0;
    award(n, ok ? 'correct' : '');
  }
  function onSlide() { milestone(); const g = G(); if (!g) return; const s = gs(); s.sl++; if (+g.perSlide) award(+g.perSlide); else { syncVars(); checkBadges(); hudUpdate(); } }
  function initGame() {
    const g = G(); if (!g) { hudBuild(); return; } const v = X.st.vars; if (v.Points == null || v.Points === '') v.Points = 0; gs(); syncVars(); lastLv = levelOf(+v.Points).i; hudBuild();
  }

  // ---------- shared helpers ----------
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };
  const kind = q => ({ single: 'choice', multi: 'choice', truefalse: 'choice' }[q.type] || q.type);
  const numVars = () => { const o = {}; Object.keys(X.st.vars).forEach(k => { o[k] = X.st.vars[k]; }); return o; };
  function act(a, p) { // run a trigger-style action through the runtime
    if (!a) return; X.fire([{ id: 'i', on: 'x', action: a, p: p || {}, cond: null }], 'x');
  }

  // ---------- interactive video ----------
  function video(o, d, m) {
    const cues = ((o.video || {}).cues || []).slice().sort((a, b) => a.t - b.t); if (!cues.length) return;
    m._ivd = d; const key = o.id;
    if (!m._iv) {
      m._iv = true; m._ivDone = {}; m._ivActive = null;
      const check = () => {
        if (m._ivActive) return;
        const t = m.currentTime; const pending = cues.find((c, i) => !m._ivDone[i] && t >= c.t && (t - c.t < 1.2 || c.required !== false));
        if (pending) { const idx = cues.indexOf(pending); if (m.seeking || t - pending.t > 1.2) { m.currentTime = pending.t; } open(idx); }
      };
      m.addEventListener('timeupdate', check); m.addEventListener('seeked', check); m.addEventListener('seeking', () => { if (m._ivActive) return; });
      m.addEventListener('ended', () => { cues.forEach((c, i) => { if (!m._ivDone[i] && c.t >= (m.duration || 0) - .6) { open(i); } }); });
      m._ivReplay = () => { m._ivDone = {}; };
    }
    const g = (m._ivd = d);
    // cue markers along the top edge
    const mk = X.el('div', 'iv-marks'); mk.setAttribute('aria-hidden', 'true'); g.appendChild(mk);
    const paint = () => { mk.innerHTML = ''; const dur = m.duration; if (!dur || !isFinite(dur)) return; cues.forEach((c, i) => { const b = X.el('i', m._ivDone[i] ? 'done' : ''); b.style.left = (c.t / dur * 100) + '%'; b.title = (c.type === 'question' ? 'Question' : 'Note') + ' at ' + Math.round(c.t) + 's'; mk.appendChild(b); }); };
    if (m.readyState >= 1) paint(); else m.addEventListener('loadedmetadata', paint, { once: true });
    if (m._ivActive != null && m._ivActiveCue != null) build(m._ivActiveCue, m._ivActive);
    function open(idx) { m._ivActive = idx; m._ivActiveCue = idx; try { m.pause(); } catch (e) {} build(idx, idx); }
    function close(idx, skipMark) { if (!skipMark) m._ivDone[idx] = true; m._ivActive = null; m._ivActiveCue = null; const ov = (m._ivd || d).querySelector('.iv-ov'); if (ov) ov.remove(); paint(); const ev = m._ivEvt; m._ivEvt = null; if (ev) X.fire(o.triggers, ev); if (cues[idx] && cues[idx].resume !== false) { const p = m.play(); if (p && p.catch) p.catch(() => {}); } }
    function build(idx) {
      const cue = cues[idx], host = m._ivd; if (!host || !cue) return; const old = host.querySelector('.iv-ov'); if (old) old.remove();
      const el = X.el, ov = el('div', 'iv-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); const card = el('div', 'iv-card'); ov.appendChild(card);
      const first = !gs().cd.includes(key + ':' + idx);
      if (cue.type === 'text' || cue.type === 'link' || cue.type === 'jump') {
        if (cue.title) card.appendChild(el('h3', null, cue.title)); card.appendChild(el('p', null, X.tpl(cue.text || '')));
        if (cue.type === 'link' && cue.url && /^https?:/i.test(cue.url)) { const a = el('a', 'iv-btn alt', cue.label || 'Open link'); a.href = cue.url; a.target = '_blank'; a.rel = 'noopener'; card.appendChild(a); }
        const b = el('button', 'iv-btn', cue.type === 'jump' ? 'Skip ahead' : 'Continue'); b.onclick = () => { if (cue.type === 'jump' && cue.to != null) { close(idx); m.currentTime = num(cue.to); } else close(idx); if (first) { gs().cd.push(key + ':' + idx); if (+cue.points) award(+cue.points); } }; card.appendChild(b);
        host.appendChild(ov); setTimeout(() => b.focus(), 30); return;
      }
      const q = cue.quiz; if (!q) { close(idx); return; }
      card.appendChild(el('h3', null, q.type === 'blanks' ? (q.title || 'Fill in the blanks') : q.question));
      const box = el('div'); card.appendChild(box); const rec = { tries: 0, score: 0, done: false }; const b = X.BUILD[kind(q)](q, box, rec, q.type === 'multi');
      const fb = el('div', 'fb'); fb.hidden = true; const sub = el('button', 'iv-btn', 'Submit'); sub.disabled = !b.ready(); b.onchange = () => { sub.disabled = !b.ready(); };
      let hintShown = false; card.append(fb, sub);
      if (q.hint) { const hb = el('button', 'iv-btn alt', 'Hint'); hb.onclick = () => { if (hintShown) return; hintShown = true; fb.hidden = false; fb.className = 'fb'; fb.textContent = q.hint; }; card.appendChild(hb); }
      const tries = Math.max(1, +cue.attempts || +q.attempts || 1); const mode = cue.onWrong || 'retry';
      sub.onclick = () => {
        if (rec.done) { close(idx); return; }
        const ok = b.correct(); rec.tries++;
        if (!ok && rec.tries < tries && mode !== 'continue') { fb.hidden = false; fb.className = 'fb bad'; fb.textContent = (q.feedbackNo || 'Not quite.') + ' Try again.'; return; }
        rec.done = true; b.reveal(q.showCorrect); fb.hidden = false; fb.className = 'fb ' + (ok ? 'ok' : 'bad'); fb.textContent = ok ? (q.feedbackOk || 'Correct.') : (q.feedbackNo || 'Not quite.');
        if (q.explain) { const ex = el('div', 'explain', q.explain); card.insertBefore(ex, sub); }
        if (first) { gs().cd.push(key + ':' + idx); if (ok) { gs().c++; const pts = +cue.points || 0; award(pts || (G() && G().perCue != null ? +G().perCue : 5), 'video'); } else award(0); }
        if (!ok && mode === 'rewind') { sub.textContent = 'Rewind and try again'; sub.onclick = () => { m._ivDone[idx] = false; close(idx, true); m.currentTime = Math.max(0, num(cue.rewindTo != null ? cue.rewindTo : cue.t - 10)); }; }
        else sub.textContent = 'Continue'; sub.disabled = false; sub.focus();
        m._ivEvt = ok ? 'cueCorrect' : 'cueWrong';
      };
      host.appendChild(ov); setTimeout(() => { const f = box.querySelector('input,select,textarea,button') || sub; if (f && f.focus) f.focus(); }, 30);
    }
  }

  // ---------- simulation ----------
  function sim(o, d) {
    const el = X.el, cfg = o.sim || {}; d.innerHTML = ''; d.style.alignItems = 'stretch'; d.style.overflow = 'auto';
    const root = el('div', 'sim'); d.appendChild(root);
    if (cfg.mode === 'model') return (cfg.model && cfg.model.v2) ? simCustom(o, cfg, root) : simModel(o, cfg, root);
    if (cfg.mode === 'trading') return simTrading(o, cfg, root);
    return simScenario(o, cfg, root);
  }
  function applyEffects(list) {
    (list || []).forEach(e => { if (!e || !e.name) return; const v = X.st.vars; const cur = v[e.name]; const val = isNaN(Number(e.value)) ? X.tpl(String(e.value)) : Number(e.value);
      if (e.op === 'add') v[e.name] = (+cur || 0) + (+val || 0); else if (e.op === 'toggle') v[e.name] = !cur; else v[e.name] = typeof cur === 'number' || typeof val === 'number' ? Number(val) : val; });
  }
  function simScenario(o, cfg, root) {
    const el = X.el, nodes = cfg.nodes || [], key = 'sim:' + o.id; const S = (X.st.sim = X.st.sim || {}); const run = S[o.id] = S[o.id] || { at: cfg.start || (nodes[0] && nodes[0].id), path: [], done: false };
    const find = id => nodes.find(n => n.id === id);
    function draw() {
      root.innerHTML = ''; const n = find(run.at); if (!n) { root.appendChild(el('p', null, 'Add at least one scene in the Format pane.')); return; }
      const head = el('div', 'sim-top'); head.append(el('span', null, cfg.title || 'Scenario'), el('span', 'sim-step', 'Step ' + (run.path.length + 1))); root.appendChild(head);
      if (cfg.stats && cfg.stats.length) { const bar = el('div', 'sim-stats'); cfg.stats.forEach(s => { const v = X.st.vars[s.name]; const c = el('div', 'sim-stat'); c.append(el('small', null, s.label || s.name), el('b', null, (v == null ? 0 : v) + (s.unit || ''))); bar.appendChild(c); }); root.appendChild(bar); }
      const card = el('div', 'sim-card'); if (n.title) card.appendChild(el('h3', null, X.tpl(n.title))); card.appendChild(el('p', null, X.tpl(n.text || ''))); root.appendChild(card);
      if (n.end) {
        const res = n.end === true ? 'neutral' : n.end; const b = el('div', 'sim-end ' + res, n.result || (res === 'win' ? 'Success' : res === 'lose' ? 'Not this time' : 'Scenario complete')); root.appendChild(b);
        if (n.feedback) root.appendChild(el('p', 'sim-fb', X.tpl(n.feedback)));
        if (cfg.showPath !== false) { const ol = el('ol', 'sim-path'); run.path.forEach(p => ol.appendChild(el('li', null, p.scene + ' → ' + p.choice))); root.appendChild(ol); }
        const r = el('button', 'iv-btn alt', 'Try again'); r.onclick = () => { run.at = cfg.start || nodes[0].id; run.path = []; run.done = false; (cfg.resetVars || []).forEach(e => applyEffects([e])); draw(); X.refresh(); }; root.appendChild(r);
        if (!run.done) { run.done = true; X.st.vars.SimResult = res; const gg = gs(); if (!gg.cd.includes(key)) { gg.cd.push(key); gg.s++; award(res === 'lose' ? 0 : (+cfg.points || 0), res === 'win' ? 'scenario' : ''); } X.fire(o.triggers, 'simEnds'); }
        return;
      }
      const list = el('div', 'sim-choices'); (n.choices || []).forEach(c => {
        if (c.cond && !(evalExpr(c.cond, numVars()) > 0)) return; const b = el('button', 'sim-choice', X.tpl(c.text || 'Choice')); b.onclick = () => {
          run.path.push({ scene: n.title || n.id, choice: c.text }); applyEffects(c.set); if (+c.points) award(+c.points); run.at = c.to || run.at; X.refresh(); draw(); };
        list.appendChild(b); }); root.appendChild(list);
    }
    draw();
  }
  function simModel(o, cfg, root) {
    const el = X.el, m = cfg.model || {}, ins = m.inputs || [], outs = m.outputs || []; const S = (X.st.sim = X.st.sim || {}); const vals = S[o.id] = S[o.id] || {}; ins.forEach(i => { if (vals[i.key] == null) vals[i.key] = i.default != null ? +i.default : +i.min || 0; });
    if (cfg.title) root.appendChild(el('div', 'sim-top', cfg.title)); const grid = el('div', 'sim-model'); root.appendChild(grid); const inBox = el('div', 'sim-ins'), outBox = el('div', 'sim-outs'); grid.append(inBox, outBox);
    const outEls = {};
    function compute() {
      const scope = Object.assign(numVars(), vals), res = {};
      outs.forEach(ot => { const v = evalExpr(ot.expr, scope); res[ot.key] = v; if (!isNaN(v)) scope[ot.key] = v; });
      outs.forEach(ot => { const v = res[ot.key], e = outEls[ot.key]; if (!e) return; const dec = ot.decimals != null ? +ot.decimals : 2; const txt = isNaN(v) ? '—' : (Math.round(v * Math.pow(10, dec)) / Math.pow(10, dec)).toLocaleString(); e.val.textContent = (ot.prefix || '') + txt + (ot.unit || '');
        let cls = ''; if (!isNaN(v) && ot.good) { const lo = ot.good.min != null && ot.good.min !== '' ? +ot.good.min : -Infinity, hi = ot.good.max != null && ot.good.max !== '' ? +ot.good.max : Infinity; cls = v >= lo && v <= hi ? 'good' : 'bad'; } e.box.className = 'sim-out ' + cls;
        if (ot.max && e.bar) e.bar.style.width = clamp(v / +ot.max * 100, 0, 100) + '%'; if (ot.var && !isNaN(v)) X.st.vars[ot.var] = v; });
      X.refresh();
      return res;
    }
    ins.forEach(i => { const f = el('label', 'sim-in'); const row = el('div', 'sim-inrow'); const val = el('output', null, vals[i.key] + (i.unit || '')); row.append(el('span', null, i.label || i.key), val); const r = el('input'); r.type = 'range'; r.min = i.min != null ? i.min : 0; r.max = i.max != null ? i.max : 100; r.step = i.step || 1; r.value = vals[i.key]; r.setAttribute('aria-label', i.label || i.key);
      r.oninput = () => { vals[i.key] = +r.value; val.textContent = r.value + (i.unit || ''); if (i.var) X.st.vars[i.var] = +r.value; compute(); }; f.append(row, r); inBox.appendChild(f); if (i.var) X.st.vars[i.var] = vals[i.key]; });
    outs.forEach(ot => { const b = el('div', 'sim-out'); b.append(el('small', null, ot.label || ot.key)); const v = el('b', null, '—'); b.appendChild(v); let bar = null; if (ot.max) { const t = el('div', 'sim-meter'); bar = el('div'); t.appendChild(bar); b.appendChild(t); } outBox.appendChild(b); outEls[ot.key] = { box: b, val: v, bar }; });
    if (m.note) root.appendChild(el('p', 'sim-note', X.tpl(m.note)));
    if (cfg.goal) { const gb = el('button', 'iv-btn', cfg.goalLabel || 'Check my result'); const msg = el('div', 'sim-fb'); if (vals._msg) { msg.textContent = vals._msg; msg.className = 'sim-fb ' + vals._cls; } gb.onclick = () => { const ok = evalExpr(cfg.goal, Object.assign(numVars(), vals, compute())) > 0; msg.textContent = vals._msg = ok ? (cfg.goalOk || 'Goal reached.') : (cfg.goalNo || 'Not yet. Adjust the inputs and try again.'); msg.className = 'sim-fb ' + (vals._cls = ok ? 'ok' : 'bad'); X.st.vars.SimResult = ok ? 'win' : 'lose';
      if (ok) { const gg = gs(), k = 'sim:' + o.id; if (!gg.cd.includes(k)) { gg.cd.push(k); gg.s++; award(+cfg.points || 0, 'simulation'); } X.fire(o.triggers, 'simEnds'); } }; root.append(gb, msg); }
    compute();
  }


  // ---------- custom simulation: facts, inputs, state over periods, formulas, chart, rules, predict-first ----------
  function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function parseChoices(t) { return String(t || '').split(/[;\n]/).map(x => x.trim()).filter(Boolean).map(x => { const k = x.split('='); const label = k[0].trim(); const v = k.length > 1 ? +k[1] : NaN; return { label, value: isNaN(v) ? 0 : v }; }); }
  function simCustom(o, cfg, root) {
    const el = X.el, m = cfg.model || {}, ins = m.inputs || [], outs = m.outputs || [], sts = m.state || [], giv = m.givens || [], rules = m.rules || [], periods = Math.max(0, +m.periods || 0);
    const S = (X.st.sim = X.st.sim || {}); let R = S[o.id]; const lid = (window.IA_learnerSeed ? window.IA_learnerSeed() : 'anon');
    if (!R) { const r = mulberry(hashStr((m.seed === 'none' ? 'fixed' : lid) + '|' + o.id)); const g = {}; giv.forEach(x => { const lo = +x.min || 0, hi = x.max != null && x.max !== '' ? +x.max : lo + 100, d = x.decimals != null ? +x.decimals : 0, k = Math.pow(10, d); g[x.key] = Math.round((lo + r() * (hi - lo)) * k) / k; });
      R = S[o.id] = { givens: g, vals: {}, st: {}, period: 0, hist: [], pred: null, done: false, attempts: 0, log: [] }; ins.forEach(i => { R.vals[i.key] = i.default != null && i.default !== '' ? +i.default : +i.min || 0; }); }
    const fmt = (v, d) => (v == null || isNaN(v)) ? '—' : (Math.round(v * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d)).toLocaleString();
    const scopeNow = () => Object.assign(numVars(), R.givens, R.vals, R.st, { period: R.period, periods });
    const initState = () => { R.st = {}; sts.forEach(x => { R.st[x.key] = evalExpr(x.init, Object.assign(scopeNow(), R.st)); }); };
    if (!Object.keys(R.st).length && sts.length) initState();
    const results = () => { const sc = scopeNow(), res = {}; outs.forEach(ot => { const v = evalExpr(ot.expr, sc); res[ot.key] = v; if (!isNaN(v)) sc[ot.key] = v; }); return res; };
    root.innerHTML = ''; root.classList.add('sim-custom'); if (cfg.title) root.appendChild(el('div', 'sim-top', cfg.title)); if (m.brief) root.appendChild(el('div', 'sim-brief', X.tpl(m.brief)));
    if (giv.length) { const gb = el('div', 'sim-givens'); gb.appendChild(el('b', null, m.givensTitle || 'Your scenario')); giv.forEach(x => { const c = el('div', 'sim-g'); c.append(el('small', null, x.label || x.key), el('b', null, (x.prefix || '') + fmt(R.givens[x.key], x.decimals) + (x.unit || ''))); gb.appendChild(c); X.st.vars[x.key] = R.givens[x.key]; }); root.appendChild(gb); }
    const grid = el('div', 'sim-model'); root.appendChild(grid); const inBox = el('div', 'sim-ins'), outBox = el('div', 'sim-outs'); grid.append(inBox, outBox);
    const locked = () => !!(m.predict && m.predict.output && R.pred == null); const inEls = [];
    if (m.predict && m.predict.output) { const pw = el('div', 'sim-predict'); pw.appendChild(el('label', null, m.predict.prompt || 'Before you change anything, predict the result.')); const pi = el('input'); pi.type = 'number'; pi.setAttribute('aria-label', 'Your prediction'); pi.value = R.pred != null ? R.pred : ''; pi.disabled = R.pred != null; const pb = el('button', 'iv-btn', 'Lock in my prediction'); pb.type = 'button'; pb.disabled = R.pred != null; pb.onclick = () => { if (pi.value === '') return; R.pred = +pi.value; pi.disabled = pb.disabled = true; inEls.forEach(e => e.disabled = false); if (root._upd) root._upd(); compute(); }; pw.append(pi, pb); root.insertBefore(pw, grid); }
    const outEls = {}, hint = el('div', 'sim-rules'); hint.setAttribute('aria-live', 'polite');
    function chartDraw() { const ch = m.chart; if (!ch || !ch.series || !ch.series.length) return; const cv = root._cv; if (!cv) return; const w = cv.clientWidth || 520, hh = cv.clientHeight || 200, dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, hh);
      let X0 = [], series = ch.series.map(k => ({ k, pts: [] })); if (periods > 0) { R.hist.forEach(hr => { X0.push(hr.period); series.forEach(s => s.pts.push(hr.v[s.k])); }); } else { const sw = ins.find(i => i.key === ch.sweep) || ins[0]; if (!sw) return; const keep = R.vals[sw.key], lo = +sw.min || 0, hi = sw.max != null ? +sw.max : 100; for (let n = 0; n <= 30; n++) { R.vals[sw.key] = lo + (hi - lo) * n / 30; const rs = results(); X0.push(R.vals[sw.key]); series.forEach(s => s.pts.push(rs[s.k] != null ? rs[s.k] : R.st[s.k])); } R.vals[sw.key] = keep; }
      let lo = Infinity, hi = -Infinity; series.forEach(s => s.pts.forEach(v => { if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } })); if (!isFinite(lo)) return; if (hi === lo) { hi += 1; lo -= 1; } const x0 = Math.min(...X0), x1 = Math.max(...X0) || 1, PL = 46, PB = 20; const Xp = x => PL + (x - x0) / ((x1 - x0) || 1) * (w - PL - 10), Yp = y => 8 + (hi - y) / (hi - lo) * (hh - PB - 12);
      g.font = '11px system-ui,sans-serif'; g.strokeStyle = '#e4e7ec'; g.fillStyle = '#667085'; for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; g.beginPath(); g.moveTo(PL, Yp(v)); g.lineTo(w - 6, Yp(v)); g.stroke(); g.fillText(fmt(v, 1), 2, Yp(v) + 4); }
      const cols = ['#2563eb', '#E8A44D', '#12a150', '#d92d20', '#7c3aed']; series.forEach((s, si) => { g.strokeStyle = cols[si % 5]; g.lineWidth = 2; g.beginPath(); s.pts.forEach((v, i) => { const x = Xp(X0[i]), y = Yp(v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.fillStyle = cols[si % 5]; g.fillText(s.k, PL + 6 + si * 80, hh - 4); }); }
    function compute() { const res = results(); outs.forEach(ot => { const v = res[ot.key], e = outEls[ot.key]; if (!e) return; const dec = ot.decimals != null ? +ot.decimals : 2; e.val.textContent = (ot.prefix || '') + fmt(v, dec) + (ot.unit || ''); let cls = ''; if (!isNaN(v) && ot.good) { const lo = ot.good.min != null && ot.good.min !== '' ? +ot.good.min : -Infinity, hi = ot.good.max != null && ot.good.max !== '' ? +ot.good.max : Infinity; cls = v >= lo && v <= hi ? 'good' : 'bad'; } e.box.className = 'sim-out ' + cls; if (ot.var && !isNaN(v)) X.st.vars[ot.var] = v; });
      sts.forEach(x => { X.st.vars[x.key] = R.st[x.key]; }); X.st.vars.SimPeriod = R.period; hint.innerHTML = ''; const sc = Object.assign(scopeNow(), res); rules.forEach(r => { if (r.when && evalExpr(r.when, sc) > 0) hint.appendChild(el('div', 'sim-rule ' + (r.tone || 'info'), X.tpl(r.say || ''))); }); chartDraw(); X.refresh(); return res; }
    ins.forEach(i => { const f = el('label', 'sim-in'); const row = el('div', 'sim-inrow'); const type = i.type || 'slider'; const val = el('output', null, ''); row.append(el('span', null, i.label || i.key), val); f.appendChild(row); let c;
      const show = () => { val.textContent = type === 'choice' ? (parseChoices(i.options).find(x => x.value === R.vals[i.key]) || {}).label || '' : type === 'toggle' ? (R.vals[i.key] ? 'On' : 'Off') : fmt(R.vals[i.key], 4) + (i.unit || ''); };
      if (type === 'choice') { c = el('select'); parseChoices(i.options).forEach(x => c.appendChild(new Option(x.label, x.value))); c.value = R.vals[i.key]; c.onchange = () => { R.vals[i.key] = +c.value; show(); compute(); }; }
      else if (type === 'toggle') { c = el('input'); c.type = 'checkbox'; c.checked = !!R.vals[i.key]; c.onchange = () => { R.vals[i.key] = c.checked ? 1 : 0; show(); compute(); }; }
      else { c = el('input'); c.type = type === 'number' ? 'number' : 'range'; c.min = i.min != null ? i.min : 0; c.max = i.max != null ? i.max : 100; c.step = i.step || 1; c.value = R.vals[i.key]; c.oninput = () => { R.vals[i.key] = +c.value; show(); if (i.var) X.st.vars[i.var] = +c.value; compute(); }; }
      c.setAttribute('aria-label', i.label || i.key); c.disabled = locked(); inEls.push(c); show(); f.appendChild(c); inBox.appendChild(f); if (i.var) X.st.vars[i.var] = R.vals[i.key]; });
    outs.forEach(ot => { const b = el('div', 'sim-out'); b.append(el('small', null, ot.label || ot.key)); const v = el('b', null, '—'); b.appendChild(v); outBox.appendChild(b); outEls[ot.key] = { box: b, val: v }; });
    if (m.chart && m.chart.series && m.chart.series.length) { const cv = el('canvas', 'sim-chart'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', m.chart.title || 'Chart of results'); cv.style.cssText = 'width:100%;height:200px;display:block;margin:8px 0'; root.appendChild(cv); root._cv = cv; }
    root.appendChild(hint);
    if (periods > 0) { const pr = el('div', 'sim-periodbar'); const lab = el('b', null, ''); const nx = el('button', 'iv-btn', m.periodButton || 'Next ' + (m.periodName || 'period').toLowerCase()); nx.type = 'button'; const rs = el('button', 'iv-btn alt', 'Start again'); rs.type = 'button';
      const upd = () => { lab.textContent = (m.periodName || 'Period') + ' ' + R.period + ' of ' + periods; nx.disabled = R.period >= periods || locked(); };
      const record = () => { const v = Object.assign({}, R.st, results()); R.hist.push({ period: R.period, v }); };
      nx.onclick = () => { const sc = scopeNow(), nxt = {}; sts.forEach(x => { nxt[x.key] = evalExpr(x.next, sc); }); sts.forEach(x => { R.st[x.key] = nxt[x.key]; }); R.period++; record(); R.log.push({ period: R.period, inputs: Object.assign({}, R.vals) }); upd(); compute(); if (R.period >= periods) finish(); };
      rs.onclick = () => { R.period = 0; R.hist = []; initState(); R.attempts++; R.done = false; upd(); record(); compute(); fb.textContent = ''; }; if (!R.hist.length) record(); pr.append(lab, nx, rs); root.appendChild(pr); root._upd = upd; upd(); }
    const fb = el('div', 'sim-fb'); fb.setAttribute('aria-live', 'polite');
    function finish() { R.done = true; const res = compute(); if (m.predict && m.predict.output && R.pred != null) { const act = res[m.predict.output]; const err = act ? Math.abs(R.pred - act) / Math.abs(act) * 100 : 0; X.st.vars.SimPredictionError = Math.round(err); fb.textContent = 'You predicted ' + fmt(R.pred) + '. The result was ' + fmt(act) + ' (' + Math.round(err) + '% off). What did you miss?'; fb.className = 'sim-fb'; } }
    if (cfg.goal || m.reflect) { const gb = el('button', 'iv-btn', cfg.goalLabel || 'Check my result'); gb.type = 'button'; const rw = el('textarea'); if (m.reflect) { rw.rows = 3; rw.placeholder = m.reflect; rw.setAttribute('aria-label', 'Explain your reasoning'); root.appendChild(rw); }
      gb.onclick = () => { if (locked()) return X.toast('Lock in your prediction first'); const words = (rw.value.trim().match(/\S+/g) || []).length; if (m.reflect && words < (+m.reflectWords || 15)) return X.toast('Explain your reasoning in at least ' + (+m.reflectWords || 15) + ' words'); const res = compute(); const ok = cfg.goal ? evalExpr(cfg.goal, Object.assign(scopeNow(), res)) > 0 : true; R.attempts++; fb.textContent = ok ? (cfg.goalOk || 'Goal reached.') : (cfg.goalNo || 'Not yet. Adjust the inputs and try again.'); fb.className = 'sim-fb ' + (ok ? 'ok' : 'bad'); X.st.vars.SimResult = ok ? 'win' : 'lose'; X.st.vars.SimAttempts = R.attempts; if (m.reflect) X.st.vars.SimReasoning = rw.value.slice(0, 1000);
        if (ok) { const gg = gs(), k = 'sim:' + o.id; if (!gg.cd.includes(k)) { gg.cd.push(k); gg.s++; award(+cfg.points || 0, 'simulation'); } X.fire(o.triggers, 'simEnds'); } X.refresh(); }; root.append(gb); }
    root.appendChild(fb); if (m.note) root.appendChild(el('p', 'sim-note', X.tpl(m.note)));
    root._sim = { R, compute, next: () => { const b = root.querySelector('.sim-periodbar .iv-btn'); b && b.click(); }, hist: () => R.hist };
    compute(); setTimeout(chartDraw, 60); if (window.ResizeObserver && root._cv) new ResizeObserver(() => { if (root.isConnected) chartDraw(); }).observe(root._cv);
  }

  // ---------- trading simulation (synthetic or supplied price history; not live market data) ----------
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  function parseBars(text) {
    const rows = []; String(text || '').split(/\r?\n/).forEach(line => { const t = line.trim().split(/[,;\t ]+/); if (!t.length) return; let nums = t.map(Number); if (isNaN(nums[0]) && t.length > 1) nums = nums.slice(1); nums = nums.filter(n => isFinite(n)); if (nums.length) rows.push(nums); });
    let prev = null; const out = rows.map(n => { if (n.length >= 4) { const b = { o: n[0], h: Math.max(n[0], n[1], n[2], n[3]), l: Math.min(n[0], n[1], n[2], n[3]), c: n[3] }; prev = b.c; return b; } const c = n[n.length - 1], o = prev == null ? c : prev; prev = c; return { o, h: Math.max(o, c), l: Math.min(o, c), c }; });
    return out;
  }
  function genBars(T) {
    const given = parseBars(T.data); if (given.length >= 20) return given;
    const pip = +T.pip || 0.0001, n = Math.max(60, Math.min(2000, +T.bars || 240)), vol = (T.volatility != null ? +T.volatility : 8) * pip, drift = (+T.drift || 0) * pip, r = mulberry(+T.seed || (Date.now() & 0xffffff)); const ev = {}; (T.events || []).forEach(e => { ev[Math.round(+e.bar)] = e; });
    let price = +T.start || 1.085; const bars = [];
    for (let i = 0; i < n; i++) { const o = price, shock = ev[i] ? (+ev[i].pips || 0) * pip : 0; const c = o + drift + gauss(r) * vol + shock; const h = Math.max(o, c) + Math.abs(gauss(r)) * vol * .45, l = Math.min(o, c) - Math.abs(gauss(r)) * vol * .45; const b = { o, h, l, c }; if (ev[i] && ev[i].label) b.note = ev[i].label; bars.push(b); price = c; }
    return bars;
  }
  function simTrading(o, cfg, root) {
    const el = X.el, S = (X.st.sim = X.st.sim || {}); const prevOpt = (S[o.id] && S[o.id].opt) || {}; const T = Object.assign({}, cfg.trading || {}, prevOpt); const lev = Math.max(1, +T.leverage || 30), mcPct = T.marginCall != null ? +T.marginCall : 50;
    const INS = ((T.instruments && T.instruments.length) ? T.instruments : [{}]).map((x, n) => { const kind = x.kind || 'fx'; const d = Object.assign({ symbol: T.pair || 'EUR/USD', kind, start: +T.start || 1.085, pip: +T.pip || 0.0001, decimals: T.decimals != null ? +T.decimals : 5, lot: +T.lot || 100000, spread: T.spread != null ? +T.spread : 1.2, volatility: T.volatility != null ? +T.volatility : 8, drift: +T.drift || 0 }, x); d.symbol = d.symbol || ('ASSET' + (n + 1)); return d; });
    const Iof = sym => INS.find(x => x.symbol === sym) || INS[0]; let AI = INS[0]; let pip = +AI.pip, dec = +AI.decimals, lot = +AI.lot, spr = (+AI.spread) * pip; const setI = sym => { AI = Iof(sym); pip = +AI.pip; dec = +AI.decimals; lot = +AI.lot; spr = (+AI.spread) * pip; };
    let run = S[o.id]; const fresh = () => { const all = {}; INS.forEach((I, n) => { const ev2 = (I.events || (n === 0 ? T.events : [])) || []; all[I.symbol] = genBars(Object.assign({}, T, I, { events: (T.events || []).filter(e => e.sym === I.symbol || (!e.sym && n === 0)).concat(I.events || []), seed: (+T.seed ? +T.seed + n * 101 : 0), data: I.data != null ? I.data : (n === 0 ? T.data : '') })); }); const nmin = Math.min(...INS.map(I => all[I.symbol].length)); INS.forEach(I => { all[I.symbol] = all[I.symbol].slice(0, nmin); }); const bars = all[INS[0].symbol], warm = Math.min(Math.max(20, +T.warmup || 40), bars.length - 5); return { all, sym: INS[0].symbol, bars, i: warm - 1, warm, balance: +T.balance || 10000, start: +T.balance || 10000, pos: [], hist: [], peak: +T.balance || 10000, dd: 0, running: false, speed: 2, ended: null, id: 1, sma: true, lots: +T.defaultLots || 0.1, sl: +T.defaultSL || 0, tp: +T.defaultTP || 0, log: [], opt: prevOpt, tasksDone: {}, why: [] }; };
    if (!run || run.mode !== 'trading') { run = S[o.id] = fresh(); run.mode = 'trading'; } setI(run.sym);
    const fx = (v, d) => (v == null || isNaN(v)) ? '—' : Number(v).toFixed(d == null ? dec : d);
    const money = v => (v < 0 ? '−' : '') + (T.currency || '$') + Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const cur = () => run.bars[run.i], bid = () => cur().c - spr / 2, ask = () => cur().c + spr / 2;
    const pc = p => run.all[p.sym || INS[0].symbol][run.i].c, pbid = p => pc(p) - (+Iof(p.sym).spread) * (+Iof(p.sym).pip) / 2, pask = p => pc(p) + (+Iof(p.sym).spread) * (+Iof(p.sym).pip) / 2, exitPx = p => p.side === 'buy' ? pbid(p) : pask(p);
    const pnl = p => p.side === 'buy' ? (pbid(p) - p.entry) * p.units : (p.entry - pask(p)) * p.units;
    const floating = () => run.pos.reduce((n, p) => n + pnl(p), 0), equity = () => run.balance + floating(), margin = () => run.pos.reduce((n, p) => n + p.units * p.entry / lev, 0);
    const closePos = (p, price, why) => { const v = (p.side === 'buy' ? price - p.entry : p.entry - price) * p.units; run.balance += v; run.pos = run.pos.filter(x => x !== p); run.hist.push({ hadSL: p.hadSL, sym: p.sym, openBar: p.bar, closeBar: run.i, side: p.side, units: p.units, entry: p.entry, exit: price, pnl: v, why: why || 'manual' }); run.log.unshift((why === 'sl' ? 'Stop-loss hit' : why === 'tp' ? 'Take-profit hit' : why === 'margin' ? 'Margin call: closed' : 'Closed') + ' ' + p.side + ' ' + (p.units / (+Iof(p.sym).lot)).toFixed(2) + (Iof(p.sym).kind === 'stock' ? ' shares of ' : ' lots of ') + (p.sym || '') + ' at ' + fx(price, +Iof(p.sym).decimals) + ' (' + money(v) + ')'); };
    const ui = {}; let draw = () => {};
    function taskScope() {
      const sc = Object.assign(numVars(), { candle: run.i - run.warm + 1, candles: run.bars.length - run.warm, profit: equity() - run.start, trades: run.hist.length + run.pos.length, closed: run.hist.length, open: run.pos.length, equity: equity(), maxDD: Math.round(run.dd * 1000) / 10, winRate: stats().win, slTrades: run.hist.concat(run.pos).filter(x => x.hadSL).length });
      INS.forEach(I => { const k = I.symbol.replace(/\W/g, '_'); const all = run.hist.concat(run.pos); const mine = all.filter(x => x.sym === I.symbol); const bars = side => { const v = mine.filter(x => x.side === side).map(x => (x.openBar != null ? x.openBar : x.bar) - run.warm + 1); return v.length ? Math.min(...v) : 9999; };
        sc[k + '_buys'] = mine.filter(x => x.side === 'buy').length; sc[k + '_sells'] = mine.filter(x => x.side === 'sell').length; sc[k + '_open'] = run.pos.filter(x => x.sym === I.symbol).length; sc[k + '_pnl'] = run.hist.filter(x => x.sym === I.symbol).reduce((n, x) => n + x.pnl, 0) + run.pos.filter(x => x.sym === I.symbol).reduce((n, x) => n + pnl(x), 0); sc[k + '_firstBuy'] = bars('buy'); sc[k + '_firstSell'] = bars('sell'); });
      return sc;
    }
    function checkTasks() {
      const ts = T.tasks || []; if (!ts.length) return; const sc = taskScope(); let n = 0;
      ts.forEach((t, i) => { let st = run.tasksDone[i]; if (st !== 'done') { const ok = t.check && evalExpr(t.check, sc) > 0; const late = +t.by > 0 && sc.candle > +t.by; st = ok && !(+t.by > 0 && sc.candle > +t.by) ? 'done' : late ? 'missed' : ''; if (st) run.tasksDone[i] = st; } if (run.tasksDone[i] === 'done') n++; });
      X.st.vars.TradeTasksDone = n; X.st.vars.TradeTasksTotal = ts.length;
    }
    function stats() { const w = run.hist.filter(h => h.pnl > 0).length; return { profit: run.balance - run.start, trades: run.hist.length, win: run.hist.length ? Math.round(w / run.hist.length * 100) : 0, dd: Math.round(run.dd * 1000) / 10, eq: equity() }; }
    function pushVars() { const s = stats(), v = X.st.vars; v.TradeProfit = Math.round((equity() - run.start) * 100) / 100; v.TradeEquity = Math.round(equity() * 100) / 100; v.TradeTrades = s.trades; v.TradeWinRate = s.win; v.TradeMaxDD = s.dd; X.refresh(); }
    function end(reason) {
      if (run.ended) return; run.running = false; clearInterval(run.timer); run.pos.slice().forEach(p => closePos(p, exitPx(p), reason === 'margin' ? 'margin' : 'end')); run.ended = reason;
      const s = stats(), goal = +T.goalProfit || 0, maxdd = T.maxDrawdown != null && T.maxDrawdown !== '' ? +T.maxDrawdown : null; checkTasks(); const tOk = !T.requireTasks || (T.tasks || []).every((t, i) => run.tasksDone[i] === 'done'); const win = reason !== 'margin' && tOk && (goal ? s.profit >= goal : s.profit > 0) && (maxdd == null || s.dd <= maxdd);
      X.st.vars.SimResult = win ? 'win' : 'lose'; checkTasks(); (T.tasks || []).forEach((t, i) => { if (!run.tasksDone[i]) run.tasksDone[i] = 'missed'; }); pushVars(); draw();
      const gg = gs(), k = 'sim:' + o.id; if (!gg.cd.includes(k)) { gg.cd.push(k); gg.s++; award(win ? (+cfg.points || 0) : 0, win ? 'trading goal' : ''); } X.fire(o.triggers, 'simEnds');
    }
    function step() {
      if (run.ended) return; if (run.i >= run.bars.length - 1) return end('data'); run.i++; const b = cur();
      run.pos.slice().forEach(p => { const b = run.all[p.sym][run.i]; const hitSL = p.sl != null && (p.side === 'buy' ? b.l <= p.sl : b.h >= p.sl), hitTP = p.tp != null && (p.side === 'buy' ? b.h >= p.tp : b.l <= p.tp); if (hitSL) closePos(p, p.sl, 'sl'); else if (hitTP) closePos(p, p.tp, 'tp'); });
      INS.forEach(I => { const nb = run.all[I.symbol][run.i]; if (nb.note) run.log.unshift('News' + (INS.length > 1 ? ' (' + I.symbol + ')' : '') + ': ' + nb.note); }); checkTasks(); const eq = equity(); run.peak = Math.max(run.peak, eq); run.dd = Math.max(run.dd, run.peak ? (run.peak - eq) / run.peak : 0);
      const m = margin(); if (m > 0 && eq / m * 100 < mcPct) return end('margin'); if (run.i >= run.bars.length - 1) return end('data'); pushVars(); draw();
    }
    function trade(side) {
      if (run.ended) return; const units = Math.round(run.lots * lot); if (units <= 0) return X.toast('Enter a size'); if (T.justify && (String(run.reason || '').trim().split(/\s+/).filter(Boolean).length < (+T.justifyWords || 6))) return X.toast('In your own words, say why you are making this trade (at least ' + (+T.justifyWords || 6) + ' words)'); if (T.maxLots && run.lots > +T.maxLots) return X.toast('Maximum size is ' + T.maxLots + ' lots');
      if (T.requireSL && !(+run.sl > 0)) return X.toast('This exercise requires a stop-loss on every trade'); const entry = side === 'buy' ? ask() : bid(); if (equity() - margin() < units * entry / lev) return X.toast('Not enough free margin');
      const p = { id: run.id++, hadSL: +run.sl > 0, sym: run.sym, bar: run.i, side, units, entry, sl: +run.sl > 0 ? (side === 'buy' ? entry - run.sl * pip : entry + run.sl * pip) : null, tp: +run.tp > 0 ? (side === 'buy' ? entry + run.tp * pip : entry - run.tp * pip) : null };
      run.pos.push(p); run.log.unshift('Opened ' + side + ' ' + run.lots + (AI.kind === 'stock' ? ' shares of ' : ' lots of ') + run.sym + ' at ' + fx(entry)); if (T.justify) run.why.push({ id: p.id, sym: run.sym, bar: run.i, side, text: run.reason }); run.reason = ''; if (ui.why) ui.why.value = ''; checkTasks(); pushVars(); draw();
    }
    const slTp = p => { const w = el('span', 'fx-sltp'); if (T.learnerEdit === false || run.ended) { w.textContent = (p.sl != null ? 'SL ' + fx(p.sl) : '') + (p.tp != null ? ' TP ' + fx(p.tp) : ''); return w; }
      [['sl', 'SL'], ['tp', 'TP']].forEach(([k, lab]) => { const i = el('input'); i.type = 'number'; i.step = fx(pip, 5) === '0.00010' ? '0.0001' : String(pip); i.className = 'fx-' + k; i.value = p[k] != null ? fx(p[k], +Iof(p.sym).decimals) : ''; i.placeholder = lab; i.setAttribute('aria-label', lab + ' price for trade ' + p.id);
        i.onchange = () => { const v = i.value === '' ? null : +i.value; if (v != null && (p.side === 'buy' ? (k === 'sl' ? v >= pbid(p) : v <= pask(p)) : (k === 'sl' ? v <= pask(p) : v >= pbid(p)))) { X.toast(lab + ' is on the wrong side of the price'); i.value = p[k] != null ? fx(p[k]) : ''; return; } p[k] = v; run.log.unshift(lab + ' changed for trade ' + p.id); draw(); }; w.append(el('small', null, lab), i); }); return w; };
    // ----- DOM -----
    root.innerHTML = ''; root.classList.add('fx'); const top = el('div', 'sim-top'); top.append(el('span', null, (cfg.title || 'Trading simulator') + ' · ' + (AI.symbol || T.pair || 'EUR/USD')), el('span', 'sim-step', 'Simulated prices')); root.appendChild(top);
    if (T.briefing) { const bf = el('div', 'sim-brief'); bf.appendChild(el('b', null, T.briefingTitle || 'Market briefing')); bf.appendChild(el('div', null, X.tpl(T.briefing))); root.appendChild(bf); }
    if (INS.length > 1) { const tb = el('div', 'fx-tabs'); tb.setAttribute('role', 'tablist'); INS.forEach(I => { const b2 = el('button', 'fx-tab' + (I.symbol === run.sym ? ' on' : ''), I.symbol + (I.name ? ' · ' + I.name : '')); b2.type = 'button'; b2.setAttribute('role', 'tab'); b2.setAttribute('aria-selected', String(I.symbol === run.sym)); b2.onclick = () => { run.sym = I.symbol; run.bars = run.all[I.symbol]; S[o.id] = run; clearInterval(run.timer); const was = run.running; simTrading(o, cfg, root); if (was && root._fx) { root._fx.run.running = false; } }; tb.appendChild(b2); }); root.appendChild(tb); }
    const taskBox = el('div', 'fx-tasks'); if ((T.tasks || []).length) { taskBox.appendChild(el('b', null, T.tasksTitle || 'Your tasks')); root.appendChild(taskBox); }
    const kp = el('div', 'fx-kpi'); ['balance', 'equity', 'pl', 'margin'].forEach(k => { const c = el('div', 'fx-k'); c.append(el('small', null, { balance: 'Balance', equity: 'Equity', pl: 'Open P&L', margin: 'Free margin' }[k]), ui[k] = el('b', null, '')); kp.appendChild(c); }); root.appendChild(kp);
    const cv = el('canvas', 'fx-cv'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Price chart for ' + (T.pair || 'EUR/USD')); root.appendChild(cv);
    const ctl = el('div', 'fx-ctl'); root.appendChild(ctl);
    const play = el('button', 'iv-btn alt', '▶ Play'); play.type = 'button'; play.onclick = () => { if (run.ended) return; run.running = !run.running; run.running ? start() : clearInterval(run.timer); draw(); };
    const stp = el('button', 'iv-btn', 'Next candle'); stp.type = 'button'; stp.onclick = () => { run.running = false; clearInterval(run.timer); step(); draw(); };
    const spd = el('select'); [['1', 'Slow'], ['2', 'Normal'], ['5', 'Fast'], ['12', 'Very fast']].forEach(x => spd.appendChild(new Option(x[1], x[0]))); spd.value = String(run.speed); spd.setAttribute('aria-label', 'Speed'); spd.onchange = () => { run.speed = +spd.value; if (run.running) start(); };
    const smaC = el('label', 'fx-chk'); const smaI = el('input'); smaI.type = 'checkbox'; smaI.checked = run.sma; smaI.onchange = () => { run.sma = smaI.checked; draw(); }; smaC.append(smaI, el('span', null, 'Average (20)')); ctl.append(play, stp, spd, smaC);
    function start() { clearInterval(run.timer); run.timer = setInterval(() => { if (!ui.root || !ui.root.isConnected) { run.running = false; clearInterval(run.timer); return; } step(); }, Math.round(1000 / run.speed)); }
    const ord = el('div', 'fx-ord'); root.appendChild(ord);
    const num = (lab, key, step2, min) => { const w = el('label', 'fx-f'); const i = el('input'); i.type = 'number'; i.step = step2; i.min = min; i.value = run[key]; i.onchange = () => { run[key] = +i.value; }; i.setAttribute('aria-label', lab); w.append(el('small', null, lab), i); return w; };
    ord.append(num('Lots', 'lots', '0.01', '0.01'), num('Stop-loss (pips)', 'sl', '1', '0'), num('Take-profit (pips)', 'tp', '1', '0'));
    const buy = el('button', 'fx-buy', ''), sell = el('button', 'fx-sell', ''); buy.type = sell.type = 'button'; buy.onclick = () => trade('buy'); sell.onclick = () => trade('sell'); ord.append(sell, buy); if (T.justify) { const jw = el('label', 'fx-why'); jw.appendChild(el('small', null, T.justifyPrompt || 'Why this trade? (in your own words)')); const ji = el('input'); ji.type = 'text'; ji.className = 'fx-reason'; ji.value = run.reason || ''; ji.setAttribute('aria-label', 'Reason for this trade'); ji.oninput = () => { run.reason = ji.value; }; ui.why = ji; jw.appendChild(ji); root.appendChild(jw); }
    const pl = el('div', 'fx-pos'); root.appendChild(pl); const lg = el('div', 'fx-log'); lg.setAttribute('aria-live', 'polite'); root.appendChild(lg); const res = el('div', 'fx-res'); root.appendChild(res);
    if (T.learnerEdit !== false) { const dt = el('details', 'fx-set'); dt.appendChild(el('summary', null, 'Change the market and account')); const g = el('div', 'fx-setg'); const ov = Object.assign({}, prevOpt); const f2 = (lab, key, st, mn, def) => { const w = el('label', 'fx-f'); const i = el('input'); i.type = 'number'; i.step = st; i.min = mn; i.value = ov[key] != null ? ov[key] : (def != null ? def : ''); i.className = 'fx-o-' + key; i.setAttribute('aria-label', lab); i.onchange = () => { ov[key] = i.value === '' ? undefined : +i.value; }; w.append(el('small', null, lab), i); return w; };
      g.append(f2('Starting balance', 'balance', '100', '1', +T.balance || 10000), f2('Leverage (1:x)', 'leverage', '1', '1', +T.leverage || 30), f2('Spread (pips)', 'spread', '0.1', '0', T.spread != null ? +T.spread : 1.2), f2('Typical move (pips/candle)', 'volatility', '0.5', '0', T.volatility != null ? +T.volatility : 8), f2('Trend (pips/candle)', 'drift', '0.1', '-1000', +T.drift || 0));
      const ap = el('button', 'iv-btn', 'Apply and restart'); ap.type = 'button'; ap.onclick = () => { clearInterval(run.timer); const n = {}; Object.keys(ov).forEach(k => { if (ov[k] !== undefined && !isNaN(ov[k])) n[k] = ov[k]; }); n.seed = 0; S[o.id] = { opt: n }; simTrading(o, cfg, root); };
      const rs = el('button', 'iv-btn alt', 'Restart same settings'); rs.type = 'button'; rs.onclick = () => { clearInterval(run.timer); S[o.id] = { opt: Object.assign({}, prevOpt, { seed: 0 }) }; simTrading(o, cfg, root); };
      dt.append(g, el('div', 'fx-setb')); dt.lastChild.append(ap, rs); root.appendChild(dt); }
    root.appendChild(el('p', 'sim-note', 'Learning exercise with ' + (T.data && T.data.trim() ? 'supplied price history' : 'simulated prices') + '. It is not live market data and not financial advice.'));
    ui.root = root;
    draw = function () {
      const s = stats(); ui.balance.textContent = money(run.balance); ui.equity.textContent = money(s.eq); ui.pl.textContent = money(floating()); ui.pl.className = floating() >= 0 ? 'up' : 'dn'; ui.margin.textContent = money(s.eq - margin());
      buy.textContent = 'BUY ' + fx(ask()); sell.textContent = 'SELL ' + fx(bid()); play.textContent = run.running ? '❚❚ Pause' : '▶ Play'; buy.disabled = sell.disabled = play.disabled = stp.disabled = !!run.ended;
      pl.innerHTML = ''; if (run.pos.length) { run.pos.forEach(p => { const r = el('div', 'fx-row'); const v = pnl(p); r.append(el('span', p.side, p.side.toUpperCase() + ' ' + (INS.length > 1 ? p.sym + ' ' : '') + (p.units / (+Iof(p.sym).lot)).toFixed(2)), el('span', null, '@ ' + fx(p.entry, +Iof(p.sym).decimals)), slTp(p), el('b', v >= 0 ? 'up' : 'dn', money(v))); const c = el('button', 'fx-x', 'Close'); c.type = 'button'; c.disabled = !!run.ended; c.onclick = () => { closePos(p, exitPx(p), 'manual'); pushVars(); checkTasks(); draw(); }; r.appendChild(c); pl.appendChild(r); }); } else pl.appendChild(el('small', null, 'No open trades. ' + s.trades + ' closed · win rate ' + s.win + '% · max drawdown ' + s.dd + '%'));
      if ((T.tasks || []).length) { taskBox.innerHTML = ''; taskBox.appendChild(el('b', null, T.tasksTitle || 'Your tasks')); const ul = el('ul'); T.tasks.forEach((t, i) => { const st = run.tasksDone[i] || ''; const li = el('li', st); li.textContent = (st === 'done' ? '✓ ' : st === 'missed' ? '✗ ' : '○ ') + X.tpl(t.text || 'Task') + (+t.by > 0 ? ' (by candle ' + t.by + ')' : ''); ul.appendChild(li); }); taskBox.appendChild(ul); }
      lg.textContent = run.log.slice(0, 3).join('  ·  '); res.innerHTML = '';
      if (run.ended) { const win = X.st.vars.SimResult === 'win'; const b = el('div', 'sim-end ' + (win ? 'win' : 'lose'), (run.ended === 'margin' ? 'Margin call: all trades were closed. ' : 'Session over. ') + (win ? 'Goal reached.' : 'Goal not reached.')); res.appendChild(b); res.appendChild(el('p', null, 'Profit ' + money(s.profit) + ' · trades ' + s.trades + ' · win rate ' + s.win + '% · max drawdown ' + s.dd + '%' + (T.goalProfit ? ' · goal ' + money(+T.goalProfit) : ''))); if (T.debrief) res.appendChild(el('p', 'sim-fb', X.tpl(T.debrief))); const r = el('button', 'iv-btn alt', 'Try again'); r.type = 'button'; r.onclick = () => { clearInterval(run.timer); const keep = run.speed; S[o.id] = null; X.refresh(); simTrading(o, cfg, root); S[o.id].speed = keep; }; res.appendChild(r); }
      paint();
    };
    function paint() {
      const w = cv.clientWidth || 600, h = cv.clientHeight || 220, dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const N = Math.min(70, run.i + 1), a0 = run.i + 1 - N, vis = run.bars.slice(a0, run.i + 1); let hi = -Infinity, lo = Infinity; vis.forEach(b => { hi = Math.max(hi, b.h); lo = Math.min(lo, b.l); }); run.pos.filter(p => p.sym === run.sym).forEach(p => [p.entry, p.sl, p.tp].forEach(v => { if (v != null) { hi = Math.max(hi, v); lo = Math.min(lo, v); } })); const padv = (hi - lo) * .08 || pip * 5; hi += padv; lo -= padv;
      const PX = 62, Y = v => 6 + (hi - v) / (hi - lo) * (h - 14), cw = (w - PX - 6) / N, X0 = i => 4 + (i - a0) * cw + cw / 2;
      g.font = '11px system-ui,sans-serif'; g.fillStyle = '#667085'; g.strokeStyle = '#e4e7ec'; g.lineWidth = 1; for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4, y = Y(v); g.beginPath(); g.moveTo(0, y); g.lineTo(w - PX + 2, y); g.stroke(); g.fillText(fx(v), w - PX + 6, y + 4); }
      vis.forEach((b, k) => { const x = X0(a0 + k), up = b.c >= b.o; g.strokeStyle = g.fillStyle = up ? '#12a150' : '#d92d20'; g.beginPath(); g.moveTo(x, Y(b.h)); g.lineTo(x, Y(b.l)); g.stroke(); const y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c)); g.fillRect(x - cw * .32, y1, cw * .64, Math.max(1, y2 - y1)); if (b.note) { g.fillStyle = '#E8A44D'; g.fillRect(x - 1, h - 8, 3, 8); } });
      if (run.sma) { g.strokeStyle = '#2563eb'; g.lineWidth = 1.5; g.beginPath(); let on = false; for (let i = a0; i <= run.i; i++) { if (i < 19) continue; let s = 0; for (let j = i - 19; j <= i; j++) s += run.bars[j].c; const x = X0(i), y = Y(s / 20); on ? g.lineTo(x, y) : g.moveTo(x, y); on = true; } g.stroke(); g.lineWidth = 1; }
      const line = (v, col, lab, dash) => { if (v == null) return; g.strokeStyle = col; g.setLineDash(dash ? [5, 4] : []); g.beginPath(); g.moveTo(0, Y(v)); g.lineTo(w - PX + 2, Y(v)); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.fillRect(w - PX + 2, Y(v) - 8, PX - 4, 16); g.fillStyle = '#fff'; g.fillText(lab || fx(v), w - PX + 5, Y(v) + 4); };
      run.pos.filter(p => p.sym === run.sym).forEach(p => { line(p.entry, p.side === 'buy' ? '#0f7b4a' : '#b42318', null, true); line(p.sl, '#d92d20', 'SL', true); line(p.tp, '#12a150', 'TP', true); }); line(cur().c, '#052853');
    }
    draw(); const ro = window.ResizeObserver ? new ResizeObserver(() => { if (root.isConnected) paint(); }) : null; if (ro) ro.observe(cv); setTimeout(paint, 60); if (run.running && !run.ended) { run.running = false; draw(); }
    root._fx = { run, step: () => { step(); draw(); }, trade, end };
  }

  // ---------- workplace / internship simulation ----------
  const esc2 = s => String(s == null ? '' : s);
  const words = t => (String(t || '').trim().match(/\S+/g) || []).length;
  const hasKw = (text, kws) => { const t = String(text || '').toLowerCase(); return (kws || []).some(k => k && t.indexOf(String(k).toLowerCase().trim()) >= 0); };
  function sfx(kind) { // tiny synthesized cues; only when the author turned sounds on
    const E = X && X.C.engage; if (!E || !E.sounds) return; try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = sfx.c = sfx.c || new AC(); const seq = { ok: [[660, 0], [880, .09]], bad: [[220, 0]], badge: [[523, 0], [659, .08], [784, .16], [1047, .24]], click: [[500, 0]], send: [[600, 0], [760, .06]], level: [[392, 0], [523, .1], [659, .2]] }[kind] || []; seq.forEach(([f, t]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, c.currentTime + t); g.gain.exponentialRampToValueAtTime(.12, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + t + .22); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + .25); }); } catch (e) {}
  }
  function buzz(p) { const E = X && X.C.engage; if (E && E.haptics === false) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function work(o, d) {
    const el = X.el, cfg = o.work || {}, S = (X.st.sim = X.st.sim || {}); d.innerHTML = ''; d.style.overflow = 'hidden'; d.style.alignItems = 'stretch';
    const ppl = cfg.people || [], P = id => ppl.find(p => p.id === id) || { name: id || 'Colleague', emoji: '👤', color: '#667085' }, days = (cfg.days && cfg.days.length ? cfg.days : [{ label: 'Day 1' }]);
    const LK = 'ia-work-' + (X.C.id || X.C.title || 'c') + '-' + o.id, core = (X.st.vars._wk = X.st.vars._wk || {});
    let W = S[o.id];
    if (!W || W.mode !== 'work') {
      W = S[o.id] = { mode: 'work', day: 0, ok: {}, read: {}, doing: {}, sc: {}, mt: {}, skills: {}, pts: 0, notes: '', docs: {}, rep: {}, app: '', sel: null, finished: null, seenDay: -1, late: {} };
      const c = core[o.id]; if (c) { W.day = c.d || 0; (c.ok || []).forEach(i => W.ok[i] = 1); (c.rd || []).forEach(i => W.read[i] = 1); W.skills = c.s || {}; W.pts = c.p || 0; W.sc = c.sc || {}; W.mt = c.mt || {}; (c.dg || []).forEach(i => W.doing[i] = 1); W.late = c.lt || {}; W.seenDay = W.day; if (c.f) W.finished = c.f; }
      try { const j = JSON.parse(localStorage.getItem(LK) || '{}'); if (j.notes) W.notes = j.notes; if (j.docs) W.docs = j.docs; if (j.rep) W.rep = j.rep; } catch (e) {}
    }
    const saveAll = () => { core[o.id] = { d: W.day, ok: Object.keys(W.ok), rd: Object.keys(W.read), s: W.skills, p: Math.round(W.pts), sc: W.sc, mt: W.mt, dg: Object.keys(W.doing), lt: W.late, f: W.finished ? { s: W.finished.score, r: W.finished.res } : undefined }; try { localStorage.setItem(LK, JSON.stringify({ notes: W.notes, docs: W.docs, rep: W.rep })); } catch (e) {} X.save(); };
    const isOk = id => !id || !!W.ok[id]; const wScope = () => { const sc = Object.assign(numVars(), { pts: W.pts, day: W.day + 1, late: Object.keys(W.late).length, done: Object.keys(W.ok).length }); Object.keys(W.skills).forEach(k => { sc['skill_' + k] = W.skills[k]; }); Object.keys(W.sc).forEach(k => { sc['score_' + k] = W.sc[k]; }); Object.keys(W.ok).forEach(k => { sc['ok_' + k] = 1; }); return sc; };
    const vis = it => (it.day || 0) <= W.day && (!it.after || isOk(it.after)) && (!it.when || evalExpr(it.when, wScope()) > 0);
    const emails = () => (cfg.emails || []).filter(vis), meets = () => (cfg.meetings || []).filter(vis), tasks = () => (cfg.tasks || []).filter(vis), docsL = () => (cfg.docs || []).filter(vis), files = () => (cfg.files || []).filter(vis);
    const status = t => W.ok[t.id] ? 'done' : W.doing[t.id] ? 'doing' : 'todo';
    const root = el('div', 'wp'); d.appendChild(root); root.style.setProperty('--wpc', cfg.color || '#052853');
    const bar = el('div', 'wp-bar'), rail = el('nav', 'wp-rail'), main = el('div', 'wp-main'); const body = el('div', 'wp-body'); body.append(rail, main); root.append(bar, body);
    const flash = (m, cls) => { const t = el('div', 'wp-toast ' + (cls || ''), m); t.setAttribute('role', 'status'); root.appendChild(t); setTimeout(() => t.remove(), 2600); };
    const addPts = (n, why) => { if (!n) return; W.pts += n; if (G()) award(n, why); };
    function appList() { const a = cfg.apps || {}, L = []; if (a.inbox !== false && (cfg.emails || []).length) L.push(['inbox', '✉', 'Inbox']); if (a.meetings !== false && (cfg.meetings || []).length) L.push(['meetings', '🎥', 'Meetings']); if (a.tasks !== false && (cfg.tasks || []).length) L.push(['tasks', '✅', 'Tasks']); if (a.docs !== false && (cfg.docs || []).length) L.push(['docs', '📄', 'Reports']); if (a.notes !== false) L.push(['notes', '📝', 'Notes']); if (a.files !== false && (cfg.files || []).length) L.push(['files', '📁', 'Files']); return L; }
    const badge = app => app === 'inbox' ? emails().filter(e => !W.read[e.id]).length : app === 'meetings' ? meets().filter(m => !W.ok[m.id]).length : app === 'tasks' ? tasks().filter(t => !W.ok[t.id]).length : app === 'docs' ? docsL().filter(x => !W.ok[x.id]).length : 0;
    const dueToday = () => tasks().filter(t => !W.ok[t.id] && (t.due == null || t.due === '' ? false : +t.due <= W.day) && t.required !== false);
    function head() {
      bar.innerHTML = ''; const lab = days[Math.min(W.day, days.length - 1)].label || ('Day ' + (W.day + 1)); const left = el('div', 'wp-who'); left.append(el('b', null, cfg.company || 'Workplace'), el('small', null, (cfg.role || 'Intern') + (cfg.persona ? ' · ' + cfg.persona : '')));
      const mid = el('div', 'wp-day'); mid.append(el('span', null, lab), el('small', null, 'Day ' + (W.day + 1) + ' of ' + days.length)); const prog = el('div', 'wp-prog'); const fill = el('i'); fill.style.width = Math.round((W.day + (W.finished ? 1 : 0)) / days.length * 100) + '%'; prog.appendChild(fill); mid.appendChild(prog);
      const right = el('div', 'wp-right'); right.append(el('span', 'wp-pts', '⭐ ' + Math.round(W.pts))); if (!W.finished) { const last = W.day >= days.length - 1; const b = el('button', 'wp-end', last ? 'Finish ' + (cfg.endLabel || 'the week') : 'End day ▶'); b.type = 'button'; b.onclick = endDay; right.appendChild(b); }
      bar.append(left, mid, right);
    }
    function railDraw() { rail.innerHTML = ''; appList().forEach(([id, ic, lab]) => { const b = el('button', 'wp-app' + (W.app === id ? ' on' : ''), ''); b.type = 'button'; b.setAttribute('aria-label', lab); b.append(el('span', 'wp-ic', ic), el('small', null, lab)); const n = badge(id); if (n) b.appendChild(el('i', 'wp-n', String(n))); b.onclick = () => { sfx('click'); open(id); }; rail.appendChild(b); }); }
    function open(app, sel) { W.app = app; W.sel = sel == null ? null : sel; head(); railDraw(); main.innerHTML = ''; main.classList.remove('wp-in'); void main.offsetWidth; main.classList.add('wp-in'); ({ inbox: vInbox, meetings: vMeet, tasks: vTasks, docs: vDocs, notes: vNotes, files: vFiles })[app](); }
    const refreshAll = () => { head(); railDraw(); };
    const person = (id, sz) => { const p = P(id), a = el('span', 'wp-av', p.photo ? '' : (p.emoji || (p.name || '?').slice(0, 1))); a.style.background = p.color || '#667085'; if (p.photo) { a.style.backgroundImage = 'url("' + p.photo + '")'; a.style.backgroundSize = 'cover'; a.style.backgroundPosition = 'center top'; a.classList.add('photo'); } a.title = p.name + (p.role ? ' · ' + p.role : ''); if (sz) a.style.width = a.style.height = sz + 'px'; return a; };
    function mediaBox(it) { if (!it.src && !it.media) return null; const v = el('video'); v.src = it.src || ''; v.controls = true; v.preload = 'metadata'; v.className = 'wp-vid'; v.setAttribute('aria-label', it.title || it.subject || 'Video'); v.addEventListener('ended', () => { W.ok[it.id + ':v'] = 1; if (!isOk(it.id) && !(it.reply && it.reply.length) && it.type !== 'quiz') { W.ok[it.id] = 1; } saveAll(); refreshAll(); }); return v; }
    function skillsText(s) { return Object.keys(s || {}).filter(k => +s[k]).map(k => { const sk = (cfg.skills || []).find(x => x.id === k); return (+s[k] > 0 ? '+' : '') + s[k] + ' ' + (sk ? sk.name : k); }).join(' · '); }
    function addSkills(s) { Object.keys(s || {}).forEach(k => { W.skills[k] = (W.skills[k] || 0) + (+s[k] || 0); }); }

    // ---- inbox ----
    function vInbox() {
      const list = emails().slice().reverse(), wrap = el('div', 'wp-split'), L = el('div', 'wp-list'), R = el('div', 'wp-read'); wrap.append(L, R); main.appendChild(wrap);
      const cur = list.find(e => e.id === W.sel) || list[0]; if (!list.length) { R.appendChild(el('p', 'wp-empty', 'No messages yet.')); return; }
      list.forEach(e => { const r = el('button', 'wp-item' + (cur && cur.id === e.id ? ' on' : '') + (W.read[e.id] ? '' : ' unread'), ''); r.type = 'button'; r.append(person(e.from, 30), (() => { const t = el('div'); t.append(el('b', null, P(e.from).name), el('div', 'wp-sub', e.subject || '(no subject)')); return t; })()); if (!W.ok[e.id] && (e.reply || []).length) r.appendChild(el('i', 'wp-flag', 'Reply')); r.onclick = () => open('inbox', e.id); L.appendChild(r); });
      if (!cur) return; if (!W.read[cur.id]) { W.read[cur.id] = 1; if (!(cur.reply || []).length && !cur.media && !cur.src) W.ok[cur.id] = 1; saveAll(); railDraw(); }
      const h2 = el('div', 'wp-mh'); h2.append(person(cur.from, 38), (() => { const t = el('div'); t.append(el('b', null, cur.subject || ''), el('small', null, 'From ' + P(cur.from).name + (P(cur.from).role ? ' · ' + P(cur.from).role : ''))); return t; })()); R.appendChild(h2); R.appendChild(el('div', 'wp-msg', X.tpl(esc2(cur.body))));
      const mv = mediaBox(cur); if (mv) R.appendChild(mv); (cur.files || []).forEach(f => { if (f.src) { const a = el('a', 'wp-file', '📎 ' + (f.label || 'Attachment')); a.href = f.src; a.download = f.label || 'file'; R.appendChild(a); } else if (f.label) R.appendChild(el('span', 'wp-file', '📎 ' + f.label)); });
      const rep = cur.reply || []; if (rep.length) {
        const box = el('div', 'wp-rep'); const done = W.rep[cur.id] != null; box.appendChild(el('div', 'wp-lab', done ? 'Your reply' : (cur.prompt || 'How do you reply?')));
        rep.forEach((c, i) => { const b = el('button', 'wp-choice' + (done ? (W.rep[cur.id] === i ? ' picked ' + (c.quality || '') : ' off') : ''), c.text); b.type = 'button'; b.disabled = done; b.onclick = () => { W.rep[cur.id] = i; W.ok[cur.id] = 1; const q = c.quality || 'ok'; addSkills(c.skills); addPts(+c.points || ({ good: 5, ok: 2, poor: 0 })[q], q === 'good' ? 'good reply' : ''); sfx(q === 'poor' ? 'bad' : 'send'); buzz(q === 'poor' ? [30, 40, 30] : 15); saveAll(); refreshAll(); open('inbox', cur.id); }; box.appendChild(b); });
        if (done) { const c = rep[W.rep[cur.id]]; if (c.reply) { const rr = el('div', 'wp-bubble'); rr.append(person(cur.from, 26), el('div', null, X.tpl(c.reply))); box.appendChild(rr); } if (c.coach) box.appendChild(el('div', 'wp-coach ' + (c.quality || 'ok'), c.coach)); const sk = skillsText(c.skills); if (sk) box.appendChild(el('small', 'wp-sk', sk)); }
        R.appendChild(box);
      }
    }
    // ---- meetings ----
    function vMeet() {
      const list = meets(); main.appendChild(el('h3', 'wp-h', 'Meetings')); if (!list.length) return main.appendChild(el('p', 'wp-empty', 'Nothing scheduled yet.'));
      const g = el('div', 'wp-cards'); list.forEach(m => { const c = el('div', 'wp-card'); const row = el('div', 'wp-avs'); (m.people || []).forEach(id => row.appendChild(person(id, 30))); c.append(el('small', null, days[m.day || 0] ? days[m.day || 0].label || 'Day ' + ((m.day || 0) + 1) : ''), el('b', null, m.title || 'Meeting'), row, el('p', null, X.tpl(m.agenda || '')));
        const done = W.ok[m.id]; const b = el('button', 'wp-btn' + (done ? ' alt' : ''), done ? 'Review result' : '▶ Join meeting'); b.type = 'button'; b.onclick = () => done ? open('meetings', m.id) : room(m); c.appendChild(b); if (done && W.mt[m.id]) c.appendChild(el('small', 'wp-sk', 'Objectives ' + W.mt[m.id][0] + '/' + W.mt[m.id][1])); g.appendChild(c); }); main.appendChild(g);
      if (W.sel && W.ok[W.sel]) { const m = (cfg.meetings || []).find(x => x.id === W.sel); if (m && W.mt[m.id]) debrief(m, el('div', 'wp-debrief')); }
    }
    function room(m) {
      head(); main.innerHTML = ''; main.classList.remove('wp-in'); void main.offsetWidth; main.classList.add('wp-in'); const wrap = el('div', 'wp-room'), stage = el('div', 'wp-stage'), side = el('div', 'wp-side'); wrap.append(stage, side); main.appendChild(wrap);
      const top = el('div', 'wp-mh'); top.append(el('b', null, m.title || 'Meeting')); const part = el('div', 'wp-gallery'); const tileOf = (id, you) => { const pp = you ? { name: 'You', emoji: '🙂', color: '#475467' } : P(id); const t = el('div', 'wp-tile'); t.dataset.p = you ? '_you' : id; t.style.background = pp.color || '#667085'; if (!you && pp.photo) { t.style.backgroundImage = 'url("' + pp.photo + '")'; t.classList.add('photo'); } else t.appendChild(el('span', 'wp-bigav', pp.emoji || (pp.name || '?').slice(0, 1))); const nm = el('span', 'wp-name', pp.name + (pp.role && !you ? ' · ' + pp.role : '')); const mic = el('i', 'wp-mic', '🎙'); t.append(nm, mic); return t; };
      (m.people || []).forEach(id => part.appendChild(tileOf(id))); part.appendChild(tileOf('_you', true)); part.dataset.n = String(part.children.length); top.appendChild(el('span', 'wp-live', '● Live')); stage.appendChild(top); stage.appendChild(part); const cap = el('div', 'wp-cap'); cap.setAttribute('aria-hidden', 'true'); stage.appendChild(cap);
      const mv = mediaBox(m); if (mv) stage.appendChild(mv); const log = el('div', 'wp-log'); log.setAttribute('aria-live', 'polite'); stage.appendChild(log); const act = el('div', 'wp-act'); stage.appendChild(act);
      side.appendChild(el('div', 'wp-lab', 'Your notes')); const ta = el('textarea', 'wp-ta'); ta.value = W.notes; ta.placeholder = 'Capture decisions, actions, names and dates…'; ta.oninput = () => { W.notes = ta.value; saveAll(); }; const tags = el('div', 'wp-tags'); [['Decision', '\n• DECISION: '], ['Action', '\n• ACTION: '], ['Question', '\n• QUESTION: ']].forEach(([l, t]) => { const b = el('button', 'wp-tag', '+ ' + l); b.type = 'button'; b.onclick = () => { ta.value += t; W.notes = ta.value; ta.focus(); }; tags.appendChild(b); }); side.append(tags, ta);
      const beats = m.beats || []; let timer = null; const speak = (who, text) => { try { if (!(m.voice || cfg.voice) || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(String(X.tpl(text || '')).replace(/<[^>]+>/g, '')); const pp = P(who); u.pitch = +pp.pitch || 1; u.rate = +pp.rate || 1; const vs = speechSynthesis.getVoices(); if (pp.voice) { const v = vs.find(x => x.name === pp.voice); if (v) u.voice = v; } speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
      const bub = (who, text, you) => { cap.textContent = (you ? 'You: ' : P(who).name + ': ') + X.tpl(text || ''); [...part.children].forEach(a => a.classList.toggle('talk', you ? a.dataset.p === '_you' : a.dataset.p === who)); if (!you) speak(who, text); const b = el('div', 'wp-bubble' + (you ? ' you' : '')); if (!you) { b.appendChild(person(who, 30)); } else b.appendChild(el('span', 'wp-av', 'You')); const c = el('div'); if (!you) c.appendChild(el('small', null, P(who).name)); c.appendChild(el('div', null, X.tpl(text || ''))); b.appendChild(c); log.appendChild(b); log.scrollTop = log.scrollHeight; };
      let qSum = 0, qN = 0;
      function play(i) {
        clearInterval(timer); act.innerHTML = ''; if (i >= beats.length) return wrapUp(); const b = beats[i]; bub(b.who, b.text);
        const ch = b.choices || []; if (!ch.length) { const nb = el('button', 'wp-btn', i === beats.length - 1 ? 'Wrap up the meeting' : 'Continue'); nb.type = 'button'; nb.onclick = () => play(b.next != null && b.next !== '' ? +b.next : i + 1); act.appendChild(nb); nb.focus(); return; }
        act.appendChild(el('div', 'wp-lab', b.prompt || 'How do you respond?')); let left = +m.timer || 0; let tb = null; if (left) { tb = el('div', 'wp-timer'); const f = el('i'); tb.appendChild(f); act.appendChild(tb); const t0 = Date.now(); timer = setInterval(() => { if (!act.isConnected) return clearInterval(timer); const r = 1 - (Date.now() - t0) / (left * 1000); f.style.width = Math.max(0, r * 100) + '%'; if (r <= 0) { clearInterval(timer); pick(null); } }, 100); }
        ch.forEach((c, k) => { const x = el('button', 'wp-choice', c.text); x.type = 'button'; x.onclick = () => pick(c); act.appendChild(x); });
        function pick(c) { clearInterval(timer); act.innerHTML = ''; qN++; if (!c) { bub('', 'You hesitated and the moment passed.', true); qSum += 0; sfx('bad'); } else { bub('', c.text, true); const q = c.quality || 'ok'; qSum += ({ good: 1, ok: .5, poor: 0 })[q]; addSkills(c.skills); addPts(+c.points || ({ good: 4, ok: 2, poor: 0 })[q]); sfx(q === 'poor' ? 'bad' : 'ok'); buzz(q === 'poor' ? [30, 40, 30] : 12); if (c.reply) setTimeout(() => { bub(b.who, c.reply); }, 350); if (c.coach) { const co = el('div', 'wp-coach ' + q, c.coach); log.appendChild(co); } }
          const nx = c && c.next != null && c.next !== '' ? +c.next : (b.next != null && b.next !== '' ? +b.next : i + 1); const cb = el('button', 'wp-btn', 'Continue'); cb.type = 'button'; setTimeout(() => { act.appendChild(cb); cb.focus(); }, 380); cb.onclick = () => play(nx); }
      }
      function wrapUp() {
        act.innerHTML = ''; (m.people || []).forEach(() => {}); log.appendChild(el('div', 'wp-sys', 'The meeting is over. Check your notes, then finish.')); const f = el('button', 'wp-btn', 'Finish and check my notes'); f.type = 'button'; act.appendChild(f);
        f.onclick = () => { const obj = m.objectives || []; let hit = 0; obj.forEach(ob => { if (hasKw(W.notes, ob.keywords)) { hit++; addPts(+ob.points || 3, 'noted'); } }); W.mt[m.id] = [hit, obj.length, qN ? Math.round(qSum / qN * 100) : 100]; W.ok[m.id] = 1; if (G()) { const gg = gs(); gg.s = gg.s; } saveAll(); sfx(hit === obj.length ? 'badge' : 'ok'); refreshAll(); main.innerHTML = ''; const db = el('div', 'wp-debrief'); main.appendChild(db); debrief(m, db); X.fire(o.triggers, 'meetingDone'); };
      }
      play(0);
    }
    function debrief(m, host) {
      const r = W.mt[m.id] || [0, 0, 100]; host.innerHTML = ''; if (!host.isConnected) main.appendChild(host); host.appendChild(el('h3', 'wp-h', 'Meeting result: ' + (m.title || ''))); const obj = m.objectives || [];
      if (obj.length) { const ul = el('ul', 'wp-check'); obj.forEach(ob => { const ok = hasKw(W.notes, ob.keywords); ul.appendChild(el('li', ok ? 'ok' : 'no', (ok ? '✓ ' : '✗ ') + (ob.text || '') + (ok ? '' : (ob.hint ? ' — ' + ob.hint : '')))); }); host.appendChild(el('div', 'wp-lab', 'What your notes should have captured')); host.appendChild(ul); }
      host.appendChild(el('p', null, 'Handling the conversation: ' + r[2] + '%')); if (m.debrief) host.appendChild(el('p', 'wp-coach ok', X.tpl(m.debrief)));
      const nb = el('button', 'wp-btn', 'Back to meetings'); nb.type = 'button'; nb.onclick = () => open('meetings'); host.appendChild(nb);
    }
    // ---- tasks ----
    function vTasks() {
      const list = tasks(); main.appendChild(el('h3', 'wp-h', 'My tasks')); const cols = el('div', 'wp-kan'); [['todo', 'To do'], ['doing', 'In progress'], ['done', 'Done']].forEach(([k, l]) => { const c = el('div', 'wp-col'); c.dataset.k = k; c.appendChild(el('div', 'wp-lab', l + ' (' + list.filter(t => status(t) === k).length + ')')); list.filter(t => status(t) === k).forEach(t => c.appendChild(taskCard(t, k))); cols.appendChild(c); }); main.appendChild(cols);
    }
    function taskCard(t, k) {
      const c = el('div', 'wp-task' + (!W.ok[t.id] && t.due != null && t.due !== '' && +t.due < W.day ? ' late' : '')); c.append(el('b', null, t.title || 'Task'), el('p', null, X.tpl(t.desc || ''))); const meta = el('small', null, (t.due != null && t.due !== '' ? 'Due ' + (days[+t.due] ? days[+t.due].label || 'Day ' + (+t.due + 1) : 'Day ' + (+t.due + 1)) : 'No deadline') + (t.required === false ? ' · optional' : '') + (+t.points ? ' · ' + t.points + ' pts' : '')); c.appendChild(meta);
      const needOk = isOk(t.needs); if (t.needs && !needOk) { const nm = ((cfg.docs || []).concat(cfg.meetings || [], cfg.emails || []).find(x => x.id === t.needs) || {}); c.appendChild(el('small', 'wp-lock', '🔒 Needs: ' + (nm.title || nm.subject || 'a previous step'))); }
      if (k === 'todo') { const b = el('button', 'wp-btn sm', 'Start'); b.type = 'button'; b.onclick = () => { W.doing[t.id] = 1; sfx('click'); saveAll(); open('tasks'); }; c.appendChild(b); }
      if (k === 'doing') { const b = el('button', 'wp-btn sm', t.needs ? 'Mark done' : 'Mark done'); b.type = 'button'; b.disabled = !needOk; b.onclick = () => completeTask(t); c.appendChild(b); const bk = el('button', 'wp-btn sm alt', 'Back'); bk.type = 'button'; bk.onclick = () => { delete W.doing[t.id]; saveAll(); open('tasks'); }; c.appendChild(bk); }
      return c;
    }
    function completeTask(t) { if (W.ok[t.id]) return; W.ok[t.id] = 1; delete W.doing[t.id]; const late = t.due != null && t.due !== '' && +t.due < W.day; if (late) W.late[t.id] = 1; addPts(late ? Math.round((+t.points || 0) / 2) : (+t.points || 0), late ? '' : 'on time'); sfx('ok'); buzz(15); flash(late ? 'Done, but late' : 'Task done ✓', late ? 'warn' : 'good'); saveAll(); if (W.app === 'tasks') open('tasks'); else refreshAll(); }
    function autoTasks() { (cfg.tasks || []).forEach(t => { if (!W.ok[t.id] && t.auto && isOk(t.auto) && vis(t)) { completeTask(t); } }); }
    // ---- reports / documents ----
    function evalDoc(dc, text) { const rub = dc.rubric || []; let got = 0, tot = 0; const rows = rub.map(r => { const ok = hasKw(text, r.keywords); tot += +r.points || 1; if (ok) got += +r.points || 1; return { r, ok }; }); const wc = words(text); let pct = tot ? Math.round(got / tot * 100) : 100; const issues = []; if (dc.minWords && wc < +dc.minWords) { issues.push('Too short: ' + wc + ' of at least ' + dc.minWords + ' words'); pct = Math.max(0, pct - 20); } if (dc.maxWords && wc > +dc.maxWords) { issues.push('Too long: ' + wc + ' (limit ' + dc.maxWords + ' words)'); pct = Math.max(0, pct - 10); } return { rows, pct, issues, wc }; }
    function vDocs() {
      const list = docsL(); const cur = list.find(x => x.id === W.sel); if (cur) return docEdit(cur);
      main.appendChild(el('h3', 'wp-h', 'Reports and deliverables')); const g = el('div', 'wp-cards'); list.forEach(dc => { const c = el('div', 'wp-card'); const st = W.docs[dc.id] || {}; c.append(el('b', null, dc.title || 'Document'), el('p', null, X.tpl(dc.brief || '').slice(0, 140)), el('small', null, W.ok[dc.id] ? 'Submitted · score ' + (W.sc[dc.id] != null ? W.sc[dc.id] : 0) + '%' : (st.text ? 'Draft saved · ' + words(st.text) + ' words' : 'Not started'))); const b = el('button', 'wp-btn', W.ok[dc.id] ? 'View feedback' : (st.text ? 'Continue writing' : 'Open')); b.type = 'button'; b.onclick = () => open('docs', dc.id); c.appendChild(b); g.appendChild(c); }); main.appendChild(g);
    }
    function sendSubmission(dc, st) {
      const sub = cfg.submit || {}, f = (W._files || {})[dc.id]; const meta = { course: X.C.title || '', learner: (window.IA_learnerSeed ? window.IA_learnerSeed() : ''), task: dc.id, title: dc.title || '', file: st.up.name, size: st.up.size, declared: st.up.declare || '', evidence: st.up.evid || {}, text: (st.text || '').slice(0, 20000), at: new Date().toISOString() };
      st.up.sent = sub.mode || 'none'; st.up.when = meta.at; X.st.vars.Submissions = (+X.st.vars.Submissions || 0) + 1; X.st.vars.LastSubmission = st.up.name || dc.title || ''; X.st.vars.SubmissionDeclaration = (st.up.declare || '').slice(0, 800);
      const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
      if (sub.mode === 'download') { dl(new Blob([JSON.stringify(meta, null, 2)], { type: 'application/json' }), (dc.title || 'task').replace(/\W+/g, '_') + '-receipt.json'); if (f) setTimeout(() => dl(f, f.name), 400); flash('Saved. Send the receipt and your file to ' + (sub.to || 'your trainer') + '.', 'good'); }
      else if (sub.mode === 'email' && sub.to) { const body = 'Task: ' + meta.title + '\nFile: ' + meta.file + ' (attach it to this email)\n\nHow I made it:\n' + meta.declared; location.href = 'mailto:' + encodeURIComponent(sub.to) + '?subject=' + encodeURIComponent('Submission: ' + meta.title) + '&body=' + encodeURIComponent(body); if (f) setTimeout(() => dl(f, f.name), 600); flash('Your email is ready. Attach the file that just downloaded.', 'good'); }
      else if (sub.mode === 'server' && (sub.url || /^\/r\/[a-f0-9]+\//.test(location.pathname))) { const rm = location.pathname.match(/^\/r\/([a-f0-9]+)\//); const u = String(sub.url || (rm ? '/api/c/' + rm[1] : '')).replace(/\/$/, '') + '/submit?course=' + encodeURIComponent(meta.course) + '&task=' + encodeURIComponent(meta.task) + '&learner=' + encodeURIComponent(meta.learner) + '&name=' + encodeURIComponent(meta.file || 'answer.txt') + '&meta=' + encodeURIComponent(JSON.stringify(meta).slice(0, 6000)); fetch(u, { method: 'PUT', headers: sub.key ? { 'x-key': sub.key } : {}, body: f || new Blob([meta.text], { type: 'text/plain' }) }).then(r => { if (!r.ok) throw 0; st.up.delivered = 1; saveAll(); flash('Sent to your trainer ✓', 'good'); }).catch(() => flash('Could not send. Check your connection and submit again.', 'warn')); }
      saveAll();
    }
    function portfolioHtml() {
      const e = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;'); const ds = (cfg.docs || []).filter(d => W.docs[d.id] && (W.ok[d.id] || (W.docs[d.id].text)));
      const sk = Object.keys(W.skills).map(k => { const x = (cfg.skills || []).find(y => y.id === k); return '<li>' + e(x ? x.name : k) + ': ' + W.skills[k] + '</li>'; }).join('');
      return '<!doctype html><meta charset="utf-8"><title>Portfolio</title><body style="font-family:system-ui;max-width:820px;margin:30px auto;line-height:1.5"><h1>' + e(cfg.company || 'Internship') + ' portfolio</h1><p>' + e(cfg.role || 'Intern') + ' · ' + Math.round(W.pts) + ' points</p>' + (sk ? '<h2>Skills shown</h2><ul>' + sk + '</ul>' : '') + ds.map(d => { const st = W.docs[d.id]; return '<h2>' + e(d.title) + '</h2><p><b>Score:</b> ' + (W.sc[d.id] != null ? W.sc[d.id] + '%' : 'not scored') + (st.up && st.up.name ? ' · File: ' + e(st.up.name) : '') + '</p>' + (st.up && st.up.declare ? '<p><b>How I made it:</b> ' + e(st.up.declare) + '</p>' : '') + (st.text ? '<pre style="white-space:pre-wrap">' + e(st.text) + '</pre>' : ''); }).join('') + (W.notes ? '<h2>My notes</h2><pre style="white-space:pre-wrap">' + e(W.notes) + '</pre>' : '') + '</body>';
    }
    function docEdit(dc) {
      const st = W.docs[dc.id] = W.docs[dc.id] || { text: dc.template || '', att: 0 }; const wrap = el('div', 'wp-doc'); main.appendChild(wrap); const left = el('div', 'wp-docl'), right = el('div', 'wp-docr'); wrap.append(left, right);
      const back = el('button', 'wp-btn sm alt', '← All reports'); back.type = 'button'; back.onclick = () => open('docs'); left.append(back, el('h3', 'wp-h', dc.title || 'Document'), el('div', 'wp-msg', X.tpl(dc.brief || '')));
      const mv = mediaBox(dc); if (mv) left.appendChild(mv); if (dc.showRubric !== false && (dc.rubric || []).length) { left.appendChild(el('div', 'wp-lab', 'What a strong report includes')); const ul = el('ul', 'wp-check'); dc.rubric.forEach(r => ul.appendChild(el('li', null, '• ' + (r.text || '')))); left.appendChild(ul); }
      const att = +dc.attempts || 2, locked = W.ok[dc.id] && (st.final || st.att >= att); const ta = el('textarea', 'wp-ta big'); ta.value = st.text || ''; ta.disabled = !!locked; ta.setAttribute('aria-label', 'Your document'); const wc = el('small', 'wp-wc', ''); const upd = () => { const n = words(ta.value); wc.textContent = n + ' words' + (dc.minWords ? ' · min ' + dc.minWords : '') + (dc.maxWords ? ' · max ' + dc.maxWords : ''); wc.className = 'wp-wc' + ((dc.minWords && n < +dc.minWords) || (dc.maxWords && n > +dc.maxWords) ? ' warn' : ''); }; upd(); ta.oninput = () => { st.text = ta.value; upd(); saveAll(); }; right.append(ta, wc);
      const upM = dc.mode === 'upload' || dc.mode === 'both'; if (dc.mode === 'upload') { ta.hidden = true; wc.hidden = true; }
      st.up = st.up || { name: '', size: 0, declare: '', evid: {} }; const FILES = (W._files = W._files || {});
      const upGate = () => { if (!upM) return ''; if (!FILES[dc.id] && !st.up.name) return 'Choose the file you made first.'; if (dc.declare !== false && words(st.up.declare) < (+dc.declareWords || 10)) return 'Describe how you made it, including any AI or tools you used and what you changed (at least ' + (+dc.declareWords || 10) + ' words).'; const rub = dc.rubric || []; const miss = rub.findIndex((r, i) => dc.evidence !== false && words((st.up.evid || {})[i]) < 4); if (miss >= 0) return 'For each point, say where your file meets it (at least 4 words): "' + (rub[miss].text || '') + '"'; return ''; };
      if (upM && !locked) { const ub = el('div', 'wp-up'); ub.appendChild(el('div', 'wp-lab', dc.uploadLabel || 'Your file')); const fi = el('input'); fi.type = 'file'; if (dc.accept) fi.accept = dc.accept; fi.className = 'wp-file-in'; fi.setAttribute('aria-label', 'Upload your file'); const info = el('small', 'wp-wc', st.up.name ? 'Chosen: ' + st.up.name + ' (' + Math.round(st.up.size / 1024) + ' KB)' : 'No file chosen'); fi.onchange = () => { const f = fi.files[0]; if (!f) return; const mx = (+dc.maxMB || 10) * 1048576; if (f.size > mx) { fi.value = ''; return flash('That file is larger than ' + (+dc.maxMB || 10) + ' MB.', 'warn'); } FILES[dc.id] = f; st.up.name = f.name; st.up.size = f.size; st.up.type = f.type; st.up.text = ''; info.textContent = 'Chosen: ' + f.name + ' (' + Math.round(f.size / 1024) + ' KB)'; if (/^text\/|\.(md|csv|txt|json|html?)$/i.test(f.type + f.name)) f.text().then(t => { st.up.text = t.slice(0, 60000); saveAll(); }); saveAll(); };
        ub.append(fi, info); if (dc.declare !== false) { ub.appendChild(el('div', 'wp-lab', dc.declarePrompt || 'How did you make this? Which tools (including AI) did you use, and what did you change or check yourself?')); const dta = el('textarea', 'wp-ta'); dta.rows = 3; dta.className = 'wp-declare'; dta.value = st.up.declare || ''; dta.setAttribute('aria-label', 'How you made it'); dta.oninput = () => { st.up.declare = dta.value; saveAll(); }; ub.appendChild(dta); }
        if (dc.evidence !== false && (dc.rubric || []).length) { ub.appendChild(el('div', 'wp-lab', 'For each point: where does your file meet it?')); dc.rubric.forEach((r, i) => { const w = el('label', 'wp-evid'); w.appendChild(el('small', null, r.text || 'Point ' + (i + 1))); const ei = el('input'); ei.type = 'text'; ei.className = 'wp-ev'; ei.value = (st.up.evid || {})[i] || ''; ei.oninput = () => { st.up.evid[i] = ei.value; saveAll(); }; w.appendChild(ei); ub.appendChild(w); }); } right.appendChild(ub); }
      else if (upM && st.up.name) right.appendChild(el('small', 'wp-wc', 'Submitted file: ' + st.up.name));
      const tools = el('div', 'wp-tools'); const dl = el('button', 'wp-btn sm alt', '⬇ Download (.doc)'); dl.type = 'button'; dl.onclick = () => { const html = '<html><head><meta charset="utf-8"><title>' + (dc.title || 'Report') + '</title></head><body><h1>' + String(dc.title || 'Report').replace(/</g, '&lt;') + '</h1>' + String(st.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').split(/\n{2,}/).map(p => '<p>' + p.replace(/\n/g, '<br>') + '</p>').join('') + '</body></html>'; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'application/msword' })); a.download = (dc.title || 'report').replace(/\W+/g, '_') + '.doc'; a.click(); }; tools.appendChild(dl);
      if (!locked) { const sb = el('button', 'wp-btn', W.ok[dc.id] ? 'Submit revised version' : 'Submit for review'); sb.type = 'button'; sb.onclick = () => { st.text = ta.value; const g0 = upGate(); if (g0) { flash(g0, 'warn'); return; } const ev = evalDoc(dc, (st.text || '') + '\n' + (st.up.text || '')); if (upM) { const rub = dc.rubric || []; const withEv = rub.filter((r, i) => words((st.up.evid || {})[i]) >= 4).length; if (rub.length && dc.mode === 'upload' && !(st.up.text)) { ev.pct = Math.round(withEv / rub.length * 100); ev.rows = rub.map((r, i) => ({ r, ok: words((st.up.evid || {})[i]) >= 4 })); } sendSubmission(dc, st); } if (dc.minWords && ev.wc < +dc.minWords * .5) { flash('This is far too short to review yet.', 'warn'); return; } st.att = (st.att || 0) + 1; st.last = { pct: ev.pct, rows: ev.rows.map(r => [r.r.text, r.ok, r.r.hint || '']), issues: ev.issues }; const first = !W.ok[dc.id]; W.sc[dc.id] = Math.max(W.sc[dc.id] || 0, ev.pct); W.ok[dc.id] = 1; const pass = ev.pct >= (+dc.pass || 70); if (pass || st.att >= att) st.final = 1; if (first) addPts(Math.round((+dc.points || 10) * ev.pct / 100), 'report'); sfx(pass ? 'badge' : 'ok'); buzz(pass ? [20, 30, 20] : 15); autoTasks(); saveAll(); refreshAll(); open('docs', dc.id); X.fire(o.triggers, 'docSubmitted'); }; tools.appendChild(sb); }
      right.appendChild(tools);
      if (st.last) { const fb = el('div', 'wp-fb'); const pass = st.last.pct >= (+dc.pass || 70); fb.appendChild(el('div', 'wp-score ' + (pass ? 'good' : 'warn'), st.last.pct + '%')); fb.appendChild(el('b', null, pass ? 'Meets the standard' : 'Needs more work' + (st.att < att ? ' — you can revise and resubmit (' + (att - st.att) + ' left)' : ''))); const ul = el('ul', 'wp-check'); st.last.rows.forEach(r => ul.appendChild(el('li', r[1] ? 'ok' : 'no', (r[1] ? '✓ ' : '✗ ') + r[0] + (!r[1] && r[2] ? ' — ' + r[2] : '')))); st.last.issues.forEach(i => ul.appendChild(el('li', 'no', '✗ ' + i))); fb.appendChild(ul); if (dc.feedback) fb.appendChild(el('p', 'wp-coach ok', X.tpl(dc.feedback))); if (dc.exemplar && (st.final || locked)) { const dt = el('details', 'wp-ex'); dt.appendChild(el('summary', null, 'See a model answer')); dt.appendChild(el('div', 'wp-msg', dc.exemplar)); fb.appendChild(dt); } right.appendChild(fb); }
    }
    // ---- notes / files ----
    function vNotes() {
      main.appendChild(el('h3', 'wp-h', 'My notes')); if (cfg.notesHint) main.appendChild(el('p', 'wp-sub', X.tpl(cfg.notesHint))); const ta = el('textarea', 'wp-ta big'); ta.value = W.notes || cfg.notesTemplate || ''; if (!W.notes && cfg.notesTemplate) W.notes = cfg.notesTemplate; ta.oninput = () => { W.notes = ta.value; wc.textContent = words(ta.value) + ' words · saved on this device'; saveAll(); }; ta.setAttribute('aria-label', 'Notes'); const wc = el('small', 'wp-wc', words(ta.value) + ' words · saved on this device'); const ex = el('button', 'wp-btn sm alt', '⬇ Export notes (.txt)'); ex.type = 'button'; ex.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([W.notes || ''], { type: 'text/plain' })); a.download = 'my-notes.txt'; a.click(); }; main.append(ta, wc, ex);
    }
    function vFiles() { main.appendChild(el('h3', 'wp-h', 'Files and resources')); const L = el('div', 'wp-cards'); files().forEach(f => { const c = el('div', 'wp-card'); c.appendChild(el('b', null, '📁 ' + (f.label || 'File'))); if (f.text) c.appendChild(el('p', null, X.tpl(f.text))); if (f.src && /\.(mp4|webm|mov)(\?|$)/i.test(f.src + '') || f.video) { const v = mediaBox({ src: f.src, id: f.id || f.label, title: f.label }); if (v) c.appendChild(v); } else if (f.src) { const a = el('a', 'wp-btn sm', 'Open'); a.href = f.src; a.target = '_blank'; a.rel = 'noopener'; a.download = f.label || ''; c.appendChild(a); } L.appendChild(c); }); main.appendChild(L); }
    // ---- day flow and ending ----
    function dayIntro() { if (W.seenDay === W.day || W.finished) return; const dd = days[Math.min(W.day, days.length - 1)]; if (!dd.intro && W.day === 0 && !cfg.welcome) { W.seenDay = W.day; return; } const ov = el('div', 'wp-ov'), card = el('div', 'wp-ovc'); card.append(el('small', null, 'Day ' + (W.day + 1) + ' of ' + days.length), el('h3', null, dd.label || ('Day ' + (W.day + 1))), el('p', null, X.tpl(dd.intro || (W.day === 0 ? cfg.welcome : '') || ''))); const nw = []; const ne = emails().filter(e => (e.day || 0) === W.day).length, nm = meets().filter(m => (m.day || 0) === W.day).length, nt = tasks().filter(t => (t.day || 0) === W.day).length; if (ne) nw.push(ne + ' message' + (ne > 1 ? 's' : '')); if (nm) nw.push(nm + ' meeting' + (nm > 1 ? 's' : '')); if (nt) nw.push(nt + ' task' + (nt > 1 ? 's' : '')); if (nw.length) card.appendChild(el('p', 'wp-sub', 'New today: ' + nw.join(', '))); const b = el('button', 'wp-btn', 'Start the day'); b.type = 'button'; b.onclick = () => { W.seenDay = W.day; saveAll(); ov.remove(); }; card.appendChild(b); ov.appendChild(card); root.appendChild(ov); sfx('level'); setTimeout(() => b.focus(), 30); }
    function endDay() {
      const open2 = dueToday(); const go = () => { autoTasks(); (cfg.tasks || []).forEach(t => { if (!W.ok[t.id] && t.due != null && t.due !== '' && +t.due <= W.day) W.late[t.id] = W.late[t.id] || 0; }); if (W.day >= days.length - 1) return finish(); W.day++; saveAll(); sfx('level'); refreshAll(); open(appList().some(a => a[0] === W.app) ? W.app : (appList()[0] || [])[0]); dayIntro(); };
      if (open2.length) { const ov = el('div', 'wp-ov'), c = el('div', 'wp-ovc'); c.append(el('h3', null, 'Before you go…'), el('p', null, 'These are due today and not finished: ' + open2.map(t => t.title).join(', ') + '.')); const a = el('button', 'wp-btn', 'Keep working'); a.type = 'button'; a.onclick = () => ov.remove(); const b = el('button', 'wp-btn alt', 'End the day anyway'); b.type = 'button'; b.onclick = () => { ov.remove(); go(); }; c.append(a, b); ov.appendChild(c); root.appendChild(ov); return; } go();
    }
    function finish() {
      if (W.finished) return; const wt = Object.assign({ tasks: 30, docs: 40, meetings: 30 }, cfg.weights || {}); const T = (cfg.tasks || []).filter(t => t.required !== false), D = cfg.docs || [], M = cfg.meetings || [];
      const tScore = T.length ? T.reduce((n, t) => n + (W.ok[t.id] ? (W.late[t.id] ? .5 : 1) : 0), 0) / T.length : 1, dScore = D.length ? D.reduce((n, x) => n + (W.sc[x.id] || 0) / 100, 0) / D.length : 1, mScore = M.length ? M.reduce((n, m) => { const r = W.mt[m.id]; if (!r) return n; const obj = r[1] ? r[0] / r[1] : 1; return n + (obj + r[2] / 100) / 2; }, 0) / M.length : 1;
      const tot = (T.length ? +wt.tasks : 0) + (D.length ? +wt.docs : 0) + (M.length ? +wt.meetings : 0) || 1; const score = Math.round(((T.length ? tScore * wt.tasks : 0) + (D.length ? dScore * wt.docs : 0) + (M.length ? mScore * wt.meetings : 0)) / tot * 100);
      const pass = score >= (+cfg.passScore || 70); const ends = (cfg.endings || []).slice().sort((a, b) => b.min - a.min); const en = ends.find(e => score >= +e.min) || { title: pass ? 'Well done' : 'Keep practising', text: pass ? 'You handled the week professionally.' : 'Review the feedback and try again.' };
      W.finished = { score, res: pass ? 'win' : 'lose', en, tScore, dScore, mScore }; X.st.vars.WorkScore = score; X.st.vars.SimResult = pass ? 'win' : 'lose'; addPts(0); const gg = gs(), k = 'sim:' + o.id; if (!gg.cd.includes(k)) { gg.cd.push(k); gg.s++; award(pass ? (+cfg.points || 0) : 0, pass ? 'internship' : ''); } saveAll(); sfx(pass ? 'badge' : 'ok'); if (pass) confetti(); buzz(pass ? [30, 40, 30, 40, 60] : 20); report(); X.fire(o.triggers, 'simEnds');
    }
    function report() {
      const F = W.finished; if (!F) return; head(); rail.innerHTML = ''; appList().forEach(([id, ic, lab]) => { const b = el('button', 'wp-app', ''); b.type = 'button'; b.append(el('span', 'wp-ic', ic), el('small', null, lab)); b.onclick = () => { W.app = id; open(id); }; rail.appendChild(b); }); main.innerHTML = ''; main.classList.remove('wp-in'); void main.offsetWidth; main.classList.add('wp-in');
      const c = el('div', 'wp-final'); c.append(el('div', 'wp-score ' + (F.res === 'win' ? 'good' : 'warn'), F.score + '%'), el('h3', null, F.en.title), el('p', null, X.tpl(F.en.text || '')));
      const rows = [['Tasks', F.tScore], ['Reports', F.dScore], ['Meetings', F.mScore]]; const g = el('div', 'wp-bars'); rows.forEach(([l, v]) => { const r = el('div', 'wp-bar2'); r.append(el('span', null, l), (() => { const t = el('div'); const f = el('i'); f.style.width = Math.round(v * 100) + '%'; t.appendChild(f); return t; })(), el('b', null, Math.round(v * 100) + '%')); g.appendChild(r); }); c.appendChild(g); const pf = el('button', 'wp-btn sm alt', '⬇ Download my portfolio'); pf.type = 'button'; pf.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([portfolioHtml()], { type: 'text/html' })); a.download = 'portfolio.html'; a.click(); }; c.appendChild(pf);
      const sk = cfg.skills || []; if (sk.length) { const max = {}; (cfg.meetings || []).forEach(m => (m.beats || []).forEach(b => { const best = {}; (b.choices || []).forEach(ch => Object.keys(ch.skills || {}).forEach(k => { best[k] = Math.max(best[k] || 0, +ch.skills[k] || 0); })); Object.keys(best).forEach(k => max[k] = (max[k] || 0) + best[k]); })); (cfg.emails || []).forEach(e => { const best = {}; (e.reply || []).forEach(ch => Object.keys(ch.skills || {}).forEach(k => { best[k] = Math.max(best[k] || 0, +ch.skills[k] || 0); })); Object.keys(best).forEach(k => max[k] = (max[k] || 0) + best[k]); }); c.appendChild(el('div', 'wp-lab', 'Professional skills')); const g2 = el('div', 'wp-bars'); sk.forEach(s => { const m = max[s.id] || 0, v = m ? Math.max(0, Math.min(1, (W.skills[s.id] || 0) / m)) : 0; if (!m) return; const r = el('div', 'wp-bar2'); r.append(el('span', null, s.name), (() => { const t = el('div'); const f = el('i'); f.style.width = Math.round(v * 100) + '%'; t.appendChild(f); return t; })(), el('b', null, Math.round(v * 100) + '%')); g2.appendChild(r); }); c.appendChild(g2); }
      const rs = el('button', 'wp-btn alt', 'Start again'); rs.type = 'button'; rs.onclick = () => { delete core[o.id]; try { localStorage.removeItem(LK); } catch (e) {} S[o.id] = null; X.refresh(); work(o, d); }; c.appendChild(rs); main.appendChild(c);
    }
    autoTasks(); head(); railDraw(); if (W.finished) report(); else { const first = appList(); open(W.app && first.some(a => a[0] === W.app) ? W.app : (first[0] || [])[0]); dayIntro(); }
  }

  // ---------- engagement layer (feedback, celebration, shortcuts) ----------
  const E = () => (X && X.C.engage) || {};
  const qs = { streak: 0 }, shown = {};
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function afterQuiz(ok) {
    const host = document.getElementById('quiz'); if (!host || !X) return; const e = E(); qs.streak = ok ? qs.streak + 1 : 0;
    if (e.micro !== false) { host.classList.remove('fx-ok', 'fx-bad'); void host.offsetWidth; host.classList.add(ok ? 'fx-ok' : 'fx-bad'); }
    sfx(ok ? 'ok' : 'bad'); buzz(ok ? 15 : [30, 40, 30]);
    if (e.cheer !== false) { const fb = host.querySelector('.fb'); if (fb && !fb.hidden) { const line = ok ? (qs.streak >= 3 ? '🔥 ' + qs.streak + ' in a row!' : pick(['Nice work!', 'Spot on!', 'Exactly right.', 'Great thinking.'])) : pick(['Good try. Check the feedback and keep going.', 'Not this time, and that is how we learn.']); const s = X.el('span', 'cheer', line); fb.appendChild(s); } }
    if (ok && qs.streak === 5) confetti();
  }
  function decorateResults(resEl, t, pass) {
    if (!X || E().micro === false) return; const big = resEl.querySelector('.big'); if (big && t && t.n) { big.classList.add('fx-ok'); setTimeout(() => big.classList.remove('fx-ok'), 900); }
    if (E().celebrate !== false && t && t.n && (pass || t.pct === 100)) { confetti(true); sfx('badge'); buzz([30, 40, 60]); }
    const g = G(); if (g) { const v = X.st.vars, lv = levelOf(+v.Points || 0), box = X.el('div', 'gm-sum'); box.append(X.el('div', null, '⭐ ' + (+v.Points || 0) + ' points'), X.el('div', null, 'Level ' + (lv.i + 1) + ' · ' + lv.name), X.el('div', null, '🏅 ' + gs().b.length + ' of ' + (g.badges || []).length + ' badges')); const first = resEl.querySelector('button'); resEl.insertBefore(box, first); }
  }
  function milestone() {
    if (!X || E().milestones === false || (X.C.slides || []).length < 6) return; const pct = Math.round(X.st.visited.length / X.C.slides.length * 100);
    [[25, 'Great start: a quarter done'], [50, 'Halfway there!'], [75, 'Three quarters done. Nearly there'], [100, 'You have seen everything!']].forEach(([n, m]) => { if (pct >= n && !shown[n]) { shown[n] = 1; if (X.st.visited.length > 2) { toastBox('🎯 ' + m, 'gm-lvup'); sfx('level'); if (n === 100 && E().celebrate !== false) confetti(true); } } });
  }
  function engageInit() {
    if (engageInit.done) return; engageInit.done = true;
    document.addEventListener('pointerdown', e => { if (E().micro === false) return; const t = e.target.closest && e.target.closest('.cf-obj.act, .iv-btn, .wp-btn, .sim-choice, .wp-choice, .fx-buy, .fx-sell'); if (t) { t.classList.remove('fx-press'); void t.offsetWidth; t.classList.add('fx-press'); setTimeout(() => t.classList.remove('fx-press'), 350); } }, true);
    document.addEventListener('keydown', e => { if (E().keys === false || e.ctrlKey || e.metaKey || e.altKey) return; const q = document.getElementById('quiz'); if (!q || q.hidden || /TEXTAREA|SELECT/.test((e.target || {}).tagName || '') || ((e.target || {}).tagName === 'INPUT' && !/radio|checkbox/.test(e.target.type))) return;
      if (/^[1-9]$/.test(e.key)) { const l = q.querySelectorAll('label.opt')[+e.key - 1]; if (l) { e.preventDefault(); l.click(); const i = l.querySelector('input'); if (i && !i.checked) i.click(); } }
      else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { const bs = [...q.querySelectorAll('button:not(.hintbtn)')].filter(b => !b.disabled); const b = bs[bs.length - 1]; if (b) { e.preventDefault(); b.click(); } } });
  }


  // ---------- Accessibility layer (learner side) ----------
  // Skip link, live announcements, focus management, and a learner panel: reflowing accessible view, text size and spacing,
  // easy-read font, high contrast, stronger focus, large targets, reduced motion, no time limits, read aloud.
  const AK = 'ia-a11y'; let AS = null, aLive = null, firstSlide = true;
  const aDefault = () => ({ reflow: false, zoom: 100, space: false, font: false, hc: false, focus: false, target: false, still: false, noTime: false });
  function aLoad() { if (AS) return AS; AS = aDefault(); let had = false; try { const j = localStorage.getItem(AK); if (j) { had = true; Object.assign(AS, JSON.parse(j)); } } catch (e) {} if (!had && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) AS.still = true; return AS; }
  function aSave() { try { localStorage.setItem(AK, JSON.stringify(AS)); } catch (e) {} }
  function say(msg) { if (!aLive) return; aLive.textContent = ''; setTimeout(() => { aLive.textContent = msg; }, 60); }
  function aApply() {
    const h = document.documentElement, a = aLoad(); h.classList.toggle('a11y-reflow', !!a.reflow); h.classList.toggle('a11y-space', !!a.space); h.classList.toggle('a11y-font', !!a.font); h.classList.toggle('a11y-hc', !!a.hc); h.classList.toggle('a11y-focus', !!a.focus); h.classList.toggle('a11y-target', !!a.target); h.classList.toggle('a11y-still', !!a.still);
    h.style.setProperty('--az', String((+a.zoom || 100) / 100)); if (X && X.refresh) try { window.dispatchEvent(new Event('resize')); } catch (e) {}
  }
  function slideText() { const st = document.getElementById('stage'); return st ? Array.from(st.querySelectorAll('.cf-obj:not([aria-hidden="true"])')).map(e => e.getAttribute('aria-label') && !e.textContent.trim() ? e.getAttribute('aria-label') : e.textContent.trim()).filter(Boolean).join('. ') : ''; }
  function aPanel() {
    const old = document.getElementById('a11y-panel'); if (old) { old.remove(); const b0 = document.getElementById('a11y-btn'); if (b0) { b0.setAttribute('aria-expanded', 'false'); b0.focus(); } return; }
    const a = aLoad(), d = X.el('div'); d.id = 'a11y-panel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Accessibility options');
    d.appendChild(X.el('h2', null, 'Accessibility options'));
    const row = (key, label, hint) => { const l = X.el('label', 'a11y-row'), i = X.el('input'); i.type = 'checkbox'; i.checked = !!a[key]; i.onchange = () => { a[key] = i.checked; aSave(); aApply(); say(label + (i.checked ? ' on' : ' off')); }; l.append(i, X.el('span', null, label)); if (hint) l.appendChild(X.el('small', null, hint)); d.appendChild(l); };
    row('reflow', 'Accessible view', 'One column that reflows. Works at any zoom.'); const zl = X.el('label', 'a11y-row'), zr = X.el('input'); zr.type = 'range'; zr.min = 100; zr.max = 250; zr.step = 25; zr.value = a.zoom; zr.setAttribute('aria-label', 'Text size'); const zv = X.el('span', null, 'Text size ' + a.zoom + '%'); zr.oninput = () => { a.zoom = +zr.value; zv.textContent = 'Text size ' + a.zoom + '%'; if (a.zoom > 100 && !a.reflow) { a.reflow = true; d.querySelector('input').checked = true; } aSave(); aApply(); }; zl.append(zv, zr); d.appendChild(zl);
    row('space', 'Wider text spacing'); row('font', 'Easy-read font'); row('hc', 'High contrast'); row('focus', 'Stronger focus outline'); row('target', 'Larger buttons'); row('still', 'Reduce motion'); row('noTime', 'Remove time limits');
    const rb = X.el('button', 'a11y-btn2', 'Read this slide aloud'); rb.type = 'button'; rb.onclick = () => { if (!window.speechSynthesis) return say('Read aloud is not available in this browser'); if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; } const u = new SpeechSynthesisUtterance(slideText()); u.lang = (X.C && X.C.lang) || 'en'; speechSynthesis.speak(u); }; d.appendChild(rb);
    const rs = X.el('button', 'a11y-btn2', 'Reset'); rs.type = 'button'; rs.onclick = () => { AS = aDefault(); aSave(); aApply(); d.remove(); aPanel(); }; const cl = X.el('button', 'a11y-btn2 pri', 'Close'); cl.type = 'button'; cl.onclick = () => aPanel(); d.append(rs, cl);
    d.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); aPanel(); } else if (e.key === 'Tab') { const f = Array.from(d.querySelectorAll('input,button')), i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } };
    document.body.appendChild(d); const b = document.getElementById('a11y-btn'); if (b) b.setAttribute('aria-expanded', 'true'); d.querySelector('input').focus();
  }
  function a11yInit() {
    if (a11yInit.done) return; a11yInit.done = true; aLoad();
    if (!document.querySelector('.skip-link')) { const sk = X.el('a', 'skip-link', 'Skip to slide content'); sk.href = '#stage'; sk.onclick = e => { e.preventDefault(); const st = document.getElementById('stage'); if (st) { st.tabIndex = -1; st.focus(); } }; document.body.insertBefore(sk, document.body.firstChild); }
    aLive = X.el('div'); aLive.id = 'a11y-live'; aLive.setAttribute('role', 'status'); aLive.setAttribute('aria-live', 'polite'); aLive.setAttribute('aria-atomic', 'true'); document.body.appendChild(aLive);
    const bar = document.getElementById('bar'); if (bar && !document.getElementById('a11y-btn')) { const b = X.el('button'); b.id = 'a11y-btn'; b.type = 'button'; b.setAttribute('aria-label', 'Accessibility options'); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="4.5" r="1.8"/><path d="M5 9h14M12 9v5M8 21l4-7 4 7"/></svg>'; b.onclick = aPanel; bar.appendChild(b); }
    new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.matches && n.matches('.fb, .gm-toast, .wp-toast, .iv-fb') && n.textContent.trim()) say(n.textContent.trim()); })); }).observe(document.body, { childList: true, subtree: true });
    aApply();
  }
  function slideChanged(title, n, total) { if (!aLive) return; if (firstSlide) { firstSlide = false; return; } say('Slide ' + n + ' of ' + total + ': ' + title); const st = document.getElementById('stage'); if (st) { st.tabIndex = -1; try { st.focus({ preventScroll: true }); } catch (e) {} } }

  // ---------- VR ----------
  function normalizeEmbed(u) {
    u = String(u || '').trim(); if (!/^https:\/\//i.test(u)) return ''; let m;
    if ((m = /^https:\/\/(?:www\.)?youtube\.com\/watch\?v=([\w-]{6,})/i.exec(u))) return 'https://www.youtube.com/embed/' + m[1];
    if ((m = /^https:\/\/youtu\.be\/([\w-]{6,})/i.exec(u))) return 'https://www.youtube.com/embed/' + m[1];
    if ((m = /^https:\/\/sketchfab\.com\/3d-models\/[\w-]*?([0-9a-f]{32})(?:[?#].*)?$/i.exec(u))) return 'https://sketchfab.com/models/' + m[1] + '/embed';
    if ((m = /^https:\/\/vimeo\.com\/(\d+)/i.exec(u))) return 'https://player.vimeo.com/video/' + m[1];
    return u;
  }
  const VS = 'attribute vec3 p;attribute vec2 t;uniform mat4 m;varying vec2 v;void main(){v=t;gl_Position=m*vec4(p,1.0);}';
  const FS = 'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}';
  function sphere(gl) {
    const NL = 48, NO = 96, pos = [], uv = [], idx = [];
    for (let a = 0; a <= NL; a++) { const th = a * Math.PI / NL, st = Math.sin(th), ct = Math.cos(th); for (let b = 0; b <= NO; b++) { const ph = (b / NO - .5) * 2 * Math.PI; pos.push(Math.cos(ph) * st, ct, Math.sin(ph) * st); uv.push(b / NO, a / NL); } }
    for (let a = 0; a < NL; a++) for (let b = 0; b < NO; b++) { const f = a * (NO + 1) + b, s = f + NO + 1; idx.push(f, s, f + 1, s, s + 1, f + 1); }
    const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    const tb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); return { pb, tb, ib, n: idx.length };
  }
  function hotspotAct(h, ui) {
    const el = X.el, a = h.action || 'info';
    if (a === 'info') { const p = el('div', 'vr-info'); p.append(el('b', null, h.label || ''), el('p', null, X.tpl(h.text || ''))); const c = el('button', 'vr-btn', '✕'); c.setAttribute('aria-label', 'Close'); c.onclick = () => p.remove(); p.appendChild(c); const old = ui.querySelector('.vr-info'); if (old) old.remove(); ui.appendChild(p); }
    else if (a === 'url' && /^https?:/i.test(h.url || '')) window.open(h.url, '_blank', 'noopener'); else if (a === 'goto') act('goto', { slide: h.slide }); else if (a === 'showLayer') act('showLayer', { layer: h.layer }); else if (a === 'next') act('next');
  }
  function pano(o, d, cfg, isVideo) {
    const el = X.el, cv = el('canvas', 'vr-cv'); cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', (o.alt || o.name || '360 view') + '. Drag or use the arrow keys to look around.'); d.appendChild(cv);
    const gl = cv.getContext('webgl', { antialias: true }) || cv.getContext('experimental-webgl');
    if (!gl) { const im = el('img'); im.src = o.src || ''; im.alt = o.alt || ''; im.style.cssText = 'width:100%;height:100%;object-fit:cover'; d.innerHTML = ''; d.appendChild(im); d.appendChild(el('div', 'vr-note', '3D view is not supported in this browser.')); return; }
    const mk = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const sp = sphere(gl), lp = gl.getAttribLocation(pr, 'p'), lt = gl.getAttribLocation(pr, 't'), lm = gl.getUniformLocation(pr, 'm');
    gl.bindBuffer(gl.ARRAY_BUFFER, sp.pb); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, sp.tb); gl.enableVertexAttribArray(lt); gl.vertexAttribPointer(lt, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sp.ib);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 20, 40, 255]));
    const KV = (X.st.vrv = X.st.vrv || {}); const V = KV[o.id] || (KV[o.id] = { yaw: +cfg.yaw || 0, pitch: +cfg.pitch || 0, fov: clamp(+cfg.fov || 75, 30, 110) }); const hot = (cfg.hotspots || []); let src = null, ready = false, drag = null, auto = cfg.autorotate !== false, gyro = false, alive = true;
    const upload = () => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); ready = true; } catch (e) { ready = false; } };
    if (isVideo) { src = document.createElement('video'); src.src = o.src || ''; src.crossOrigin = 'anonymous'; src.loop = !!cfg.loop; src.muted = X.st.muted; src.playsInline = true; src.setAttribute('playsinline', ''); src.preload = 'auto'; X.st.media[o.id + ':vr'] = src; }
    else { src = new Image(); src.onload = () => { upload(); o._vrReady = true; cv.dataset.ready = '1'; }; src.src = o.src || ''; }
    // overlay controls + hotspots
    const ui = el('div', 'vr-ui'); d.appendChild(ui); const hs = hot.map((h, i) => { const b = el('button', 'vr-hot', h.label || '●'); b.type = 'button'; b.setAttribute('aria-label', h.label || 'Hotspot ' + (i + 1)); b.onclick = e => { e.stopPropagation(); hotAct(h); }; ui.appendChild(b); return b; });
    const bar = el('div', 'vr-bar'); ui.appendChild(bar);
    const B = (txt, label, fn) => { const b = el('button', 'vr-btn', txt); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = e => { e.stopPropagation(); fn(b); }; bar.appendChild(b); return b; };
    if (isVideo) B('▶', 'Play or pause', b => { if (src.paused) { src.play().catch(() => {}); b.textContent = '❚❚'; } else { src.pause(); b.textContent = '▶'; } });
    B('+', 'Zoom in', () => { V.fov = clamp(V.fov - 8, 30, 110); }); B('−', 'Zoom out', () => { V.fov = clamp(V.fov + 8, 30, 110); }); B('⟳', 'Toggle auto-rotate', () => { auto = !auto; });
    if (window.DeviceOrientationEvent) B('📱', 'Use device motion', async () => { try { if (DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return; } gyro = !gyro; auto = false; } catch (e) {} });
    B('⛶', 'Full screen', () => { const f = d.requestFullscreen || d.webkitRequestFullscreen; if (f) f.call(d); });
    const hotAct = h => hotspotAct(h, ui);
    const down = e => { drag = { x: e.clientX, y: e.clientY }; auto = false; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
    const move = e => { if (!drag) return; const k = V.fov / cv.clientHeight; V.yaw -= (e.clientX - drag.x) * k * Math.PI / 180; V.pitch += (e.clientY - drag.y) * k * Math.PI / 180; drag.x = e.clientX; drag.y = e.clientY; V.pitch = clamp(V.pitch, -1.5, 1.5); };
    const up = () => { drag = null; }; cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); V.fov = clamp(V.fov + e.deltaY * .05, 30, 110); }, { passive: false });
    cv.addEventListener('keydown', e => { const s = .08; if (e.key === 'ArrowLeft') V.yaw -= s; else if (e.key === 'ArrowRight') V.yaw += s; else if (e.key === 'ArrowUp') V.pitch = clamp(V.pitch + s, -1.5, 1.5); else if (e.key === 'ArrowDown') V.pitch = clamp(V.pitch - s, -1.5, 1.5); else if (e.key === '+' || e.key === '=') V.fov = clamp(V.fov - 6, 30, 110); else if (e.key === '-') V.fov = clamp(V.fov + 6, 30, 110); else return; e.preventDefault(); auto = false; });
    window.addEventListener('deviceorientation', e => { if (!gyro || e.alpha == null) return; V.yaw = -(e.alpha || 0) * Math.PI / 180; V.pitch = clamp(((e.beta || 90) - 90) * Math.PI / 180, -1.5, 1.5); });
    const basis = () => { const cp = Math.cos(V.pitch), sp2 = Math.sin(V.pitch), cy = Math.cos(V.yaw), sy = Math.sin(V.yaw); const f = [cp * cy, sp2, cp * sy], r = [-sy, 0, cy]; const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; return { f, r, u }; };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const proj = (yaw, pitch, aspect) => { const B = basis(), dir = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)]; const df = dot(dir, B.f); if (df <= 0.01) return null; const k = 1 / Math.tan(V.fov * Math.PI / 360); return { x: dot(dir, B.r) / df * k / aspect, y: dot(dir, B.u) / df * k }; };
    function mat(aspect) {
      const f = 1 / Math.tan(V.fov * Math.PI / 360), n = .1, fr = 10, B = basis(); const [rx, ry, rz] = B.r, [ux, uy, uz] = B.u, [fx, fy, fz] = B.f;
      const R = [rx, ux, -fx, 0, ry, uy, -fy, 0, rz, uz, -fz, 0, 0, 0, 0, 1];
      const P = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]; const out = new Float32Array(16);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + j] * R[i * 4 + k]; out[i * 4 + j] = s; } return out;
    }
    let last = performance.now();
    function frame(now) {
      if (!alive) return; if (!d.isConnected) { alive = false; try { const ex = gl.getExtension('WEBGL_lose_context'); if (ex) ex.loseContext(); } catch (e) {} if (isVideo) { try { src.pause(); } catch (e) {} } return; }
      const dt = Math.min(.1, (now - last) / 1000); last = now; const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (w && h) { if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } gl.viewport(0, 0, cv.width, cv.height);
        if (auto && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) V.yaw += dt * .12;
        if (isVideo && src.readyState >= 2) upload();
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniformMatrix4fv(lm, false, mat(w / h)); gl.drawElements(gl.TRIANGLES, sp.n, gl.UNSIGNED_SHORT, 0);
        hot.forEach((hh, i) => { const p = proj((+hh.yaw || 0) * Math.PI / 180, (+hh.pitch || 0) * Math.PI / 180, w / h), b = hs[i]; if (!p || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) { b.style.display = 'none'; return; } b.style.display = ''; b.style.left = ((p.x + 1) / 2 * 100) + '%'; b.style.top = ((1 - p.y) / 2 * 100) + '%'; }); }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame); o._vrView = V; d._vr = V;
  }
  function modelViewer(o, d, cfg) {
    const el = X.el; const load = () => { if (customElements.get('model-viewer')) return Promise.resolve(); if (load.p) return load.p; load.p = new Promise((res, rej) => { const tryS = (u, next) => { const s = document.createElement('script'); s.type = 'module'; s.src = u; s.onload = () => res(); s.onerror = () => next ? next() : rej(); document.head.appendChild(s); }; tryS('model-viewer.js', () => tryS('https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js')); }); return load.p; };
    const mv = document.createElement('model-viewer'); mv.setAttribute('src', o.src || ''); mv.setAttribute('alt', o.alt || o.name || '3D model'); mv.setAttribute('camera-controls', ''); mv.setAttribute('touch-action', 'pan-y'); if (cfg.autorotate !== false) mv.setAttribute('auto-rotate', ''); if (cfg.ar !== false) mv.setAttribute('ar', ''); mv.setAttribute('shadow-intensity', '1'); if (cfg.bg) mv.style.background = cfg.bg; mv.style.cssText += 'width:100%;height:100%';
    d.appendChild(mv); const mui = el('div', 'vr-ui'); d.appendChild(mui);
    (cfg.hotspots || []).forEach((h, i) => { if (!h.pos) return; const b = el('button', 'vr-pin', String(i + 1)); b.type = 'button'; b.slot = 'hotspot-' + i; b.setAttribute('data-position', h.pos); if (h.normal) b.setAttribute('data-normal', h.normal); b.setAttribute('data-visibility-attribute', 'visible'); b.setAttribute('aria-label', h.label || 'Hotspot ' + (i + 1)); b.title = h.label || ''; if (h.label) { const t = el('span', 'vr-pt', h.label); b.appendChild(t); } b.onclick = e => { e.stopPropagation(); hotspotAct(h, mui); }; mv.appendChild(b); });
    load().catch(() => { d.innerHTML = ''; d.appendChild(el('div', 'vr-note', '3D model viewer could not load. It needs the bundled viewer file or an internet connection.')); });
  }
  function vr(o, d) {
    const el = X.el, cfg = o.vr || {}, k = cfg.kind || 'pano'; d.innerHTML = ''; d.style.overflow = 'hidden'; d.style.background = '#0b1020'; d.classList.add('vr-' + k);
    if (k === 'embed') { const u = normalizeEmbed(cfg.url); if (!u) { d.appendChild(el('div', 'vr-note', 'Add a secure https:// address in the Format pane.')); return; } const f = el('iframe'); f.src = u; f.title = o.alt || o.name || 'VR content'; f.setAttribute('allow', 'xr-spatial-tracking; accelerometer; gyroscope; fullscreen; autoplay; magnetometer; picture-in-picture'); f.setAttribute('allowfullscreen', ''); f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-forms allow-presentation'); f.setAttribute('loading', 'lazy'); d.appendChild(f); return; }
    if (!o.src) { d.appendChild(el('div', 'vr-note', 'Upload a file in the Format pane.')); return; }
    if (k === 'model') return modelViewer(o, d, cfg);
    return pano(o, d, cfg, k === 'panovideo');
  }

  root.Interact = {
    bind(ctx) { X = ctx; }, init() { initGame(); engageInit(); a11yInit(); }, a11y: () => aLoad(), say, slideChanged, work, afterQuiz, decorateResults, sfx, buzz, evalExpr, normalizeEmbed, award, onQuiz, onSlide, video, sim, vr, showBadges, parseBars, genBars,
    levelOf, ruleText, get on() { return !!G(); }, stats: () => X ? gs() : null
  };
})(typeof window !== 'undefined' ? window : globalThis);
