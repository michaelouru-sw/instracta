import { Link } from "react-router-dom";
import Reveal from "@/components/site/Reveal";
import { Art } from "@/components/site/Artefacts";

export const NAVY = "#1A2B4A";

export function Page({ children }) {
  return <div className="relative pt-28 md:pt-36 pb-28 max-w-6xl mx-auto px-6">{children}</div>;
}

const EDGES = { WebkitMaskImage: "linear-gradient(to right, #000 0%, transparent 32%, transparent 68%, #000 100%)", maskImage: "linear-gradient(to right, #000 0%, transparent 32%, transparent 68%, #000 100%)" };
const FADE = { WebkitMaskImage: "radial-gradient(closest-side, #000 68%, transparent 100%)", maskImage: "radial-gradient(closest-side, #000 68%, transparent 100%)" };

const LEARN = ["cap", "screen", "community", "book", "steps"];

export function PageHead({ tag, title, lead, left, art }) {
  const inline = LEARN.includes(art);
  return (
    <div className="relative">
      {inline && <Art kind={art} className="mx-auto -mb-4 w-[210px] md:w-[270px] relative z-10 [&_svg]:w-full [&_svg]:h-auto" depth={10} />}
      {art && !inline && (art === "silk"
        ? <Art kind="silk" className="absolute inset-x-[-4%] -top-16 h-[300px] opacity-90 z-0 overflow-hidden" style={EDGES} />
        : <Art kind={art} className="absolute left-1/2 -translate-x-1/2 -top-24 md:-top-28 w-[380px] md:w-[600px] opacity-90 z-0 [&_svg]:w-full [&_svg]:h-auto" style={FADE} />)}
      <Reveal className={`relative z-10 ${left ? "max-w-3xl" : "max-w-4xl mx-auto text-center"}`}>
      {tag && <span className="text-[15px] font-semibold text-[#7a4d1f]">{tag}</span>}
      <h1 className="mt-2 text-5xl md:text-7xl font-bold tracking-[-0.04em] text-[#1d1d1f] leading-[1.04]">{title}</h1>
      {lead && <p className={`mt-6 text-xl md:text-2xl text-[#6e6e73] leading-snug tracking-tight ${left ? "" : "max-w-2xl mx-auto"}`}>{lead}</p>}
    </Reveal>
    </div>
  );
}

export function Chip({ children, dark }) {
  return (
    <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full ${dark ? "bg-white/15 text-white" : "bg-[#5AB3C6]/15 text-[#1F5B6B]"}`}>
      {children}
    </span>
  );
}

export function Btn({ to, href, children, ghost, light }) {
  const base = "inline-flex items-center justify-center px-6 py-3 rounded-full text-[15px] font-medium transition active:scale-[.97]";
  const cls = light
    ? `${base} bg-white text-[#1A2B4A] hover:bg-white/90`
    : ghost
    ? `${base} text-[#1A2B4A] ring-1 ring-inset ring-[#1A2B4A]/30 hover:ring-[#1A2B4A] hover:bg-[#1A2B4A]/5`
    : `${base} bg-[#1A2B4A] text-white hover:bg-[#23385C]`;
  if (href) return <a className={cls} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
  return <Link className={cls} to={to}>{children}</Link>;
}

export function Item({ title, chip, children, actions }) {
  return (
    <Reveal className="mb-4 rounded-[28px] bg-[#F5F5F7] p-7 md:p-10 grid md:grid-cols-[280px_1fr] gap-4 md:gap-12">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#1d1d1f]">{title}</h2>
        {chip && <div className="mt-3"><Chip>{chip}</Chip></div>}
      </div>
      <div>
        <div className="text-[#6e6e73] text-lg leading-relaxed max-w-2xl">{children}</div>
        {actions && <div className="mt-5 flex flex-wrap gap-3">{actions}</div>}
      </div>
    </Reveal>
  );
}

export function Three({ items }) {
  return (
    <div className="mt-14 grid md:grid-cols-3 gap-4">
      {items.map(([h, p], i) => (
        <Reveal key={h} className="rounded-[28px] bg-[#F5F5F7] p-8" style={{ transitionDelay: `${i * 90}ms` }}>
          <div className="text-5xl font-bold tracking-tighter text-[#5AB3C6]">0{i + 1}</div>
          <h3 className="mt-6 text-2xl font-bold tracking-tight text-[#1d1d1f]">{h}</h3>
          <p className="mt-3 text-[#6e6e73] text-lg leading-snug">{p}</p>
        </Reveal>
      ))}
    </div>
  );
}

// Big rounded tile used for bento layouts.
export function Tile({ className = "", tone = "light", children }) {
  const tones = {
    light: "bg-[#F5F5F7] text-[#1d1d1f]",
    white: "bg-white text-[#1d1d1f] soft-shadow",
    navy: "bg-[#1A2B4A] text-white",
    teal: "bg-gradient-to-br from-[#E8F5F8] to-[#C9E8EE] text-[#1d1d1f]",
    tan: "bg-gradient-to-br from-[#FBF1E5] to-[#F1D9BD] text-[#1d1d1f]",
    black: "bg-[#1c1c1e] text-[#f5f5f7]",
  };
  return <Reveal className={`rounded-[32px] p-8 md:p-10 overflow-hidden relative ${tones[tone]} ${className}`}>{children}</Reveal>;
}
