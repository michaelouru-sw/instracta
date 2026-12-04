import Reveal from "@/components/site/Reveal";
import { CountUp } from "@/components/site/motion";
import { REVIEWS } from "@/lib/reviews";

const Stars = ({ n, size = 18 }) => (
  <span className="inline-flex gap-0.5" aria-label={`${n} out of 5`}>
    {[1, 2, 3, 4, 5].map((i) => <svg key={i} width={size} height={size} viewBox="0 0 20 20"><defs><linearGradient id={`h${i}${n}`}><stop offset={`${Math.max(0, Math.min(1, n - (i - 1))) * 100}%`} stopColor="#D4A574" /><stop offset={`${Math.max(0, Math.min(1, n - (i - 1))) * 100}%`} stopColor="#dcdce0" /></linearGradient></defs><path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9 4.8 17.7l1-5.9L1.5 7.7l5.9-.8z" fill={`url(#h${i}${n})`} /></svg>)}
  </span>
);

// Rating summary, animated distribution bars and review cards. Renders nothing until lib/reviews.js has data.
export default function Reviews() {
  if (!REVIEWS) return null;
  const { average, count, distribution, items = [], course } = REVIEWS;
  return (
    <section className="max-w-5xl mx-auto px-6 py-20 md:py-28">
      <Reveal className="text-center">
        <h2 className="text-4xl md:text-6xl font-bold tracking-[-0.035em]">Learners rate what we build.</h2>
        {course && <p className="mt-3 text-lg text-[#515154]">Course: {course}, designed and built by Instracta.</p>}
      </Reveal>
      <Reveal className="mt-12 grid md:grid-cols-[260px_1fr] gap-10 items-center rounded-[32px] bg-white soft-shadow ring-1 ring-black/[.05] p-8 md:p-10">
        <div className="text-center">
          <div className="text-7xl font-bold tracking-tight text-[#1d1d1f]"><CountUp value={String(average)} /></div>
          <div className="mt-2 flex justify-center"><Stars n={average} size={22} /></div>
          <div className="mt-2 text-[15px] font-medium text-[#1A2B4A]">{count} reviews</div>
        </div>
        <div className="space-y-3">
          {distribution.map((p, i) => (
            <div key={i} className="flex items-center gap-4 text-sm font-medium text-[#515154]">
              <span className="w-14 shrink-0 text-right">{5 - i} stars</span>
              <span className="relative flex-1 h-2.5 rounded-full bg-[#ececf0] overflow-hidden"><span className="mini-grow absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#1A2B4A] to-[#5AB3C6]" style={{ "--w": p + "%", "--i": i }} /></span>
              <span className="w-10 tabular-nums">{p}%</span>
            </div>
          ))}
        </div>
      </Reveal>
      <div className="mt-6 grid md:grid-cols-2 gap-4">
        {items.map((r, i) => (
          <Reveal key={i} className="rounded-[28px] bg-[#F5F5F7] p-7">
            {r.stars ? <Stars n={r.stars} /> : null}
            <h3 className="text-xl font-semibold tracking-tight">{r.title}</h3>
            <p className="mt-2 text-[17px] leading-snug text-[#515154]">{r.text}</p>
            <p className="mt-4 text-sm font-semibold text-[#1A2B4A]">{r.name}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
