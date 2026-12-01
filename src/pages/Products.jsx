import { Link } from "react-router-dom";
import { Page, PageHead, Item, Btn } from "@/components/site/parts";

const H = ({ children }) => <h2 className="mt-14 text-2xl font-semibold text-[#1A2B4A]">{children}</h2>;

export default function Products() {
  return (
    <Page>
      <PageHead tag="Products" title="Tools to build, run and track learning." />

      <H>Available now</H>
      <div className="mt-4">
        <Item title="Instracta Builder" chip="Free plan available" actions={<><Btn to="/signup">Try the builder</Btn><Btn to="/pricing" ghost>See pricing</Btn></>}>
          Create courses with AI. Export to SCORM or HTML. For teachers and trainers who need a first draft fast and then edit it themselves.
        </Item>
        <Item title="Instracta Theme" chip="Open source" actions={<Btn href="https://github.com/michaelouru-sw/instracta_moodle_theme">Download free on GitHub</Btn>}>
          A clean, accessible theme for Moodle 5. Free to use and adapt.
        </Item>
        <Item title="Instracta Audit" chip="Moodle plugin" actions={<Btn to="/contact?topic=products" ghost>Request access</Btn>}>
          A dashboard that checks courses against a quality checklist, so gaps are found and fixed before learners see them.
        </Item>
        <Item title="Instracta Marks" chip="Moodle plugin" actions={<Btn to="/contact?topic=products" ghost>Request access</Btn>}>
          Lets students report missing marks and lets staff track each case to a result.
        </Item>
      </div>

      <H>Coming soon</H>
      <div className="mt-4">
        <Item title="Instracta LMS" chip="In preparation" actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          A ready-to-use learning management system for schools, colleges and training providers. Built on Moodle, set up with Instracta Theme, and supported by our team. Courses made in Instracta Builder load straight in.
        </Item>
        <Item title="Instracta Retain" chip="In development" actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          Flags students at risk of dropping out, inside Moodle. Shows staff who needs support early, so they can reach out in time.
        </Item>
        <Item title="Instracta Nudge" chip="Moodle plugin · In development" actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          Sends timely, friendly reminders to learners who are falling behind, based on activity in the course.
        </Item>
        <Item title="Instracta Access" chip="Moodle plugin · Planned" actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          Accessibility for every learner in Moodle. A toolbar for text size, spacing, contrast and dyslexia-friendly fonts. Voice navigation and screen-reader support. Captions and transcripts for media. A checker that flags accessibility gaps in courses before they go live.
        </Item>
        <Item title="Instracta Author" chip="Desktop app · In development" actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          Build interactive courses on your computer and publish to SCORM, xAPI or HTML5.
        </Item>
        <Item title="Instracta Research Central" chip="Moodle plugin · In development" actions={<Btn to="/contact?topic=products" ghost>Join the waitlist</Btn>}>
          Manages thesis and dissertation supervision for universities and colleges, from proposal to submission, inside Moodle.
        </Item>
      </div>

      <H>Pricing</H>
      <div className="mt-4 rounded-2xl bg-[#F7F8FA] p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <p className="text-gray-600 max-w-xl">Builder has a free plan. Paid plans start at $24 a month, billed annually. Open source tools are free.</p>
        <Btn to="/pricing" ghost>See Builder pricing</Btn>
      </div>

      <p className="mt-8 text-sm text-gray-600">Need these set up for you? <Link to="/services" className="font-semibold text-[#1A2B4A] underline">See our services</Link></p>
    </Page>
  );
}
