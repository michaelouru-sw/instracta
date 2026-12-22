import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Page, Item, Chip, Btn } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import { bySlug } from "@/content/work";

export default function CaseStudy() {
  const { slug } = useParams();
  const w = bySlug(slug);

  if (!w) {
    return (
      <Page>
        <h1 className="text-3xl font-bold text-[#1A2B4A]">We could not find that case study.</h1>
        <div className="mt-6"><Btn to="/work">See all sample work</Btn></div>
      </Page>
    );
  }

  return (
    <Page>
      <Link to="/work" className="inline-flex items-center text-[15px] font-medium text-[#1F5B6B] hover:underline"><ArrowLeft className="mr-1.5 w-4 h-4" />All sample work</Link>

      <Reveal className="mt-8 text-center max-w-4xl mx-auto">
        <span className="text-[15px] font-semibold text-[#7a4d1f]">{w.year} · {w.sector}</span>
        {w.basis && <span className="block mt-1 text-[14px] text-[#515154]">{w.basis}</span>}
        <h1 className="mt-2 text-5xl md:text-7xl font-bold tracking-[-0.045em] text-[#1d1d1f] leading-[1.04]">{w.title}</h1>
        <p className="mt-5 text-xl md:text-2xl text-[#515154] tracking-tight">{w.client}{w.built ? ` · ${w.built}` : ""}</p>
        <div className="mt-7 flex flex-wrap gap-3 justify-center">
          {w.links.map(([label, href], i) => <Btn key={href} href={href} ghost={i > 0}>{label}</Btn>)}
        </div>
      </Reveal>

      {/* Stage: screenshot on a soft gradient */}
      {w.image && (
        <Reveal as="figure" className="mt-14 m-0">
          <div className="relative overflow-hidden rounded-[40px] bg-gradient-to-br from-[#E8F5F8] via-[#f5f5f7] to-[#FBF1E5] px-6 md:px-16 pt-10 md:pt-16">
            <div className="glow-teal absolute -left-24 -top-24 w-[420px] h-[420px] pointer-events-none" />
            <div className="glow-tan absolute -right-24 bottom-0 w-[420px] h-[420px] pointer-events-none" />
            <img src={w.image.src} alt={w.image.alt} className="relative block w-full max-h-[560px] object-cover object-top rounded-t-[22px] shadow-[0_30px_80px_-20px_rgba(0,0,0,.45)] ring-1 ring-black/10" />
          </div>
          <figcaption className="mt-3 text-center text-sm text-[#515154]">{w.image.caption}</figcaption>
        </Reveal>
      )}

      {/* Results: big numbers */}
      <div className="mt-4 grid md:grid-cols-3 gap-4">
        {w.results.slice(0, 3).map((r, i) => (
          <Reveal key={r} className={`rounded-[28px] p-8 md:p-10 flex items-end min-h-[180px] ${["bg-[#1A2B4A] text-white", "bg-gradient-to-br from-[#E8F5F8] to-[#C9E8EE]", "bg-gradient-to-br from-[#FBF1E5] to-[#F1D9BD]"][i % 3]}`} style={{ transitionDelay: `${i * 90}ms` }}>
            <p className="text-2xl md:text-3xl font-bold tracking-[-0.03em] leading-tight">{r}</p>
          </Reveal>
        ))}
      </div>
      {w.results.length > 3 && (
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
          {w.results.slice(3).map((r) => <Reveal key={r} className="rounded-[24px] bg-[#f5f5f7] p-6 text-lg font-semibold tracking-tight">{r}</Reveal>)}
        </div>
      )}

      {w.video && (
        <Reveal as="figure" className="mt-4 m-0">
          <div className="aspect-video rounded-[32px] overflow-hidden shadow-[0_30px_80px_-24px_rgba(0,0,0,.4)] ring-1 ring-black/5">
            <iframe src={w.video} title={w.videoCaption} loading="lazy" allow="autoplay; fullscreen" allowFullScreen className="w-full h-full" />
          </div>
          <figcaption className="mt-3 text-center text-sm text-[#515154]">{w.videoCaption}</figcaption>
        </Reveal>
      )}

      <div className="mt-16">
        <Item title={w.problemLabel || "The problem"}><p>{w.problem}</p></Item>
        <Item title="Audience"><p>{w.audience}</p></Item>
        <Item title="Our role"><p>{w.role}</p></Item>
        <Item title={w.processLabel || "Design process and strategies"}><p>{w.process}</p></Item>
        <Item title="The solution">
          <p>{w.solution}</p>
          {w.solutionPoints && (
            <ul className="mt-4 list-disc pl-5 space-y-2">
              {w.solutionPoints.map((p) => <li key={p}>{p}</li>)}
            </ul>
          )}
          {w.solutionAfter && <p className="mt-4">{w.solutionAfter}</p>}
        </Item>
        <Item title={w.toolsLabel || "Tools and techniques"}>
          <ul className="list-disc pl-5 space-y-2">
            {w.tools.map((t) => <li key={t}>{t}</li>)}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">{w.tags.map((t) => <Chip key={t}>{t}</Chip>)}</div>
        </Item>
      </div>

      <Reveal className="mt-20 rounded-[36px] bg-[#1A2B4A] text-white px-8 py-14 text-center">
        <h2 className="text-3xl md:text-5xl font-bold tracking-[-0.035em]">Need something like this?</h2>
        <div className="mt-7 flex flex-wrap gap-3 justify-center"><Btn to="/contact?topic=services" light>Request a proposal</Btn><Link to="/work" className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium text-white ring-1 ring-inset ring-white/40 hover:ring-white">More sample work</Link></div>
      </Reveal>
    </Page>
  );
}
