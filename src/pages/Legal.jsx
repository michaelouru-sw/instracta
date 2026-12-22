import { Page, PageHead } from "@/components/site/parts";
import { CONTACT_EMAIL } from "@/lib/site";

const UPDATED = "22 December 2026";

function Doc({ tag, title, lead, sections }) {
  return (
    <Page>
      <PageHead tag={tag} title={title} lead={lead} />
      <p className="mt-6 text-[15px] text-[#86868b]">Last updated {UPDATED}</p>
      <div className="mt-10 max-w-2xl space-y-10">
        {sections.map(([h, body]) => (
          <section key={h}>
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#1d1d1f]">{h}</h2>
            <div className="mt-3 space-y-3 text-[17px] leading-relaxed text-[#515154]">
              {body.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </section>
        ))}
        <p className="text-[17px] text-[#515154]">Questions: <a className="text-[#1A2B4A] font-medium underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Instracta eLearning Solutions, Eagle House, Ndemi Road, Kilimani, Nairobi, Kenya.</p>
      </div>
    </Page>
  );
}

export function Privacy() {
  return <Doc tag="Privacy" title="Your data, handled with care." lead="What we collect, why, and the choices you have." sections={[
    ["Who we are", ["Instracta eLearning Solutions (a registered Kenyan business, BN-6ASR3RYZ) runs instracta.com and the Instracta products. We are the controller of the personal data described here."]],
    ["What we collect", [
      "Details you give us: name, email, organisation and message when you contact us, sign up, request the free theme or join a mailing list.",
      "Account details if you create an Instracta account: email, name, role and sign-in method.",
      "Licence details for Instracta Author: email, plan, licence key (stored hashed) and the devices you activate.",
      "Basic usage data: pages visited, referring source (for example UTM tags), device and browser type, collected to understand how people find and use the site.",
    ]],
    ["How we use it", [
      "To reply to you, provide the products and services you ask for, issue and manage licences, send the free theme, and keep accounts secure.",
      "To send you updates and offers where you asked for them or where the law allows. Every message has an unsubscribe link.",
      "To improve the site and our products, and to report results to sponsors in aggregate form.",
      "We never sell your personal data.",
    ]],
    ["Payments", ["Instracta Author licences are paid by M-Pesa or bank transfer against an invoice we send. We keep your name, email, country, invoice and payment reference. We do not take or store card numbers."]],
    ["Expert applications", ["If you apply to our expert network, we keep the details you send us to match you to tenders. We ask for your CV only when a tender fits you, and use it only for the tenders you agree to in writing. Ask us at any time to delete your details."]],
    ["Who we share it with", [
      "Service providers who process data for us under their terms: Supabase (database and sign-in), Vercel (hosting), Resend (email) and Google (analytics and search tools).",
      "Authorities, where the law requires it. We do not share learner or customer data with anyone else without your consent.",
    ]],
    ["International transfers", ["Some providers store data outside Kenya. We use providers with appropriate safeguards for personal data, in line with the Kenya Data Protection Act, 2019."]],
    ["How long we keep it", ["Only as long as needed for the purpose it was collected: enquiries for up to 2 years, accounts and licences while active and for the period needed for records and tax, and mailing list data until you unsubscribe."]],
    ["Your rights", ["You can ask to see, correct, delete or move your data, object to its use, or withdraw consent at any time. Email us and we will respond within 30 days. You may also complain to the Office of the Data Protection Commissioner in Kenya."]],
    ["Security", ["We use encryption in transit, hashed licence keys, access controls and limited staff access. No system is perfectly secure, and we will tell you promptly if a breach affects you."]],
    ["Cookies", ["We use only the cookies and local storage needed to run the site and sign you in, plus basic analytics. You can block or clear them in your browser."]],
    ["Children", ["Our site and products are not directed at children under 18, and we do not knowingly collect their data through the site. Programmes for young learners are run under their own safeguarding and consent rules."]],
    ["Changes", ["We will update this page when our practices change and show the date above."]],
  ]} />;
}

export function Terms() {
  return <Doc tag="Terms" title="Terms of use." lead="The simple rules for using our site, products and licences." sections={[
    ["About these terms", ["These terms apply to instracta.com, Instracta Author, the Instracta theme and related products and services from Instracta eLearning Solutions (\"Instracta\", \"we\"). By using them you agree to these terms. Consulting and project work is governed by the written agreement or proposal for that work, which takes priority where it differs."]],
    ["Using the site", ["Use the site lawfully. Do not attempt to break its security, copy it in bulk, or use it to send spam or harmful content."]],
    ["Accounts", ["Keep your sign-in details safe. You are responsible for activity on your account. Give accurate information, and tell us if you suspect misuse."]],
    ["Instracta Author licences", [
      "We grant you a personal, non-exclusive, non-transferable licence to use Instracta Author under the plan you buy (Free, Pro, Team or Institution), on the number of devices or seats that plan allows.",
      "You may not share your licence key, resell the software, or reverse engineer it except where the law allows.",
      "Courses you create belong to you. We claim no rights over your content.",
      "We may suspend a licence that is shared beyond its limits, obtained by fraud, or refunded or charged back.",
      "Paid plans run for one year. We send a renewal invoice before the year ends, and a plan renews only when you pay it. If you do not renew, you keep access until the end of the paid year.",
    ]],
    ["Prices and payment", ["Prices are shown in US dollars and may exclude taxes, which are added to the invoice where required. Payment is by M-Pesa or bank transfer against our invoice."]],
    ["Free Instracta theme", ["The theme is released under the GNU GPL. It is provided free in return for your email, as described on the theme page, and comes with no warranty."]],
    ["Our content", ["The site, brand, logo and materials are owned by Instracta or its licensors. Research papers are published with the licence stated on each paper. Do not use our name or logo to suggest endorsement without our written permission."]],
    ["No warranty and limits of liability", [
      "Our products and site are provided \"as is\". We work hard to keep them reliable but do not promise they will be uninterrupted or error free.",
      "To the fullest extent the law allows, we are not liable for indirect or consequential loss, and our total liability to you for any claim is limited to the amount you paid us for the product in the 12 months before the claim. Nothing here limits liability that cannot be limited by law.",
    ]],
    ["Ending these terms", ["You may stop using our products at any time. We may suspend or end access if you break these terms. Sections that should survive, such as ownership and liability limits, continue to apply."]],
    ["Governing law", ["These terms are governed by the laws of Kenya. Disputes will first be raised with us in good faith by email, and failing agreement, are subject to the courts of Kenya."]],
    ["Changes", ["We may update these terms. Material changes will be shown on this page with a new date. Continued use means you accept them."]],
  ]} />;
}

export function Refunds() {
  return <Doc tag="Refunds" title="Refund policy." lead="If Instracta Author is not right for you, we will make it right." sections={[
    ["14-day refund", ["If you buy a Pro, Team or Institution licence for Instracta Author, you can ask for a full refund within 14 days of purchase, for any reason. Email us with the address you used to buy."]],
    ["Try it first", ["The Free edition never expires, so you can test Instracta Author before you pay."]],
    ["After 14 days", ["Refunds after 14 days are at our discretion. We will consider cases such as a serious fault we cannot fix, or being charged twice. Annual plans are not refunded pro rata for unused time."]],
    ["Renewals", ["Plans renew only when you pay a renewal invoice. If you paid one by mistake, tell us within 14 days and we will refund it."]],
    ["How refunds are paid", ["Refunds go back the way you paid, by M-Pesa or bank transfer, usually within 5 to 10 business days of approval. When a refund is issued, the licence key for that purchase is deactivated."]],
    ["Free products", ["The Instracta theme is free, so no refund applies."]],
    ["Consulting and projects", ["Fees, milestones and cancellation for consulting and eLearning projects are set out in the proposal or contract for that work."]],
    ["Your statutory rights", ["Nothing here limits any rights you have under the consumer law that applies to you."]],
    ["How to ask", ["Email " + CONTACT_EMAIL + " with your order email and the reason. We reply within 2 business days."]],
  ]} />;
}
