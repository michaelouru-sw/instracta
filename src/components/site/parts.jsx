import { Link } from "react-router-dom";
import Reveal from "@/components/site/Reveal";
import { ScrollFade } from "@/components/site/motion";
import { Art } from "@/components/site/Artefacts";
import { MiniSteps, MiniChecklist, MiniChips, MiniSwatches, MiniAtRisk, MiniSpark, MiniStages } from "@/components/site/Mini";

export const NAVY = "#1A2B4A";

export function Page({ children }) {
  return <div className="relative pt-28 md:pt-36 pb-28 max-w-6xl mx-auto px-6">{children}</div>;
}

const EDGES = { WebkitMaskImage: "linear-gradient(to right, #000 0%, transparent 32%, transparent 68%, #000 100%)", maskImage: "linear-gradient(to right, #000 0%, transparent 32%, transparent 68%, #000 100%)" };
const FADE = { WebkitMaskImage: "radial-gradient(closest-side, #000 68%, transparent 100%)", maskImage: "radial-gradient(closest-side, #000 68%, transparent 100%)" };

// Each page head carries three small live interfaces instead of an icon: they say what the page is about, and move.
const HEAD = {
  cap: [["How Reach works", <MiniSteps steps={["Fund", "Teach", "Report"]} active={1} />], ["What sponsors get", <MiniChecklist items={["Cohort reports", "Published evaluation"]} done={2} />], ["Open to", <MiniChips items={["Universities", "Colleges", "Sponsors"]} />]],
  screen: [["Instracta Theme", <MiniSwatches />], ["Instracta Audit", <MiniChecklist items={["Outcomes stated", "Alt text on images"]} done={1} />], ["Instracta Retain", <MiniAtRisk />]],
  community: [["A project", <MiniSteps steps={["Brief", "Design", "Build", "Handover"]} active={2} />], ["Moodle", <MiniChecklist items={["Set up and themed", "Staff trained"]} done={1} />], ["Training", <MiniChips items={["Facilitation", "Using AI well"]} />]],
  book: [["Sample work", <MiniChips items={["Courses", "Moodle", "Evaluation"]} />], ["Each engagement", <MiniSteps steps={["Brief", "Build", "Deliver"]} active={2} />], ["Outcome", <MiniChecklist items={["Delivered", "Handed over"]} done={2} />]],
  steps: [["Access", <MiniChecklist items={["Free skills", "Open tools"]} done={2} />], ["Evidence", <MiniSpark label="Skills gain, measured" />], ["Local ownership", <MiniChips items={["Local teams", "Local institutions"]} />]],
  rings: [["Documents", <MiniChecklist items={["Governance", "Policies"]} done={1} />], ["People", <MiniChips items={["Board", "Team"]} />], ["Results", <MiniStages stages={["Pilot", "Cohort report"]} active={0} />]],
};

function HeadCards({ kind }) {
  const cards = HEAD[kind];
  if (!cards) return null;
  return (
    <Reveal className="mt-14 md:mt-16 flex flex-wrap justify-center gap-4">
      {cards.map(([t, v], i) => (
        <div key={t} className={`${i === 2 ? "hidden md:block" : ""} w-full sm:w-[270px] ${i === 1 ? "art-float" : "art-float-b"} text-left rounded-[24px] bg-white soft-shadow ring-1 ring-black/[.05] p-5 [&>div:last-child]:pt-4 [&>div:last-child]:mt-0`} style={{ animationDelay: `${i * -2}s` }}>
          <div className="text-[11px] font-semibold uppercase tracking-[.12em] text-[#86868b]">{t}</div>
          {v}
        </div>
      ))}
    </Reveal>
  );
}

export function PageHead({ tag, title, lead, left, art }) {
  return (
    <ScrollFade className="relative" distance={50}>
      <Reveal className={`relative z-10 ${left ? "max-w-3xl" : "max-w-4xl mx-auto text-center"}`}>
        {tag && <span className="text-[15px] font-semibold text-[#7a4d1f]">{tag}</span>}
        <h1 className="mt-2 text-5xl md:text-7xl font-bold tracking-[-0.04em] text-[#1d1d1f] leading-[1.04]">{title}</h1>
        {lead && <p className={`mt-6 text-xl md:text-2xl text-[#515154] leading-snug tracking-tight ${left ? "" : "max-w-2xl mx-auto"}`}>{lead}</p>}
      </Reveal>
      {!left && <HeadCards kind={art} />}
    </ScrollFade>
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
  const base = "inline-flex items-center justify-center px-7 py-3.5 rounded-full text-[16px] font-medium tracking-[-0.01em] transition duration-200 active:scale-[.97]";
  const cls = light
    ? `${base} bg-white text-[#0f1d36] shadow-[0_1px_2px_rgba(0,0,0,.25),0_8px_24px_-8px_rgba(255,255,255,.35)] hover:bg-[#f2f4f8]`
    : ghost
    ? `${base} text-[#1A2B4A] ring-1 ring-inset ring-[#1A2B4A]/45 hover:ring-[#1A2B4A] hover:bg-[#1A2B4A]/5`
    : `${base} bg-gradient-to-b from-[#28406a] to-[#1A2B4A] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.16),0_1px_2px_rgba(10,20,40,.35),0_10px_24px_-10px_rgba(26,43,74,.55)] hover:from-[#2f4a79] hover:to-[#203558]`;
  if (href) return <a className={cls} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
  return <Link className={cls} to={to}>{children}</Link>;
}

export function Item({ title, chip, children, actions }) {
  return (
    <Reveal className="mb-4 rounded-[28px] bg-[#F5F5F7] ring-1 ring-inset ring-black/[.05] p-7 md:p-10 grid md:grid-cols-[280px_1fr] gap-4 md:gap-12">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#1d1d1f]">{title}</h2>
        {chip && <div className="mt-3"><Chip>{chip}</Chip></div>}
      </div>
      <div>
        <div className="text-[#515154] text-lg leading-relaxed max-w-2xl">{children}</div>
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
          <p className="mt-3 text-[#515154] text-lg leading-snug">{p}</p>
        </Reveal>
      ))}
    </div>
  );
}

// Big rounded tile used for bento layouts.
export function Tile({ className = "", tone = "light", children }) {
  const tones = {
    light: "bg-[#F5F5F7] text-[#1d1d1f] ring-1 ring-inset ring-black/[.05]",
    white: "bg-white text-[#1d1d1f] soft-shadow ring-1 ring-inset ring-black/[.06]",
    navy: "bg-[#1A2B4A] text-white ring-1 ring-inset ring-white/10",
    teal: "bg-gradient-to-br from-[#E8F5F8] to-[#C9E8EE] text-[#1d1d1f] ring-1 ring-inset ring-white/60",
    tan: "bg-gradient-to-br from-[#FBF1E5] to-[#F1D9BD] text-[#1d1d1f] ring-1 ring-inset ring-white/60",
    black: "bg-[#1c1c1e] text-[#f5f5f7]",
  };
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); };
  const dark = tone === "navy" || tone === "black";
  return <Reveal onMouseMove={move} className={`tile-lift tile-spot ${dark ? "tile-spot-dark grain" : ""} rounded-[32px] p-8 md:p-10 overflow-hidden relative ${tones[tone]} ${className}`}>{children}</Reveal>;
}
