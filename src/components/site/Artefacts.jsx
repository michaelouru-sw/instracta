import { useMemo, useId, useRef, useEffect, useState } from "react";

// Generative artefacts: pure SVG, no images, brand colours, slow motion.
// `dark` = drawn for a dark background (light strokes, glow); otherwise soft on light.

const TEAL = [90, 179, 198];
const TAN = [212, 165, 116];
const NAVY = [26, 43, 74];

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const ring = (t) => (t < 0.5 ? mix(TEAL, TAN, t * 2) : mix(TAN, TEAL, (t - 0.5) * 2)); // teal -> tan -> teal

function Svg({ size, vb, className = "", spin, children, label }) {
  const cls = `${spin === "rev" ? "art-spin-rev" : spin ? "art-spin" : ""} ${className}`;
  return (
    <svg viewBox={vb} width={size} height={size} className={cls} role="img" aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      {children}
    </svg>
  );
}

function Glow({ id, dark }) {
  return (
    <defs>
      <filter id={id} x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation={dark ? 6 : 4} />
      </filter>
    </defs>
  );
}

/** Glass card: gradient body, specular edge, soft glow. */
function GlassDefs({ id, c, dark }) {
  return (
    <defs>
      <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={dark ? "#fff" : rgb(c, 1)} stopOpacity={dark ? 0.34 : 0.22} />
        <stop offset="0.55" stopColor={rgb(c, 1)} stopOpacity={dark ? 0.16 : 0.1} />
        <stop offset="1" stopColor={rgb(c, 1)} stopOpacity={dark ? 0.06 : 0.04} />
      </linearGradient>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={dark ? "#fff" : rgb(c, 1)} stopOpacity={dark ? 0.85 : 0.9} />
        <stop offset="0.5" stopColor={rgb(c, 1)} stopOpacity={dark ? 0.25 : 0.35} />
        <stop offset="1" stopColor={rgb(c, 1)} stopOpacity={dark ? 0.5 : 0.55} />
      </linearGradient>
    </defs>
  );
}

/** 1. Glass ring: translucent rounded cards on a circle, each twisted (pinwheel). */
export function GlassRing({ n = 16, size = 520, dark = true, spin = true, className = "" }) {
  const gid = useId().replace(/:/g, "");
  const items = useMemo(() => Array.from({ length: n }, (_, i) => ({ a: (i / n) * 360, c: ring(i / n) })), [n]);
  const R = 118;
  const place = (a) => `rotate(${a} 250 250) rotate(24 250 ${250 - R})`;
  return (
    <Svg size={size} vb="0 0 500 500" spin={spin} className={className}>
      <defs><filter id={`${gid}b`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation={dark ? 9 : 6} /></filter></defs>
      {items.map((it, i) => <GlassDefs key={i} id={`${gid}${i}`} c={it.c} dark={dark} />)}
      <g filter={`url(#${gid}b)`} opacity={dark ? 0.6 : 0.4}>
        {items.map((it, i) => <rect key={i} x="203" y={250 - R - 34} width="94" height="68" rx="16" fill={rgb(it.c, 0.55)} transform={place(it.a)} />)}
      </g>
      <g style={{ mixBlendMode: dark ? "screen" : "multiply" }}>
        {items.map((it, i) => (
          <rect key={i} x="203" y={250 - R - 34} width="94" height="68" rx="16" fill={`url(#${gid}${i}f)`} stroke={`url(#${gid}${i}s)`} strokeWidth="1.2" transform={place(it.a)} />
        ))}
      </g>
    </Svg>
  );
}

/** 2. Tunnel: nested rounded squares, scaled and rotated, like a depth spiral. */
export function Tunnel({ n = 26, size = 520, dark = true, spin = "rev", className = "" }) {
  const items = useMemo(() => Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return { s: 1 - t * 0.86, r: i * 6.5, c: ring(t) };
  }), [n]);
  return (
    <Svg size={size} vb="0 0 500 500" spin={spin} className={className}>
      <g style={{ mixBlendMode: dark ? "screen" : "multiply" }}>
      {items.map((it, i) => (
        <rect key={i} x="60" y="60" width="380" height="380" rx={70 * it.s}
          fill={rgb(it.c, dark ? 0.035 : 0.03)} stroke={rgb(it.c, dark ? 0.75 : 0.65)} strokeWidth={dark ? 1.1 : 1}
          transform={`translate(250 250) rotate(${it.r}) scale(${it.s}) translate(-250 -250)`} />
      ))}
      </g>
    </Svg>
  );
}

/** 3. Rosette: overlapping ellipses around a centre, a soft flower of light. */
export function Rosette({ n = 18, size = 520, dark = true, spin = true, className = "" }) {
  const items = useMemo(() => Array.from({ length: n }, (_, i) => ({ a: (i * 180) / n, c: ring(i / n) })), [n]);
  return (
    <Svg size={size} vb="0 0 500 500" spin={spin} className={className}>
      <g style={{ mixBlendMode: dark ? "screen" : "multiply" }}>
      {items.map((it, i) => (
        <ellipse key={i} cx="250" cy="250" rx="205" ry="64" transform={`rotate(${it.a} 250 250)`}
          fill={rgb(it.c, dark ? 0.045 : 0.05)} stroke={rgb(it.c, dark ? 0.7 : 0.6)} strokeWidth="1" />
      ))}
      </g>
      <circle cx="250" cy="250" r="9" fill={dark ? "#fff" : rgb(NAVY, 0.8)} opacity={dark ? 0.9 : 0.7} />
    </Svg>
  );
}

/** 4. Silk: flowing layered lines; a wide banner artefact. */
export function Silk({ lines = 30, w = 1200, h = 360, dark = true, className = "" }) {
  const paths = useMemo(() => Array.from({ length: lines }, (_, i) => {
    const t = i / (lines - 1);
    const pts = [];
    for (let k = 0; k <= 80; k++) {
      const x = (k / 80) * w;
      const env = Math.sin((k / 80) * Math.PI);
      const y = h / 2 + Math.sin(k / 80 * 5.2 + t * 2.6) * 72 * env + Math.sin(k / 80 * 9.5 - t * 4.2) * 20 * env + (t - 0.5) * 120 * env;
      pts.push(`${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return { d: pts.join(" "), c: ring(t) };
  }), [lines, w, h]);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`art-drift ${className}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {paths.map((p, i) => <path key={i} d={p.d} fill="none" stroke={rgb(p.c, dark ? 0.7 : 0.55)} strokeWidth="1.1" />)}
    </svg>
  );
}

/** 5. Orbits: tilted ellipses with glowing nodes: reach and connection. */
export function Orbits({ size = 520, dark = true, spin = "rev", className = "" }) {
  const gid = useId();
  const rid = useId();
  const nodes = useMemo(() => {
    const out = [];
    [0, 1, 2, 3, 4].forEach((k) => {
      const rx = 70 + k * 42;
      const ry = rx * 0.4;
      const count = 2 + (k % 3);
      for (let j = 0; j < count; j++) {
        const th = ((j / count) + k * 0.19) * Math.PI * 2;
        out.push({ x: Math.cos(th) * rx, y: Math.sin(th) * ry, r: 3.5 + (k % 3) * 1.4, c: ring((k * 0.21 + j * 0.17) % 1) });
      }
    });
    return out;
  }, []);
  return (
    <Svg size={size} vb="-250 -250 500 500" spin={spin} className={className}>
      <defs>
        <radialGradient id={rid}><stop offset="0" stopColor={rgb(TAN, dark ? 0.55 : 0.4)} /><stop offset="1" stopColor={rgb(TAN, 0)} /></radialGradient>
        <filter id={gid} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4" /></filter>
      </defs>
      <circle r="70" fill={`url(#${rid})`} />
      <g transform="rotate(-22)">
        {[0, 1, 2, 3, 4].map((k) => {
          const rx = 70 + k * 42;
          return <ellipse key={k} rx={rx} ry={rx * 0.4} fill="none" stroke={dark ? "rgba(255,255,255,.28)" : rgb(NAVY, 0.22)} strokeWidth="1" />;
        })}
        {nodes.map((n, i) => (
          <g key={i}>
            <circle cx={n.x} cy={n.y} r={n.r * 2.6} fill={rgb(n.c, 0.55)} filter={`url(#${gid})`} />
            <circle cx={n.x} cy={n.y} r={n.r} fill={dark ? "#fff" : rgb(n.c, 1)} />
          </g>
        ))}
        <circle r="6" fill={dark ? "#fff" : rgb(NAVY, 0.9)} />
      </g>
    </Svg>
  );
}

/** 6. Halftone: dot grid whose dots swell around a moving centre, Apple-keynote style. */
export function Halftone({ cols = 30, size = 520, dark = true, className = "" }) {
  const dots = useMemo(() => {
    const out = [];
    const sp = 500 / cols;
    for (let y = 0; y < cols; y++) for (let x = 0; x < cols; x++) {
      const px = (x + 0.5) * sp, py = (y + 0.5) * sp;
      const d = Math.hypot(px - 250, py - 250) / 250;
      if (d > 1) continue;
      const wave = 0.5 + 0.5 * Math.cos(d * Math.PI * 3.2);
      const r = Math.max(0.6, sp * 0.46 * wave * (1 - d * 0.35));
      out.push({ x: px, y: py, r, c: ring(Math.min(1, d + (px / 500) * 0.4) % 1) });
    }
    return out;
  }, [cols]);
  return (
    <Svg size={size} vb="0 0 500 500" spin={false} className={`art-breathe ${className}`}>
      {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={rgb(d.c, dark ? 0.85 : 0.7)} />)}
    </Svg>
  );
}

/** 7. Glass stack: cascading translucent cards. */
export function GlassStack({ n = 8, size = 520, dark = true, className = "" }) {
  const gid = useId().replace(/:/g, "");
  const items = useMemo(() => Array.from({ length: n }, (_, i) => ({ i, c: ring(i / (n - 1)) })), [n]);
  return (
    <Svg size={size} vb="0 0 500 500" spin={false} className={`art-float ${className}`}>
      <defs><filter id={`${gid}b`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={dark ? 8 : 5} /></filter></defs>
      {items.map(({ i, c }) => <GlassDefs key={i} id={`${gid}${i}`} c={c} dark={dark} />)}
      {items.map(({ i, c }) => {
        const x = 70 + i * 26, y = 330 - i * 34, rot = -8 + i * 2.2;
        return (
          <g key={i} transform={`rotate(${rot} ${x + 120} ${y + 80})`}>
            <rect x={x} y={y + 10} width="240" height="160" rx="26" fill={rgb(c, 0.6)} filter={`url(#${gid}b)`} opacity={dark ? 0.4 : 0.2} />
            <rect x={x} y={y} width="240" height="160" rx="26" fill={`url(#${gid}${i}f)`} stroke={`url(#${gid}${i}s)`} strokeWidth="1.2" />
            <rect x={x + 18} y={y + 18} width="64" height="8" rx="4" fill={dark ? "rgba(255,255,255,.6)" : rgb(c, 0.85)} />
            <rect x={x + 18} y={y + 36} width="110" height="6" rx="3" fill={dark ? "rgba(255,255,255,.28)" : rgb(c, 0.45)} />
            <circle cx={x + 214} cy={y + 24} r="6" fill={rgb(c, 0.95)} />
          </g>
        );
      })}
    </Svg>
  );
}

/** 8. Rings: concentric progress arcs that draw themselves in when seen (evidence). */
export function Rings({ size = 360, dark = false, values = [0.92, 0.68, 1], className = "" }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  const gid = useId().replace(/:/g, "");
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const cols = [TEAL, TAN, dark ? [255, 255, 255] : NAVY];
  return (
    <svg ref={ref} viewBox="0 0 300 300" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      <defs><filter id={`${gid}g`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" /></filter></defs>
      {values.map((v, i) => {
        const r = 124 - i * 34;
        const len = 2 * Math.PI * r;
        const c = cols[i];
        return (
          <g key={i} transform="rotate(-90 150 150)">
            <circle cx="150" cy="150" r={r} fill="none" stroke={dark ? "rgba(255,255,255,.12)" : rgb(NAVY, 0.08)} strokeWidth="20" />
            <circle cx="150" cy="150" r={r} fill="none" stroke={rgb(c, 0.55)} strokeWidth="20" strokeLinecap="round" filter={`url(#${gid}g)`}
              strokeDasharray={len} strokeDashoffset={on ? len * (1 - v) : len} style={{ transition: `stroke-dashoffset 1.6s cubic-bezier(.2,.7,.2,1) ${i * 0.18}s` }} />
            <circle cx="150" cy="150" r={r} fill="none" stroke={rgb(c, 1)} strokeWidth="20" strokeLinecap="round"
              strokeDasharray={len} strokeDashoffset={on ? len * (1 - v) : len} style={{ transition: `stroke-dashoffset 1.6s cubic-bezier(.2,.7,.2,1) ${i * 0.18}s` }} />
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- Learning illustrations (glass style) ---------- */

function Sparkle({ x, y, s = 10, o = 0.9, dark }) {
  const d = `M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`;
  return <path d={d} fill={dark ? "#fff" : rgb(TAN, 1)} opacity={o} />;
}

/** 9. Graduation cap: floating glass mortarboard with tassel. */
export function Cap({ size = 420, dark = true, className = "" }) {
  const gid = useId().replace(/:/g, "");
  return (
    <Svg size={size} vb="0 0 500 500" spin={false} className={`art-float ${className}`}>
      <defs><filter id={`${gid}b`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14" /></filter></defs>
      <GlassDefs id={`${gid}t`} c={TEAL} dark={dark} />
      <GlassDefs id={`${gid}u`} c={TAN} dark={dark} />
      <ellipse cx="250" cy="430" rx="120" ry="16" fill={rgb(TEAL, 0.5)} filter={`url(#${gid}b)`} opacity={dark ? 0.6 : 0.35} />
      <path d="M135 232 L135 300 Q250 372 365 300 L365 232 Q250 296 135 232Z" fill={`url(#${gid}uf)`} stroke={`url(#${gid}us)`} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M250 112 L452 200 L250 288 L48 200Z" fill={`url(#${gid}tf)`} stroke={`url(#${gid}ts)`} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M250 112 L452 200 L250 288" fill="none" stroke={dark ? "rgba(255,255,255,.35)" : rgb(TEAL, 0.5)} strokeWidth="1" opacity=".6" />
      <circle cx="250" cy="200" r="9" fill={dark ? "#fff" : rgb(NAVY, 0.85)} />
      <path d="M250 200 L432 212 L432 300" fill="none" stroke={rgb(TAN, 1)} strokeWidth="3" strokeLinecap="round" />
      <path d="M432 296 L424 352 M432 296 L432 356 M432 296 L440 352" stroke={rgb(TAN, 1)} strokeWidth="5" strokeLinecap="round" />
      <circle cx="432" cy="296" r="8" fill={rgb(TAN, 1)} />
      <Sparkle x={96} y={110} s={14} dark={dark} /><Sparkle x={410} y={96} s={9} o={0.7} dark={dark} /><Sparkle x={70} y={290} s={8} o={0.6} dark={dark} /><Sparkle x={300} y={60} s={7} o={0.8} dark={dark} />
    </Svg>
  );
}

/** 10. Digital learning: glass laptop playing a lesson, with progress and badges. */
export function Screen({ size = 480, dark = true, className = "" }) {
  const gid = useId().replace(/:/g, "");
  return (
    <Svg size={size} vb="0 0 500 500" spin={false} className={`art-float ${className}`}>
      <defs><filter id={`${gid}b`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12" /></filter></defs>
      <GlassDefs id={`${gid}a`} c={TEAL} dark={dark} />
      <GlassDefs id={`${gid}c`} c={TAN} dark={dark} />
      <rect x="110" y="380" width="290" height="22" rx="11" fill={rgb(TEAL, 0.6)} filter={`url(#${gid}b)`} opacity={dark ? 0.55 : 0.3} />
      <rect x="90" y="120" width="320" height="214" rx="22" fill={`url(#${gid}af)`} stroke={`url(#${gid}as)`} strokeWidth="1.5" />
      <path d="M52 346 L448 346 L430 372 Q426 378 420 378 L80 378 Q74 378 70 372Z" fill={`url(#${gid}af)`} stroke={`url(#${gid}as)`} strokeWidth="1.3" />
      <circle cx="250" cy="215" r="42" fill={dark ? "rgba(255,255,255,.16)" : rgb(TEAL, 0.18)} stroke={dark ? "rgba(255,255,255,.7)" : rgb(TEAL, 0.9)} strokeWidth="1.4" />
      <path d="M240 196 L240 234 L272 215Z" fill={dark ? "#fff" : rgb(NAVY, 0.9)} />
      <rect x="116" y="296" width="268" height="8" rx="4" fill={dark ? "rgba(255,255,255,.2)" : rgb(NAVY, 0.12)} />
      <rect x="116" y="296" width="172" height="8" rx="4" fill={rgb(TAN, 1)} />
      <circle cx="288" cy="300" r="7" fill={dark ? "#fff" : rgb(NAVY, 0.9)} />
      <rect x="116" y="142" width="70" height="7" rx="3.5" fill={dark ? "rgba(255,255,255,.55)" : rgb(NAVY, 0.4)} />
      <rect x="116" y="158" width="44" height="6" rx="3" fill={dark ? "rgba(255,255,255,.28)" : rgb(NAVY, 0.2)} />
      <g className="art-float-b">
        <rect x="350" y="84" width="112" height="62" rx="18" fill={`url(#${gid}cf)`} stroke={`url(#${gid}cs)`} strokeWidth="1.3" />
        <circle cx="382" cy="115" r="14" fill={rgb(TAN, 1)} /><path d="M375 115 L380 120 L390 109" fill="none" stroke={dark ? "#0d1a30" : "#fff"} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="406" y="106" width="42" height="6" rx="3" fill={dark ? "rgba(255,255,255,.7)" : rgb(NAVY, 0.45)} /><rect x="406" y="120" width="28" height="6" rx="3" fill={dark ? "rgba(255,255,255,.35)" : rgb(NAVY, 0.25)} />
      </g>
      <g className="art-float-b" style={{ animationDelay: "-3s" }}>
        <rect x="34" y="236" width="104" height="70" rx="18" fill={`url(#${gid}af)`} stroke={`url(#${gid}as)`} strokeWidth="1.3" />
        {[0, 1, 2].map((i) => <rect key={i} x={52 + i * 24} y={286 - [20, 34, 46][i]} width="16" height={[20, 34, 46][i]} rx="5" fill={ring(i / 2.5)[0] ? rgb(ring(i / 2.5), 1) : "#fff"} />)}
      </g>
      <Sparkle x={72} y={140} s={13} dark={dark} /><Sparkle x={440} y={250} s={9} o={0.7} dark={dark} /><Sparkle x={250} y={70} s={8} o={0.8} dark={dark} />
    </Svg>
  );
}

/** 11. Community of learners: glowing people connected in a network. */
export function Community({ size = 480, dark = true, className = "" }) {
  const gid = useId().replace(/:/g, "");
  const people = useMemo(() => {
    const list = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2 + 0.2;
      const r = i % 2 ? 150 : 168;
      list.push({ x: 250 + Math.cos(a) * r, y: 250 + Math.sin(a) * r * 0.86, s: i % 3 === 0 ? 34 : 28, c: ring(i / n) });
    }
    return list;
  }, []);
  const lineCol = dark ? "rgba(255,255,255,.28)" : rgb(NAVY, 0.22);
  const Person = ({ x, y, s, c, delay = 0 }) => (
    <g className="art-pulse" style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px ${y}px` }}>
      <circle cx={x} cy={y} r={s * 1.7} fill={rgb(c, 0.5)} filter={`url(#${gid}b)`} opacity={dark ? 0.6 : 0.3} />
      <circle cx={x} cy={y} r={s} fill={dark ? "rgba(255,255,255,.16)" : rgb(c, 0.18)} stroke={dark ? "rgba(255,255,255,.75)" : rgb(c, 0.95)} strokeWidth="1.4" />
      <circle cx={x} cy={y - s * 0.22} r={s * 0.28} fill={dark ? "#fff" : rgb(NAVY, 0.9)} />
      <path d={`M${x - s * 0.5} ${y + s * 0.62} Q${x} ${y - s * 0.02} ${x + s * 0.5} ${y + s * 0.62}Z`} fill={dark ? "#fff" : rgb(NAVY, 0.9)} />
    </g>
  );
  return (
    <Svg size={size} vb="0 0 500 500" spin={false} className={className}>
      <defs>
        <filter id={`${gid}b`} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="9" /></filter>
        <radialGradient id={`${gid}r`}><stop offset="0" stopColor={rgb(TAN, dark ? 0.5 : 0.35)} /><stop offset="1" stopColor={rgb(TAN, 0)} /></radialGradient>
      </defs>
      <circle cx="250" cy="250" r="150" fill={`url(#${gid}r)`} />
      {people.map((p, i) => <path key={`c${i}`} d={`M250 250 Q${(250 + p.x) / 2 + (i % 2 ? 18 : -18)} ${(250 + p.y) / 2 - 10} ${p.x} ${p.y}`} fill="none" stroke={lineCol} strokeWidth="1.1" />)}
      {people.map((p, i) => { const q = people[(i + 1) % people.length]; return <path key={`l${i}`} d={`M${p.x} ${p.y} Q250 250 ${q.x} ${q.y}`} fill="none" stroke={lineCol} strokeWidth="0.8" opacity=".6" />; })}
      {people.map((p, i) => <Person key={i} {...p} delay={-i * 0.9} />)}
      <Person x={250} y={250} s={46} c={TAN} />
      <Sparkle x={70} y={90} s={10} dark={dark} /><Sparkle x={440} y={420} s={9} o={0.7} dark={dark} />
    </Svg>
  );
}

/** 12. Open book with rising light and drifting pages. */
export function Book({ size = 480, dark = true, className = "" }) {
  const gid = useId().replace(/:/g, "");
  return (
    <Svg size={size} vb="0 0 500 500" spin={false} className={className}>
      <defs>
        <filter id={`${gid}b`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12" /></filter>
        <radialGradient id={`${gid}r`} cx="0.5" cy="1" r="1"><stop offset="0" stopColor={rgb(TAN, dark ? 0.7 : 0.5)} /><stop offset="1" stopColor={rgb(TAN, 0)} /></radialGradient>
      </defs>
      <GlassDefs id={`${gid}a`} c={TEAL} dark={dark} />
      <GlassDefs id={`${gid}c`} c={TAN} dark={dark} />
      <path d="M250 330 L120 40 L380 40Z" fill={`url(#${gid}r)`} opacity=".55" />
      <ellipse cx="250" cy="400" rx="170" ry="18" fill={rgb(TEAL, 0.5)} filter={`url(#${gid}b)`} opacity={dark ? 0.5 : 0.3} />
      <path d="M250 214 Q168 176 62 200 L62 372 Q168 346 250 384Z" fill={`url(#${gid}af)`} stroke={`url(#${gid}as)`} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M250 214 Q332 176 438 200 L438 372 Q332 346 250 384Z" fill={`url(#${gid}cf)`} stroke={`url(#${gid}cs)`} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M250 214 L250 384" stroke={dark ? "rgba(255,255,255,.6)" : rgb(NAVY, 0.5)} strokeWidth="1.4" />
      {[0, 1, 2, 3].map((i) => <path key={`l${i}`} d={`M96 ${240 + i * 26} Q160 ${224 + i * 26} 222 ${252 + i * 26}`} fill="none" stroke={dark ? "rgba(255,255,255,.45)" : rgb(NAVY, 0.28)} strokeWidth="3" strokeLinecap="round" />)}
      {[0, 1, 2, 3].map((i) => <path key={`r${i}`} d={`M278 ${252 + i * 26} Q340 ${224 + i * 26} 404 ${240 + i * 26}`} fill="none" stroke={dark ? "rgba(255,255,255,.45)" : rgb(NAVY, 0.28)} strokeWidth="3" strokeLinecap="round" />)}
      <g className="art-float-b">
        <rect x="206" y="94" width="88" height="62" rx="12" transform="rotate(-9 250 125)" fill={`url(#${gid}cf)`} stroke={`url(#${gid}cs)`} strokeWidth="1.3" />
        <circle cx="250" cy="122" r="12" fill={rgb(TAN, 1)} />
      </g>
      <g className="art-float-b" style={{ animationDelay: "-4s" }}>
        <rect x="104" y="116" width="58" height="42" rx="10" transform="rotate(12 133 137)" fill={`url(#${gid}af)`} stroke={`url(#${gid}as)`} strokeWidth="1.2" />
        <rect x="336" y="140" width="54" height="40" rx="10" transform="rotate(-14 363 160)" fill={`url(#${gid}af)`} stroke={`url(#${gid}as)`} strokeWidth="1.2" />
      </g>
      <Sparkle x={190} y={70} s={12} dark={dark} /><Sparkle x={330} y={86} s={9} o={0.7} dark={dark} /><Sparkle x={420} y={110} s={8} o={0.6} dark={dark} /><Sparkle x={86} y={96} s={8} o={0.7} dark={dark} />
    </Svg>
  );
}

/** 13. Growth steps: blocks rising to a learner who reached the top. */
export function Steps({ size = 480, dark = true, className = "" }) {
  const gid = useId().replace(/:/g, "");
  const steps = [0, 1, 2, 3].map((i) => ({ i, x: 60 + i * 96, h: 70 + i * 62, c: ring(i / 3.4) }));
  return (
    <Svg size={size} vb="0 0 500 500" spin={false} className={className}>
      <defs><filter id={`${gid}b`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="10" /></filter></defs>
      {steps.map((st) => <GlassDefs key={st.i} id={`${gid}${st.i}`} c={st.c} dark={dark} />)}
      <ellipse cx="250" cy="420" rx="200" ry="14" fill={rgb(TEAL, 0.5)} filter={`url(#${gid}b)`} opacity={dark ? 0.5 : 0.3} />
      {steps.map((st) => <rect key={st.i} x={st.x} y={410 - st.h} width="88" height={st.h} rx="16" fill={`url(#${gid}${st.i}f)`} stroke={`url(#${gid}${st.i}s)`} strokeWidth="1.4" />)}
      <path d="M104 330 Q170 250 240 232 Q320 214 372 138" fill="none" stroke={dark ? "rgba(255,255,255,.55)" : rgb(NAVY, 0.4)} strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
      <circle cx="372" cy="138" r="7" fill={rgb(TAN, 1)} />
      <g className="art-float-b">
        <circle cx="402" cy="104" r="18" fill={dark ? "rgba(255,255,255,.2)" : rgb(TEAL, 0.2)} stroke={dark ? "rgba(255,255,255,.8)" : rgb(TEAL, 1)} strokeWidth="1.5" />
        <circle cx="402" cy="99" r="5.5" fill={dark ? "#fff" : rgb(NAVY, 0.9)} />
        <path d="M391 118 Q402 100 413 118Z" fill={dark ? "#fff" : rgb(NAVY, 0.9)} />
        <path d="M402 80 L402 54 L428 62 L402 70" fill={rgb(TAN, 1)} stroke={rgb(TAN, 1)} strokeWidth="2" strokeLinejoin="round" />
      </g>
      <Sparkle x={330} y={80} s={11} dark={dark} /><Sparkle x={448} y={170} s={8} o={0.7} dark={dark} /><Sparkle x={90} y={250} s={8} o={0.6} dark={dark} />
    </Svg>
  );
}

const KINDS = { ring: GlassRing, tunnel: Tunnel, rosette: Rosette, orbits: Orbits, halftone: Halftone, stack: GlassStack, silk: Silk, rings: Rings, cap: Cap, screen: Screen, community: Community, book: Book, steps: Steps };

// Gentle depth: the artefact drifts with the pointer and turns slowly as the page scrolls.
function useDepth(ref, strength) {
  useEffect(() => {
    const el = ref.current;
    if (!el || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    let raf = 0, mx = 0, my = 0;
    const apply = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      el.style.transform = `translate3d(${(mx * strength).toFixed(1)}px, ${(my * strength - p * 36).toFixed(1)}px, 0) rotate(${(p * -10).toFixed(2)}deg)`;
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(apply); };
    const mm = (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; req(); };
    window.addEventListener("mousemove", mm, { passive: true });
    window.addEventListener("scroll", req, { passive: true });
    req();
    return () => { window.removeEventListener("mousemove", mm); window.removeEventListener("scroll", req); if (raf) cancelAnimationFrame(raf); };
  }, [ref, strength]);
}

/** Decorative backdrop. Place inside a `relative` parent. */
export function Art({ kind = "ring", dark = false, size = 520, className = "", style, depth = 18 }) {
  const C = KINDS[kind];
  const ref = useRef(null);
  useDepth(ref, depth);
  return (
    <div className={`pointer-events-none select-none ${className}`} style={style} aria-hidden="true">
      <div ref={ref} className="will-change-transform [&_svg]:w-full [&_svg]:h-auto">
        <C size={size} dark={dark} />
      </div>
    </div>
  );
}

/** Small purposeful illustration that sits inside a tile (no motion on pointer). */
export function Vignette({ kind, dark = false, size = 240, className = "" }) {
  const C = KINDS[kind];
  return (
    <div className={`pointer-events-none select-none flex justify-center ${className}`} aria-hidden="true">
      <C size={size} dark={dark} spin={false} />
    </div>
  );
}
