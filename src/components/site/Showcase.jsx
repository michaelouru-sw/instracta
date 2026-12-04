import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { CountUp, EASE, Parallax } from "@/components/site/motion";

// Two original, animated product screens on black: what a funder sees (cohort results) and what a learner sees (course progress).
// Everything draws itself the first time the section is seen: rings fill, the line traces, dots pop in, the glow breathes.

function Bezel({ children, className = "", tilt = 0 }) {
  return (
    <div className={`relative mx-auto w-[250px] md:w-[300px] ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
      <div className="rounded-[46px] p-[9px] bg-gradient-to-b from-[#3a3a3e] via-[#1c1c1f] to-[#2a2a2d] shadow-[0_50px_100px_-30px_rgba(0,0,0,.9),inset_0_0_0_1px_rgba(255,255,255,.12)]">
        <div className="relative aspect-[9/19] rounded-[38px] overflow-hidden bg-black ring-1 ring-black">
          <div className="absolute left-1/2 -translate-x-1/2 top-2.5 h-[22px] w-[84px] rounded-full bg-black z-20" />
          {children}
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

export default function Showcase() {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const seen = useInView(ref, { once: true, margin: "0px 0px -25% 0px" });
  return (
    <section ref={ref} className="relative bg-black text-[#f5f5f7] py-24 md:py-36 overflow-hidden">
      <div className="absolute left-1/2 -translate-x-1/2 top-24 w-[900px] h-[500px] pointer-events-none" style={{ background: "radial-gradient(closest-side, rgba(90,179,198,.16), transparent)" }} />
      <div className="relative max-w-6xl mx-auto px-6 text-center">
        <motion.h2 initial={calm ? false : { opacity: 0, y: 30 }} animate={{ opacity: seen || calm ? 1 : 0, y: seen || calm ? 0 : 30 }} transition={{ duration: 1.1, ease: EASE }} className="text-4xl md:text-7xl font-bold tracking-[-0.04em] leading-[1.04]">Results you can see.</motion.h2>
        <motion.p initial={calm ? false : { opacity: 0 }} animate={{ opacity: seen || calm ? 1 : 0 }} transition={{ duration: 1.1, delay: 0.2, ease: EASE }} className="mt-5 text-xl md:text-2xl text-[#b9b9be] max-w-2xl mx-auto leading-snug">Funders see what changed. Learners see how far they have come.</motion.p>
        <div className="mt-16 md:mt-20 grid md:grid-cols-2 gap-14 md:gap-6 items-start">
          <Parallax speed={0.08}><Bezel><CohortScreen seen={seen} calm={calm} /></Bezel><p className="mt-6 text-[15px] text-[#b9b9be]">For funders: cohort results, live.</p></Parallax>
          <Parallax speed={-0.08}><Bezel><LearnerScreen seen={seen} calm={calm} /></Bezel><p className="mt-6 text-[15px] text-[#b9b9be]">For learners: a clear next step.</p></Parallax>
        </div>
      </div>
    </section>
  );
}
