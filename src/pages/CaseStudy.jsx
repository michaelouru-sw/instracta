import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Page, Item, Chip, Btn } from "@/components/site/parts";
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
      <Link to="/work" className="inline-flex items-center text-sm font-medium text-[#1F5B6B] hover:underline"><ArrowLeft className="mr-1.5 w-4 h-4" />All sample work</Link>

      <div className="mt-6 max-w-3xl">
        <span className="text-xs uppercase tracking-[0.2em] text-[#5AB3C6] font-semibold">{w.year} · {w.sector}</span>
        <h1 className="mt-3 text-4xl md:text-5xl font-bold tracking-tight text-[#1A2B4A] leading-tight">{w.title}</h1>
        <p className="mt-3 text-lg text-gray-500">{w.client}{w.built ? ` · ${w.built}` : ""}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {w.links.map(([label, href], i) => <Btn key={href} href={href} ghost={i > 0}>{label}</Btn>)}
        </div>
      </div>

      {/* Results first: what changed */}
      <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
        {w.results.map((r) => (
          <div key={r} className="rounded-2xl bg-[#F7F8FA] p-5 text-sm font-semibold text-[#1A2B4A]">{r}</div>
        ))}
      </div>

      {w.image && (
        <figure className="mt-10 m-0">
          <img src={w.image.src} alt={w.image.alt} className="w-full max-h-[560px] object-cover object-top rounded-3xl border border-gray-100" />
          <figcaption className="mt-3 text-sm text-gray-500">{w.image.caption}</figcaption>
        </figure>
      )}
      {w.video && (
        <figure className="mt-10 m-0">
          <div className="aspect-video rounded-3xl overflow-hidden border border-gray-100">
            <iframe src={w.video} title={w.videoCaption} loading="lazy" allow="autoplay; fullscreen" allowFullScreen className="w-full h-full" />
          </div>
          <figcaption className="mt-3 text-sm text-gray-500">{w.videoCaption}</figcaption>
        </figure>
      )}

      <div className="mt-10">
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

      <div className="mt-14 rounded-2xl bg-[#F7F8FA] p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <p className="text-gray-600">Need something like this?</p>
        <div className="flex flex-wrap gap-3"><Btn to="/contact?topic=services">Request a proposal</Btn><Btn to="/work" ghost>More sample work</Btn></div>
      </div>
    </Page>
  );
}
