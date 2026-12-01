import { Page, PageHead, Item, Three, Btn } from "@/components/site/parts";
import { Link } from "react-router-dom";
import { CLIENTS } from "@/lib/site";

export default function Services() {
  return (
    <Page>
      <PageHead tag="Services" title="Need a team instead of a tool?" lead="We design, build and evaluate learning for institutions and NGOs." />
      <div className="mt-12">
        <Item title="Course design and development">
          SCORM and xAPI courses, video and interactive modules, built around a clear learning aim.
        </Item>
        <Item title="Moodle and LMS">
          Selection, set-up, theming, migration and staff training.
        </Item>
        <Item title="Training of trainers">
          Facilitation, online teaching and using AI well.
        </Item>
        <Item title="Learning analytics and retention">
          Spot students at risk early and act, using your own LMS data.
        </Item>
        <Item title="Research and evaluation">
          Needs assessment, baseline and endline studies, and reporting that funders can check.
        </Item>
      </div>

      <h2 className="mt-20 text-3xl md:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f]">How we work</h2>
      <Three items={[
        ["Brief", "We listen, then agree the aim and how success will be measured."],
        ["Proposal", "A clear scope, timeline and price."],
        ["Delivery", "Regular reviews, then a handover your team can run."],
      ]} />

      <div className="mt-14 rounded-[28px] bg-[#F5F5F7] p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div>
          <p className="text-sm text-[#515154]">Past clients include {CLIENTS}.</p>
          <Link to="/work" className="mt-2 inline-block text-sm font-semibold text-[#1A2B4A] underline">See sample work</Link>
        </div>
        <Btn to="/contact?topic=services">Request a proposal</Btn>
      </div>
    </Page>
  );
}
