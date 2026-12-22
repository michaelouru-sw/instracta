import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Page, PageHead, Three, Tile } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import ContactForm, { TOPICS } from "@/components/site/ContactForm";

// Recruits the expert network that writes and leads Instracta's bids (2027 plan: 40 vetted experts by 31 March).
const LOOK_FOR = [
  ["Learning and EdTech", "Instructional design, digital learning, LMS and platform work, learning analytics."],
  ["Research and evaluation", "Needs assessments, baseline and endline studies, impact evaluation and reporting to donors."],
  ["Sector specialists", "Senior people in the sectors our clients fund, such as health, agriculture, trade and governance."],
];
const TERMS = [
  "You are paid your quoted rate for delivery work.",
  "Time you spend writing a bid is paid if we win, on terms set out in a teaming agreement for that bid.",
  "We use your CV only with your written consent, for one named tender at a time.",
  "We put you forward with one firm per tender, so your CV never appears in two bids for the same work.",
  "Bid content stays confidential, and neither side goes to the client around the other.",
];

export default function Experts() {
  return (
    <Page>
      <PageHead art="community" tag="Expert network" title="Work on donor programmes with Instracta." lead="We bid for donor-funded learning and research work across Africa. Senior experts write the parts they lead and deliver the work when we win." />

      <Reveal as="h2" className="mt-24 text-4xl md:text-5xl font-bold tracking-[-0.035em] text-center">Who we look for.</Reveal>
      <div className="mt-12 grid md:grid-cols-3 gap-4">
        {LOOK_FOR.map(([h, p], i) => (
          <Tile key={h} tone={["navy", "teal", "tan"][i]} className="min-h-[240px]">
            <h3 className="text-2xl md:text-3xl font-bold tracking-[-0.03em]">{h}</h3>
            <p className={`mt-3 text-lg leading-snug ${i === 0 ? "text-white/80" : "text-[#515154]"}`}>{p}</p>
          </Tile>
        ))}
      </div>
      <p className="mt-6 text-center text-[#515154] text-lg">We look for donor-funded project experience and a CV you can stand behind.</p>

      <Reveal as="h2" className="mt-24 text-4xl md:text-5xl font-bold tracking-[-0.035em] text-center">How a bid works.</Reveal>
      <Three items={[
        ["We find the tender", "We decide with you whether to bid, and agree your role before any writing starts."],
        ["You write your part", "You write the technical sections you lead. We handle compliance, budget and submission."],
        ["Others review it", "Two other experts read each bid before it goes in. If we win, you deliver your part."],
      ]} />

      <Reveal className="mt-16 rounded-[36px] bg-[#f5f5f7] p-8 md:p-12">
        <h2 className="text-3xl md:text-4xl font-bold tracking-[-0.035em]">Our terms with you.</h2>
        <ul className="mt-6 space-y-3 text-lg text-[#1d1d1f] max-w-3xl">
          {TERMS.map((t) => <li key={t} className="flex gap-3"><span className="mt-1.5 w-5 h-5 rounded-full bg-[#1A2B4A] text-white text-[11px] flex items-center justify-center shrink-0">✓</span>{t}</li>)}
        </ul>
        <p className="mt-6 text-[15px] text-[#515154]">How we handle your details is set out in our <Link to="/privacy" className="underline">privacy policy</Link>.</p>
      </Reveal>

      <div id="apply" className="mt-24 grid lg:grid-cols-[1fr_1.3fr] gap-8 items-start scroll-mt-20">
        <Reveal>
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.035em]">Join the network.</h2>
          <p className="mt-4 text-lg text-[#515154] leading-snug">Tell us your sectors, experience and day rate. Please do not send your full CV yet: we ask for it, with your consent, when a tender fits you.</p>
          <Link to="/research" className="mt-6 inline-flex items-center text-[17px] font-medium text-[#1A2B4A] hover:underline">See our research papers <ArrowRight className="ml-1.5 w-5 h-5" /></Link>
        </Reveal>
        <Reveal><ContactForm defaultTopic={TOPICS[5]} /></Reveal>
      </div>
    </Page>
  );
}
