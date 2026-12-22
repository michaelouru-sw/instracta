import Showcase from "@/components/site/Showcase";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Page, PageHead, Btn, Chip } from "@/components/site/parts";
import WorkCard from "@/components/site/WorkCard";
import Reveal from "@/components/site/Reveal";
import { WORK } from "@/content/work";

export default function Work() {
  const featured = WORK.find((w) => w.featured);
  const rest = WORK.filter((w) => !w.featured);
  return (
    <Page>
      <PageHead art="book" tag="Sample work" title="Our team's work." lead="Ten pieces of work across NGOs, government, UN agencies and universities. Each one says whose work it was." />
      <Reveal className="mt-8 max-w-3xl mx-auto text-center text-[15px] text-[#515154]">Instracta was registered in Kenya in February 2026. Work from before then was delivered by our founder and associates. KCA University work was done in-house by our founder, who works there.</Reveal>

      {/* Featured */}
      <Reveal className="mt-16">
        <Link to={`/work/${featured.slug}`} className="group relative grid md:grid-cols-[1fr_1.15fr] overflow-hidden rounded-[40px] bg-black text-white transition duration-500 hover:shadow-[0_40px_90px_-30px_rgba(0,0,0,.6)]">
          <div className="glow-teal absolute -left-24 -top-24 w-[420px] h-[420px] pointer-events-none" />
          <div className="relative p-9 md:p-14 flex flex-col">
            <span className="text-[15px] font-semibold text-[#D4A574]">Featured · {featured.year} · {featured.basis}</span>
            <h2 className="mt-3 text-4xl md:text-6xl font-bold tracking-[-0.04em] leading-[1.04]">{featured.title}</h2>
            <p className="mt-3 text-lg text-[#b9b9be]">{featured.client}</p>
            <p className="mt-5 text-xl text-[#d2d2d7] leading-snug">{featured.summary}</p>
            <p className="mt-6 text-2xl font-semibold tracking-tight text-white">{featured.metric}</p>
            <span className="mt-auto pt-8 inline-flex items-center text-[17px] font-medium text-[#7fcadb]">Read the case study <ArrowRight className="ml-1.5 w-5 h-5 group-hover:translate-x-1 transition-transform" /></span>
          </div>
          <div className="relative min-h-[320px] overflow-hidden">
            <img src={featured.image.src} alt={featured.image.alt} loading="lazy" className="absolute inset-0 w-full h-full object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-transparent md:block hidden" />
          </div>
        </Link>
      </Reveal>

      {/* The rest */}
      <div className="mt-4 grid md:grid-cols-2 gap-4">
        {rest.map((w, i) => <WorkCard key={w.slug} w={w} i={i} />)}
      </div>

      <Showcase contained title="Work, in motion." lead="Courses people finish, and reports funders can read." items={[{ screen: "learner", caption: "A learner’s view." }, { screen: "report", caption: "A funder’s report." }]} />
      <Reveal className="mt-20 rounded-[36px] bg-[#f5f5f7] px-8 py-12 md:py-16 text-center">
        <h2 className="text-3xl md:text-5xl font-bold tracking-[-0.035em]">Need something like this?</h2>
        <div className="mt-7 flex gap-3 justify-center flex-wrap"><Btn to="/contact?topic=services">Request a proposal</Btn><Btn to="/services" ghost>Our services</Btn></div>
      </Reveal>
    </Page>
  );
}
