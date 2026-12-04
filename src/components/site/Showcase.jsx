import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { CountUp, EASE, Parallax } from "@/components/site/motion";

// Two original, animated product screens on black: what a funder sees (cohort results) and what a learner sees (course progress).
// Everything draws itself the first time the section is seen: rings fill, the line traces, dots pop in, the glow breathes.

export function Bezel({ children, className = "", tilt = 0 }) {
  return (
    <div className={`relative mx-auto w-[250px] md:w-[300px] ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
      <div className="rounded-[46px] p-[9px] bg-gradient-to-b from-[#3a3a3e] via-[#1c1c1f] to-[#2a2a2d] shadow-[0_50px_100px_-30px_rgba(0,0,0,.9),inset_0_0_0_1px_rgba(255,255,255,.12)]">
        <div className="relative aspect-[9/19] rounded-[38px] overflow-hidden bg-black ring-1 ring-black">
          <div className="absolute left-1/2 -translate-x-1/2 top-2.5 h-[22px] w-[84px] rounded-full bg-black z-20" />
          {children}
          <span className="absolute top-[14px] right-5 z-20 text-[8px] tracking-wide uppercase text-white/45">Illustrative</span>
        </div>
      </div>
    </div>
  );
}

const draw = (seen, calm, delay = 0, dur = 1.8) => ({ initial: calm ? false : { pathLength: 0 }, animate: { pathLength: seen || calm ? 1 : 0 }, transition: { duration: dur, delay, ease: EASE } });

// Weekly average score for a cohort (illustrative shape)
const PTS = [38, 41, 40, 47, 52, 50, 58, 63, 61, 69, 74, 78];

function CohortScreen({ seen, calm }) {
  const W = 220, H = 92, max = 90, min = 30;
  const xy = PTS.map((v, i) => [10 + (i * (W - 20)) / (PTS.length - 1), H - 8 - ((v - min) / (max - min)) * (H - 20)]);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const C = 2 * Math.PI * 58;
  return (
    <div className="absolute inset-0 text-white" style={{ background: "radial-gradient(120% 70% at 50% 28%, #0f4b5c 0%, #0a2530 45%, #050b10 100%)" }}>
      <div className="flex items-center justify-between px-6 pt-12 text-[11px] text-white/70"><span>Cohort 04</span><span>Week 12</span></div>
      <div className="relative mx-auto mt-3 w-[170px] h-[170px]">
        <motion.div aria-hidden className="absolute inset-[-26px] rounded-full" style={{ background: "radial-gradient(closest-side, rgba(90,179,198,.55), transparent)" }}
          animate={calm ? undefined : { scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }} />
        <svg viewBox="0 0 140 140" className="relative w-full h-full -rotate-90">
          <circle cx="70" cy="70" r="58" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="9" />
          <motion.circle cx="70" cy="70" r="58" fill="none" stroke="url(#g1)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C}
            initial={calm ? false : { strokeDashoffset: C }} animate={{ strokeDashoffset: seen || calm ? C * (1 - 0.78) : C }} transition={{ duration: 2.2, ease: EASE }} />
          <defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7fe0f2" /><stop offset="1" stopColor="#D4A574" /></linearGradient></defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-[44px] font-semibold tracking-tight leading-none">{seen || calm ? <CountUp value="78" /> : 0}<span className="text-xl align-top ml-0.5">%</span></div>
          <div className="mt-1 text-[11px] tracking-wide text-white/70">COMPLETED</div>
        </div>
      </div>
      <div className="mx-5 mt-5">
        <div className="flex justify-between text-[10px] text-white/60"><span>Average score</span><span>78</span></div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full mt-1 overflow-visible">
          {[0, 1, 2].map((i) => <line key={i} x1="0" x2={W} y1={12 + i * 30} y2={12 + i * 30} stroke="rgba(255,255,255,.12)" strokeDasharray="2 4" />)}
          <motion.path d={d} fill="none" stroke="#7fe0f2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...draw(seen, calm, 0.5, 2.4)} />
          {xy.map(([x, y], i) => (
            <motion.circle key={i} cx={x} cy={y} r={i === xy.length - 1 ? 4 : 2.4} fill={i === xy.length - 1 ? "#D4A574" : "#7fe0f2"}
              initial={calm ? false : { opacity: 0, scale: 0 }} animate={{ opacity: seen || calm ? 1 : 0, scale: seen || calm ? 1 : 0 }} transition={{ delay: 0.6 + i * 0.17, duration: 0.5, ease: EASE }} style={{ transformOrigin: `${x}px ${y}px` }} />
          ))}
        </svg>
        <div className="mt-1 flex justify-between text-[9px] text-white/45"><span>Week 1</span><span>Week 12</span></div>
      </div>
      <div className="absolute bottom-5 inset-x-5 grid grid-cols-2 gap-2 text-[10px]">
        <div className="rounded-xl bg-white/10 px-3 py-2"><div className="text-white/60">Learners</div><div className="text-base font-semibold"><CountUp value="248" /></div></div>
        <div className="rounded-xl bg-white/10 px-3 py-2"><div className="text-white/60">Employed</div><div className="text-base font-semibold"><CountUp value="61%" /></div></div>
      </div>
    </div>
  );
}

const LESSONS = ["Welcome", "Plan a budget", "Pitch your idea", "Know your customer", "Final project"];

function LearnerScreen({ seen, calm }) {
  return (
    <div className="absolute inset-0 text-white" style={{ background: "radial-gradient(110% 60% at 50% 100%, #3b2a14 0%, #17110a 50%, #060504 100%)" }}>
      <div className="px-6 pt-12 text-[11px] text-white/70">From Idea to Impact</div>
      <div className="px-6 mt-1 text-[22px] font-semibold leading-tight tracking-tight">Module 3 of 5</div>
      <div className="mx-6 mt-3 h-1.5 rounded-full bg-white/15 overflow-hidden">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-[#D4A574] to-[#f2d3ad]" initial={calm ? false : { width: 0 }} animate={{ width: seen || calm ? "60%" : 0 }} transition={{ duration: 1.8, ease: EASE }} />
      </div>
      <ul className="mx-5 mt-5 space-y-2">
        {LESSONS.map((l, i) => {
          const done = i < 2, now = i === 2;
          return (
            <motion.li key={l} initial={calm ? false : { opacity: 0, x: 18 }} animate={{ opacity: seen || calm ? 1 : 0, x: seen || calm ? 0 : 18 }} transition={{ delay: 0.3 + i * 0.16, duration: 0.8, ease: EASE }}
              className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[12.5px] ${now ? "bg-white/15 ring-1 ring-[#D4A574]/60" : "bg-white/[.07]"}`}>
              <span className={`relative grid place-items-center w-6 h-6 rounded-full text-[11px] ${done ? "bg-[#D4A574] text-black" : now ? "ring-2 ring-[#D4A574]" : "ring-1 ring-white/25 text-white/50"}`}>
                {done ? "✓" : i + 1}
                {now && !calm && <motion.span className="absolute inset-0 rounded-full ring-2 ring-[#D4A574]" animate={{ scale: [1, 1.9], opacity: [0.8, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }} />}
              </span>
              <span className={done ? "text-white/60 line-through decoration-white/30" : ""}>{l}</span>
              {now && <span className="ml-auto text-[10px] text-[#D4A574]">Continue</span>}
            </motion.li>
          );
        })}
      </ul>
      <div className="absolute bottom-5 inset-x-5 rounded-2xl bg-gradient-to-b from-[#e3b985] to-[#D4A574] text-black text-center text-[13px] font-semibold py-3">Resume lesson</div>
    </div>
  );
}

const Ctr = ({ children, className = "" }) => <div className={`absolute inset-0 text-white ${className}`}>{children}</div>;
const On = (seen, calm) => seen || calm;
const pop = (seen, calm, delay = 0) => ({ initial: calm ? false : { opacity: 0, scale: 0.6 }, animate: { opacity: On(seen, calm) ? 1 : 0, scale: On(seen, calm) ? 1 : 0.6 }, transition: { delay, duration: 0.7, ease: EASE } });
const Bar = ({ seen, calm, pct, delay = 0, from = "#7fe0f2", to = "#D4A574", h = "h-2" }) => (
  <div className={`${h} rounded-full bg-white/12 overflow-hidden`}><motion.div className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${from}, ${to})` }} initial={calm ? false : { width: 0 }} animate={{ width: On(seen, calm) ? `${pct}%` : 0 }} transition={{ duration: 1.6, delay, ease: EASE }} /></div>
);
const Glow = ({ color = "rgba(90,179,198,.5)", calm }) => <motion.div aria-hidden className="absolute inset-[-30px] rounded-full pointer-events-none" style={{ background: `radial-gradient(closest-side, ${color}, transparent)` }} animate={calm ? undefined : { scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }} />;

function SeatsScreen({ seen, calm }) {
  const rows = [["Nairobi", 92], ["Kisumu", 74], ["Mombasa", 61], ["Nakuru", 48]];
  return (
    <Ctr className="" >
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 70% at 50% 25%, #5a3a14 0%, #20150a 50%, #070504 100%)" }} />
      <div className="relative px-6 pt-12 text-[11px] text-white/70">Instracta Reach</div>
      <div className="relative mx-auto mt-6 text-center">
        <div className="relative inline-block"><Glow color="rgba(212,165,116,.45)" calm={calm} /><div className="relative text-[52px] font-semibold tracking-tight leading-none">{On(seen, calm) ? <CountUp value="1,240" /> : 0}</div></div>
        <div className="mt-2 text-[11px] tracking-[.18em] text-white/70">SEATS FUNDED</div>
      </div>
      <div className="relative mx-6 mt-9 space-y-4">
        {rows.map(([n, v], i) => (
          <div key={n}><div className="flex justify-between text-[11px] text-white/70 mb-1.5"><span>{n}</span><span>{v}%</span></div><Bar seen={seen} calm={calm} pct={v} delay={0.3 + i * 0.2} from="#f2d3ad" to="#D4A574" /></div>
        ))}
      </div>
      <div className="absolute bottom-5 inset-x-5 rounded-2xl bg-white/10 px-4 py-3 text-[11px] text-white/75 flex justify-between"><span>Completion</span><span className="text-[#f2d3ad] font-semibold">on plan</span></div>
    </Ctr>
  );
}

function ProjectScreen({ seen, calm }) {
  const ph = [["Discover", 100], ["Design", 100], ["Build", 70], ["Launch", 20]];
  return (
    <Ctr>
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 70% at 50% 20%, #12304f 0%, #0a1a2c 50%, #04080e 100%)" }} />
      <div className="relative px-6 pt-12 text-[11px] text-white/70">Moodle rollout</div>
      <div className="relative px-6 mt-1 flex items-center justify-between"><div className="text-[24px] font-semibold tracking-tight">Week 6 of 10</div>
        <span className="flex items-center gap-1.5 text-[11px] text-[#7fe0a8]"><span className="relative w-2 h-2 rounded-full bg-[#7fe0a8]">{!calm && <motion.span className="absolute inset-0 rounded-full bg-[#7fe0a8]" animate={{ scale: [1, 2.6], opacity: [0.7, 0] }} transition={{ duration: 1.8, repeat: Infinity }} />}</span>On track</span></div>
      <div className="relative mx-6 mt-7 space-y-5">
        {ph.map(([n, v], i) => (
          <div key={n}><div className="flex justify-between text-[12px] mb-1.5"><span className={v === 100 ? "text-white/60" : ""}>{n}</span><span className="text-white/60">{v === 100 ? "Done" : v + "%"}</span></div><Bar seen={seen} calm={calm} pct={v} delay={0.3 + i * 0.35} from="#5AB3C6" to="#9be3f2" h="h-2.5" /></div>
        ))}
      </div>
      <div className="absolute bottom-5 inset-x-5 grid grid-cols-3 gap-2 text-center text-[10px] text-white/60">
        {[["Courses", "42"], ["Staff trained", "120"], ["Open tasks", "7"]].map(([l, v], i) => <motion.div key={l} {...pop(seen, calm, 1 + i * 0.15)} className="rounded-xl bg-white/10 py-2.5"><div className="text-base font-semibold text-white">{v}</div>{l}</motion.div>)}
      </div>
    </Ctr>
  );
}

function AuthorScreen({ seen, calm }) {
  return (
    <Ctr>
      <div className="absolute inset-0" style={{ background: "radial-gradient(110% 60% at 50% 0%, #1b2f55 0%, #0b1424 55%, #04070d 100%)" }} />
      <div className="relative px-5 pt-12 flex items-center justify-between text-[11px] text-white/70"><span>Instracta Author</span><span>Slide 3 / 12</span></div>
      <motion.div {...pop(seen, calm, 0.1)} className="relative mx-4 mt-4 rounded-2xl bg-white/[.07] ring-1 ring-white/15 p-3.5">
        <motion.div initial={calm ? false : { width: 0 }} animate={{ width: On(seen, calm) ? "70%" : 0 }} transition={{ delay: 0.5, duration: 1, ease: EASE }} className="h-3 rounded bg-white/85" />
        <motion.div initial={calm ? false : { width: 0 }} animate={{ width: On(seen, calm) ? "46%" : 0 }} transition={{ delay: 0.8, duration: 1, ease: EASE }} className="mt-2 h-2 rounded bg-white/40" />
        <motion.div {...pop(seen, calm, 1.1)} className="mt-3 h-24 rounded-xl" style={{ background: "linear-gradient(135deg,#5AB3C6,#1A2B4A 60%,#D4A574)" }} />
        <div className="mt-3 flex gap-2">{["Option A", "Option B"].map((t, i) => <motion.span key={t} {...pop(seen, calm, 1.4 + i * 0.15)} className={`flex-1 text-center text-[10px] py-1.5 rounded-full ${i ? "ring-1 ring-white/30" : "bg-[#D4A574] text-black font-semibold"}`}>{t}</motion.span>)}</div>
      </motion.div>
      <div className="relative mx-4 mt-3 flex gap-2">{[0, 1, 2, 3].map((i) => <motion.div key={i} {...pop(seen, calm, 1.6 + i * 0.1)} className={`flex-1 aspect-[4/3] rounded-lg ${i === 2 ? "ring-2 ring-[#D4A574] bg-white/15" : "bg-white/[.08]"}`} />)}</div>
      <div className="relative mx-4 mt-5 text-[10px] tracking-[.14em] text-white/55">PUBLISH TO</div>
      <div className="relative mx-4 mt-2 flex flex-wrap gap-2">{["SCORM", "xAPI", "cmi5", "HTML5"].map((t, i) => <motion.span key={t} {...pop(seen, calm, 2 + i * 0.18)} className="px-3 py-1.5 rounded-full bg-white/12 text-[11px] font-medium ring-1 ring-white/15">{t}</motion.span>)}</div>
      <div className="absolute bottom-5 inset-x-5 rounded-2xl bg-gradient-to-b from-[#e3b985] to-[#D4A574] text-black text-center text-[13px] font-semibold py-3">Publish</div>
    </Ctr>
  );
}

function EvidenceScreen({ seen, calm }) {
  const rows = [["Budgeting", 32, 74], ["Pitching", 28, 69], ["Digital skills", 41, 80]];
  return (
    <Ctr>
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 70% at 50% 25%, #0f4b5c 0%, #08222c 50%, #04090d 100%)" }} />
      <div className="relative px-6 pt-12 text-[11px] text-white/70">Skills gain · before and after</div>
      <div className="relative mx-6 mt-6 space-y-6">
        {rows.map(([n, a, b], i) => (
          <div key={n}>
            <div className="flex justify-between text-[12px] mb-2"><span>{n}</span><span className="text-[#f2d3ad] font-semibold">+{On(seen, calm) ? <CountUp value={String(b - a)} /> : 0}</span></div>
            <div className="space-y-1.5"><Bar seen={seen} calm={calm} pct={a} delay={0.2 + i * 0.3} from="#6b7c85" to="#9aa9b1" h="h-2" /><Bar seen={seen} calm={calm} pct={b} delay={0.5 + i * 0.3} from="#7fe0f2" to="#D4A574" h="h-2.5" /></div>
          </div>
        ))}
      </div>
      <div className="absolute bottom-5 inset-x-5 flex gap-4 text-[10px] text-white/60"><span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full bg-[#8d9da6]" />Start of course</span><span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full bg-[#7fe0f2]" />End of course</span></div>
    </Ctr>
  );
}

function ValuesScreen({ seen, calm }) {
  const rings = [[78, "#7fe0f2", "Access"], [56, "#D4A574", "Evidence"], [34, "#9a8cff", "Local ownership"]];
  return (
    <Ctr>
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 70% at 50% 35%, #1c2a52 0%, #0b1020 55%, #04060b 100%)" }} />
      <div className="relative px-6 pt-12 text-[11px] text-white/70">What we stand for</div>
      <div className="relative mx-auto mt-5 w-[190px] h-[190px]">
        <Glow color="rgba(127,224,242,.35)" calm={calm} />
        <svg viewBox="0 0 200 200" className="relative w-full h-full -rotate-90">
          {rings.map(([v, c], i) => { const r = 88 - i * 24, C = 2 * Math.PI * r; return (
            <g key={i}><circle cx="100" cy="100" r={r} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="14" />
              <motion.circle cx="100" cy="100" r={r} fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" strokeDasharray={C} initial={calm ? false : { strokeDashoffset: C }} animate={{ strokeDashoffset: On(seen, calm) ? C * (1 - v / 100) : C }} transition={{ duration: 2, delay: i * 0.35, ease: EASE }} /></g>); })}
        </svg>
      </div>
      <div className="relative mx-6 mt-8 space-y-3">{rings.map(([, c, n], i) => <motion.div key={n} {...pop(seen, calm, 0.8 + i * 0.2)} className="flex items-center gap-3 text-[14px]"><i className="w-3 h-3 rounded-full" style={{ background: c }} />{n}</motion.div>)}</div>
    </Ctr>
  );
}

function ReportScreen({ seen, calm }) {
  const k = [["Completion", 78], ["Skills gain", 64], ["Placement", 52]];
  return (
    <Ctr>
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 70% at 50% 15%, #243a63 0%, #0c1426 55%, #04060b 100%)" }} />
      <div className="relative px-6 pt-12 flex justify-between text-[11px] text-white/70"><span>Cohort report</span><span>Q4</span></div>
      <div className="relative px-6 mt-2 text-[24px] font-semibold tracking-tight">Funder summary</div>
      <div className="relative mx-6 mt-6 space-y-5">{k.map(([n, v], i) => <div key={n}><div className="flex justify-between text-[12px] mb-1.5"><span>{n}</span><span className="text-white/70">{On(seen, calm) ? <CountUp value={v + "%"} /> : "0%"}</span></div><Bar seen={seen} calm={calm} pct={v} delay={0.3 + i * 0.3} from="#9a8cff" to="#7fe0f2" h="h-2.5" /></div>)}</div>
      <motion.div {...pop(seen, calm, 1.6)} className="relative mx-6 mt-8 rounded-2xl bg-white/10 px-4 py-3 text-[12px] flex items-center gap-3"><span className="grid place-items-center w-6 h-6 rounded-full bg-[#7fe0a8] text-black text-[12px]">✓</span>Published and shared</motion.div>
    </Ctr>
  );
}

function ThemeScreen({ seen, calm }) {
  const cols = ["#1F5B6B", "#1A2B4A", "#7a4d1f", "#1F5B6B"];
  return (
    <Ctr>
      <div className="absolute inset-0 bg-[#0d0f12]" />
      <div className="relative px-6 pt-12 text-[11px] text-white/70">Moodle theme</div>
      <motion.div className="relative mx-4 mt-3 rounded-2xl h-28 p-4 flex items-end" animate={calm ? undefined : { backgroundColor: cols }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} style={{ backgroundColor: cols[0] }}>
        <div><div className="text-[10px] text-white/70">Course</div><div className="text-[17px] font-semibold leading-tight">Introduction to Learning Design</div></div>
      </motion.div>
      <div className="relative mx-4 mt-3 grid grid-cols-2 gap-2">{[0, 1, 2, 3].map((i) => <motion.div key={i} {...pop(seen, calm, 0.3 + i * 0.15)} className="rounded-xl bg-white/[.08] p-3 h-20"><div className="h-2 w-2/3 rounded bg-white/50" /><div className="mt-2 h-1.5 w-full rounded bg-white/20" /><div className="mt-1.5 h-1.5 w-3/4 rounded bg-white/20" /></motion.div>)}</div>
      <div className="relative mx-6 mt-6 text-[10px] tracking-[.14em] text-white/55">BRAND COLOUR</div>
      <div className="relative mx-6 mt-2 flex gap-3">{["#1F5B6B", "#1A2B4A", "#7a4d1f", "#5AB3C6", "#D4A574"].map((c, i) => <motion.i key={c} {...pop(seen, calm, 1 + i * 0.12)} className="w-8 h-8 rounded-full ring-2 ring-white/20" style={{ background: c }} />)}</div>
    </Ctr>
  );
}

export const SCREENS = { cohort: CohortScreen, learner: LearnerScreen, seats: SeatsScreen, project: ProjectScreen, author: AuthorScreen, evidence: EvidenceScreen, values: ValuesScreen, report: ReportScreen, theme: ThemeScreen };

// items: [{ screen, caption }]. contained = a rounded black card inside a page; otherwise a full-width black section.
export default function Showcase({ title = "Results you can see.", lead = "Funders see what changed. Learners see how far they have come.", items = [{ screen: "cohort", caption: "For funders: cohort results, live." }, { screen: "learner", caption: "For learners: a clear next step." }], contained = false, className = "" }) {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const seen = useInView(ref, { once: true, margin: "0px 0px -25% 0px" });
  const Wrap = contained ? "div" : "section";
  const one = items.length === 1;
  return (
    <Wrap ref={ref} className={`grain relative bg-black text-[#f5f5f7] overflow-hidden ${contained ? "rounded-[36px] py-16 md:py-24 my-16" : "py-24 md:py-36"} ${className}`}>
      <div className="absolute left-1/2 -translate-x-1/2 top-24 w-[900px] max-w-full h-[500px] pointer-events-none" style={{ background: "radial-gradient(closest-side, rgba(90,179,198,.16), transparent)" }} />
      <div className="relative max-w-6xl mx-auto px-6 text-center">
        <motion.h2 initial={calm ? false : { opacity: 0, y: 30 }} animate={{ opacity: seen || calm ? 1 : 0, y: seen || calm ? 0 : 30 }} transition={{ duration: 1.1, ease: EASE }} className="text-4xl md:text-7xl font-bold tracking-[-0.04em] leading-[1.04]">{title}</motion.h2>
        <motion.p initial={calm ? false : { opacity: 0 }} animate={{ opacity: seen || calm ? 1 : 0 }} transition={{ duration: 1.1, delay: 0.2, ease: EASE }} className="mt-5 text-xl md:text-2xl text-[#b9b9be] max-w-2xl mx-auto leading-snug">{lead}</motion.p>
        <div className={`mt-14 md:mt-20 grid gap-14 md:gap-6 items-start ${one ? "" : "md:grid-cols-2"}`}>
          {items.map(({ screen, caption }, i) => { const S = SCREENS[screen]; return (
            <Parallax key={screen + i} speed={i % 2 ? -0.08 : 0.08}><Bezel><S seen={seen} calm={calm} /></Bezel><p className="mt-6 text-[15px] text-[#b9b9be]">{caption}</p></Parallax>
          ); })}
        </div>
      </div>
    </Wrap>
  );
}
