/* Instracta effects library: entrance/exit/emphasis animations, slide transitions, easing and motion paths.
   Shared by the studio (live preview + pickers) and the player (UMD). Pure data + Web Animations keyframes. */
(function (root) {
  const EASE = { smooth: 'cubic-bezier(.2,.8,.2,1)', linear: 'linear', ease: 'ease', easeIn: 'ease-in', easeOut: 'ease-out', easeInOut: 'ease-in-out', back: 'cubic-bezier(.34,1.56,.64,1)', bounce: 'cubic-bezier(.68,-.55,.27,1.55)', snap: 'cubic-bezier(.9,0,.1,1)', steps: 'steps(8,end)' };
  const EASE_LIST = [['smooth', 'Smooth'], ['linear', 'Linear'], ['ease', 'Ease'], ['easeIn', 'Ease in'], ['easeOut', 'Ease out'], ['easeInOut', 'Ease in-out'], ['back', 'Overshoot'], ['bounce', 'Springy'], ['snap', 'Snap'], ['steps', 'Stepped']];
  const O = (o, t) => Object.assign({ opacity: o }, t ? { transform: t } : {});
  const CL = (a, b) => [{ opacity: 1, clipPath: a }, { opacity: 1, clipPath: b }];

  // ---- entrance effects (played as written; exits play them reversed)
  const ENTER = {
    fade: ['Fade', 'Basic', [O(0), O(1)]],
    slideUp: ['Slide up', 'Basic', [O(0, 'translateY(40px)'), O(1, 'none')]],
    slideDown: ['Slide down', 'Basic', [O(0, 'translateY(-40px)'), O(1, 'none')]],
    slideLeft: ['Slide from right', 'Basic', [O(0, 'translateX(60px)'), O(1, 'none')]],
    slideRight: ['Slide from left', 'Basic', [O(0, 'translateX(-60px)'), O(1, 'none')]],
    zoom: ['Zoom in', 'Basic', [O(0, 'scale(.8)'), O(1, 'none')]],
    zoomOut: ['Zoom out', 'Basic', [O(0, 'scale(1.35)'), O(1, 'none')]],
    float: ['Float', 'Basic', [O(0, 'translateY(14px)'), O(1, 'none')]],
    grow: ['Grow', 'Basic', [O(0, 'scale(0)'), O(1, 'none')]],
    expandX: ['Expand width', 'Basic', [O(0, 'scaleX(0)'), O(1, 'none')]],
    expandY: ['Expand height', 'Basic', [O(0, 'scaleY(0)'), O(1, 'none')]],
    blur: ['Blur in', 'Basic', [{ opacity: 0, filter: 'blur(14px)' }, { opacity: 1, filter: 'blur(0)' }]],
    bounce: ['Bounce', 'Exciting', [O(0, 'scale(.6)'), { opacity: 1, transform: 'scale(1.08)', offset: .7 }, O(1, 'none')]],
    drop: ['Drop', 'Exciting', [O(0, 'translateY(-120px)'), { opacity: 1, transform: 'translateY(0)', offset: .6 }, { opacity: 1, transform: 'translateY(-18px)', offset: .75 }, { opacity: 1, transform: 'translateY(0)', offset: .9 }, O(1, 'none')]],
    rubber: ['Rubber band', 'Exciting', [O(0, 'scale(0)'), { opacity: 1, transform: 'scale(1.25,.75)', offset: .4 }, { opacity: 1, transform: 'scale(.85,1.15)', offset: .6 }, { opacity: 1, transform: 'scale(1.05,.95)', offset: .8 }, O(1, 'none')]],
    spin: ['Spin in', 'Exciting', [O(0, 'rotate(-270deg) scale(.2)'), O(1, 'none')]],
    rotate: ['Rotate in', 'Exciting', [O(0, 'rotate(-25deg)'), O(1, 'none')]],
    flipX: ['Flip horizontal', 'Exciting', [O(0, 'perspective(600px) rotateY(90deg)'), O(1, 'none')]],
    flipY: ['Flip vertical', 'Exciting', [O(0, 'perspective(600px) rotateX(90deg)'), O(1, 'none')]],
    swing: ['Swing in', 'Exciting', [{ opacity: 0, transform: 'perspective(500px) rotateX(-90deg)', transformOrigin: 'top' }, { opacity: 1, transform: 'perspective(500px) rotateX(20deg)', transformOrigin: 'top', offset: .6 }, { opacity: 1, transform: 'none', transformOrigin: 'top' }]],
    skew: ['Skew in', 'Exciting', [O(0, 'translateX(-80px) skewX(-25deg)'), O(1, 'none')]],
    wipeRight: ['Wipe from left', 'Wipes', CL('inset(0 100% 0 0)', 'inset(0 0 0 0)')],
    wipeLeft: ['Wipe from right', 'Wipes', CL('inset(0 0 0 100%)', 'inset(0 0 0 0)')],
    wipeDown: ['Wipe from top', 'Wipes', CL('inset(0 0 100% 0)', 'inset(0 0 0 0)')],
    wipeUp: ['Wipe from bottom', 'Wipes', CL('inset(100% 0 0 0)', 'inset(0 0 0 0)')],
    iris: ['Iris', 'Wipes', CL('circle(0% at 50% 50%)', 'circle(80% at 50% 50%)')],
    splitH: ['Split open', 'Wipes', CL('inset(50% 0 50% 0)', 'inset(0 0 0 0)')]
  };
  // ---- emphasis effects (play on appear, on hover or on click)
  const EMPH = {
    pulse: ['Pulse', [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: .5 }, { transform: 'scale(1)' }]],
    heartbeat: ['Heartbeat', [{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: .14 }, { transform: 'scale(1)', offset: .28 }, { transform: 'scale(1.18)', offset: .42 }, { transform: 'scale(1)', offset: .7 }]],
    shake: ['Shake', [{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)', offset: .1 }, { transform: 'translateX(10px)', offset: .3 }, { transform: 'translateX(-10px)', offset: .5 }, { transform: 'translateX(10px)', offset: .7 }, { transform: 'translateX(-6px)', offset: .9 }, { transform: 'translateX(0)' }]],
    wobble: ['Wobble', [{ transform: 'none' }, { transform: 'translateX(-14%) rotate(-5deg)', offset: .15 }, { transform: 'translateX(10%) rotate(3deg)', offset: .45 }, { transform: 'translateX(-5%) rotate(-2deg)', offset: .75 }, { transform: 'none' }]],
    swingE: ['Swing', [{ transform: 'rotate(0)' }, { transform: 'rotate(14deg)', offset: .2 }, { transform: 'rotate(-10deg)', offset: .4 }, { transform: 'rotate(6deg)', offset: .6 }, { transform: 'rotate(-3deg)', offset: .8 }, { transform: 'rotate(0)' }]],
    tada: ['Tada', [{ transform: 'scale(1)' }, { transform: 'scale(.9) rotate(-3deg)', offset: .1 }, { transform: 'scale(1.1) rotate(3deg)', offset: .3 }, { transform: 'scale(1.1) rotate(-3deg)', offset: .5 }, { transform: 'scale(1.1) rotate(3deg)', offset: .7 }, { transform: 'scale(1)' }]],
    jello: ['Jello', [{ transform: 'none' }, { transform: 'skew(-12deg,-12deg)', offset: .22 }, { transform: 'skew(6deg,6deg)', offset: .44 }, { transform: 'skew(-3deg,-3deg)', offset: .66 }, { transform: 'none' }]],
    spinE: ['Spin', [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }]],
    flash: ['Flash', [{ opacity: 1 }, { opacity: 0, offset: .25 }, { opacity: 1, offset: .5 }, { opacity: 0, offset: .75 }, { opacity: 1 }]],
    glow: ['Glow', [{ filter: 'drop-shadow(0 0 0 rgba(232,164,77,0))' }, { filter: 'drop-shadow(0 0 18px rgba(232,164,77,.95))', offset: .5 }, { filter: 'drop-shadow(0 0 0 rgba(232,164,77,0))' }]],
    bounceE: ['Hop', [{ transform: 'translateY(0)' }, { transform: 'translateY(-22px)', offset: .4 }, { transform: 'translateY(0)', offset: .7 }, { transform: 'translateY(-8px)', offset: .85 }, { transform: 'translateY(0)' }]]
  };
  // ---- slide transitions (play on the incoming slide)
  const P4 = (a, b) => [{ clipPath: a }, { clipPath: b }];
  const TRANS = {
    fade: ['Fade', 'Subtle', [O(0), O(1)]],
    dissolve: ['Dissolve', 'Subtle', [{ opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0)' }]],
    slide: ['Push left', 'Slides', [O(0, 'translateX(60px)'), O(1, 'none')]],
    slideRight: ['Push right', 'Slides', [O(0, 'translateX(-60px)'), O(1, 'none')]],
    slideUp: ['Push up', 'Slides', [O(0, 'translateY(50px)'), O(1, 'none')]],
    slideDown: ['Push down', 'Slides', [O(0, 'translateY(-50px)'), O(1, 'none')]],
    coverLeft: ['Cover from right', 'Slides', [{ transform: 'translateX(100%)' }, { transform: 'none' }]],
    coverRight: ['Cover from left', 'Slides', [{ transform: 'translateX(-100%)' }, { transform: 'none' }]],
    coverUp: ['Cover from bottom', 'Slides', [{ transform: 'translateY(100%)' }, { transform: 'none' }]],
    zoom: ['Zoom in', 'Dynamic', [O(0, 'scale(.94)'), O(1, 'none')]],
    zoomOut: ['Zoom out', 'Dynamic', [O(0, 'scale(1.2)'), O(1, 'none')]],
    spin: ['Spin', 'Dynamic', [O(0, 'rotate(-12deg) scale(.7)'), O(1, 'none')]],
    drop: ['Drop', 'Dynamic', [O(0, 'translateY(-60px)'), { opacity: 1, transform: 'translateY(6px)', offset: .7 }, O(1, 'none')]],
    bounce: ['Bounce', 'Dynamic', [O(0, 'scale(.7)'), { opacity: 1, transform: 'scale(1.04)', offset: .7 }, O(1, 'none')]],
    flipX: ['Flip horizontal', '3D', [O(0, 'perspective(1200px) rotateY(-80deg)'), O(1, 'none')]],
    flipY: ['Flip vertical', '3D', [O(0, 'perspective(1200px) rotateX(70deg)'), O(1, 'none')]],
    cube: ['Cube', '3D', [{ opacity: .2, transform: 'perspective(1400px) translateX(40%) rotateY(-60deg)' }, { opacity: 1, transform: 'none' }]],
    door: ['Door', '3D', [{ transform: 'perspective(1400px) rotateY(75deg)', transformOrigin: 'left center' }, { transform: 'none', transformOrigin: 'left center' }]],
    wipeRight: ['Wipe right', 'Wipes', P4('inset(0 100% 0 0)', 'inset(0 0 0 0)')],
    wipeLeft: ['Wipe left', 'Wipes', P4('inset(0 0 0 100%)', 'inset(0 0 0 0)')],
    wipeDown: ['Wipe down', 'Wipes', P4('inset(0 0 100% 0)', 'inset(0 0 0 0)')],
    wipeUp: ['Wipe up', 'Wipes', P4('inset(100% 0 0 0)', 'inset(0 0 0 0)')],
    splitH: ['Split horizontal', 'Wipes', P4('inset(50% 0 50% 0)', 'inset(0 0 0 0)')],
    splitV: ['Split vertical', 'Wipes', P4('inset(0 50% 0 50%)', 'inset(0 0 0 0)')],
    iris: ['Iris', 'Shapes', P4('circle(0% at 50% 50%)', 'circle(75% at 50% 50%)')],
    diamond: ['Diamond', 'Shapes', P4('polygon(50% 50%,50% 50%,50% 50%,50% 50%)', 'polygon(50% -50%,150% 50%,50% 150%,-50% 50%)')],
    corner: ['Corner reveal', 'Shapes', P4('polygon(0 0,0 0,0 0)', 'polygon(0 0,300% 0,0 300%)')],
    blinds: ['Blinds', 'Shapes', P4('polygon(0 0,100% 0,100% 0,0 0,0 25%,100% 25%,100% 25%,0 25%,0 50%,100% 50%,100% 50%,0 50%,0 75%,100% 75%,100% 75%,0 75%)', 'polygon(0 0,100% 0,100% 25%,0 25%,0 25%,100% 25%,100% 50%,0 50%,0 50%,100% 50%,100% 75%,0 75%,0 75%,100% 75%,100% 100%,0 100%)')]
  };
  const group = (tab, key) => { const g = {}; Object.keys(tab).forEach(k => { const gr = tab[k][1]; (g[gr] = g[gr] || []).push([k, tab[k][0]]); }); return g; };

  // ---- motion paths: preset path strings are drawn relative to the object's start (0,0), in slide pixels
  function pathPreset(kind, s) {
    s = s || 1; const n = v => Math.round(v * s * 10) / 10;
    switch (kind) {
      case 'line': return 'M0 0 L' + n(300) + ' 0';
      case 'diagonal': return 'M0 0 L' + n(260) + ' ' + n(160);
      case 'arc': return 'M0 0 Q' + n(150) + ' ' + n(-180) + ' ' + n(300) + ' 0';
      case 'wave': return 'M0 0 C' + n(60) + ' ' + n(-90) + ' ' + n(120) + ' ' + n(-90) + ' ' + n(180) + ' 0 S' + n(300) + ' ' + n(90) + ' ' + n(360) + ' 0';
      case 'zigzag': return 'M0 0 L' + n(80) + ' ' + n(-80) + ' L' + n(160) + ' 0 L' + n(240) + ' ' + n(-80) + ' L' + n(320) + ' 0';
      case 'circle': return 'M0 0 A' + n(90) + ' ' + n(90) + ' 0 1 1 0 ' + n(180) + ' A' + n(90) + ' ' + n(90) + ' 0 1 1 0 0';
      case 'ellipse': return 'M0 0 A' + n(160) + ' ' + n(80) + ' 0 1 1 0 ' + n(160) + ' A' + n(160) + ' ' + n(80) + ' 0 1 1 0 0';
      case 'loop': return 'M0 0 C' + n(120) + ' ' + n(-120) + ' ' + n(220) + ' ' + n(120) + ' ' + n(120) + ' 0 C' + n(20) + ' ' + n(-120) + ' ' + n(-80) + ' ' + n(120) + ' 0 0';
      case 'spiral': { let d = 'M0 0'; for (let i = 1; i <= 40; i++) { const a = i * .35, r = i * 3.2 * s; d += ' L' + n(r * Math.cos(a) / s - 0) + ' ' + n(r * Math.sin(a) / s); } return d; }
      case 'heart': return 'M0 0 C' + n(-60) + ' ' + n(-70) + ' ' + n(-150) + ' ' + n(-10) + ' 0 ' + n(110) + ' C' + n(150) + ' ' + n(-10) + ' ' + n(60) + ' ' + n(-70) + ' 0 0';
      case 'star': { const pts = []; for (let i = 0; i <= 10; i++) { const r = i % 2 ? 45 : 110, a = -Math.PI / 2 + i * Math.PI / 5; pts.push([r * Math.cos(a), r * Math.sin(a) + 110]); } return 'M' + pts.map(p => n(p[0]) + ' ' + n(p[1])).join(' L'); }
      case 'hop': return 'M0 0 Q' + n(50) + ' ' + n(-120) + ' ' + n(100) + ' 0 Q' + n(150) + ' ' + n(-90) + ' ' + n(200) + ' 0 Q' + n(240) + ' ' + n(-50) + ' ' + n(280) + ' 0';
      case 'turn': return 'M0 0 L' + n(220) + ' 0 L' + n(220) + ' ' + n(160);
      default: return 'M0 0 L' + n(300) + ' 0';
    }
  }
  const PATHS = [['line', 'Line'], ['diagonal', 'Diagonal'], ['arc', 'Arc'], ['wave', 'Wave'], ['zigzag', 'Zig-zag'], ['turn', 'Right-angle turn'], ['circle', 'Circle'], ['ellipse', 'Ellipse'], ['loop', 'Figure of eight'], ['spiral', 'Spiral'], ['heart', 'Heart'], ['star', 'Star'], ['hop', 'Hops'], ['custom', 'Custom (drawn)']];
  // sample an SVG path into translate() keyframes (works in every browser, no CSS offset-path needed)
  function pathFrames(d, orient, base) {
    const doc = (root.document || (typeof document !== 'undefined' ? document : null)); if (!doc) return [];
    const p = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d || 'M0 0'); let L = 0; try { L = p.getTotalLength(); } catch (e) { return []; } if (!L) return [];
    const n = Math.max(10, Math.min(160, Math.round(L / 6))), p0 = p.getPointAtLength(0), fr = []; let last = null;
    for (let i = 0; i <= n; i++) { const q = p.getPointAtLength(L * i / n), nx = p.getPointAtLength(Math.min(L, L * i / n + 1)); let rot = ''; if (orient) { const a = Math.atan2(nx.y - q.y, nx.x - q.x) * 180 / Math.PI; rot = ' rotate(' + Math.round(a * 10) / 10 + 'deg)'; }
      last = { x: q.x - p0.x, y: q.y - p0.y }; fr.push({ transform: ((base ? base + ' ' : '') + 'translate(' + last.x.toFixed(1) + 'px,' + last.y.toFixed(1) + 'px)' + rot).trim(), offset: i / n }); }
    fr.end = last; return fr;
  }
  // turn a polyline of user-drawn points into a smooth path string starting at 0,0
  function smoothPath(pts) {
    if (!pts || pts.length < 2) return ''; const o = pts[0], r = pts.map(p => [Math.round(p[0] - o[0]), Math.round(p[1] - o[1])]); let d = 'M0 0';
    if (r.length === 2) return d + ' L' + r[1][0] + ' ' + r[1][1];
    for (let i = 1; i < r.length - 1; i++) { const mx = Math.round((r[i][0] + r[i + 1][0]) / 2), my = Math.round((r[i][1] + r[i + 1][1]) / 2); d += ' Q' + r[i][0] + ' ' + r[i][1] + ' ' + mx + ' ' + my; }
    const l = r[r.length - 1]; return d + ' L' + l[0] + ' ' + l[1];
  }

  const ease = k => EASE[k] || EASE.smooth;
  function keyframes(type, out) { const e = ENTER[type]; if (!e) return null; const k = e[2].map(f => Object.assign({}, f)); return out ? k.slice().reverse().map((f, i, a) => { const g = Object.assign({}, f); if (g.offset != null) g.offset = 1 - g.offset; return g; }) : k; }
  function transKeyframes(type) { const e = TRANS[type]; return e ? e[2].map(f => Object.assign({}, f)) : null; }
  // play an enter/exit spec on an element: {type,dur,delay,ease,repeat}
  function play(el, spec, out, reduce) {
    if (reduce || !spec || !spec.type || spec.type === 'none' || !el.animate) return null; const kf = keyframes(spec.type, out); if (!kf) return null;
    return el.animate(kf, { duration: (spec.dur || .5) * 1000, delay: (spec.delay || 0) * 1000, easing: ease(spec.ease), iterations: spec.repeat || 1, fill: out ? 'forwards' : 'backwards' });
  }
  function playEmph(el, spec, reduce) {
    if (reduce || !spec || !spec.type || spec.type === 'none' || !el.animate || !EMPH[spec.type]) return null;
    return el.animate(EMPH[spec.type][1].map(f => Object.assign({}, f)), { duration: (spec.dur || 1) * 1000, delay: (spec.delay || 0) * 1000, easing: ease(spec.ease || 'easeInOut'), iterations: spec.repeat === 0 ? Infinity : (spec.repeat || 1) });
  }
  // play a motion path; returns the animation (end offset on .endOffset)
  function playPath(el, path, base, reduce) {
    if (reduce || !path || !el.animate || !path.d) return null; const fr = pathFrames(path.d, path.orient, base); if (fr.length < 2) return null;
    const a = el.animate(fr, { duration: (path.dur || 2) * 1000, delay: (path.delay || 0) * 1000, easing: ease(path.ease || 'easeInOut'), iterations: path.repeat === 0 ? Infinity : (path.repeat || 1), direction: path.yoyo ? 'alternate' : 'normal', fill: 'forwards' });
    a.endOffset = fr.end; return a;
  }
  const api = { ENTER, EMPH, TRANS, EASE, EASE_LIST, PATHS, enterGroups: () => group(ENTER), transGroups: () => group(TRANS), emphList: () => Object.keys(EMPH).map(k => [k, EMPH[k][0]]), pathPreset, pathFrames, smoothPath, keyframes, transKeyframes, play, playEmph, playPath, ease };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FX = api;
})(typeof window !== 'undefined' ? window : globalThis);
