import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Page, PageHead, Btn, Tile } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import ContactForm, { TOPICS } from "@/components/site/ContactForm";

// For lead firms, consortium partners and procurement teams.
const BRING = [
  ["Learning design and delivery", "Courses, training of trainers and evaluation, built in our own authoring tool.", "navy"],
  ["Moodle and LMS", "Platform set-up, theming, plugins and learning analytics, from our Nairobi team.", "teal"],
  ["Key experts", "A vetted network of senior experts who write the sections they lead and deliver them.", "tan"],
];

export default function Partners() {
  return (
    <Page>
      <PageHead art="rings" tag="Partner with us" title="Bid with a learning partner." lead="We join consortia as a named partner or lead the learning and digital parts of a bid, with key experts ready." />

      <div className="mt-16 grid md:grid-cols-3 gap-4">
        {BRING.map(([h, p, tone]) => (
          <Tile key={h} tone={tone} className="min-h-[260px]">
            <h2 className="text-2xl md:text-3xl font-bold tracking-[-0.03em]">{h}</h2>
            <p className={`mt-3 text-lg leading-snug ${tone === "navy" ? "text-white/80" : "text-[#515154]"}`}>{p}</p>
          </Tile>
        ))}
      </div>

      <Reveal className="mt-4 rounded-[36px] bg-[#f5f5f7] p-8 md:p-12">
        <h2 className="text-3xl md:text-4xl font-bold tracking-[-0.035em]">What you can check first.</h2>
        <p className="mt-3 text-lg leading-snug text-[#515154] max-w-2xl">Our registration, policies and people are on one page, with any gaps marked. Our team's past work is on another, with whose work each piece was.</p>
        <div className="mt-6 flex flex-wrap gap-3"><Btn to="/funders">Documents and people</Btn><Btn to="/work" ghost>Our team's work</Btn><Btn to="/commitments" ghost>Our commitments</Btn></div>
      </Reveal>

      <div id="talk" className="mt-24 grid lg:grid-cols-[1fr_1.3fr] gap-8 items-start scroll-mt-20">
        <Reveal>
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.035em]">Tell us about the tender.</h2>
          <p className="mt-4 text-lg text-[#515154] leading-snug">Send the tender name, the closing date and the role you have in mind for us.</p>
          <Link to="/experts" className="mt-6 inline-flex items-center text-[17px] font-medium text-[#1A2B4A] hover:underline">Are you an expert? Join our network <ArrowRight className="ml-1.5 w-5 h-5" /></Link>
        </Reveal>
        <Reveal><ContactForm defaultTopic={TOPICS[4]} /></Reveal>
      </div>
    </Page>
  );
}
