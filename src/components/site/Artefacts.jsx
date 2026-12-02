import { useMemo, useId } from "react";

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

/** 1. Glass ring: translucent rounded cards on a circle, each twisted (pinwheel). */
export function GlassRing({ n = 16, size = 520, dark = true, spin = true, className = "" }) {
  const gid = useId();
  const items = useMemo(() => Array.from({ length: n }, (_, i) => {
    const t = i / n;
    return { a: t * 360, c: ring(t) };
  }), [n]);
  const R = 118;
  return (
    <Svg size={size} vb="0 0 500 500" spin={spin} className={className}>
      <Glow id={gid} dark={dark} />
      <g filter={`url(#${gid})`} opacity={dark ? 0.55 : 0.35}>
        {items.map((it, i) => <rect key={i} x="203" y={250 - R - 34} width="94" height="68" rx="16" fill={rgb(it.c, 0.5)} transform={`rotate(${it.a} 250 250) rotate(24 250 ${250 - R})`} />)}
      </g>
      {items.map((it, i) => (
        <rect key={i} x="203" y={250 - R - 34} width="94" height="68" rx="16"
          fill={rgb(it.c, dark ? 0.2 : 0.16)} stroke={dark ? "rgba(255,255,255,.42)" : rgb(it.c, 0.7)} strokeWidth="1"
          transform={`rotate(${it.a} 250 250) rotate(24 250 ${250 - R})`} />
      ))}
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
      {items.map((it, i) => (
        <rect key={i} x="60" y="60" width="380" height="380" rx={70 * it.s}
          fill={rgb(it.c, dark ? 0.035 : 0.03)} stroke={rgb(it.c, dark ? 0.75 : 0.65)} strokeWidth={dark ? 1.1 : 1}
          transform={`translate(250 250) rotate(${it.r}) scale(${it.s}) translate(-250 -250)`} />
      ))}
    </Svg>
  );
}

/** 3. Rosette: overlapping ellipses around a centre, a soft flower of light. */
export function Rosette({ n = 18, size = 520, dark = true, spin = true, className = "" }) {
  const items = useMemo(() => Array.from({ length: n }, (_, i) => ({ a: (i * 180) / n, c: ring(i / n) })), [n]);
  return (
    <Svg size={size} vb="0 0 500 500" spin={spin} className={className}>
      {items.map((it, i) => (
        <ellipse key={i} cx="250" cy="250" rx="205" ry="64" transform={`rotate(${it.a} 250 250)`}
          fill={rgb(it.c, dark ? 0.045 : 0.05)} stroke={rgb(it.c, dark ? 0.7 : 0.6)} strokeWidth="1" />
      ))}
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
  const gid = useId();
  const items = useMemo(() => Array.from({ length: n }, (_, i) => ({ i, c: ring(i / (n - 1)) })), [n]);
  return (
    <Svg size={size} vb="0 0 500 500" spin={false} className={`art-float ${className}`}>
      <Glow id={gid} dark={dark} />
      {items.map(({ i, c }) => {
        const x = 70 + i * 26, y = 330 - i * 34, rot = -8 + i * 2.2;
        return (
          <g key={i} transform={`rotate(${rot} ${x + 120} ${y + 80})`}>
            <rect x={x} y={y} width="240" height="160" rx="26" fill={rgb(c, 0.5)} filter={`url(#${gid})`} opacity={dark ? 0.35 : 0.18} />
            <rect x={x} y={y} width="240" height="160" rx="26" fill={rgb(c, dark ? 0.12 : 0.1)} stroke={dark ? "rgba(255,255,255,.45)" : rgb(c, 0.8)} strokeWidth="1" />
            <rect x={x + 18} y={y + 18} width="64" height="8" rx="4" fill={dark ? "rgba(255,255,255,.5)" : rgb(c, 0.8)} />
            <rect x={x + 18} y={y + 36} width="110" height="6" rx="3" fill={dark ? "rgba(255,255,255,.25)" : rgb(c, 0.45)} />
          </g>
        );
      })}
    </Svg>
  );
}

const KINDS = { ring: GlassRing, tunnel: Tunnel, rosette: Rosette, orbits: Orbits, halftone: Halftone, stack: GlassStack, silk: Silk };

/** Decorative backdrop. Place inside a `relative` parent. */
export function Art({ kind = "ring", dark = false, size = 520, className = "", style }) {
  const C = KINDS[kind];
  return (
    <div className={`pointer-events-none select-none ${className}`} style={style} aria-hidden="true">
      <C size={size} dark={dark} />
    </div>
  );
}
