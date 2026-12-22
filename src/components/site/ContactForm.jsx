import { attribution } from "@/lib/attribution";
import { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_EMAIL } from "@/lib/site";

export const TOPICS = [
  "Funding or sponsoring Reach",
  "Learning services (consultancy)",
  "Instracta products",
  "An Instracta Author licence",
  "Partnering on a bid",
  "Joining the expert network",
  "Something else",
];

// Links like /contact?topic=services pre-select the right topic.
export const TOPIC_BY_KEY = { funding: TOPICS[0], services: TOPICS[1], products: TOPICS[2], licence: TOPICS[3], partners: TOPICS[4], experts: TOPICS[5] };

// Starter text for topics where we need the same details every time.
export const STARTER = {
  [TOPICS[5]]: "Sectors and specialisms:\nYears of experience:\nDonor-funded projects you have worked on:\nDay rate and currency:\nCountries and languages:\nLinkedIn or online CV link:\n",
};

// Posts to our own endpoint; enquiries land in the hello@instracta.com inbox in the portal.
export default function ContactForm({ defaultTopic = TOPICS[0], defaultMessage = "" }) {
  const start = defaultMessage || STARTER[defaultTopic] || "";
  const [form, setForm] = useState({ name: "", email: "", org: "", topic: defaultTopic, message: start });
  const [status, setStatus] = useState("idle");

  const submit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/mk-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "contact", name: form.name, email: form.email, org: form.org, topic: form.topic, message: form.message, hp: "", attrib: attribution() }),
      });
      const data = await res.json().catch(() => ({}));
      setStatus(res.ok && data.ok ? "sent" : "error");
      if (res.ok && data.ok) setForm({ name: "", email: "", org: "", topic: defaultTopic, message: start });
    } catch (err) {
      console.error("Form submission error:", err);
      setStatus("error");
    }
  };

  if (status === "sent")
    return (
      <div className="p-8 rounded-[32px] bg-[#f5f5f7] text-center" role="status">
        <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto" />
        <h3 className="mt-3 text-xl font-semibold text-[#1A2B4A]">Message sent</h3>
        <p className="mt-1 text-sm text-gray-500">We will reply within 5 working days.</p>
        <Button variant="outline" className="mt-5 rounded-full" onClick={() => setStatus("idle")}>Send another</Button>
      </div>
    );

  const label = "text-sm font-medium text-gray-700 mb-1.5 block";
  return (
    <form onSubmit={submit} className="p-6 md:p-8 rounded-[32px] bg-[#f5f5f7] space-y-5">
      <div><label className={label} htmlFor="cf-name">Name</label>
        <Input id="cf-name" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-12 rounded-2xl border-transparent bg-white" /></div>
      <div><label className={label} htmlFor="cf-email">Email</label>
        <Input id="cf-email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-12 rounded-2xl border-transparent bg-white" /></div>
      <div><label className={label} htmlFor="cf-org">Organisation</label>
        <Input id="cf-org" autoComplete="organization" value={form.org} onChange={(e) => setForm({ ...form, org: e.target.value })} className="h-12 rounded-2xl border-transparent bg-white" /></div>
      <div><label className={label} htmlFor="cf-topic">I am interested in</label>
        <select id="cf-topic" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className="w-full h-12 rounded-2xl border-transparent border border-input bg-white px-3 text-sm">
          {TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select></div>
      <div><label className={label} htmlFor="cf-msg">Message</label>
        <Textarea id="cf-msg" required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="rounded-xl bg-white resize-none" /></div>
      {status === "error" && (
        <p className="text-sm text-red-600" role="alert">Something went wrong. Please try again or email {CONTACT_EMAIL}.</p>
      )}
      <Button type="submit" disabled={status === "sending"} className="w-full h-12 rounded-full bg-[#1A2B4A] hover:bg-[#23385C] text-white text-[15px]">
        {status === "sending" ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Sending...</>) : "Send"}
      </Button>
    </form>
  );
}
