import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useReducedMotion, useInView, animate } from "framer-motion";

// Apple's motion language: long, soft ease-outs, scroll-linked scale and fade, words that light up as you read,
// numbers that count up. Everything collapses to a static page when the visitor prefers reduced motion.
export const EASE = [0.28, 0.11, 0.32, 1];

// A block that is pushed back (smaller, slightly lower) until its centre nears the middle of the screen, then settles to full size.
export function ScrollScale({ children, from = 0.88, className = "", style, lift = 40 }) {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.95", "center 0.55"] });
  const scale = useTransform(scrollYProgress, [0, 1], [from, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [lift, 0]);
  return <motion.div ref={ref} className={className} style={calm ? style : { ...style, scale, y, transformOrigin: "50% 60%", willChange: "transform" }}>{children}</motion.div>;
}

// Leaves the screen the way Apple's hero text does: eases up, shrinks a touch and fades as the next section arrives.
export function ScrollFade({ children, className = "", distance = 70 }) {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.15", "end 0.05"] });
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.965]);
  return <motion.div ref={ref} className={className} style={calm ? undefined : { opacity, y, scale, willChange: "transform, opacity" }}>{children}</motion.div>;
}

// Drifts slower or faster than the page. speed 0.1 = gentle, negative moves the other way.
export function Parallax({ children, speed = 0.12, className = "", style }) {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${speed * -100}px`, `${speed * 100}px`]);
  return <motion.div ref={ref} className={className} style={calm ? style : { ...style, y, willChange: "transform" }}>{children}</motion.div>;
}

function Word({ w, progress, a, b }) {
  const opacity = useTransform(progress, [a, b], [0.18, 1]);
  return <motion.span style={{ opacity }} className="inline-block mr-[0.26em]">{w}</motion.span>;
}

// A statement whose words light up one by one as you scroll through it.
export function ScrubText({ text, className = "", as: Tag = "p" }) {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");
  if (calm) return <Tag className={className}>{text}</Tag>;
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      <span aria-hidden="true">
        {words.map((w, i) => <Word key={i} w={w} progress={scrollYProgress} a={i / words.length} b={Math.min(1, (i + 1.6) / words.length)} />)}
      </span>
    </Tag>
  );
}

// "600,000+" counts up from zero the first time it is seen.
export function CountUp({ value, className = "" }) {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const seen = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const m = String(value).match(/^([^\d]*)([\d,]+)(.*)$/);
  const target = m ? Number(m[2].replace(/,/g, "")) : 0;
  const [n, setN] = useState(calm ? target : 0);
  useEffect(() => {
    if (!seen || calm || !m) return;
    const c = animate(0, target, { duration: 1.8, ease: EASE, onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [seen]);
  if (!m) return <span className={className}>{value}</span>;
  return <span ref={ref} className={className}>{m[1]}{n.toLocaleString("en-US")}{m[3]}</span>;
}

// Adds a hairline under the nav only once the page has moved, as apple.com does.
export function useScrolled(px = 8) {
  const [s, setS] = useState(false);
  useEffect(() => {
    const f = () => setS(window.scrollY > px);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, [px]);
  return s;
}
