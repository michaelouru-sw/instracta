import Showcase from "@/components/site/Showcase";
import { Link } from "react-router-dom";
import { Page, PageHead, Chip, Btn, Tile } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import { MiniSwatches, MiniChecklist, MiniSteps, MiniBars, MiniAtRisk, MiniBubbles, MiniToolbar, MiniStages, MiniChips } from "@/components/site/Mini";

const H = ({ children }) => <Reveal as="h2" className="mt-24 mb-8 text-4xl md:text-5xl font-bold tracking-[-0.035em]">{children}</Reveal>;

function Card({ title, chip, actions, children, tone = "light", className = "", visual }) {
  return (
    <Tile tone={tone} className={`flex flex-col min-h-[300px] ${className}`}>
      <h3 className="text-2xl md:text-3xl font-bold tracking-[-0.025em]">{title}</h3>
      {chip && <div className="mt-3"><Chip dark={tone === "navy" || tone === "black"}>{chip}</Chip></div>}
      <p className={`mt-4 text-[17px] leading-snug ${tone === "navy" || tone === "black" ? "text-white/80" : "text-[#515154]"}`}>{children}</p>
      {visual}
      {actions && <div className={`${visual ? "pt-6" : "mt-auto pt-6"} flex flex-wrap gap-3`}>{actions}</div>}
    </Tile>
  );
}

export default function Products() {
  return (
    <Page>
      <PageHead art="screen" tag="Products" title="Tools to build, run and track learning." />

      {/* Flagship */}
      <Tile tone="black" className="mt-14 !p-0 grid md:grid-cols-[1fr_1.2fr] items-center">
        <div className="p-8 md:p-14">
          <span className="text-[15px] font-semibold text-[#D4A574]">New · Desktop app for Mac and Windows</span>
          <h2 className="mt-2 text-4xl md:text-6xl font-bold tracking-[-0.04em] leading-[1.04]">Instracta Author.</h2>
          <p className="mt-4 text-xl text-[#b9b9be] leading-snug">Build interactive courses as easily as slides. Publish to SCORM, xAPI, cmi5 or HTML5.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Btn to="/author" light>Learn more</Btn>
            <Link to="/f/author-free" className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium text-white ring-1 ring-inset ring-white/40 hover:ring-white">Free edition</Link>
            <Link to="/author#pricing" className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium text-white ring-1 ring-inset ring-white/40 hover:ring-white">See pricing</Link>
          </div>
        </div>
        <img src="/img/author/editor.jpg" alt="Instracta Author editor" loading="lazy" className="w-full md:rounded-l-[28px] md:ml-auto md:translate-x-6 shadow-2xl" />
      </Tile>

      <H>Available now</H>
      <div className="grid md:grid-cols-2 gap-4">
        <Card title="Instracta Theme" chip="Free download" visual={<MiniSwatches />} actions={<Btn to="/theme">Get it free</Btn>}>
          A clean, accessible theme for Moodle 5. Free to use and adapt.
        </Card>
        <Card title="Instracta Audit" chip="Moodle plugin" visual={<MiniChecklist items={["Learning outcomes stated","Assessment matches outcomes","Alt text on images"]} done={2} />} actions={<Btn to="/contact?topic=products" ghost>Request access</Btn>}>
          A dashboard that checks courses against a quality checklist, so gaps are found and fixed before learners see them.
        </Card>
        <Card title="Instracta Marks" chip="Moodle plugin" visual={<MiniSteps steps={["Reported","Checked","Resolved"]} active={1} />} actions={<Btn to="/contact?topic=products" ghost>Request access</Btn>}>
          Lets students report missing marks and lets staff track each case to a result.
        </Card>
      </div>

      <H>Coming soon</H>
      <div className="grid md:grid-cols-3 gap-4">
        <Card title="Instracta LMS" chip="In preparation" tone="navy" visual={<MiniChips dark items={["Courses","Learners","Reports","Your branding"]} />} actions={<Btn to="/contact?topic=products" light>Join the waitlist</Btn>}>
          A ready-to-use learning management system for schools, colleges and training providers. Built on Moodle, set up with Instracta Theme, and supported by our team.
        </Card>
        <Card title="Instracta Retain" chip="In development" tone="tan" visual={<MiniAtRisk />} actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          Flags students at risk of dropping out, inside Moodle. Shows staff who needs support early, so they can reach out in time.
        </Card>
        <Card title="Instracta Nudge" chip="Moodle plugin · In development" visual={<MiniBubbles />} actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          Sends timely, friendly reminders to learners who are falling behind, based on activity in the course.
        </Card>
        <Card title="Instracta Access" chip="Moodle plugin · Planned" className="md:col-span-2" visual={<MiniToolbar />} actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          Accessibility for every learner in Moodle. A toolbar for text size, spacing, contrast and dyslexia-friendly fonts. Voice navigation and screen-reader support. Captions and transcripts for media. A checker that flags accessibility gaps in courses before they go live.
        </Card>
        <Card title="Instracta Research Central" chip="Moodle plugin · In development" visual={<MiniStages stages={["Proposal","Supervision","Review","Submission"]} active={1} />} actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          Manages thesis and dissertation supervision for universities and colleges, from proposal to submission, inside Moodle.
        </Card>
      </div>

      <Showcase contained title="Tools that show their work." lead="Build the course. Track what it changes." items={[{ screen: "author", caption: "Instracta Author, ready to publish." }, { screen: "cohort", caption: "Results, as they happen." }]} />
      <H>Pricing</H>
      <Reveal className="rounded-[32px] bg-[#f5f5f7] p-8 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <p className="text-lg text-[#515154] max-w-xl">Author starts at $99 a year. Open source tools are free.</p>
        <div className="flex gap-3 flex-wrap"><Btn to="/author#pricing">Author pricing</Btn></div>
      </Reveal>

      <p className="mt-10 text-[15px] text-[#515154]">Need these set up for you? <Link to="/services" className="font-semibold text-[#1A2B4A] underline">See our services</Link></p>
    </Page>
  );
}
