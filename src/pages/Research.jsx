import Showcase from "@/components/site/Showcase";
import { Link } from "react-router-dom";
import { ArrowRight, Download } from "lucide-react";
import { Page, PageHead, Chip } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import { papers } from "@/content/papers";

const TONES = [
  "from-[#23385C] to-[#1A2B4A] text-white",
  "from-[#E8F5F8] to-[#BFE3EB] text-[#1d1d1f]",
  "from-[#FBF1E5] to-[#EFD2B1] text-[#1d1d1f]",
];

export default function Research() {
  return (
    <Page>
      <PageHead
        art="steps"
        tag="Research"
        title="The evidence behind what we stand for."
        lead="Three working papers, one for each pillar: Access, Evidence and Local. Each reviews published research, states its limits, and sets out what it means for how we work."
      />
      <div className="mt-16 space-y-4">
        {papers.map((p, i) => {
          const dark = i % 3 === 0;
          return (
            <Reveal key={p.slug} className="grid md:grid-cols-[360px_1fr] overflow-hidden rounded-[36px] bg-[#f5f5f7]">
              {/* Cover */}
              <Link to={`/research/${p.slug}`} className={`relative min-h-[260px] md:min-h-[360px] bg-gradient-to-br ${TONES[i % 3]} p-8 flex flex-col justify-between overflow-hidden group`}>
                <div className="absolute -right-10 -bottom-16 text-[260px] font-bold leading-none tracking-tighter opacity-[.12] select-none">{p.number}</div>
                <div className={`text-[13px] font-semibold tracking-wide uppercase ${dark ? "text-[#D4A574]" : "text-[#7a4d1f]"}`}>Instracta · Working paper {p.number}</div>
                <div className="relative text-5xl font-bold tracking-[-0.04em]">{p.pillar}</div>
              </Link>
              <div className="p-8 md:p-12 flex flex-col">
                <Chip>Working paper</Chip>
                <h2 className="mt-4 text-3xl md:text-4xl font-bold tracking-[-0.03em] leading-[1.1] text-[#1d1d1f]">
                  <Link to={`/research/${p.slug}`} className="hover:underline">{p.title}</Link>
                </h2>
                <p className="mt-2 text-xl text-[#515154] tracking-tight">{p.subtitle}</p>
                <p className="mt-3 text-sm text-[#515154]">{p.date}{p.doi ? ` · doi:${p.doi}` : ""}</p>
                <p className="mt-4 text-[#515154] leading-relaxed line-clamp-4">{p.abstract}</p>
                <div className="mt-auto pt-6 flex flex-wrap gap-3">
                  <Link to={`/research/${p.slug}`} className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium bg-[#1A2B4A] text-white hover:bg-[#23385C]">Read paper <ArrowRight className="ml-1.5 w-4 h-4" /></Link>
                  <a href={`/research/instracta-paper-${p.number}-${p.slug}.pdf`} className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium text-[#1A2B4A] ring-1 ring-inset ring-[#1A2B4A]/30 hover:ring-[#1A2B4A]"><Download className="mr-1.5 w-4 h-4" />PDF</a>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
      <Showcase contained title="Evidence, not claims." lead="We measure skills before and after, and publish what we find." items={[{ screen: "evidence", caption: "How we report skills gain (example)." }]} />
      <p className="mt-12 text-sm text-[#515154] max-w-2xl leading-relaxed">
        These are working papers. They are narrative reviews of published sources, not original studies. We are an interested party, which each paper states. If you find an error or know of evidence we have missed, please tell us through the <Link to="/contact" className="underline">Contact</Link> page.
      </p>
    </Page>
  );
}
