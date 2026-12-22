import Showcase from "@/components/site/Showcase";
import { Fragment } from "react";
import { Page, PageHead, Btn } from "@/components/site/parts";
import { CONTACT_EMAIL, CONTACT_PHONE, PILOT, FOUNDER } from "@/lib/site";

const DOCS = [
  [
    "Child and youth safeguarding policy",
    "Version 1.0",
    "https://drive.google.com/file/d/1V6hDR6_hIeKKM9LR2njFmKxXY_7CkAmQ/view"
  ],
  [
    "Data protection policy (Kenya Data Protection Act 2019)",
    "Version 1.0. ODPC registration in progress",
    "https://drive.google.com/file/d/1zhPbhCqcV2DjJWjZDH1HA7Nfj9DNbWAt/view"
  ],
  [
    "Conflict of interest policy",
    "Version 1.0",
    "https://drive.google.com/file/d/1mc_Z5MhoFAXQfjn_TK_NZipQDNZRZGUS/view"
  ],
  [
    "Anti-corruption, anti-money-laundering and counter-terrorist financing policy",
    "Version 1.0",
    "https://drive.google.com/file/d/1ZcHLMsbu9NegUhCpyP0nBsIpHzotKky_/view"
  ],
  [
    "Complaints and whistleblowing procedure",
    "Version 1.0",
    "https://drive.google.com/file/d/1z5E4vmEeYLw7MPpPP-g9gWfOMlI5m0yb/view"
  ],
  [
    "Evaluation design for Reach",
    "Version 1.0. Evaluator to be appointed",
    "https://drive.google.com/file/d/17pdfp4uCQnWNF8dbnbRzOEYQ4iPS6Fe8/view"
  ],
  [
    "All six policies in one pack",
    "Version 1.0",
    "https://drive.google.com/file/d/1ToC-4Z2_CczUPM1codWqKUac4IG6Ds0G/view"
  ]
];

const MAIL = CONTACT_EMAIL;
const req = (what) => `mailto:${MAIL}?subject=${encodeURIComponent("Request: " + what)}`;

function KV({ rows }) {
  return (
    <dl className="mt-6 grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-x-8 gap-y-4 rounded-[28px] bg-[#f5f5f7] p-7 md:p-9 text-[16px]">
      {rows.map(([k, v]) => (<Fragment key={k}><dt className="text-[#515154]">{k}</dt><dd className="text-[#1d1d1f] mb-3 sm:mb-0">{v}</dd></Fragment>))}
    </dl>
  );
}
const H = ({ children }) => <h2 className="mt-20 text-3xl md:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f]">{children}</h2>;

export default function Funders() {
  return (
    <Page>
      <PageHead art="rings" tag="For funders" title="Everything you need to check us." lead="Documents, people and results, in one place. Gaps are marked." />
      <H>Who we are</H>
      <KV rows={[
        ["Legal name", "Instracta eLearning Solutions"],
        ["Registration", "Registered business in Kenya, active since February 2026. Certificate shared on request."],
        ["Business", "eLearning consulting services"],
        ["Address", "Eagle House, Ndemi Road, Kilimani, Nairobi. P.O. Box 55888-00100, Nairobi"],
        ["Contact", MAIL + " · " + CONTACT_PHONE],
        ["Structure", "Registered business name today. A company and a not-for-profit or fiscal sponsor are planned before the pilot."],
      ]} />
      <H>People</H>
      <KV rows={[
        [FOUNDER.role, `${FOUNDER.name}. ${FOUNDER.bio}`],
        ["Associates and experts", "Named here once each has agreed in writing."],
        ["Advisory board", "A Kenyan advisory board will be appointed before the pilot."],
      ]} />
      <H>Documents</H>
      <div className="mt-6 overflow-x-auto rounded-[28px] bg-white soft-shadow">
        <table className="w-full text-[15px] border-collapse">
          <thead><tr className="bg-[#f5f5f7] text-[#515154] text-left text-sm"><th className="p-4 font-semibold">Document</th><th className="p-4 font-semibold">Status</th><th className="p-4 font-semibold">Updated</th><th className="p-4 font-semibold">PDF</th></tr></thead>
          <tbody>
            {DOCS.map(([d, s, u]) => (
              <tr key={d} className="border-t border-[#ececf0]"><td className="p-4">{d}</td><td className="p-4">{s}</td><td className="p-4 whitespace-nowrap">Oct 2026</td>
                <td className="p-4"><a className="font-semibold text-[#1F5B6B] hover:underline" href={u} target="_blank" rel="noopener noreferrer">Open</a></td></tr>
            ))}
            {[["Financial statements"], ["Registration certificate"]].map(([d]) => (
              <tr key={d} className="border-t border-[#ececf0]"><td className="p-4">{d}</td><td className="p-4">Available on request</td><td className="p-4">·</td>
                <td className="p-4"><a className="font-semibold text-[#1F5B6B] hover:underline" href={req(d.toLowerCase())}>Request</a></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <Showcase contained title="What you will see." lead="Cohort reports with the numbers behind them. Screens show examples, not results." items={[{ screen: "report", caption: "Funder summary (example)." }, { screen: "seats", caption: "Seats and completion (example)." }]} />
      <H>Results to date</H>
      <p className="mt-3 text-[#515154] max-w-xl">Reach has not started. The first cohort report will be published here after the pilot begins in {PILOT}.</p>
      <H>Funding</H>
      <p className="mt-3 text-[#515154] max-w-xl">Funders and amounts will be listed here, with the purpose of each grant.</p>
      <div className="mt-8 flex flex-wrap gap-3"><Btn to="/f/sponsor-pack">Get the sponsor pack</Btn><Btn to="/contact?topic=funding" ghost>Contact us</Btn></div>
    </Page>
  );
}
