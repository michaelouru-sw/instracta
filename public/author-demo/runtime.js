/* Instracta Author runtime: layers, states, triggers, variables, timeline, animation, media, drag-and-drop,
   slider/dial/input, quiz types, question banks, results, player chrome, SCORM / xAPI / cmi5 reporting, mobile layout. */
(function () {
  const C = window.COURSE, S = window.SCORM, LRS = window.LRS, set = C.settings, PL = C.player || {}, SH = (PL.show || {});
  const $ = id => document.getElementById(id);
  const stage = $('stage'), wrap = $('wrap'), layersEl = $('layers'), quizEl = $('quiz'), resEl = $('results'), toastEl = $('toast'), pop = $('pop'), bar = $('bar');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = Date.now();
  const st = { cur: 0, order: [], visited: [], vars: {}, q: {}, layers: {}, ostate: {}, pos: {}, dd: {}, moved: {}, shown: {}, intro: {}, media: {}, k: 1, muted: false, cc: true, depth: 0, done: false, sentFinal: '' };
  const mobile = () => !!(set.mobile && set.mobile.enabled && window.innerWidth <= 700 && window.innerHeight > window.innerWidth);
  let W, H, MOB = false;

  // ---------- helpers ----------
  const conv = (v, t) => t === 'number' ? (Number(v) || 0) : t === 'boolean' ? (v === true || v === 'true') : (v == null ? '' : String(v));
  (C.variables || []).forEach(v => st.vars[v.name] = conv(v.default, v.type));
  const typeOf = n => ((C.variables || []).find(v => v.name === n) || {}).type;
  const slide = () => C.slides[st.order[st.cur]];
  const tpl = s => String(s == null ? '' : s).replace(/%([A-Za-z_]\w*)%/g, (m, n) => n in st.vars ? st.vars[n] : m);
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const seededShuffle = (a, seed) => { let x = hash(seed) || 1; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const learnerSeed = () => { let id = ''; try { id = (window.API && API.LMSGetValue && API.LMSGetValue('cmi.core.student_id')) || (window.API_1484_11 && API_1484_11.GetValue('cmi.learner_id')) || ''; } catch (e) {} if (!id) { try { id = localStorage.getItem('ia-lid'); if (!id) { id = Math.random().toString(36).slice(2); localStorage.setItem('ia-lid', id); } } catch (e) { id = 'anon'; } } return String(id); };
  window.IA_learnerSeed = () => learnerSeed();
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const svg = p => '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>';
  const IC = { menu: 'M3 6h18M3 12h18M3 18h18', back: 'M15 18l-6-6 6-6', next: 'M9 18l6-6-6-6', play: 'M6 3l14 9-14 9z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', cc: 'M3 5h18v14H3zM10 10a2 2 0 100 4M17 10a2 2 0 100 4',
    vol: 'M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 010 7', mute: 'M11 5L6 9H2v6h4l5 4zM23 9l-6 6M17 9l6 6', clip: 'M21 12l-9 9a5 5 0 01-7-7l9-9a3 3 0 014 4l-9 9a1 1 0 01-2-2l8-8', book: 'M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5z',
    note: 'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9zM14 3v6h6M8 13h8M8 17h5', msg: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z' };

  // ---------- theme ----------
  const rs = document.documentElement.style;
  if (PL.accent) rs.setProperty('--accent', PL.accent); if (PL.bar) rs.setProperty('--bar', PL.bar); if (PL.barText) rs.setProperty('--bar-text', PL.barText);
  if (PL.font === 'serif') rs.setProperty('--cf-font', 'Georgia,"Times New Roman",serif'); else if (PL.font === 'rounded') rs.setProperty('--cf-font', '"Trebuchet MS","Segoe UI",sans-serif'); else if (PL.font && PL.font !== 'system') rs.setProperty('--cf-font', PL.font);
  document.documentElement.lang = C.lang || 'en';

  // ---------- layout ----------
  function layout() {
    MOB = mobile(); W = MOB ? set.mobile.width : set.width; H = MOB ? set.mobile.height : set.height;
    document.documentElement.classList.toggle('cf-fluid', !!set.fluid && !MOB && window.innerWidth <= 760);
    stage.style.width = W + 'px'; stage.style.height = H + 'px';
  }
  function fit() {
    const k = Math.min(wrap.clientWidth / W, wrap.clientHeight / H) || 1; st.k = k;
    stage.style.transform = 'scale(' + k + ')';
    stage.style.left = Math.max(0, (wrap.clientWidth - W * k) / 2) + 'px'; stage.style.top = Math.max(0, (wrap.clientHeight - H * k) / 2) + 'px';
  }
  let lastMob = null;
  window.addEventListener('resize', () => { const m = mobile(); layout(); fit(); if (m !== lastMob) { lastMob = m; renderLayers(); } });
  function geom(o) {
    if (!MOB) return o;
    if (o.mv) return Object.assign({}, o, o.mv);
    const f = set.mobile.width / set.width;
    return Object.assign({}, o, { x: o.x * f, y: o.y * f, w: o.w * f, h: o.h * f });
  }

  // ---------- persistence ----------
  function stateJson() { const q = {}; Object.keys(st.q).forEach(k => q[k] = [st.q[k].score, st.q[k].tries]); return JSON.stringify({ c: st.cur, o: st.order, v: st.visited, x: st.vars, q }); }
  function save() { const j = stateJson(); if (S.ok) { S.setSuspend(j); S.setLocation(String(st.cur)); S.commit(); } if (LRS && LRS.ok) LRS.putState(j); }
  function restore(j) {
    try { const d = JSON.parse(j || '{}'); if (d.o && d.o.length) st.order = d.o; if (d.v) st.visited = d.v; if (d.x) Object.assign(st.vars, d.x);
      if (d.q) Object.keys(d.q).forEach(k => st.q[k] = { score: d.q[k][0], tries: d.q[k][1], done: true }); if (typeof d.c === 'number') st.cur = Math.min(d.c, st.order.length - 1); } catch (e) {}
  }
  function buildOrder() {
    const out = [], used = {};
    C.slides.forEach((s, i) => {
      if (s.bank) { if (used[s.bank]) return; used[s.bank] = 1; const b = (C.banks || []).find(x => x.id === s.bank); let m = C.slides.map((x, j) => x.bank === s.bank ? j : -1).filter(j => j >= 0); if (b) { const tg = String(b.tags || '').toLowerCase().split(/[,;]/).map(x => x.trim()).filter(Boolean); if (tg.length) { const f = m.filter(j => { const t = String(C.slides[j].tags || '').toLowerCase().split(/[,;]/).map(x => x.trim()); return tg.some(x => t.includes(x)); }); if (f.length) m = f; } if (b.difficulty) { const f = m.filter(j => (C.slides[j].difficulty || 'medium') === b.difficulty); if (f.length) m = f; } }
        m = b && b.seed === 'learner' ? seededShuffle(m, learnerSeed() + (b.id || '')) : shuffle(m); out.push(...m.slice(0, (b && +b.draw) || m.length)); }
      else out.push(i);
    }); return out;
  }

  // ---------- scoring & reporting ----------
  const isGradedDD = s => s.graded && s.layers.some(l => l.objects.some(o => o.type === 'dragitem'));
  const isSurvey = q => q && (q.type === 'likert' || q.type === 'essay');
  const scored = () => st.order.map(i => C.slides[i]).filter(s => (s.quiz && s.quiz.question && !isSurvey(s.quiz)) || isGradedDD(s));
  const pts = s => s.quiz ? (s.quiz.points || 1) : 1;
  function totals() { let got = 0, max = 0, answered = 0; const l = scored(); l.forEach(s => { max += pts(s); const r = st.q[s.id]; if (r && r.done) { got += r.score; answered++; } }); return { got, max, answered, n: l.length, pct: max ? Math.round(got / max * 100) : 0 }; }
  function computeStatus() {
    const t = totals(), seen = st.visited.length >= st.order.length, mode = set.completion || 'visited', quizDone = t.n === 0 || t.answered === t.n, ok = t.pct >= set.passMark;
    let s = 'incomplete';
    if (mode === 'visited' && seen) s = t.n && quizDone ? (ok ? 'passed' : 'failed') : 'completed';
    if (mode === 'quiz' && quizDone && t.n) s = ok ? 'passed' : 'failed';
    if (mode === 'both' && seen && quizDone) s = t.n ? (ok ? 'passed' : 'failed') : 'completed';
    if (st.forceComplete && s === 'incomplete') s = 'completed';
    return s;
  }
  function report(final) {
    const t = totals(), status = computeStatus();
    st.vars.ResultsScore = t.pct; st.vars.ResultsPassed = status === 'passed'; st.vars.ResultsPoints = t.got; st.vars.ResultsMax = t.max; st.vars.ResultsStatus = status; st.vars.PassMark = set.passMark;
    if (S.ok) { if (t.n) S.setScore(t.pct, 0, 100); S.setStatus(status); if (final) { S.setExit(status === 'incomplete' ? 'suspend' : (S.v === '2004' ? 'normal' : '')); S.sessionTime(Date.now() - t0); } S.commit(!!final || /^(passed|failed|completed)$/.test(status)); }
    if (LRS && LRS.ok && status !== 'incomplete' && st.sentFinal !== status) { st.sentFinal = status; const res = { completion: true, score: { scaled: t.max ? t.got / t.max : 1, raw: t.got, min: 0, max: t.max } };
      if (status === 'completed') LRS.send('completed', { result: { completion: true } });
      else { LRS.send('completed', { result: { completion: true } }); res.success = status === 'passed'; LRS.send(status, { result: res }); } }
  }

  // ---------- triggers ----------
  const cmp = (a, op, b) => { const n = a !== '' && b !== '' && !isNaN(a) && !isNaN(b); if (n) { a = +a; b = +b; } if (typeof a === 'boolean') b = (b === true || b === 'true');
    return ({ '==': a == b, '!=': a != b, '>': a > b, '<': a < b, '>=': a >= b, '<=': a <= b })[op || '==']; };
  const condOk = c => !c || !c.var || cmp(st.vars[c.var], c.op, c.value);
  function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.hidden = true, 3200); }
  const findLayer = n => slide().layers.find(l => l.name === n || l.id === n);
  const findObj = id => { for (const l of slide().layers) for (const o of l.objects) if (o.id === id) return o; return null; };
  let navigated = false, changedVars = [];
  function exec(t, ctx) {
    const p = t.p || {};
    switch (t.action) {
      case 'next': navigated = true; go(st.cur + 1); break;
      case 'prev': navigated = true; go(st.cur - 1); break;
      case 'goto': { const gi = C.slides.findIndex(s => s.id === p.slide); const oi = st.order.indexOf(gi); if (oi >= 0) { navigated = true; go(oi); } break; }
      case 'showLayer': { const l = findLayer(p.layer); if (l) { st.layers[l.id] = true; st.focusLayer = l.id; } break; }
      case 'hideLayer': { const l = findLayer(p.layer); if (l) st.layers[l.id] = false; break; }
      case 'setState': st.ostate[p.obj] = p.state; break;
      case 'setVar': { const cur = st.vars[p.name], ty = typeOf(p.name); const before = cur;
        if (p.op === 'add') st.vars[p.name] = (+cur || 0) + (+p.value || 0); else if (p.op === 'toggle') st.vars[p.name] = !cur; else st.vars[p.name] = conv(tpl(p.value), ty);
        if (st.vars[p.name] !== before) changedVars.push(p.name); break; }
      case 'message': toast(tpl(p.text)); break;
      case 'url': if (/^https?:\/\//i.test(p.url || '')) window.open(p.url, '_blank', 'noopener'); break;
      case 'playMedia': { const m = st.media[p.obj]; if (m) m.play().catch(() => {}); break; }
      case 'pauseMedia': { const m = st.media[p.obj]; if (m) m.pause(); break; }
      case 'seek': { const m = st.media[p.obj]; if (m) m.currentTime = +p.time || 0; break; }
      case 'complete': st.forceComplete = true; break;
      case 'js': { const api = { getVar: n => st.vars[n], setVar: (n, v) => { const b = st.vars[n]; st.vars[n] = conv(v, typeOf(n)); if (st.vars[n] !== b) changedVars.push(n); }, next: () => { navigated = true; go(st.cur + 1); }, prev: () => { navigated = true; go(st.cur - 1); }, goTo: n => { navigated = true; go(Math.max(0, Math.min(st.order.length - 1, (+n || 1) - 1))); }, say: m => { if (window.Interact && Interact.say) Interact.say(String(m)); }, message: m => toast(String(m)), showLayer: n => { const l = findLayer(n); if (l) st.layers[l.id] = true; }, hideLayer: n => { const l = findLayer(n); if (l) st.layers[l.id] = false; }, complete: () => { st.forceComplete = true; }, slide: st.cur + 1, slides: st.order.length };
        try { new Function('api', '"use strict";' + String(p.code || ''))(api); } catch (e) { console.error('Custom JavaScript error:', e); } break; }
    }
  }
  function fire(list, on, filter) {
    navigated = false; changedVars = [];
    (list || []).filter(t => t.on === on && condOk(t.cond) && (!filter || filter(t))).forEach(t => exec(t));
    if (!navigated) { const cv = changedVars.slice(); renderLayers(); refreshText(); cv.forEach(n => varChanged(n, true)); report(false); save(); }
  }
  function allTriggers() { const out = (slide().triggers || []).slice(); slide().layers.forEach(l => { if (st.layers[l.id]) l.objects.forEach(o => (o.triggers || []).forEach(t => out.push(t))); }); return out; }
  function varChanged(name, noRender) {
    if (st.depth > 4) return; st.depth++;
    navigated = false; changedVars = [];
    allTriggers().filter(t => t.on === 'varChange' && (t.p || {}).var === name && condOk(t.cond)).forEach(t => exec(t));
    const cv = changedVars.slice();
    if (!navigated) { if (!noRender || cv.length) renderLayers(); refreshText(); cv.forEach(n => varChanged(n, true)); }
    st.depth--;
  }
  function setVarLive(name, val) { st.vars[name] = val; refreshText(); }
  const escH = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tplH = s => String(s == null ? '' : s).replace(/%([A-Za-z_]\w*)%/g, (m, n) => n in st.vars ? escH(st.vars[n]) : m);
  function refreshText() { document.querySelectorAll('[data-tpl]').forEach(e => { const v = tpl(e.dataset.tpl); if (e.textContent !== v) e.textContent = v; }); document.querySelectorAll('.rt[data-html]').forEach(e => { if (/%[A-Za-z_]\w*%/.test(e.dataset.html)) { const v = RichText.sanitize(tplH(e.dataset.html)); if (e.innerHTML !== v) e.innerHTML = v; } }); }

  // ---------- animation ----------
  function keyframes(type, out) {
    const k = { fade: [{ opacity: 0 }, { opacity: 1 }], slideUp: [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], slideLeft: [{ opacity: 0, transform: 'translateX(60px)' }, { opacity: 1, transform: 'none' }],
      slideRight: [{ opacity: 0, transform: 'translateX(-60px)' }, { opacity: 1, transform: 'none' }], zoom: [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }],
      bounce: [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.08)', offset: .7 }, { opacity: 1, transform: 'none' }] }[type];
    return k && (out ? k.slice().reverse().map(f => Object.assign({}, f)) : k);
  }
  function animate(e, spec, out) { return window.FX ? FX.play(e, spec, out, reduce) : null; }
  // run everything an object does when it appears: entrance, emphasis and motion path
  function playIn(e, o) {
    const an = o.anim || {}; animate(e, an.in, false);
    if (window.FX && an.emph && an.emph.type && an.emph.type !== 'none' && (an.emph.on || 'appear') === 'appear') FX.playEmph(e, an.emph, reduce);
    const base = [o.rot ? 'rotate(' + o.rot + 'deg)' : '', (o.style || {}).flipX ? 'scaleX(-1)' : ''].filter(Boolean).join(' ');
    if (window.FX && an.path && an.path.d && !reduce) { const a = FX.playPath(e, an.path, base, reduce); if (a && a.endOffset && !an.path.repeat0) st.moved[o.id] = { dx: a.endOffset.x, dy: a.endOffset.y }; }
    else { const mv = an.move; if (mv && e.animate && !reduce) { e.animate([{ transform: 'none' }, { transform: 'translate(' + mv.dx + 'px,' + mv.dy + 'px)' }], { duration: (mv.dur || 1) * 1000, delay: (mv.delay || 0) * 1000, fill: 'forwards', easing: 'ease-in-out' }); st.moved[o.id] = { dx: mv.dx, dy: mv.dy }; } }
  }

  // ---------- object rendering ----------
  function mediaEl(o, kind) {
    if (st.media[o.id]) return st.media[o.id];
    const m = document.createElement(kind); m.src = o.src || ''; m.preload = 'auto'; m.muted = st.muted; m.playsInline = true;
    const cfg = o[kind] || {}; if (kind === 'video' && cfg.controls) m.controls = true; if (cfg.loop) m.loop = true;
    if (kind === 'video') m.setAttribute('aria-label', o.alt || o.name);
    m.addEventListener('ended', () => fire(o.triggers, 'mediaEnds'));
    st.media[o.id] = m; return m;
  }
  function addAudioCaptions(o, m) {
    const caps = (o.audio || {}).captions || []; if (!caps.length) return;
    const c = el('div', 'cap capstage'); c.hidden = true; c.setAttribute('aria-live', 'off'); layersEl.appendChild(c);
    const upd = () => { const t = m.currentTime, cur = caps.find(x => t >= x.s && t < x.e); c.hidden = !(st.cc && cur); if (cur) c.textContent = cur.t; };
    m.addEventListener('timeupdate', upd); m.addEventListener('ended', () => { c.hidden = true; }); upd();
  }
  function addCaptions(d, o, m) {
    const caps = (o.video || {}).captions || []; if (!caps.length) return;
    const c = el('div', 'cap'); c.hidden = true; c.setAttribute('aria-live', 'off'); d.appendChild(c);
    const upd = () => { const t = m.currentTime, cur = caps.find(x => t >= x.s && t < x.e); c.hidden = !(st.cc && cur); if (cur) c.textContent = cur.t; };
    m.addEventListener('timeupdate', upd); upd();
  }
  function objEl(o0) {
    const o = geom(o0), sname = st.ostate[o0.id] || o0.state || 'Normal', sd = (o0.states || []).find(x => x.name === sname) || {};
    if (sd.hidden) return document.createComment('hidden');
    const s = Object.assign({}, o0.style, sd.style), raw = sd.text != null ? sd.text : o0.text, pos = st.pos[o0.id] || {};
    const d = el('div', 'cf-obj t-' + o0.type + (o0.fluid === 'hide' ? ' fluid-hide' : '')); d.dataset.id = o0.id;
    d.style.left = (pos.x != null ? pos.x : o.x) + 'px'; d.style.top = (pos.y != null ? pos.y : o.y) + 'px'; d.style.width = o.w + 'px'; d.style.height = o.h + 'px';
    if (s.fill) d.style.background = s.fill; if (s.color) d.style.color = s.color; if (s.fontSize) d.style.fontSize = (MOB && !o0.mv ? s.fontSize * (set.mobile.width / set.width) * 1.25 : s.fontSize) + 'px';
    if (s.radius) d.style.borderRadius = s.radius + 'px'; if (s.border) d.style.border = s.border; if (s.opacity != null) d.style.opacity = s.opacity; if (s.fontWeight) d.style.fontWeight = s.fontWeight;
    d.style.justifyContent = s.align === 'center' ? 'center' : s.align === 'right' ? 'flex-end' : 'flex-start'; if (s.align === 'center') d.style.textAlign = 'center'; if (s.align === 'right') d.style.textAlign = 'right'; if (s.align === 'justify') d.style.textAlign = 'justify';
    if (s.fontFamily) d.style.fontFamily = s.fontFamily; if (s.italic) d.style.fontStyle = 'italic'; const td = [s.underline && 'underline', s.strike && 'line-through'].filter(Boolean).join(' '); if (td) d.style.textDecoration = td;
    if (s.lineHeight) d.style.lineHeight = s.lineHeight; if (s.letterSpacing != null && s.letterSpacing !== '') d.style.letterSpacing = s.letterSpacing + 'px'; if (s.textTransform) d.style.textTransform = s.textTransform; if (s.textShadow) d.style.textShadow = s.textShadow;
    if (s.shadow) d.style.boxShadow = s.shadow; if (s.clip) d.style.clipPath = s.clip; if (s.padding != null && s.padding !== '') d.style.padding = s.padding + 'px'; if (Array.isArray(s.pad)) d.style.padding = s.pad.map(v => (+v || 0) + 'px').join(' '); if (s.overflow) d.style.overflow = s.overflow; if (s.nowrap) d.style.whiteSpace = 'pre'; if (s.bgImage) { d.style.backgroundImage = s.bgImage; } if (s.mixBlend) d.style.mixBlendMode = s.mixBlend; if (s.filter) d.style.filter = s.filter; if (s.outline) d.style.outline = s.outline; if (s.vAlign) d.style.alignItems = s.vAlign === 'middle' ? 'center' : s.vAlign === 'bottom' ? 'flex-end' : 'flex-start'; if (s.blur) d.style.filter = 'blur(' + s.blur + 'px)';
    const T = o0.type;
    if (T === 'image') { const im = el('img'); im.decoding = 'async'; im.src = o0.src || ''; im.alt = o0.alt || ''; if (s.imgFit) im.style.objectFit = s.imgFit; d.appendChild(im); }
    else if (T === 'icon') { d.innerHTML = window.RichText ? RichText.sanitizeSvg(o0.svg) : ''; const sv = d.firstChild; if (sv && sv.setAttribute) { sv.setAttribute('width', '100%'); sv.setAttribute('height', '100%'); sv.setAttribute('aria-hidden', 'true'); } d.style.alignItems = 'center'; d.style.justifyContent = 'center'; }
    else if (T === 'video') { const m = mediaEl(o0, 'video'); d.appendChild(m); addCaptions(d, o0, m); if (window.Interact && (o0.video || {}).cues && o0.video.cues.length) Interact.video(o0, d, m); }
    else if (T === 'sim') { if (window.Interact) Interact.sim(o0, d); }
    else if (T === 'vr') { if (window.Interact) Interact.vr(o0, d); }
    else if (T === 'work') { if (window.Interact) Interact.work(o0, d); }
    else if (T === 'audio') { const m = mediaEl(o0, 'audio'); d.appendChild(m); addAudioCaptions(o0, m); if ((o0.audio || {}).controls) { d.textContent = ''; d.appendChild(m); const b = el('span', null, raw); d.appendChild(b); d.classList.add('act'); d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', o0.alt || 'Play audio');
      const tg = () => m.paused ? m.play().catch(() => {}) : m.pause(); d.onclick = tg; d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } }; } else d.style.display = 'none'; }
    else if (T === 'web') { const f = el('iframe'); f.src = (o0.web || {}).url || 'about:blank'; f.setAttribute('sandbox', 'allow-scripts allow-forms allow-popups'); f.title = o0.alt || o0.name; d.appendChild(f); }
    else if (T === 'input') { const i = el('input', 'in'); i.type = 'text'; i.placeholder = (o0.input || {}).placeholder || ''; i.value = st.vars[(o0.input || {}).bind] || ''; i.setAttribute('aria-label', (o0.input || {}).label || o0.alt || o0.name); if ((o0.input || {}).purpose) i.setAttribute('autocomplete', o0.input.purpose);
      i.oninput = () => { setVarLive(o0.input.bind, i.value); }; i.onchange = () => varChanged(o0.input.bind, true); d.appendChild(i); }
    else if (T === 'table' || T === 'chart' || T === 'progress') { d.innerHTML = window.Visuals ? Visuals.render(Object.assign({}, o0, { w: o.w, h: o.h, style: s }), st.vars, (C.theme || {}).pal) : ''; d.style.alignItems = 'stretch'; if (T === 'table') d.style.overflow = 'hidden'; if (T === 'chart') d.setAttribute('role', 'figure'); }
    else if (T === 'slider') buildSlider(d, o0, o);
    else if (T === 'dial') buildDial(d, o0, o);
    else if (o0.html && sd.text == null && window.RichText) { const c = el('div', 'rt'); c.dataset.html = o0.html; c.innerHTML = RichText.sanitize(tplH(o0.html)); d.appendChild(c); if (T === 'panel') { d.style.alignItems = 'flex-start'; } }
    else { if (/%[A-Za-z_]\w*%/.test(raw)) { d.dataset.tpl = raw; d.textContent = tpl(raw); } else d.textContent = raw; }
    if (T === 'dragitem') buildDrag(d, o0);
    const clickable = (o0.triggers || []).some(t => t.on === 'click');
    if (clickable) {
      d.classList.add('act'); d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', o0.alt || raw || o0.name);
      const hasVisited = (o0.states || []).some(x => x.name === 'Visited');
      const go1 = () => { if (hasVisited && !st.ostate[o0.id]) st.ostate[o0.id] = 'Visited'; fire(o0.triggers, 'click'); };
      d.onclick = go1; d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go1(); } };
    } else if (T === 'image') { d.setAttribute('role', 'img'); d.setAttribute('aria-label', o0.alt || ''); }
    else if (o0.alt && !['video', 'audio', 'web', 'input', 'slider', 'dial'].includes(T)) { d.setAttribute('aria-label', o0.alt); if (T === 'icon') d.setAttribute('role', 'img'); }
    if (o0.decor) { d.setAttribute('aria-hidden', 'true'); d.removeAttribute('aria-label'); if (d.getAttribute('role') === 'img') d.setAttribute('role', 'presentation'); }
    { const tr = []; if (o0.rot) tr.push('rotate(' + o0.rot + 'deg)'); if ((o0.style || {}).flipX) tr.push('scaleX(-1)'); if ((o0.style || {}).flipY) tr.push('scaleY(-1)'); if (st.moved[o0.id]) tr.push('translate(' + st.moved[o0.id].dx + 'px,' + st.moved[o0.id].dy + 'px)'); if (tr.length) d.style.transform = tr.join(' '); }
    { const em = (o0.anim || {}).emph; if (em && em.type && em.type !== 'none' && (em.on === 'hover' || em.on === 'click') && window.FX) { const ev = em.on === 'hover' ? 'mouseenter' : 'click'; d.addEventListener(ev, () => FX.playEmph(d, em, reduce)); } }
    const t = o0.t || {}; d.dataset.start = t.start || 0; d.dataset.end = t.dur > 0 ? (t.start || 0) + t.dur : 0; d._o = o0;
    return d;
  }

  // slider / dial
  function buildSlider(d, o0, o) {
    const c = o0.slider || {}, min = +c.min || 0, max = c.max != null ? +c.max : 100, step = +c.step || 1;
    const root = el('div', 'cf-slider'), trk = el('div', 'trk'), fill = el('div', 'fill'), th = el('div', 'thumb'); root.append(trk, fill, th); d.appendChild(root);
    d.setAttribute('role', 'slider'); d.tabIndex = 0; d.setAttribute('aria-label', o0.alt || o0.name); d.setAttribute('aria-valuemin', min); d.setAttribute('aria-valuemax', max);
    const draw = () => { const v = +st.vars[c.bind] || min, f = (v - min) / ((max - min) || 1); th.style.left = (f * 100) + '%'; fill.style.width = (f * 100) + '%'; d.setAttribute('aria-valuenow', v); };
    const put = v => { v = Math.max(min, Math.min(max, Math.round((v - min) / step) * step + min)); setVarLive(c.bind, v); draw(); };
    const fromX = x => { const r = root.getBoundingClientRect(); return min + Math.max(0, Math.min(1, (x - r.left) / r.width)) * (max - min); };
    d.onpointerdown = e => { d.setPointerCapture(e.pointerId); put(fromX(e.clientX)); d._drag = true; };
    d.onpointermove = e => { if (d._drag) put(fromX(e.clientX)); };
    d.onpointerup = () => { if (d._drag) { d._drag = false; varChanged(c.bind, true); save(); } };
    d.onkeydown = e => { const dv = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : 0; if (dv) { e.preventDefault(); put((+st.vars[c.bind] || min) + dv); varChanged(c.bind, true); } };
    draw();
  }
  function buildDial(d, o0, o) {
    const c = o0.slider || {}, min = +c.min || 0, max = c.max != null ? +c.max : 100, step = +c.step || 1;
    const root = el('div', 'cf-dial'), ring = el('div', 'ring'), knob = el('div', 'knob'), val = el('div', 'val'); root.append(ring, knob, val); d.appendChild(root);
    d.setAttribute('role', 'slider'); d.tabIndex = 0; d.setAttribute('aria-label', o0.alt || o0.name); d.setAttribute('aria-valuemin', min); d.setAttribute('aria-valuemax', max);
    const draw = () => { const v = +st.vars[c.bind] || min, f = (v - min) / ((max - min) || 1); knob.style.transform = 'rotate(' + (-135 + f * 270) + 'deg)'; val.textContent = v; d.setAttribute('aria-valuenow', v); };
    const put = v => { v = Math.max(min, Math.min(max, Math.round((v - min) / step) * step + min)); setVarLive(c.bind, v); draw(); };
    const fromP = (x, y) => { const r = d.getBoundingClientRect(), a = Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2)) * 180 / Math.PI + 90; let deg = ((a % 360) + 360) % 360; if (deg > 135 && deg < 225) deg = deg < 180 ? 135 : 225; deg = deg >= 225 ? deg - 360 : deg; return min + (Math.max(-135, Math.min(135, deg)) + 135) / 270 * (max - min); };
    d.onpointerdown = e => { d.setPointerCapture(e.pointerId); d._drag = true; put(fromP(e.clientX, e.clientY)); };
    d.onpointermove = e => { if (d._drag) put(fromP(e.clientX, e.clientY)); };
    d.onpointerup = () => { if (d._drag) { d._drag = false; varChanged(c.bind, true); save(); } };
    d.onkeydown = e => { const dv = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : 0; if (dv) { e.preventDefault(); put((+st.vars[c.bind] || min) + dv); varChanged(c.bind, true); } };
    draw();
  }

  // drag and drop
  function buildDrag(d, o0) {
    let sx, sy, ox, oy, moved;
    const settle = hit => {
      if (hit && hit.id === (o0.drag || {}).zone) {
        const g = geom(hit), gi = geom(o0); st.pos[o0.id] = { x: g.x + (g.w - gi.w) / 2, y: g.y + (g.h - gi.h) / 2 }; st.dd[o0.id] = true;
        d.style.left = st.pos[o0.id].x + 'px'; d.style.top = st.pos[o0.id].y + 'px'; d.classList.add('ok');
        const all = []; slide().layers.forEach(l => l.objects.forEach(x => { if (x.type === 'dragitem') all.push(x); }));
        if (all.every(x => st.dd[x.id])) { if (isGradedDD(slide())) { st.q[slide().id] = { score: 1, tries: 1, done: true }; } fire(o0.triggers, 'dropCorrect'); fire(slide().triggers, 'allDropped'); } else fire(o0.triggers, 'dropCorrect');
        if (all.every(x => st.dd[x.id])) { if ($('next')) $('next').disabled = st.cur >= st.order.length - 1; }
        if (window.Interact && Interact.say) Interact.say('Placed correctly');
      } else {
        const back = geom(o0), pos = st.pos[o0.id] || {}; const nx = pos.x != null ? pos.x : back.x, ny = pos.y != null ? pos.y : back.y;
        if (d.animate && !reduce) d.animate([{ left: d.style.left, top: d.style.top }, { left: nx + 'px', top: ny + 'px' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
        d.style.left = nx + 'px'; d.style.top = ny + 'px'; if (hit) { fire(o0.triggers, 'dropIncorrect'); if (window.Interact && Interact.say) Interact.say('That is not the right place. Try another.'); }
      }
    };
    d.onpointerdown = e => { if (st.dd[o0.id]) return; d.setPointerCapture(e.pointerId); d.classList.add('drag'); sx = e.clientX; sy = e.clientY; ox = parseFloat(d.style.left); oy = parseFloat(d.style.top); moved = false; d._drag = true; };
    d.onpointermove = e => { if (!d._drag) return; moved = true; d.style.left = (ox + (e.clientX - sx) / st.k) + 'px'; d.style.top = (oy + (e.clientY - sy) / st.k) + 'px'; };
    d.onpointerup = e => {
      if (!d._drag) return; d._drag = false; d.classList.remove('drag'); if (!moved) return;
      const r = d.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let hit = null;
      layersEl.querySelectorAll('.t-dropzone').forEach(z => { const b = z.getBoundingClientRect(); if (cx >= b.left && cx <= b.right && cy >= b.top && cy <= b.bottom) hit = z._o; });
      settle(hit);
    };
    // keyboard alternative (WCAG 2.1.1, 2.5.7): Enter or Space opens a list of places to drop this item
    d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-haspopup', 'listbox'); if (!d.getAttribute('aria-label')) d.setAttribute('aria-label', (o0.alt || o0.text || o0.name || 'Item').toString().replace(/<[^>]*>/g, ''));
    d.setAttribute('aria-description', 'Press Enter to choose where to put this item');
    d.onkeydown = e => {
      if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (st.dd[o0.id]) return;
      const old = document.getElementById('ddmenu'); if (old) old.remove();
      const zones = Array.from(layersEl.querySelectorAll('.t-dropzone')).filter(z => z._o); const m = el('div'); m.id = 'ddmenu'; m.setAttribute('role', 'listbox'); m.setAttribute('aria-label', 'Where should this go?');
      m.style.cssText = 'position:fixed;z-index:99;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;color:#1d2939;border:2px solid #052853;border-radius:10px;padding:8px;min-width:240px;box-shadow:0 8px 30px rgba(0,0,0,.35)';
      const close = () => { m.remove(); d.focus(); };
      zones.forEach((z, k) => { const b = el('button', null, (z._o.alt || z._o.text || z._o.name || 'Place ' + (k + 1)).toString().replace(/<[^>]*>/g, '')); b.type = 'button'; b.setAttribute('role', 'option'); b.style.cssText = 'display:block;width:100%;text-align:left;padding:10px 12px;margin:2px 0;font:inherit;border:1px solid #d0d7de;border-radius:6px;background:#fff;cursor:pointer'; b.onclick = () => { m.remove(); settle(z._o); d.focus(); }; m.appendChild(b); });
      const cb = el('button', null, 'Cancel'); cb.type = 'button'; cb.style.cssText = 'display:block;width:100%;padding:8px;margin-top:6px;font:inherit;border:0;background:#eef1f4;border-radius:6px;cursor:pointer'; cb.onclick = close; m.appendChild(cb);
      m.onkeydown = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { const bs = Array.from(m.querySelectorAll('button')), i = bs.indexOf(document.activeElement); ev.preventDefault(); bs[(i + (ev.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); } };
      document.body.appendChild(m); const f = m.querySelector('button'); if (f) f.focus();
    };
  }


  // ---------- layers / render ----------
  function renderLayers() {
    const s = slide(); stage.style.background = s.background || '#fff'; wrap.style.background = /^#[0-9a-f]{3,8}$/i.test(s.background || '') ? s.background : '';
    const playing = Object.keys(st.media).filter(id => st.media[id] && !st.media[id].paused);
    layersEl.innerHTML = '';
    const anyModal = s.layers.some(l => !l.base && l.modal !== false && st.layers[l.id]);
    s.layers.forEach(l => {
      if (!st.layers[l.id]) return;
      const d = el('div', 'cf-layer' + (!l.base && l.modal !== false ? ' modal' : '')); d.dataset.layer = l.name; if (l.base && anyModal) d.inert = true;
      l.objects.forEach(o => { const e = objEl(o); d.appendChild(e); }); layersEl.appendChild(d);
    });
    layersEl.querySelectorAll('.t-dropzone,.t-dragitem').forEach(e => { if (e._o && e._o.type === 'dropzone') { /* keep ref */ } });
    playing.forEach(id => { const m = st.media[id]; if (m && m.paused) m.play().catch(() => {}); });
    s.layers.forEach(l => { if (!st.layers[l.id]) return; l.objects.forEach(o => { const c = o.video || o.audio; if (c && c.autoplay && st.media[o.id] && !st.auto) st.media[o.id].play().catch(() => {}); }); }); st.auto = true;
    applyTimeline(true);
    if (st.focusLayer) { const l = layersEl.querySelector('[data-layer]:last-child'); const f = l && l.querySelector('[tabindex="0"],button,input'); if (f && !l.inert && (s.layers.find(x => x.id === st.focusLayer) || {}).modal !== false) f.focus(); st.focusLayer = null; }
  }

  // ---------- timeline ----------
  const tl = { t: 0, playing: true, dur: 0, last: 0, raf: 0, cues: [], cueIdx: 0 };
  function slideDur(s) { if (s.duration > 0) return s.duration; let d = 0; s.layers.forEach(l => l.objects.forEach(o => { const t = o.t || {}; if (t.start > 0 || t.dur > 0) d = Math.max(d, (t.start || 0) + (t.dur || 0), t.start || 0); })); (s.cues || []).forEach(c => d = Math.max(d, c.t)); return d; }
  function applyTimeline(silent) {
    layersEl.querySelectorAll('.cf-obj').forEach(e => {
      const a = +e.dataset.start, b = +e.dataset.end, o = e._o; if (!o) return;
      const vis = tl.t >= a && (b === 0 || tl.t < b), was = !!st.shown[o.id];
      if (a === 0 && b === 0) { st.shown[o.id] = true; if (!st.intro[o.id]) { st.intro[o.id] = 1; const an = o.anim || {}; if ((an.in && an.in.type !== 'none') || (an.emph && an.emph.type !== 'none') || (an.path && an.path.d)) playIn(e, o); } return; }
      if (vis) { e.classList.remove('tl-hidden'); if (!was) { st.shown[o.id] = true; if (!silent) playIn(e, o); } }
      else { if (was && !silent && (o.anim || {}).out && o.anim.out.type !== 'none' && !reduce) { const an = animate(e, o.anim.out, true); if (an) an.onfinish = () => e.classList.add('tl-hidden'); else e.classList.add('tl-hidden'); } else e.classList.add('tl-hidden'); st.shown[o.id] = false; }
    });
    updateSeek();
  }
  function tick(now) {
    if (!tl.playing || !tl.dur) return; if (!tl.last) tl.last = now;
    const prev = tl.t; tl.t = Math.min(tl.dur, tl.t + (now - tl.last) / 1000); tl.last = now;
    (slide().cues || []).forEach(c => { if (c.t > prev && c.t <= tl.t) fire(slide().triggers, 'cue', t => (t.p || {}).cue === c.name); });
    applyTimeline(false);
    if (tl.t >= tl.dur) { tl.playing = false; updateSeek(); return; }
    tl.raf = requestAnimationFrame(tick);
  }
  function startTimeline() {
    cancelAnimationFrame(tl.raf); const s = slide(); tl.t = 0; tl.dur = slideDur(s); tl.playing = tl.dur > 0; tl.last = 0; st.shown = {}; st.intro = {};
    renderLayers(); if (tl.dur > 0) tl.raf = requestAnimationFrame(tick);
  }
  function togglePlay() { if (!tl.dur) return; if (tl.t >= tl.dur) { tl.t = 0; st.shown = {}; } tl.playing = !tl.playing; tl.last = 0; if (tl.playing) tl.raf = requestAnimationFrame(tick); updateSeek(); }
  function updateSeek() {
    const sk = $('seek'), pp = $('playpause'); if (!sk || !pp) return;
    const has = tl.dur > 0; sk.hidden = pp.hidden = !has || SH.seek === false; if (!has) return;
    sk.max = tl.dur; sk.step = 0.05; sk.value = tl.t; pp.innerHTML = svg(tl.playing ? IC.pause : IC.play); pp.setAttribute('aria-label', tl.playing ? 'Pause' : 'Play');
  }

  // ---------- navigation ----------
  const locked = s => { if (set.lockQuiz === false) return false; if (s.quiz && s.quiz.question) return !(st.q[s.id] && st.q[s.id].done); if (isGradedDD(s)) return !(st.q[s.id] && st.q[s.id].done); return false; };
  function go(i, via) {
    if (i < 0 || i >= st.order.length) return;
    if (via === 'menu' && PL.menuLock === 'visited' && i > Math.max(-1, ...st.visited.map(v => st.order.indexOf(v))) + 1) { toast('Finish the earlier slides first'); return; }
    const first = st.cur === i && layersEl.children.length === 0; st.cur = i; render(first);
  }
  function render(first) {
    const s = slide(), gi = st.order[st.cur];
    if (!st.visited.includes(gi)) { st.visited.push(gi); if (window.Interact) Interact.onSlide(); }
    st.auto = false; st.layers = {}; st.ostate = {}; st.pos = {}; st.dd = {}; st.moved = {}; st.shown = {}; st.intro = {};
    Object.keys(st.media).forEach(id => { try { st.media[id].pause(); } catch (e) {} }); st.media = {};
    s.layers.forEach(l => st.layers[l.id] = l.base ? true : !!l.visible);
    stage.setAttribute('aria-label', s.title || 'Slide ' + (st.cur + 1)); if (window.Interact && Interact.slideChanged) Interact.slideChanged(s.title || ('Slide ' + (st.cur + 1)), st.cur + 1, st.order.length); clearInterval(qTimer); quizEl.hidden = true; resEl.hidden = true; toastEl.hidden = true; pop.hidden = true;
    startTimeline();
    if (s.isResults) renderResults(s); else if (s.quiz && s.quiz.question) renderQuiz(s);
    if ($('prev')) $('prev').disabled = st.cur === 0; if ($('next')) $('next').disabled = st.cur === st.order.length - 1 || locked(s);
    $('count').textContent = (st.cur + 1) + ' / ' + st.order.length;
    $('progFill').style.width = (st.visited.length / st.order.length * 100) + '%';
    document.title = (s.title || 'Slide ' + (st.cur + 1)) + ' - ' + C.title; drawMenu();
    const tr = s.transition || {}; if (!first && !reduce && tr.type && tr.type !== 'none' && layersEl.animate) {
      const f = window.FX ? FX.transKeyframes(tr.type) : null; if (f) layersEl.animate(f, { duration: (tr.dur || .4) * 1000, delay: (tr.delay || 0) * 1000, easing: FX.ease(tr.ease) }); }
    (s.triggers || []).filter(t => t.on === 'timer').forEach(t => setTimeout(() => { if (slide() === s) fire([t], 'timer'); }, (+(t.p || {}).delay || 1) * 1000));
    fire(s.triggers, 'slideLoad');
    try { if (window.parent && window.parent !== window) window.parent.postMessage({ iaSlide: st.cur + 1 }, '*'); } catch (e) { /* ignore */ }
    if (LRS && LRS.ok) LRS.send('experienced', { objectId: (set.xapiActivityId || 'urn:instracta:author:' + (C.id || 'course')) + '/slide/' + s.id, name: s.title, type: 'http://adlnet.gov/expapi/activities/module' });
  }

  // ---------- quiz ----------
  const letters = i => String.fromCharCode(97 + i);
  const normTxt = (s, cs) => { s = String(s).trim(); return cs ? s : s.toLowerCase(); };
  const BUILD = {
    choice(q, box, rec, multi) {
      const opts = q.type === 'truefalse' ? [{ text: 'True', correct: q.tfAnswer !== false }, { text: 'False', correct: q.tfAnswer === false }] : q.options; const sel = new Set(), labs = [];
      const ord = q.shuffle && q.type !== 'truefalse' ? (rec.ord || (rec.ord = shuffle(opts.map((x, i) => i)))) : opts.map((x, i) => i); if (multi) { const hint = el('div', 'multihint', 'Select all that apply'); box.appendChild(hint); }
      ord.forEach(i => { const o = opts[i]; const l = el('label', 'opt'), inp = el('input'); inp.type = multi ? 'checkbox' : 'radio'; inp.name = 'q';
        inp.onchange = () => { if (!multi) sel.clear(); inp.checked ? sel.add(i) : sel.delete(i); labs.forEach(x => x.classList.toggle('sel', sel.has(+x.dataset.i))); api.onchange(); };
        l.dataset.i = i; l.append(inp, el('span', null, o.text)); box.appendChild(l); labs.push(l); });
      const api = { onchange() {}, ready: () => sel.size > 0, correct: () => opts.every((o, i) => !!o.correct === sel.has(i)),
        fraction: () => { const tc = opts.filter(o => o.correct).length || 1; let good = 0, wrong = 0; sel.forEach(i => opts[i].correct ? good++ : wrong++); return Math.max(0, (good - wrong) / tc); },
        optFb: () => [...sel].map(i => opts[i].fb).filter(Boolean).join(' '),
        reveal(showCorrect) { labs.forEach(l => { const i = +l.dataset.i; l.classList.remove('sel'); if (opts[i].correct && showCorrect !== false) l.classList.add('ok'); else if (sel.has(i) && !opts[i].correct) l.classList.add('bad'); else if (sel.has(i)) l.classList.add('ok'); l.firstChild.disabled = true; }); },
        learner: () => [...sel].map(i => q.type === 'truefalse' ? i : letters(i)).join(S.v === '2004' ? '[,]' : ','), type: q.type === 'truefalse' ? 'true-false' : 'choice' };
      return api;
    },
    fillblank(q, box) { const i = el('input'); i.type = 'text'; i.placeholder = 'Type your answer'; i.setAttribute('aria-label', 'Answer'); box.appendChild(i);
      const api = { onchange() {}, ready: () => i.value.trim() !== '', correct: () => (q.answers || []).some(a => normTxt(a, q.caseSensitive) === normTxt(i.value, q.caseSensitive)), reveal() { i.disabled = true; }, learner: () => i.value.slice(0, 250), type: 'fill-in' };
      i.oninput = () => api.onchange(); return api; },
    numeric(q, box) { const i = el('input'); i.type = 'number'; i.step = 'any'; i.setAttribute('aria-label', 'Answer'); box.appendChild(i);
      const api = { onchange() {}, ready: () => i.value !== '', correct: () => { const v = parseFloat(i.value); return v >= (+q.min) && v <= (+q.max); }, reveal() { i.disabled = true; }, learner: () => i.value, type: 'numeric' };
      i.oninput = () => api.onchange(); return api; },
    matching(q, box, rec) { const rights = rec.shuf || (rec.shuf = shuffle(q.pairs.map((p, i) => i))); const sels = [];
      q.pairs.forEach(p => { const row = el('div', 'row'); row.appendChild(el('span', null, p.l)); const s = el('select'); s.setAttribute('aria-label', p.l); s.appendChild(new Option('Choose...', '')); rights.forEach(r => s.appendChild(new Option(q.pairs[r].r, r))); row.appendChild(s); box.appendChild(row); sels.push(s); });
      const api = { onchange() {}, ready: () => sels.every(s => s.value !== ''), correct: () => sels.every((s, i) => +s.value === i), reveal() { sels.forEach(s => s.disabled = true); }, learner: () => sels.map((s, i) => (i + 1) + (S.v === '2004' ? '[.]' : '.') + letters(+s.value || 0)).join(S.v === '2004' ? '[,]' : ','), type: 'matching' };
      sels.forEach(s => s.onchange = () => api.onchange()); return api; },
    blanks(q, box) { const ins = [], rx = /\[([^\]]+)\]/g; const p = el('p', 'blanks'); let last = 0, m; const src = q.question; while ((m = rx.exec(src))) { if (m.index > last) p.appendChild(document.createTextNode(src.slice(last, m.index))); const i = el('input'); i.type = 'text'; i.setAttribute('aria-label', 'Blank ' + (ins.length + 1)); i.size = Math.max(6, Math.min(24, Math.max(...m[1].split('|').map(a => a.length)) + 2)); i.dataset.ans = m[1]; p.appendChild(i); ins.push(i); last = m.index + m[0].length; } if (last < src.length) p.appendChild(document.createTextNode(src.slice(last))); box.appendChild(p);
      const okOne = i => i.dataset.ans.split('|').some(a => normTxt(a, q.caseSensitive) === normTxt(i.value, q.caseSensitive));
      const api = { onchange() {}, ready: () => ins.every(i => i.value.trim() !== ''), correct: () => ins.every(okOne), fraction: () => ins.length ? ins.filter(okOne).length / ins.length : 0, reveal(showCorrect) { ins.forEach(i => { i.disabled = true; i.classList.add(okOne(i) ? 'okin' : 'badin'); if (!okOne(i) && showCorrect !== false) i.title = 'Answer: ' + i.dataset.ans.split('|')[0]; }); }, learner: () => ins.map(i => i.value.slice(0, 100)).join(S.v === '2004' ? '[,]' : ','), type: 'fill-in' };
      ins.forEach(i => i.oninput = () => api.onchange()); return api; },
    likert(q, box) { const sc = q.scale || {}, mn = sc.min != null ? +sc.min : 1, mx = sc.max != null ? +sc.max : 5, labs = sc.labels || [], row = el('div', 'likert'); let val = null; const btns = [];
      for (let v = mn; v <= mx; v++) { const l = el('label', 'opt lk'), inp = el('input'); inp.type = 'radio'; inp.name = 'q'; inp.onchange = () => { val = v; btns.forEach(b => b.classList.toggle('sel', b === l)); api.onchange(); }; const k = v - mn, cap = k === 0 ? labs[0] : v === mx ? labs[1] : ''; l.append(inp, el('span', null, String(v)), el('small', null, cap || '')); row.appendChild(l); btns.push(l); }
      box.appendChild(row); const api = { onchange() {}, ready: () => val != null, correct: () => true, reveal() { btns.forEach(b => b.firstChild.disabled = true); }, learner: () => String(val), type: 'likert' }; return api; },
    essay(q, box) { const t = el('textarea'); t.rows = 6; t.placeholder = 'Type your answer here'; t.setAttribute('aria-label', 'Your answer'); box.appendChild(t); const need = Math.max(1, +q.minWords || 1), cnt = el('div', 'wc', '0 words'); box.appendChild(cnt); const words = () => (t.value.trim().match(/\S+/g) || []).length;
      const AI = C.ai || {}; const rw = () => (rf.value.trim().match(/\S+/g) || []).length; const rfWrap = el('div', 'reflect'); rfWrap.hidden = true; const rfLab = el('label', null, 'Most of this answer was pasted. In your own words, explain the main idea and say whether you agree with it.'); const rf = el('textarea'); rf.rows = 3; rf.setAttribute('aria-label', 'Explain in your own words'); rfWrap.append(rfLab, rf); box.appendChild(rfWrap);
      const share = () => { const n = t.value.length || 1; return Math.min(1, api.pasted / n); }; const needRef = () => AI.reflect !== false && api.pasted > 40 && share() > 0.4;
      const api = { pasted: 0, t0: Date.now(), onchange() {}, ready: () => words() >= need && (!needRef() || rw() >= 12), correct: () => true, reveal() { t.disabled = true; rf.disabled = true; }, learner: () => (t.value + (needRef() && rf.value.trim() ? '\n[In own words] ' + rf.value : '')).slice(0, 4000), type: 'long-fill-in', process: () => ({ pastedShare: Math.round(share() * 100), seconds: Math.round((Date.now() - api.t0) / 1000), words: words() }) };
      const onPaste = e => { const txt = (e.clipboardData && e.clipboardData.getData('text')) || ''; if (AI.blockPaste) { e.preventDefault(); toast('Pasting is off for this answer. Write it in your own words.'); return; } api.pasted += txt.length; }; t.addEventListener('paste', onPaste); t.addEventListener('drop', e => { if (AI.blockPaste) { e.preventDefault(); toast('Dropping text is off for this answer.'); } });
      t.oninput = () => { cnt.textContent = words() + ' word' + (words() === 1 ? '' : 's') + (need > 1 ? ' (minimum ' + need + ')' : ''); rfWrap.hidden = !needRef(); api.onchange(); }; rf.oninput = () => api.onchange(); return api; },
    sequence(q, box, rec) { let ord = rec.shuf; if (!ord) { ord = q.items.map((x, i) => i); let n = 0; do { shuffle(ord); } while (ord.length > 1 && ord.every((v, i) => v === i) && ++n < 5); rec.shuf = ord; } const list = el('div'); box.appendChild(list);
      const draw = () => { list.innerHTML = ''; ord.forEach((idx, pos) => { const r = el('div', 'seq'); r.appendChild(el('span', null, q.items[idx]));
        const up = el('button', null, '↑'), dn = el('button', null, '↓'); up.setAttribute('aria-label', 'Move up'); dn.setAttribute('aria-label', 'Move down'); up.disabled = pos === 0 || api.locked; dn.disabled = pos === ord.length - 1 || api.locked;
        up.onclick = () => { [ord[pos - 1], ord[pos]] = [ord[pos], ord[pos - 1]]; draw(); api.onchange(); }; dn.onclick = () => { [ord[pos + 1], ord[pos]] = [ord[pos], ord[pos + 1]]; draw(); api.onchange(); }; r.append(up, dn); list.appendChild(r); }); };
      const api = { onchange() {}, locked: false, ready: () => true, correct: () => ord.every((v, i) => v === i), reveal() { api.locked = true; draw(); }, learner: () => ord.map(letters).join(','), type: 'sequencing' }; draw(); return api; }
  };
  let qTimer = null;
  // Per-slide look for quiz and results cards (set by the author / agent): card, header, accent, text.
  function qStyle(box, s) { const k = s.quizStyle || {}; ['--qcard', '--qtext', '--qacc', '--qhead', '--qheadtxt', '--qrad', '--qfont', '--qtsz'].forEach(v => box.style.removeProperty(v)); const set = (v, x) => { if (x != null && x !== '') box.style.setProperty(v, x); }; set('--qcard', k.card); set('--qtext', k.text); set('--qacc', k.accent); set('--qhead', k.header); set('--qheadtxt', k.headerText); set('--qrad', k.radius != null ? k.radius + 'px' : ''); set('--qfont', k.font); set('--qtsz', k.titleSize ? k.titleSize + 'px' : ''); box.classList.toggle('hdr', !!k.header); }
  function renderQuiz(s) {
    clearInterval(qTimer); const q = s.quiz, rec = st.q[s.id] || { tries: 0, score: 0, done: false }, survey = isSurvey(q), maxTries = survey ? 1 : (q.attempts || 1);
    quizEl.hidden = false; quizEl.innerHTML = ''; qStyle(quizEl, s); const h = el('h2', null, q.type === 'blanks' ? (q.title || 'Fill in the blanks') : q.question); quizEl.appendChild(h);
    const kind = { single: 'choice', multi: 'choice', truefalse: 'choice' }[q.type] || q.type; const box = el('div'); quizEl.appendChild(box);
    const b = BUILD[kind](q, box, rec, q.type === 'multi'); const sub = el('button', null, rec.done ? 'Continue' : 'Submit'); sub.disabled = rec.done ? false : !b.ready();
    const fb = el('div', 'fb'); fb.hidden = true; const ex = el('div', 'explain'); ex.hidden = true; const meta = el('div', 'qmeta'); quizEl.appendChild(meta);
    let hintBtn = null, hintEl = null; if (q.hint && !rec.done && !survey) { hintBtn = el('button', 'alt hintbtn', 'Show hint' + (+q.hintPenalty > 0 ? ' (−' + q.hintPenalty + '% of the points)' : '')); hintEl = el('div', 'hint'); hintEl.hidden = true; hintEl.textContent = q.hint; hintBtn.onclick = () => { rec.hint = true; hintEl.hidden = false; hintBtn.disabled = true; }; if (rec.hint) { hintEl.hidden = false; hintBtn.disabled = true; } quizEl.append(hintEl, hintBtn); }
    quizEl.append(fb, ex, sub); const nextSlide = () => st.cur < st.order.length - 1 ? go(st.cur + 1) : (quizEl.hidden = true);
    const trie = () => { if (survey || maxTries < 2 || rec.done) { meta.textContent = ''; return; } meta.textContent = 'Attempt ' + Math.min(rec.tries + 1, maxTries) + ' of ' + maxTries; }; trie();
    const AI = C.ai || {}; let conf = rec.conf || null;
    if (AI.confidence && !rec.done && !survey) { const rd = b.ready; b.ready = () => rd() && !!conf; const cw = el('div', 'conf'); cw.setAttribute('role', 'group'); cw.setAttribute('aria-label', 'How sure are you?'); cw.appendChild(el('span', null, 'Before you submit: how sure are you?')); [['low', 'Guessing'], ['mid', 'Fairly sure'], ['high', 'Certain']].forEach(([k, l]) => { const bt = el('button', 'alt', l); bt.type = 'button'; bt.setAttribute('aria-pressed', 'false'); bt.onclick = () => { conf = k; rec.conf = k; cw.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === bt))); b.onchange(); }; cw.appendChild(bt); }); quizEl.insertBefore(cw, sub); }
    b.onchange = () => { sub.disabled = !b.ready(); };
    const showFb = (ok, part) => { fb.hidden = false; fb.className = 'fb ' + (ok ? 'ok' : part ? 'part' : 'bad'); const base = survey ? (q.thanks || 'Thank you. Your answer has been recorded.') : ok ? (q.feedbackOk || 'Correct.') : part ? 'Partly correct. ' + (q.feedbackNo || '') : (q.feedbackNo || 'Not quite.'); fb.textContent = base + (b.optFb && b.optFb() ? ' ' + b.optFb() : '') + (conf && !survey ? (conf === 'high' && !ok ? ' You were certain, so this one is worth a second look.' : conf === 'low' && ok ? ' You were unsure but right. Your knowledge is better than you think.' : '') : ''); if (q.explain && !survey) { ex.hidden = false; ex.textContent = q.explain; } };
    if (rec.done) { b.reveal(q.showCorrect); showFb(rec.score >= (q.points || 1), rec.score > 0); sub.onclick = nextSlide; return; }
    const finish = (ok, frac) => {
      rec.tries++; const pts = q.points || 1; let sc = survey ? 0 : ok ? pts : (q.partial && b.fraction ? Math.round(pts * (frac != null ? frac : b.fraction()) * 100) / 100 : 0); if (rec.hint && +q.hintPenalty > 0) sc = Math.max(0, Math.round(sc * (1 - q.hintPenalty / 100) * 100) / 100);
      rec.score = sc; rec.done = true; rec.ok = ok; st.q[s.id] = rec; if (conf && !survey) { rec.conf = conf; const good = (conf === 'high' && ok) || (conf === 'low' && !ok) || conf === 'mid'; rec.cal = good ? 1 : 0; const cs = Object.keys(st.q).map(k => st.q[k]).filter(r => r.conf); st.vars.Calibration = Math.round(cs.reduce((n, r) => n + (r.cal ? 1 : 0), 0) / cs.length * 100); } if (b.process) { const pr = b.process(); st.vars.PasteShare = pr.pastedShare; st.vars.AnswerSeconds = pr.seconds; rec.process = pr; } clearInterval(qTimer); const idx = scored().findIndex(x => x.id === s.id);
      if (S.ok && !survey) S.interaction(idx, { id: 'q' + (idx + 1), type: b.type, learner: b.learner(), result: ok ? 'correct' : 'wrong', description: q.question.slice(0, 200) });
      if (LRS && LRS.ok) LRS.send('answered', { objectId: (set.xapiActivityId || 'urn:instracta:author:' + (C.id || 'course')) + '/question/' + s.id, name: q.question.slice(0, 100), type: 'http://adlnet.gov/expapi/activities/cmi.interaction', result: Object.assign({ response: b.learner() }, survey ? {} : { success: ok, score: { raw: sc, min: 0, max: pts } }) });
      if (window.Interact) Interact.onQuiz(ok, sc, pts, survey);
      st.vars.QuizScorePct = totals().pct; b.reveal(q.showCorrect); showFb(ok, sc > 0 && !ok); if (window.Interact) Interact.afterQuiz(ok); meta.textContent = ''; if (hintBtn) hintBtn.hidden = true; sub.textContent = 'Continue'; sub.onclick = nextSlide; sub.disabled = false; $('next').disabled = st.cur === st.order.length - 1;
      fire(s.triggers, ok ? 'quizCorrect' : 'quizIncorrect');
    };
    sub.onclick = () => { const ok = b.correct(); if (!ok && !survey && rec.tries + 1 < maxTries) { rec.tries++; fb.hidden = false; fb.className = 'fb bad'; fb.textContent = (q.feedbackNo || 'Not quite.') + (b.optFb && b.optFb() ? ' ' + b.optFb() : '') + ' Try again.'; trie(); return; } finish(ok); };
    if (+q.time > 0 && !survey && !(window.Interact && Interact.a11y && Interact.a11y().noTime)) { let left = +q.time; const tm = el('div', 'timer'); meta.after(tm); const tick = () => { tm.textContent = '⏱ ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); tm.classList.toggle('low', left <= 10); }; tick(); qTimer = setInterval(() => { left--; tick(); if (left <= 0) { clearInterval(qTimer); if (!rec.done) { let ok = false; try { ok = b.ready() && b.correct(); } catch (e) { } finish(ok); } } }, 1000); }
  }
  function renderResults(s) {
    const t = totals(), status = computeStatus(), pass = t.pct >= set.passMark; st.vars.ResultsScore = t.pct; resEl.hidden = false; resEl.innerHTML = ''; qStyle(resEl, s); const R = s.results || {}, fill = x => tpl(x);
    resEl.append(el('h2', null, s.title || 'Results'), el('div', 'big ' + (t.n ? (pass ? 'pass' : 'fail') : ''), t.n ? t.pct + '%' : 'Complete'),
      el('p', null, t.n ? (R.showPoints === false ? '' : t.got + ' of ' + t.max + ' points. Pass mark ' + set.passMark + '%. ') + (pass ? fill(R.passText || 'You passed.') : fill(R.failText || 'You did not reach the pass mark.')) : fill(R.completeText || 'You have reached the end of this course.')));
    if (t.n && R.showRetry !== false) { const r = el('button', null, 'Try again'); r.onclick = () => { st.q = {}; st.visited = []; st.sentFinal = ''; st.order = buildOrder(); go(0); }; resEl.appendChild(r); }
    const f = el('button', 'alt', 'Finish'); f.onclick = () => { st.forceComplete = true; report(true); save(); toast('Your progress has been saved'); }; resEl.appendChild(f); if (window.Interact) Interact.decorateResults(resEl, t, pass);
  }

  // ---------- player chrome ----------
  const B = (id, icon, label, on, cls) => { const b = el('button', cls || ''); b.id = id; b.innerHTML = svg(icon) + (label ? '<span>' + label + '</span>' : ''); b.setAttribute('aria-label', label || id); b.onclick = on; return b; };
  function drawMenu() {
    const m = $('menu'); m.innerHTML = ''; const maxSeen = Math.max(-1, ...st.visited.map(v => st.order.indexOf(v)));
    st.order.forEach((gi, i) => { const s = C.slides[gi], li = el('li', (i === st.cur ? 'on ' : '') + (st.visited.includes(gi) ? 'seen ' : '') + (PL.menuLock === 'visited' && i > maxSeen + 1 ? 'lock' : ''));
      const dot = el('i', null, st.visited.includes(gi) ? '✓' : ''); const mb = el('button'); mb.type = 'button'; if (i === st.cur) mb.setAttribute('aria-current', 'page'); if (li.classList.contains('lock')) mb.setAttribute('aria-disabled', 'true'); mb.append(dot, el('span', null, s.title || 'Slide ' + (i + 1))); li.appendChild(mb); li.onclick = () => go(i, 'menu'); m.appendChild(li); });
  }
  function popup(title, node, id) { if (!pop.hidden && pop.dataset.id === id) { pop.hidden = true; return; } pop.innerHTML = ''; pop.appendChild(el('h4', null, title)); pop.appendChild(node); pop.dataset.id = id; pop.hidden = false; }
  function buildBar() {
    bar.innerHTML = '';
    const UK = 'ia-ui', uget = () => { try { return JSON.parse(localStorage.getItem(UK) || '{}'); } catch (e) { return {}; } }, uset = o => { try { localStorage.setItem(UK, JSON.stringify(Object.assign(uget(), o))); } catch (e) { /* private mode */ } };
    const setSide = (open, auto) => { const sd = $('side'); sd.classList.toggle('closed', !open); const mbn = $('menuBtn'); if (mbn) { mbn.setAttribute('aria-expanded', String(open)); mbn.setAttribute('aria-label', open ? 'Hide menu' : 'Show menu'); mbn.title = (open ? 'Hide' : 'Show') + ' menu (M)'; } if (!auto) uset({ side: open ? 'open' : 'closed' }); };
    if (SH.menu !== false && PL.menu !== 'none') { bar.appendChild(B('menuBtn', IC.menu, '', () => setSide($('side').classList.contains('closed')))); const pref = uget().side || PL.sideStart || 'open'; if (!buildBar.did) { setSide(window.innerWidth <= 700 ? false : pref !== 'closed', window.innerWidth <= 700); { let narrow = window.innerWidth <= 700; window.addEventListener('resize', () => { const n = window.innerWidth <= 700; if (n === narrow) return; narrow = n; setSide(n ? false : (uget().side || PL.sideStart || 'open') !== 'closed', true); }); } window.addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName) && !(document.activeElement || {}).isContentEditable && $('menuBtn')) { e.preventDefault(); setSide($('side').classList.contains('closed')); } }); } }
    else $('side').style.display = 'none';
    if (SH.prev !== false) bar.appendChild(B('prev', IC.back, 'Back', () => go(st.cur - 1)));
    const pp = B('playpause', IC.pause, '', togglePlay); pp.hidden = true; bar.appendChild(pp);
    const sk = el('input'); sk.type = 'range'; sk.id = 'seek'; sk.min = 0; sk.value = 0; sk.hidden = true; sk.setAttribute('aria-label', 'Timeline'); sk.oninput = () => { tl.t = +sk.value; tl.last = 0; st.shown = {}; applyTimeline(true); }; bar.appendChild(sk);
    if (SH.progress !== false) { const p = el('div'); p.id = 'prog'; p.innerHTML = '<div id="progFill"></div>'; p.setAttribute('aria-hidden', 'true'); bar.appendChild(p); } else { const p = el('div'); p.id = 'prog'; p.style.visibility = 'hidden'; p.innerHTML = '<div id="progFill"></div>'; bar.appendChild(p); }
    const c = el('span'); c.id = 'count'; bar.appendChild(c);
    if (SH.captions !== false) bar.appendChild(B('ccBtn', IC.cc, 'Captions', () => { st.cc = !st.cc; $('ccBtn').classList.toggle('on', st.cc); document.querySelectorAll('.cap').forEach(x => x.hidden = !st.cc); }, 'on'));
    if (SH.volume !== false) bar.appendChild(B('volBtn', IC.vol, '', () => { st.muted = !st.muted; Object.values(st.media).forEach(m => m.muted = st.muted); $('volBtn').innerHTML = svg(st.muted ? IC.mute : IC.vol); }));
    if (SH.notes !== false) bar.appendChild(B('noteBtn', IC.note, 'Notes', () => { const d = el('div'); const s = slide(); d.textContent = s.notes || 'No notes for this slide.'; d.style.whiteSpace = 'pre-wrap'; popup('Notes and transcript', d, 'notes'); }));
    if (SH.glossary !== false && (C.glossary || []).length) bar.appendChild(B('gloBtn', IC.book, 'Glossary', () => { const dl = el('dl'); C.glossary.forEach(g => { dl.appendChild(el('dt', null, g.term)); dl.appendChild(el('dd', null, g.def)); }); popup('Glossary', dl, 'glossary'); }));
    if (SH.resources !== false && (C.resources || []).length) bar.appendChild(B('resBtn', IC.clip, 'Resources', () => { const d = el('div'); C.resources.forEach(r => { const a = el('a', null, r.title); a.href = r.src || r.url || '#'; a.target = '_blank'; a.rel = 'noopener'; if (r.src && !/^https?:/.test(r.src)) a.setAttribute('download', r.title); d.appendChild(a); }); popup('Resources', d, 'resources'); }));
    if (set.review) { bar.appendChild(B('revBtn', IC.msg, 'Comment', () => { const d = el('div'), ta = el('textarea'), sv = el('button', null, 'Save comment'), ex = el('button', null, 'Export all'); sv.style.cssText = ex.style.cssText = 'margin:8px 8px 0 0;padding:8px 14px;border:0;border-radius:8px;background:#052853;color:#fff;cursor:pointer';
      const key = 'author-comments-' + C.title; sv.onclick = () => { const a = JSON.parse(localStorage.getItem(key) || '[]'); a.push({ slide: st.cur + 1, title: slide().title, text: ta.value, at: new Date().toISOString() }); localStorage.setItem(key, JSON.stringify(a)); ta.value = ''; toast('Comment saved'); };
      ex.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([localStorage.getItem(key) || '[]'], { type: 'application/json' })); a.download = 'review-comments.json'; a.click(); };
      d.append(ta, sv, ex); popup('Review comment for slide ' + (st.cur + 1), d, 'review'); })); }
    if (SH.next !== false) bar.appendChild(B('next', IC.next, 'Next', () => go(st.cur + 1), 'pri'));
    if (PL.hideBar !== false) { const hb = B('barHide', IC.down || 'M6 9l6 6 6-6', '', () => setBar(false)); hb.setAttribute('aria-label', 'Hide navigation bar'); hb.title = 'Hide navigation bar (H)'; bar.appendChild(hb); }
    if (!buildBar.did) { buildBar.did = true; const sb = el('button', null, '▲ Controls'); sb.id = 'barShow'; sb.type = 'button'; sb.hidden = true; sb.setAttribute('aria-label', 'Show navigation bar'); sb.onclick = () => setBar(true); document.body.appendChild(sb); window.addEventListener('keydown', e => { if ((e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName) && !(document.activeElement || {}).isContentEditable && PL.hideBar !== false) { e.preventDefault(); setBar(document.documentElement.classList.contains('bar-hidden')); } }); if (uget().bar === 'hidden' && PL.hideBar !== false) setBar(false); }
    function setBar(show) { document.documentElement.classList.toggle('bar-hidden', !show); const sb = $('barShow'); if (sb) sb.hidden = show; uset({ bar: show ? 'shown' : 'hidden' }); fit(); if (show) { const nx = $('next') || $('barHide'); if (nx) nx.focus(); } else if (sb) sb.focus(); if (window.Interact && Interact.say) Interact.say(show ? 'Navigation bar shown' : 'Navigation bar hidden. Press H or the Controls button to show it'); }
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!pop.hidden) { pop.hidden = true; return; } const s = slide(); const top = [...s.layers].reverse().find(l => !l.base && st.layers[l.id]); if (top) { st.layers[top.id] = false; renderLayers(); } } });
  window.addEventListener('beforeunload', () => { report(true); if (LRS && LRS.ok) LRS.send('terminated'); S.finish(); });
  window.addEventListener('pagehide', () => { report(true); S.finish(); });

  // ---------- boot ----------
  async function boot() {
    $('sideTitle').textContent = C.title; if (PL.logo && !$('sideLogo')) { const lg = el('img'); lg.id = 'sideLogo'; lg.alt = ''; lg.src = PL.logo; lg.style.cssText = 'max-width:80%;max-height:64px;display:block;margin:0 0 10px'; $('sideTitle').parentNode.insertBefore(lg, $('sideTitle')); } if (set.badge && !$('iaBadge')) { const b = el('a'); b.id = 'iaBadge'; b.href = 'https://instracta.com'; b.target = '_blank'; b.rel = 'noopener'; b.textContent = 'Made with Instracta Author (free edition)'; b.style.cssText = 'position:fixed;right:8px;bottom:6px;z-index:99999;font:11px system-ui,sans-serif;background:rgba(0,0,0,.65);color:#fff;padding:3px 8px;border-radius:10px;text-decoration:none'; document.body.appendChild(b); } if (set.rtl) { document.documentElement.dir = 'rtl'; document.documentElement.classList.add('rtl'); } layout(); lastMob = MOB; buildBar(); st.order = buildOrder();
    S.init(set.scorm);
    if (window.Interact) Interact.bind({ C, st, el, toast, BUILD, save, fire, tpl, refresh: refreshText, go });
    const lrsOn = (set.target === 'xapi' || set.target === 'cmi5') && LRS && LRS.init(set.target, C);
    if (S.ok) { restore(S.getSuspend()); if (!/^(passed|failed|completed)$/.test(S.getStatus())) S.setStatus('incomplete'); }
    else if (lrsOn) { const j = await LRS.getState(); restore(j); LRS.send('initialized'); }
    if (set.offline && 'serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
    if (typeof C.startAt === 'number' && !(S.ok && S.getSuspend())) st.cur = Math.max(0, Math.min(st.order.length - 1, C.startAt));
    if (window.Interact) Interact.init();
    fit(); render(true); fit();
  }
  window.__cf = { st, go, tl, totals, computeStatus, get order() { return st.order; } };
  boot();
})();
