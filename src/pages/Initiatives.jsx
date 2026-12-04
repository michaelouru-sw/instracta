import Showcase from "@/components/site/Showcase";
import PinnedStory from "@/components/site/PinnedStory";
import { Link } from "react-router-dom";
import { Page, PageHead, Btn, Chip, Tile } from "@/components/site/parts";
import { FlaskConical, GraduationCap, HeartHandshake } from "lucide-react";
import { PILOT } from "@/lib/site";
import { MiniChips, MiniChecklist, MiniSteps } from "@/components/site/Mini";

const VIS = { Research: <MiniChips items={["Adaptive e-learning", "Africa", "Global South"]} />, "Educator Skills": <MiniChecklist items={["Teaching online", "Using AI well", "Assessing learning"]} done={0} />, "Community Service": <MiniSteps steps={["Ask", "Plan", "Deliver"]} active={0} /> };

export default function Initiatives() {
  return (
    <Page>
      <PageHead art="cap" tag="Initiatives" title="Work we do for learners, not clients." lead="Free skills for young Kenyans, funded by sponsors and reported openly." />

      {/* Reach: the lead initiative for grants and sponsors */}
      <section className="art-host relative overflow-hidden mt-14 rounded-[40px] bg-[#1A2B4A] text-white p-8 md:p-14"><div className="glow-teal absolute -right-24 -top-32 w-[460px] h-[460px] pointer-events-none" />
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-4xl md:text-6xl font-bold tracking-[-0.04em]">Instracta Reach</h2>
          <Chip dark>In preparation · pilot planned {PILOT}</Chip>
        </div>
        <p className="mt-5 text-xl md:text-2xl text-white/80 max-w-2xl leading-snug tracking-tight">Free AI and digital skills for young Kenyans. Sponsors fund seats. Universities and colleges deliver.</p>
        <div className="mt-8 grid sm:grid-cols-3 gap-4 text-sm">
          {[["Sponsors fund", "Each sponsor pays for learner seats."], ["Institutions teach", "Partner universities and colleges deliver the training."], ["We report", "Completion and skills gain, published for every cohort."]].map(([h, p], i) => (
            <div key={h} className="rounded-[24px] bg-white/[.07] ring-1 ring-white/10 backdrop-blur p-6">
              <div className="text-4xl font-bold tracking-tighter text-[#D4A574]">0{i + 1}</div>
              <div className="mt-3 font-bold text-xl tracking-tight">{h}</div>
              <p className="mt-1 text-white/80">{p}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/contact?topic=funding" className="inline-flex items-center px-5 py-2.5 rounded-full text-sm font-medium bg-white text-[#1A2B4A] hover:bg-white/90">Become a sponsor</Link>
          <Link to="/funders" className="inline-flex items-center px-5 py-2.5 rounded-full text-sm font-medium border border-white/30 text-white hover:bg-white/10">Governance and documents</Link>
        </div>
      </section>

      <div className="mt-4 grid md:grid-cols-3 gap-4">
        {[
          [FlaskConical, "Research", "Ongoing", "Adaptive e-learning for Africa and the wider Global South.", <Btn key="a" to="/research" ghost>Read the papers</Btn>, "teal"],
          [GraduationCap, "Educator Skills", "Planned", "Short practical training for teachers, lecturers and trainers on online teaching and using AI well. Open to public and community institutions.", <Btn key="b" to="/contact?topic=funding" ghost>Partner with us</Btn>, "tan"],
          [HeartHandshake, "Community Service", "Planned", "We give time and skills back: free digital skills sessions and learning-technology support for schools, youth groups and community organisations near us in Nairobi.", <Btn key="c" to="/contact?topic=funding" ghost>Invite us</Btn>, "light"],
        ].map(([Icon, h, chip, p, act, tone]) => (
          <Tile key={h} tone={tone} className="min-h-[400px] flex flex-col">
            <div className="w-14 h-14 rounded-2xl bg-white/70 flex items-center justify-center"><Icon className="w-7 h-7 text-[#1A2B4A]" strokeWidth={1.6} /></div>
            <h2 className="mt-6 text-3xl font-bold tracking-[-0.03em]">{h}</h2>
            <div className="mt-3"><Chip>{chip}</Chip></div>
            <p className="mt-4 text-[17px] leading-snug text-[#515154]">{p}</p>
            {VIS[h]}
            <div className="pt-6">{act}</div>
          </Tile>
        ))}
      </div>

      <PinnedStory heading="How Reach works." steps={[{ label: "Fund", title: "Sponsors fund seats.", text: "Each seat is a free place for a young Kenyan.", screen: "seats" }, { label: "Teach", title: "Institutions deliver.", text: "Universities and colleges run the cohorts.", screen: "learner" }, { label: "Report", title: "Everyone sees the result.", text: "Skills gain is measured and reported openly.", screen: "evidence" }]} />
      <Showcase contained title="Every seat, accounted for." lead="Sponsors see seats funded and what each cohort achieves." items={[{ screen: "seats", caption: "Sponsor view (example)." }, { screen: "evidence", caption: "Skills gain, before and after." }]} />
      <div className="mt-10 rounded-[28px] bg-[#F5F5F7] p-7 grid md:grid-cols-2 gap-6">
        <div><span className="text-[15px] font-semibold text-[#7a4d1f]">For funders</span><h3 className="mt-2 text-lg font-semibold text-[#1A2B4A]">What you receive</h3></div>
        <div className="text-sm text-[#515154] space-y-2">
          <ul className="list-disc pl-5 space-y-1"><li>Cohort reports on completion and skills gain</li><li>Independent evaluation, published</li><li>Safeguarding and data-protection policies before launch</li></ul>
          <p>Targets are plans, not results. We will report actuals. <Link to="/funders" className="font-semibold text-[#1A2B4A] underline">See governance and documents</Link></p>
        </div>
      </div>
    </Page>
  );
}
