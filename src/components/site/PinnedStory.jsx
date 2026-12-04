import { useRef, useState } from "react";
import { motion, useScroll, useMotionValueEvent, useReducedMotion } from "framer-motion";
import { Bezel, SCREENS } from "@/components/site/Showcase";
import { EASE } from "@/components/site/motion";

// Apple-style scroll story: the section stays pinned while the visitor scrolls, and the text and the phone screen change step by step.
// steps: [{ label, title, text, screen }]. Reduced-motion visitors get the steps as a plain list.
export default function PinnedStory({ steps, heading, className = "" }) {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(v * steps.length * 0.999)))));

  if (calm) {
    return (
      <div className={`rounded-[36px] bg-black text-[#f5f5f7] py-16 px-6 my-16 ${className}`}>
        {heading && <h2 className="text-center text-4xl md:text-6xl font-bold tracking-[-0.04em] mb-14">{heading}</h2>}
        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-12">
          {steps.map((s, i) => { const S = SCREENS[s.screen]; return <div key={i}><p className="text-[#D4A574] font-semibold">{s.label}</p><h3 className="text-2xl font-bold mt-1">{s.title}</h3><p className="mt-2 text-[#b9b9be]">{s.text}</p><Bezel className="mt-8"><S seen calm /></Bezel></div>; })}
        </div>
      </div>
    );
  }
  return (
    <div ref={ref} className={`relative rounded-[36px] bg-black text-[#f5f5f7] my-16 ${className}`} style={{ height: `${steps.length * 90 + 40}vh` }}>
      <div className="sticky top-0 h-[100dvh] flex flex-col justify-center overflow-hidden rounded-[36px] px-6">
        <div className="absolute left-1/2 top-1/3 -translate-x-1/2 w-[900px] max-w-full h-[500px] pointer-events-none" style={{ background: "radial-gradient(closest-side, rgba(90,179,198,.16), transparent)" }} />
        {heading && <h2 className="relative text-center text-3xl md:text-5xl font-bold tracking-[-0.04em] mb-6 md:mb-10 pt-16 md:pt-10">{heading}</h2>}
        <div className="relative max-w-5xl mx-auto w-full grid md:grid-cols-2 gap-6 md:gap-14 items-center">
          <div className="relative h-[170px] md:h-[300px] order-1 text-center md:text-left">
            {steps.map((s, i) => (
              <motion.div key={i} className="absolute inset-0 flex flex-col justify-center" initial={false} animate={{ opacity: active === i ? 1 : 0, y: active === i ? 0 : active > i ? -30 : 30 }} transition={{ duration: 0.8, ease: EASE }} style={{ pointerEvents: active === i ? "auto" : "none" }}>
                <p className="text-[#D4A574] font-semibold text-base md:text-lg">{s.label}</p>
                <h3 className="mt-2 text-3xl md:text-6xl font-bold tracking-[-0.04em] leading-[1.04]">{s.title}</h3>
                <p className="mt-3 md:mt-5 text-base md:text-xl text-[#b9b9be] leading-snug max-w-md mx-auto md:mx-0">{s.text}</p>
              </motion.div>
            ))}
            <div className="absolute -bottom-6 md:bottom-[-40px] left-1/2 md:left-0 -translate-x-1/2 md:translate-x-0 flex gap-2">{steps.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-700 ${i === active ? "w-8 bg-[#D4A574]" : "w-1.5 bg-white/25"}`} />)}</div>
          </div>
          <div className="order-2 flex justify-center">
            <div className="origin-top scale-[.62] sm:scale-75 md:scale-100 -mb-[150px] sm:-mb-[100px] md:mb-0">
              <Bezel>
                {steps.map((s, i) => { const S = SCREENS[s.screen]; return (
                  <motion.div key={i} className="absolute inset-0" initial={false} animate={{ opacity: active === i ? 1 : 0, scale: active === i ? 1 : 1.04 }} transition={{ duration: 0.8, ease: EASE }}>
                    <S seen={active >= i} calm={false} />
                  </motion.div>
                ); })}
              </Bezel>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
