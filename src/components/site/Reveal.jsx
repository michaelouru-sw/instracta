import { useEffect, useRef } from "react";

// Apple-style entrance: content rises into place on a long, soft ease. Elements that arrive together
// (a row of tiles, a grid of cards) are staggered automatically. variant: "up" (default), "fade", "scale".
export default function Reveal({ as: Tag = "div", className = "", variant = "up", delay = 0, children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) { el.classList.add("in"); return; }
    const io = new IntersectionObserver((es) => {
      let k = 0;
      es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.left - b.boundingClientRect.left).forEach((e) => {
        e.target.style.setProperty("--d", `${delay + Math.min(k++, 5) * 90}ms`);
        e.target.classList.add("in"); io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal reveal-${variant} ${className}`} {...rest}>{children}</Tag>;
}
