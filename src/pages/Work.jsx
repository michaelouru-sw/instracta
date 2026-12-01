import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Page, PageHead, Chip, Btn } from "@/components/site/parts";
import { WORK } from "@/content/work";

export default function Work() {
  const featured = WORK.find((w) => w.featured);
  const rest = WORK.filter((w) => !w.featured);
  return (
    <Page>
      <PageHead tag="Sample work" title="Work we have delivered." lead="Ten engagements across NGOs, government, UN agencies and universities." />

      {/* Featured */}
      <Link to={`/work/${featured.slug}`} className="group mt-12 grid md:grid-cols-[1.1fr_1fr] gap-8 items-center rounded-3xl border border-gray-200 p-6 md:p-8 hover:border-[#5AB3C6] transition">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-[#5AB3C6] font-semibold">{featured.year} · {featured.sector}</span>
          <h2 className="mt-3 text-2xl md:text-3xl font-bold tracking-tight text-[#1A2B4A]">{featured.title}</h2>
          <p className="mt-1 text-sm text-gray-500">{featured.client}</p>
          <p className="mt-4 text-gray-600 leading-relaxed">{featured.summary}</p>
          <p className="mt-4 text-sm font-semibold text-[#1A2B4A]">{featured.metric}</p>
          <span className="mt-5 inline-flex items-center text-sm font-medium text-[#1A2B4A]">Read the case study <ArrowRight className="ml-1.5 w-4 h-4 group-hover:translate-x-1 transition-transform" /></span>
        </div>
        <img src={featured.image.src} alt={featured.image.alt} loading="lazy" className="w-full aspect-[16/10] object-cover rounded-2xl border border-gray-100" />
      </Link>

      {/* The rest */}
      <div className="mt-6 grid md:grid-cols-2 gap-6">
        {rest.map((w) => (
          <Link key={w.slug} to={`/work/${w.slug}`} className="group flex flex-col rounded-2xl border border-gray-200 p-7 hover:border-[#5AB3C6] hover:shadow-sm transition">
            <span className="text-xs uppercase tracking-[0.2em] text-[#5AB3C6] font-semibold">{w.year} · {w.sector}</span>
            <h2 className="mt-3 text-xl font-semibold text-[#1A2B4A]">{w.title}</h2>
            <p className="mt-1 text-sm text-gray-500">{w.client}</p>
            <p className="mt-3 text-gray-600 text-sm leading-relaxed">{w.summary}</p>
            <p className="mt-4 text-sm font-semibold text-[#1A2B4A]">{w.metric}</p>
            <div className="mt-4 flex flex-wrap gap-2">{w.tags.map((t) => <Chip key={t}>{t}</Chip>)}</div>
            <span className="mt-auto pt-5 inline-flex items-center text-sm font-medium text-[#1A2B4A]">Read the case study <ArrowRight className="ml-1.5 w-4 h-4 group-hover:translate-x-1 transition-transform" /></span>
          </Link>
        ))}
      </div>

      <div className="mt-14 rounded-2xl bg-[#F7F8FA] p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <p className="text-gray-600">Need something like this?</p>
        <Btn to="/contact?topic=services">Request a proposal</Btn>
      </div>
    </Page>
  );
}
