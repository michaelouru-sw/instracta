/* Instracta data visuals: tables, charts and progress indicators rendered to plain HTML/SVG strings.
   Shared by the studio canvas and the player so both always look identical (UMD). */
(function (root) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE = ['#052853', '#E8A44D', '#1CADCC', '#7BC8A4', '#9FB7DA', '#C98B2E'];
  const num = v => { const n = parseFloat(String(v).replace(/[, %]/g, '')); return isNaN(n) ? 0 : n; };
  const pal = (c, theme) => (c && c.length ? c : theme && theme.length ? theme : BASE);
  const col = (arr, i) => arr[i % arr.length];

  // ---------- tables ----------
  const TSTYLES = {
    navy: { head: '#052853', headFg: '#FFFFFF', band: 'rgba(5,40,83,.06)', line: 'rgba(5,40,83,.18)' },
    amber: { head: '#E8A44D', headFg: '#052853', band: 'rgba(232,164,77,.14)', line: 'rgba(232,164,77,.45)' },
    teal: { head: '#1CADCC', headFg: '#FFFFFF', band: 'rgba(28,173,204,.1)', line: 'rgba(28,173,204,.35)' },
    green: { head: '#16794C', headFg: '#FFFFFF', band: 'rgba(22,121,76,.08)', line: 'rgba(22,121,76,.3)' },
    red: { head: '#B42318', headFg: '#FFFFFF', band: 'rgba(180,35,24,.07)', line: 'rgba(180,35,24,.3)' },
    slate: { head: '#334155', headFg: '#FFFFFF', band: 'rgba(51,65,85,.08)', line: 'rgba(51,65,85,.25)' },
    dark: { head: '#0B1220', headFg: '#FFFFFF', band: 'rgba(255,255,255,.07)', line: 'rgba(255,255,255,.2)', bg: '#162033', fg: '#F3F4F6' },
    minimal: { head: 'transparent', headFg: 'inherit', band: 'transparent', line: 'rgba(0,0,0,.2)', headLine: true },
    plain: { head: 'rgba(0,0,0,.06)', headFg: 'inherit', band: 'transparent', line: 'rgba(0,0,0,.15)' }
  };
  function tableHtml(o, theme) {
    const t = o.table || {}, rows = t.rows || [], st = Object.assign({}, TSTYLES[t.style] || TSTYLES.navy);
    if (t.themed && theme && theme.length) { st.head = theme[0]; st.headFg = '#FFFFFF'; st.band = theme[0] + '14'; st.line = theme[0] + '44'; }
    if (t.headColor) st.head = t.headColor; if (t.headText) st.headFg = t.headText;
    const pad = t.pad == null ? 10 : t.pad, ncol = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const cg = t.colW && t.colW.length === ncol ? '<colgroup>' + t.colW.map(w => '<col style="width:' + w + '%">').join('') + '</colgroup>' : '';
    let h = '<table class="cf-table" style="width:100%;height:100%;border-collapse:collapse;table-layout:fixed;font:inherit;color:inherit' + (st.bg ? ';background:' + st.bg : '') + '">' + cg;
    rows.forEach((r, ri) => {
      const head = t.header && ri === 0; h += '<tr>';
      for (let ci = 0; ci < ncol; ci++) {
        const v = r[ci] == null ? '' : r[ci], first = t.firstCol && ci === 0, al = (t.colAlign && t.colAlign[ci]) || t.align || 'left';
        let css = 'padding:' + pad + 'px ' + (pad + 4) + 'px;text-align:' + al + ';vertical-align:middle;overflow-wrap:anywhere;';
        if (head) css += 'background:' + st.head + ';color:' + st.headFg + ';font-weight:700;' + (st.headLine ? 'border-bottom:2px solid currentColor;' : '');
        else { if (t.banded && ri % 2 === (t.header ? 0 : 1)) css += 'background:' + st.band + ';'; if (first) css += 'font-weight:700;'; }
        if (t.border !== false && !head) css += 'border-bottom:1px solid ' + st.line + ';';
        if (t.border === 'grid') css += 'border:1px solid ' + st.line + ';';
        h += '<' + (head ? 'th' : 'td') + ' data-r="' + ri + '" data-c="' + ci + '" style="' + css + '">' + esc(v).replace(/\n/g, '<br>') + '</' + (head ? 'th' : 'td') + '>';
      }
      h += '</tr>';
    });
    return h + '</table>';
  }
  const csvToRows = txt => String(txt || '').replace(/\r/g, '').split('\n').filter(l => l.length).map(l => l.split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(c => c.replace(/^"|"$/g, '').trim()));

  // ---------- charts ----------
  function nice(max) { if (max <= 0) return { max: 1, step: .2 }; const p = Math.pow(10, Math.floor(Math.log10(max))), f = max / p, n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10; const m = n * p; return { max: m, step: m / 5 }; }
  const fmt = v => Math.abs(v) >= 1000 ? (Math.round(v / 100) / 10) + 'k' : (Math.round(v * 10) / 10) + '';
  function chartSvg(o, theme) {
    const c = o.chart || {}, W = Math.max(60, Math.round(o.w)), H = Math.max(60, Math.round(o.h)), P = pal(c.colors, theme), labels = c.labels || [], S = (c.series || []).map(s => ({ name: s.name, values: (s.values || []).map(num) }));
    const fs = Math.max(9, Math.min(18, (o.style && o.style.fontSize) || 14)), ink = 'currentColor', kind = c.kind || 'bar';
    let g = '', top = c.title ? fs * 2.2 : 10, bot = c.legend !== false && S.length > 0 ? fs * 2.4 : 10;
    if (c.title) g += '<text x="' + W / 2 + '" y="' + fs * 1.4 + '" text-anchor="middle" font-size="' + fs * 1.15 + '" font-weight="700" fill="' + ink + '">' + esc(c.title) + '</text>';
    if (kind === 'pie' || kind === 'donut') {
      const vals = (S[0] ? S[0].values : []), tot = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1, cx = W / 2, cy = top + (H - top - bot) / 2, R = Math.max(10, Math.min(W, H - top - bot) / 2 - 6), r0 = kind === 'donut' ? R * .58 : 0; let a0 = -Math.PI / 2;
      vals.forEach((v, i) => { const fr = Math.max(0, v) / tot, a1 = a0 + fr * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0; if (fr > 0) {
        const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)].map(n => n.toFixed(1)); const A0 = p(R, a0), A1 = p(R, a1 - (fr >= 1 ? .0001 : 0)), B0 = p(r0, a0), B1 = p(r0, a1 - (fr >= 1 ? .0001 : 0));
        g += '<path d="M' + A0 + ' A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + A1 + (r0 ? ' L' + B1 + ' A' + r0 + ' ' + r0 + ' 0 ' + big + ' 0 ' + B0 + ' Z' : ' L' + cx + ' ' + cy + ' Z') + '" fill="' + col(P, i) + '" stroke="#fff" stroke-width="1.5"><title>' + esc(labels[i] || '') + ': ' + v + '</title></path>';
        if (c.values !== false && fr > .04) { const am = (a0 + a1) / 2, rr = r0 ? (R + r0) / 2 : R * .66; g += '<text x="' + (cx + rr * Math.cos(am)).toFixed(1) + '" y="' + (cy + rr * Math.sin(am) + fs * .35).toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" font-weight="700" fill="#fff" style="paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:2px">' + Math.round(fr * 100) + '%</text>'; } } a0 = a1; });
      if (c.legend !== false) { const items = labels.map((l, i) => [l, i]); let x = 8; const y = H - fs * .9; items.forEach(([l, i]) => { g += '<rect x="' + x + '" y="' + (y - fs * .8) + '" width="' + fs * .8 + '" height="' + fs * .8 + '" rx="2" fill="' + col(P, i) + '"/><text x="' + (x + fs * 1.1) + '" y="' + y + '" font-size="' + fs * .9 + '" fill="' + ink + '">' + esc(l) + '</text>'; x += fs * 1.6 + String(l).length * fs * .55; }); }
      return wrap(W, H, g, o, c, kind);
    }
    const horiz = kind === 'hbar', pad = { l: fs * 3.2, r: 14, t: top, b: bot + fs * 1.6 }; const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const n = Math.max(labels.length, ...S.map(s => s.values.length), 1), stacked = c.stacked && (kind === 'bar' || kind === 'hbar' || kind === 'area');
    let mx = 0, mn = 0; for (let i = 0; i < n; i++) { if (stacked) { let sum = 0; S.forEach(s => sum += Math.max(0, s.values[i] || 0)); mx = Math.max(mx, sum); } else S.forEach(s => { mx = Math.max(mx, s.values[i] || 0); mn = Math.min(mn, s.values[i] || 0); }); }
    const sc = nice(mx), M = sc.max, Mn = mn < 0 ? -nice(-mn).max : 0, span = M - Mn;
    const yv = v => pad.t + ih - ((v - Mn) / span) * ih, xv = v => pad.l + ((v - Mn) / span) * iw;
    if (c.grid !== false) for (let k = 0; k <= 5; k++) { const v = Mn + span * k / 5; if (horiz) { const x = xv(v); g += '<line x1="' + x + '" y1="' + pad.t + '" x2="' + x + '" y2="' + (pad.t + ih) + '" stroke="' + ink + '" stroke-opacity=".12"/><text x="' + x + '" y="' + (pad.t + ih + fs * 1.1) + '" text-anchor="middle" font-size="' + fs * .85 + '" fill="' + ink + '" fill-opacity=".7">' + fmt(v) + '</text>'; } else { const y = yv(v); g += '<line x1="' + pad.l + '" y1="' + y + '" x2="' + (pad.l + iw) + '" y2="' + y + '" stroke="' + ink + '" stroke-opacity=".12"/><text x="' + (pad.l - 6) + '" y="' + (y + fs * .3) + '" text-anchor="end" font-size="' + fs * .85 + '" fill="' + ink + '" fill-opacity=".7">' + fmt(v) + '</text>'; } }
    const band = (horiz ? ih : iw) / n;
    labels.forEach((l, i) => { const c0 = (horiz ? pad.t : pad.l) + band * (i + .5); g += horiz ? '<text x="' + (pad.l - 6) + '" y="' + (c0 + fs * .3) + '" text-anchor="end" font-size="' + fs * .9 + '" fill="' + ink + '">' + esc(l) + '</text>' : '<text x="' + c0 + '" y="' + (pad.t + ih + fs * 1.2) + '" text-anchor="middle" font-size="' + fs * .9 + '" fill="' + ink + '">' + esc(l) + '</text>'; });
    if (kind === 'bar' || kind === 'hbar') {
      const k = stacked ? 1 : Math.max(1, S.length), bw = Math.min(band * .72 / k, 64), z = yv(0), zx = xv(0);
      for (let i = 0; i < n; i++) { let acc = 0; S.forEach((s, si) => { const v = s.values[i] || 0, cc = col(P, si), off = stacked ? -bw / 2 : (si - (k - 1) / 2) * bw - bw / 2 + bw / 2 * 0, ctr = (horiz ? pad.t : pad.l) + band * (i + .5);
        if (horiz) { const x0 = stacked ? xv(acc) : zx, x1 = stacked ? xv(acc + v) : xv(v), y0 = ctr + (stacked ? -bw / 2 : (si - (k - 1) / 2) * bw - bw / 2); g += '<rect x="' + Math.min(x0, x1).toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + Math.abs(x1 - x0).toFixed(1) + '" height="' + (bw - 2).toFixed(1) + '" rx="3" fill="' + cc + '"><title>' + esc(s.name) + ' · ' + esc(labels[i] || '') + ': ' + v + '</title></rect>'; if (c.values !== false && !stacked) g += '<text x="' + (x1 + 4) + '" y="' + (y0 + bw / 2 + fs * .3) + '" font-size="' + fs * .85 + '" fill="' + ink + '">' + fmt(v) + '</text>'; }
        else { const y0 = stacked ? yv(acc + v) : Math.min(yv(v), z), hh = stacked ? yv(acc) - yv(acc + v) : Math.abs(yv(v) - z), x0 = ctr + (stacked ? -bw / 2 : (si - (k - 1) / 2) * bw - bw / 2); g += '<rect x="' + x0.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + Math.max(0, hh).toFixed(1) + '" rx="3" fill="' + cc + '"><title>' + esc(s.name) + ' · ' + esc(labels[i] || '') + ': ' + v + '</title></rect>'; if (c.values !== false && !stacked) g += '<text x="' + (x0 + bw / 2 - 1) + '" y="' + (y0 - 4) + '" text-anchor="middle" font-size="' + fs * .85 + '" fill="' + ink + '">' + fmt(v) + '</text>'; }
        acc += Math.max(0, v); }); }
    } else {   // line / area
      const px = i => pad.l + band * (i + .5), cum = new Array(n).fill(0);
      S.forEach((s, si) => { const cc = col(P, si); const base = i => stacked ? yv(cum[i]) : yv(0); const pts = s.values.slice(0, n).map((v, i) => { const t = stacked ? cum[i] + Math.max(0, v) : v; return [px(i), yv(t)]; }); if (!pts.length) return;
        const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
        if (kind === 'area') g += '<path d="' + line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + yv(0) + ' L' + pts[0][0].toFixed(1) + ' ' + yv(0) + ' Z" fill="' + cc + '" fill-opacity="' + (stacked ? .8 : .28) + '"/>';
        g += '<path d="' + line + '" fill="none" stroke="' + cc + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
        pts.forEach((p, i) => { g += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="#fff" stroke="' + cc + '" stroke-width="2.5"><title>' + esc(s.name) + ' · ' + esc(labels[i] || '') + ': ' + s.values[i] + '</title></circle>'; if (c.values !== false && !stacked) g += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 9).toFixed(1) + '" text-anchor="middle" font-size="' + fs * .85 + '" fill="' + ink + '">' + fmt(s.values[i]) + '</text>'; });
        s.values.slice(0, n).forEach((v, i) => cum[i] += Math.max(0, v)); });
    }
    g += '<line x1="' + pad.l + '" y1="' + (horiz ? pad.t : yv(0)) + '" x2="' + (horiz ? pad.l : pad.l + iw) + '" y2="' + (horiz ? pad.t + ih : yv(0)) + '" stroke="' + ink + '" stroke-opacity=".5"/>';
    if (c.legend !== false && S.length) { let x = pad.l; const y = H - fs * .6; S.forEach((s, si) => { g += '<rect x="' + x + '" y="' + (y - fs * .8) + '" width="' + fs * .8 + '" height="' + fs * .8 + '" rx="2" fill="' + col(P, si) + '"/><text x="' + (x + fs * 1.1) + '" y="' + y + '" font-size="' + fs * .9 + '" fill="' + ink + '">' + esc(s.name) + '</text>'; x += fs * 1.8 + String(s.name).length * fs * .55; }); }
    return wrap(W, H, g, o, c, kind);
  }
  function wrap(W, H, g, o, c, kind) {
    const alt = o.alt || ((kind === 'donut' ? 'Donut' : kind === 'pie' ? 'Pie' : kind === 'hbar' ? 'Horizontal bar' : kind[0].toUpperCase() + kind.slice(1)) + ' chart' + (c.title ? ': ' + c.title : '') + '. ' + (c.series || []).map(s => s.name + ': ' + (c.labels || []).map((l, i) => l + ' ' + (s.values || [])[i]).join(', ')).join('. '));
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="100%" role="img" aria-label="' + esc(alt) + '" font-family="inherit" style="display:block">' + g + '</svg>';
  }
  // chart data <-> text (first row = series names, first column = labels)
  function chartToText(c) { const S = c.series || []; return ['\t' + S.map(s => s.name).join('\t')].concat((c.labels || []).map((l, i) => l + '\t' + S.map(s => (s.values || [])[i] == null ? '' : s.values[i]).join('\t'))).join('\n'); }
  function textToChart(txt, c) { const rows = csvToRows(txt); if (rows.length < 2) return c; const head = rows[0], ser = head.slice(1).map((n, i) => ({ name: n || 'Series ' + (i + 1), values: [] })), labels = []; rows.slice(1).forEach(r => { labels.push(r[0] || ''); ser.forEach((s, i) => s.values.push(num(r[i + 1]))); }); return Object.assign({}, c, { labels, series: ser.length ? ser : c.series }); }

  // ---------- progress ----------
  function progressHtml(o, vars, theme) {
    const c = o.progress || {}, mx = num(c.max) || 100; let v = c.bind && vars && c.bind in vars ? num(vars[c.bind]) : num(c.value); v = Math.max(0, Math.min(mx, v)); const f = v / mx, color = c.color || (theme && theme[0]) || '#E8A44D', track = c.track || 'rgba(128,128,128,.22)', th = c.thick || 14;
    const txt = c.text || (Math.round(f * 100) + (c.label == null ? '%' : c.label)); const kind = c.kind || 'ring', W = Math.round(o.w), H = Math.round(o.h);
    const aria = ' role="progressbar" aria-valuemin="0" aria-valuemax="' + mx + '" aria-valuenow="' + Math.round(v) + '" aria-label="' + esc(o.alt || o.name || 'Progress') + '"';
    if (kind === 'bar') return '<div' + aria + ' style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;gap:6px"><div style="display:flex;justify-content:space-between;font-weight:700"><span>' + esc(o.text || '') + '</span><span>' + esc(txt) + '</span></div><div style="height:' + th + 'px;border-radius:' + th + 'px;background:' + track + ';overflow:hidden"><div class="pfill" style="height:100%;width:' + (f * 100).toFixed(1) + '%;background:' + color + ';border-radius:' + th + 'px;transition:width .6s cubic-bezier(.2,.8,.2,1)"></div></div></div>';
    if (kind === 'stars') { const n = Math.max(1, Math.round(mx)); let s = ''; for (let i = 0; i < n; i++) { const fill = Math.max(0, Math.min(1, v - i)); s += '<svg viewBox="0 0 24 24" style="height:100%;aspect-ratio:1"><defs><linearGradient id="g' + (o.id || 'x') + i + '"><stop offset="' + fill * 100 + '%" stop-color="' + color + '"/><stop offset="' + fill * 100 + '%" stop-color="' + track + '"/></linearGradient></defs><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="url(#g' + (o.id || 'x') + i + ')"/></svg>'; } return '<div' + aria + ' style="display:flex;gap:4px;height:100%;align-items:center">' + s + '</div>'; }
    const R = Math.min(W, H) / 2 - th / 2 - 2, cx = W / 2, cy = kind === 'semi' ? H * .72 : H / 2, L = kind === 'semi' ? Math.PI * R : 2 * Math.PI * R;
    const arc = kind === 'semi' ? 'M' + (cx - R) + ' ' + cy + ' A' + R + ' ' + R + ' 0 0 1 ' + (cx + R) + ' ' + cy : null;
    const body = arc ? '<path d="' + arc + '" fill="none" stroke="' + track + '" stroke-width="' + th + '" stroke-linecap="round"/><path class="pfill" d="' + arc + '" fill="none" stroke="' + color + '" stroke-width="' + th + '" stroke-linecap="round" stroke-dasharray="' + (L * f).toFixed(1) + ' ' + L.toFixed(1) + '" style="transition:stroke-dasharray .6s"/>' : '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + track + '" stroke-width="' + th + '"/><circle class="pfill" cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + color + '" stroke-width="' + th + '" stroke-linecap="round" stroke-dasharray="' + (L * f).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')" style="transition:stroke-dasharray .6s"/>';
    return '<svg' + aria + ' viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="100%" style="display:block">' + body + '<text x="' + cx + '" y="' + (kind === 'semi' ? cy - R * .1 : cy) + '" text-anchor="middle" dominant-baseline="middle" font-size="' + ((o.style && o.style.fontSize) || 32) + '" font-weight="700" fill="currentColor" font-family="inherit">' + esc(txt) + '</text>' + (o.text && kind !== 'bar' ? '<text x="' + cx + '" y="' + (cy + ((o.style && o.style.fontSize) || 32) * .95) + '" text-anchor="middle" font-size="' + Math.max(11, ((o.style && o.style.fontSize) || 32) * .42) + '" fill="currentColor" fill-opacity=".75" font-family="inherit">' + esc(o.text) + '</text>' : '') + '</svg>';
  }
  const render = (o, vars, theme) => o.type === 'table' ? tableHtml(o, theme) : o.type === 'chart' ? chartSvg(o, theme) : o.type === 'progress' ? progressHtml(o, vars, theme) : '';
  const api = { render, tableHtml, chartSvg, progressHtml, csvToRows, chartToText, textToChart, TSTYLES, BASE, esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Visuals = api;
})(typeof window !== 'undefined' ? window : globalThis);
