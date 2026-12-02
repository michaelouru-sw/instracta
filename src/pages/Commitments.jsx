import { Page, PageHead } from "@/components/site/parts";
import { CONTACT_EMAIL } from "@/lib/site";

const ITEMS = [
  ["social-impact", "Social impact", [
    "We build free, sponsor-funded AI and digital skills programmes so cost is not the reason a learner is left out.",
    "We publish our evidence openly, including where we fall short, and plan independent evaluation of our programmes.",
    "What we build with a community belongs to that community.",
  ]],
  ["accessibility-and-inclusion", "Accessibility and inclusion", [
    "We set targets to reach young women, learners with disabilities and displaced youth.",
    "Our courses are checked for captions, alt text, readable layout and phone-friendly access before learners arrive.",
    "We design for the devices, bandwidth and languages people actually have.",
  ]],
  ["learning-and-growth", "Learning and growth", [
    "We keep learning ourselves: time to study, to research and to publish is part of the work.",
    "We share what we learn through open working papers and free tools wherever we can.",
    "We work with local partners and grow local skills, so capability stays where the learners are.",
  ]],
];

export default function Commitments() {
  return (
    <Page>
      <PageHead art="steps" tag="Commitments" title="What we promise, and how you can check." />
      <div className="mt-16 space-y-4">
        {ITEMS.map(([id, h, points]) => (
          <section key={id} id={id} className="rounded-[36px] bg-[#f5f5f7] p-8 md:p-12 scroll-mt-24">
            <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.04em] text-[#1d1d1f]">{h}.</h2>
            <ul className="mt-6 space-y-3 text-lg leading-snug text-[#515154] max-w-2xl">
              {points.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-10 text-[17px] text-[#515154]">Evidence: <a className="text-[#1A2B4A] font-medium underline" href="/research">our research</a>. Questions or corrections: <a className="text-[#1A2B4A] font-medium underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
    </Page>
  );
}
