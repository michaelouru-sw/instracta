/* Rich text helper shared by the runtime and the studio: strict sanitiser for author-written HTML. (UMD) */
(function (root) {
  const TAGS = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, STRIKE: 1, SPAN: 1, BR: 1, P: 1, DIV: 1, UL: 1, OL: 1, LI: 1, A: 1, SUP: 1, SUB: 1, H1: 1, H2: 1, H3: 1, MARK: 1, FONT: 1 };
  const PROPS = /^(color|background-color|background|font-family|font-size|font-weight|font-style|text-decoration(-line)?|letter-spacing|line-height|text-shadow|text-transform|text-align|vertical-align|padding-left|padding-right|margin-left|margin-right|margin-top|margin-bottom|text-indent|white-space|font-variant|display|width|min-width|list-style-type)$/;
  const SAFE = /^[\w\s#%.,()'"\-+\/!:]*$/;
  function cleanStyle(st) { const out = []; String(st || '').split(';').forEach(d => { const i = d.indexOf(':'); if (i < 0) return; const k = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim(); if (PROPS.test(k) && SAFE.test(v) && !/url\(|expression|javascript/i.test(v)) out.push(k + ':' + v); }); return out.join(';'); }
  function walk(src, dst, doc) {
    [...src.childNodes].forEach(n => {
      if (n.nodeType === 3) { dst.appendChild(doc.createTextNode(n.nodeValue)); return; }
      if (n.nodeType !== 1) return;
      if (!TAGS[n.tagName]) { walk(n, dst, doc); return; }       // unwrap unknown tags, keep their text
      const e = doc.createElement(n.tagName.toLowerCase()), s = cleanStyle(n.getAttribute('style')); if (s) e.setAttribute('style', s);
      if (n.tagName === 'FONT') { if (n.getAttribute('color')) e.style.color = n.getAttribute('color'); if (n.getAttribute('face')) e.style.fontFamily = n.getAttribute('face'); }
      if (n.tagName === 'A') { const h = n.getAttribute('href') || ''; if (/^(https?:|mailto:|#)/i.test(h)) { e.setAttribute('href', h); e.setAttribute('target', '_blank'); e.setAttribute('rel', 'noopener noreferrer'); } }
      walk(n, e, doc); dst.appendChild(e);
    });
  }
  function sanitize(html) { const doc = document.implementation.createHTMLDocument(''), src = doc.createElement('div'); src.innerHTML = String(html == null ? '' : html); const out = doc.createElement('div'); walk(src, out, doc); return out.innerHTML; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // sanitise an inline SVG icon: drop scripts, handlers and foreign content
  function sanitizeSvg(svg) {
    const doc = new DOMParser().parseFromString(String(svg || ''), 'image/svg+xml'), r = doc.documentElement; if (!r || r.nodeName.toLowerCase() !== 'svg' || doc.getElementsByTagName('parsererror').length) return '';
    const OK = /^(svg|g|path|circle|ellipse|rect|line|polyline|polygon|defs|linearGradient|radialGradient|stop|clipPath|mask|title)$/;
    const clean = el => { [...el.children].forEach(c => { if (!OK.test(c.localName)) { c.remove(); return; } [...c.attributes].forEach(a => { if (/^on/i.test(a.name) || /javascript:|url\(\s*['"]?https?:/i.test(a.value)) c.removeAttribute(a.name); }); clean(c); }); };
    [...r.attributes].forEach(a => { if (/^on/i.test(a.name)) r.removeAttribute(a.name); }); clean(r); return new XMLSerializer().serializeToString(r);
  }
  const api = { sanitize, sanitizeSvg, esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RichText = api;
})(typeof window !== 'undefined' ? window : globalThis);
