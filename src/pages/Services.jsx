import Showcase from "@/components/site/Showcase";
import { Link } from "react-router-dom";
import { Palette, Server, Users, LineChart, FlaskConical, ArrowRight } from "lucide-react";
import { Page, PageHead, Btn, Three, Tile } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import { CLIENTS } from "@/lib/site";
import { MiniChecklist, MiniChips, MiniSpark, MiniSteps } from "@/components/site/Mini";

const VIS = {
  "Course design and development": <MiniSteps steps={["Brief", "Design", "Build", "Handover"]} active={2} />,
  "Moodle and LMS": <MiniChecklist items={["Set up and themed", "Content migrated", "Staff trained"]} done={2} />,
  "Training of trainers": <MiniChips items={["Facilitation", "Online teaching", "Using AI well"]} />,
  "Learning analytics and retention": <MiniSpark label="Engagement" />,
  "Research and evaluation": <MiniChecklist dark items={["Needs assessment", "Baseline study", "Endline study"]} done={2} />,
};

const SERVICES = [
  [Palette, "Course design and development", "SCORM and xAPI courses, video and interactive modules, built around a clear learning aim. We build them in our own authoring tool, Instracta Author, so your team can keep editing after handover.", "md:col-span-4", "navy", "/work/oxfam-novib", ["Try Instracta Author", "/author"]],
  [Server, "Moodle and LMS", "Selection, set-up, theming, migration and staff training, with our Instracta theme and plugins.", "md:col-span-2", "teal", "/work/kca-university", ["Get the free theme", "/theme"]],
  [Users, "Training of trainers", "Facilitation, online teaching and using AI well.", "md:col-span-2", "tan", null, null],
  [LineChart, "Learning analytics and retention", "Spot students at risk early and act, using your own LMS data and our Instracta plugins.", "md:col-span-2", "white", "/work/moodle-ml-backend", ["See our products", "/products"]],
  [FlaskConical, "Research and evaluation", "Needs assessment, baseline and endline studies, and reporting that funders can check.", "md:col-span-2", "black", null, null],
];

export default function Services() {
  return (
    <Page>
      <PageHead art="community" tag="Services" title="A team and our own tools." lead="We design, build and evaluate learning for institutions and NGOs, using tools we make ourselves." />

      <div className="mt-16 grid md:grid-cols-6 gap-4">
        {SERVICES.map(([Icon, h, p, span, tone, to, tool]) => {
          const dark = tone === "navy" || tone === "black";
          return (
            <Tile key={h} tone={tone} className={`${span} min-h-[320px] flex flex-col`}>
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${dark ? "bg-white/10" : "bg-white/70"}`}><Icon className={`w-7 h-7 ${dark ? "text-[#D4A574]" : "text-[#1A2B4A]"}`} strokeWidth={1.6} /></div>
              <h2 className="mt-6 text-3xl font-bold tracking-[-0.03em] leading-[1.08]">{h}</h2>
              <p className={`mt-3 text-lg leading-snug ${dark ? "text-white/80" : "text-[#515154]"}`}>{p}</p>
              {VIS[h] && <div className="mt-auto [&>div]:pt-5">{VIS[h]}</div>}
              {(to || tool) && (
                <div className={`${VIS[h] ? "pt-6" : "mt-auto pt-6"} flex flex-wrap gap-x-6 gap-y-2`}>
                  {to && <Link to={to} className={`inline-flex items-center text-[16px] font-medium ${dark ? "text-[#7fcadb]" : "text-[#1A2B4A]"}`}>See an example <ArrowRight className="ml-1.5 w-4 h-4" /></Link>}
                  {tool && <Link to={tool[1]} className={`inline-flex items-center text-[16px] font-medium ${dark ? "text-[#7fcadb]" : "text-[#1A2B4A]"}`}>{tool[0]} <ArrowRight className="ml-1.5 w-4 h-4" /></Link>}
                </div>
              )}
            </Tile>
          );
        })}
      </div>

      <Reveal className="mt-4 rounded-[36px] bg-[#f5f5f7] p-8 md:p-12">
        <h2 className="text-3xl md:text-4xl font-bold tracking-[-0.035em]">Our tools come with the work.</h2>
        <p className="mt-3 text-lg leading-snug text-[#515154] max-w-2xl">Every project can use what we have built: Instracta Author to build courses, Instracta Theme to style your Moodle, and plugins to audit course quality and track results. You are never locked in, and your team can keep using them.</p>
        <div className="mt-6 flex flex-wrap gap-3"><Btn to="/author">Instracta Author</Btn><Btn to="/theme" ghost>Instracta Theme</Btn><Btn to="/products" ghost>All products</Btn></div>
      </Reveal>

      <Reveal as="h2" className="mt-24 text-4xl md:text-5xl font-bold tracking-[-0.035em] text-center">How we work.</Reveal>
      <Three items={[
        ["Brief", "We listen, then agree the aim and how success will be measured."],
        ["Proposal", "A clear scope, timeline and price."],
        ["Delivery", "Regular reviews, then a handover your team can run."],
      ]} />

      <Showcase contained title="Delivery you can follow." lead="Clear phases, owners and checkpoints on every project." items={[{ screen: "project", caption: "A rollout, week by week." }, { screen: "learner", caption: "What your learners see." }]} />
      <Reveal className="mt-20 rounded-[36px] bg-black text-white px-8 py-14 md:py-20 text-center relative overflow-hidden">
        <div className="glow-teal absolute -right-20 -top-32 w-[460px] h-[460px] pointer-events-none" />
        <div className="relative">
          <p className="text-[#b9b9be] text-lg">Our team has worked with {CLIENTS}.</p>
          <h2 className="mt-3 text-4xl md:text-6xl font-bold tracking-[-0.04em]">Let's design yours.</h2>
          <div className="mt-8 flex gap-3 justify-center flex-wrap"><Btn to="/f/discovery-call" light>Book a free call</Btn><Btn to="/contact?topic=services" ghost>Request a proposal</Btn><Link to="/partners" className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium text-white ring-1 ring-inset ring-white/40 hover:ring-white">Partner on a bid</Link><Link to="/work" className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium text-white ring-1 ring-inset ring-white/40 hover:ring-white">See sample work</Link></div>
        </div>
      </Reveal>
    </Page>
  );
}
