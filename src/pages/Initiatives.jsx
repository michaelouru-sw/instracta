import { Link } from "react-router-dom";
import { Page, PageHead, Item, Btn, Chip } from "@/components/site/parts";
import { PILOT } from "@/lib/site";

export default function Initiatives() {
  return (
    <Page>
      <PageHead tag="Initiatives" title="Work we do for learners, not clients." lead="Free skills for young Kenyans, funded by sponsors and reported openly." />

      {/* Reach: the lead initiative for grants and sponsors */}
      <section className="mt-12 rounded-3xl bg-[#1A2B4A] text-white p-8 md:p-12">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Instracta Reach</h2>
          <Chip>In preparation · pilot planned {PILOT}</Chip>
        </div>
        <p className="mt-4 text-lg text-white/80 max-w-2xl leading-relaxed">Free AI and digital skills for young Kenyans. Sponsors fund seats. Universities and colleges deliver.</p>
        <div className="mt-8 grid sm:grid-cols-3 gap-4 text-sm">
          {[["Sponsors fund", "Each sponsor pays for learner seats."], ["Institutions teach", "Partner universities and colleges deliver the training."], ["We report", "Completion and skills gain, published for every cohort."]].map(([h, p], i) => (
            <div key={h} className="rounded-2xl bg-white/5 border border-white/10 p-5">
              <div className="text-[#D4A574] font-semibold">0{i + 1}</div>
              <div className="mt-1 font-semibold text-base">{h}</div>
              <p className="mt-1 text-white/70">{p}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/contact?topic=funding" className="inline-flex items-center px-5 py-2.5 rounded-full text-sm font-medium bg-white text-[#1A2B4A] hover:bg-white/90">Become a sponsor</Link>
          <Link to="/funders" className="inline-flex items-center px-5 py-2.5 rounded-full text-sm font-medium border border-white/30 text-white hover:bg-white/10">Governance and documents</Link>
        </div>
      </section>

      <div className="mt-12">
        <Item title="Research" chip="Ongoing" actions={<Btn to="/research" ghost>Read the papers</Btn>}>
          <p>Adaptive e-learning for Africa and the wider Global South.</p>
        </Item>
        <Item title="Educator Skills" chip="Planned" actions={<Btn to="/contact?topic=funding" ghost>Partner with us</Btn>}>
          <p>Short practical training for teachers, lecturers and trainers on online teaching and using AI well. Open to public and community institutions.</p>
        </Item>
        <Item title="Community Service" chip="Planned" actions={<Btn to="/contact?topic=funding" ghost>Invite us</Btn>}>
          <p>We give time and skills back: free digital skills sessions and learning-technology support for schools, youth groups and community organisations near us in Nairobi.</p>
        </Item>
      </div>

      <div className="mt-10 rounded-2xl bg-[#F7F8FA] p-7 grid md:grid-cols-2 gap-6">
        <div><span className="text-xs uppercase tracking-[0.2em] text-[#5AB3C6] font-semibold">For funders</span><h3 className="mt-2 text-lg font-semibold text-[#1A2B4A]">What you receive</h3></div>
        <div className="text-sm text-gray-600 space-y-2">
          <ul className="list-disc pl-5 space-y-1"><li>Cohort reports on completion and skills gain</li><li>Independent evaluation, published</li><li>Safeguarding and data-protection policies before launch</li></ul>
          <p>Targets are plans, not results. We will report actuals. <Link to="/funders" className="font-semibold text-[#1A2B4A] underline">See governance and documents</Link></p>
        </div>
      </div>
    </Page>
  );
}
