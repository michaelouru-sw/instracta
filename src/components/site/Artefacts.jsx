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

const KINDS = { ring: GlassRing, tunnel: Tunnel, rosette: Rosette, orbits: Orbits, halftone: Halftone, stack: GlassStack, silk: Silk, rings: Rings };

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
