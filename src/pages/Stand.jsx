import Showcase from "@/components/site/Showcase";
import { Link } from "react-router-dom";
import { Unlock, LineChart, MapPin, ArrowRight } from "lucide-react";
import { Page, PageHead, Tile } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import { Vignette } from "@/components/site/Artefacts";
import { FOUNDER } from "@/lib/site";

const PILLARS = [
  [Unlock, "Access", "Skills should not depend on who can pay. We offer free tiers where we can, and set targets to reach young women, learners with disabilities and displaced youth.", "navy", "access"],
  [LineChart, "Evidence", "We measure what changes and share it. We report actual results, including where we fall short, and plan independent evaluation of our programmes.", "teal", "evidence"],
  [MapPin, "Local", "Built in Kenya, with local partners, for African learners. Our team is based in Nairobi, and we design with the people who will use the learning.", "tan", "local"],
];

export default function Stand() {
  return (
    <Page>
      <PageHead art="steps" tag="About" title="Learning should be open, measured and local." />
      <div className="mt-16 grid md:grid-cols-3 gap-4">
        {PILLARS.map(([Icon, h, p, tone, slug]) => {
          const dark = tone === "navy";
          return (
            <Tile key={h} tone={tone} className="min-h-[460px] flex flex-col">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/10" : "bg-white/70"}`}><Icon className={`w-7 h-7 ${dark ? "text-[#D4A574]" : "text-[#1A2B4A]"}`} strokeWidth={1.6} /></div>
              <h2 className="mt-8 text-5xl font-bold tracking-[-0.04em]">{h}.</h2>
              <p className={`mt-4 text-lg leading-snug ${dark ? "text-white/85" : "text-[#515154]"}`}>{p}</p>
              <Vignette kind={slug === "access" ? "book" : slug === "evidence" ? "rings" : "community"} dark={dark} size={slug === "evidence" ? 200 : 250} className="mt-auto pt-8" />
              <Link to={`/research/${slug}`} className={`pt-8 inline-flex items-center text-[16px] font-medium ${dark ? "text-[#7fcadb]" : "text-[#1A2B4A]"}`}>Read the paper on {h} <ArrowRight className="ml-1.5 w-4 h-4" /></Link>
            </Tile>
          );
        })}
      </div>
      <Reveal as="h2" className="mt-24 text-4xl md:text-5xl font-bold tracking-[-0.035em] text-center">Who we are.</Reveal>
      <p className="mt-4 text-center text-lg md:text-xl text-[#515154] max-w-2xl mx-auto leading-snug">A small core team in Nairobi, with associates who deliver the work and vetted experts who write and lead our bids.</p>
      <div className="mt-12 grid md:grid-cols-2 gap-4">
        <Tile tone="white" className="min-h-[260px]">
          <span className="text-[15px] font-semibold text-[#7a4d1f]">{FOUNDER.role}</span>
          <h3 className="mt-2 text-3xl font-bold tracking-[-0.03em]">{FOUNDER.name}</h3>
          <p className="mt-3 text-lg leading-snug text-[#515154]">{FOUNDER.bio}</p>
        </Tile>
        <Tile tone="light" className="min-h-[260px] flex flex-col">
          <span className="text-[15px] font-semibold text-[#7a4d1f]">Associates and experts</span>
          <h3 className="mt-2 text-3xl font-bold tracking-[-0.03em]">The people on each project.</h3>
          <p className="mt-3 text-lg leading-snug text-[#515154]">Instructional designers, developers and subject experts work with us project by project. We name them here once each has agreed.</p>
          <Link to="/experts" className="mt-auto pt-6 inline-flex items-center text-[16px] font-medium text-[#1A2B4A]">Join our expert network <ArrowRight className="ml-1.5 w-4 h-4" /></Link>
        </Tile>
      </div>
      <Showcase contained title="Access. Evidence. Local ownership." lead="Three commitments, in everything we build." items={[{ screen: "values", caption: "What we stand for." }]} className="mt-4" />
      <Reveal className="mt-4"><img src="/img/facilitator.jpg" alt="A facilitator speaking with learners at a shared desk" loading="lazy" className="w-full aspect-[21/9] object-cover rounded-[36px]" style={{ objectPosition: "20% 35%" }} /></Reveal>
    </Page>
  );
}
