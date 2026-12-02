import { Link } from "react-router-dom";
import { Palette, Server, Users, LineChart, FlaskConical, ArrowRight } from "lucide-react";
import { Page, PageHead, Btn, Three, Tile } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import { Art } from "@/components/site/Artefacts";
import { CLIENTS } from "@/lib/site";

const SERVICES = [
  [Palette, "Course design and development", "SCORM and xAPI courses, video and interactive modules, built around a clear learning aim.", "md:col-span-4", "navy", "/work/oxfam-novib"],
  [Server, "Moodle and LMS", "Selection, set-up, theming, migration and staff training.", "md:col-span-2", "teal", "/work/kca-university"],
  [Users, "Training of trainers", "Facilitation, online teaching and using AI well.", "md:col-span-2", "tan", null],
  [LineChart, "Learning analytics and retention", "Spot students at risk early and act, using your own LMS data.", "md:col-span-2", "white", "/work/moodle-ml-backend"],
  [FlaskConical, "Research and evaluation", "Needs assessment, baseline and endline studies, and reporting that funders can check.", "md:col-span-2", "black", null],
];

export default function Services() {
  return (
    <Page>
      <PageHead art="steps" tag="Services" title="Need a team instead of a tool?" lead="We design, build and evaluate learning for institutions and NGOs." />

      <div className="mt-16 grid md:grid-cols-6 gap-4">
        {SERVICES.map(([Icon, h, p, span, tone, to]) => {
          const dark = tone === "navy" || tone === "black";
          return (
            <Tile key={h} tone={tone} className={`${span} min-h-[320px] flex flex-col`}>
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/10" : "bg-white/70"}`}><Icon className={`w-7 h-7 ${dark ? "text-[#D4A574]" : "text-[#1A2B4A]"}`} strokeWidth={1.6} /></div>
              <h2 className="mt-6 text-3xl font-bold tracking-[-0.03em] leading-[1.08]">{h}</h2>
              <p className={`mt-3 text-lg leading-snug ${dark ? "text-white/70" : "text-[#515154]"}`}>{p}</p>
              {to && <Link to={to} className={`mt-auto pt-6 inline-flex items-center text-[16px] font-medium ${dark ? "text-[#7fcadb]" : "text-[#1A2B4A]"}`}>See an example <ArrowRight className="ml-1.5 w-4 h-4" /></Link>}
            </Tile>
          );
        })}
      </div>

      <Reveal as="h2" className="mt-24 text-4xl md:text-5xl font-bold tracking-[-0.035em] text-center">How we work.</Reveal>
      <Three items={[
        ["Brief", "We listen, then agree the aim and how success will be measured."],
        ["Proposal", "A clear scope, timeline and price."],
        ["Delivery", "Regular reviews, then a handover your team can run."],
      ]} />

      <Reveal className="mt-20 rounded-[36px] bg-black text-white px-8 py-14 md:py-20 text-center relative overflow-hidden">
        <div className="glow-teal absolute -right-20 -top-32 w-[460px] h-[460px] pointer-events-none" />
        <Art kind="cap" dark className="hidden md:block absolute -left-8 -bottom-10 w-[300px] opacity-95 [&_svg]:w-full [&_svg]:h-auto" />
        <div className="relative">
          <p className="text-[#a1a1a6] text-lg">Past clients include {CLIENTS}.</p>
          <h2 className="mt-3 text-4xl md:text-6xl font-bold tracking-[-0.04em]">Let's design yours.</h2>
          <div className="mt-8 flex gap-3 justify-center flex-wrap"><Btn to="/contact?topic=services" light>Request a proposal</Btn><Link to="/work" className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium text-white ring-1 ring-inset ring-white/40 hover:ring-white">See sample work</Link></div>
        </div>
      </Reveal>
    </Page>
  );
}
