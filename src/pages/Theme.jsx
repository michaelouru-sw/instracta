import { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Page, PageHead, Tile } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CONTACT_EMAIL } from "@/lib/site";

const USES = ["University or college", "School", "Training provider or NGO", "Company", "Freelance or consultant", "Other"];
const POINTS = [
  ["Made for Moodle 5", "A clean, accessible theme with readable layouts that work on phones."],
  ["Free", "No licence fee. Enter your email and the download link arrives in your inbox."],
  ["Yours to adapt", "Released under the GPL, so you can change it to match your brand."],
];

export default function Theme() {
  const [f, setF] = useState({ name: "", email: "", org: "", use: USES[0], consent: false });
  const [status, setStatus] = useState("idle");
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setStatus("sending"); setErr("");
    try {
      const res = await fetch("/api/mk-public", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "theme", name: f.name, email: f.email, org: f.org, use: f.use, consent: f.consent, hp: "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) setStatus("sent");
      else { setErr(data.error || data.message || ""); setStatus("error"); }
    } catch { setStatus("error"); }
  };

  const label = "text-sm font-medium text-gray-700 mb-1.5 block";
  const input = "h-12 rounded-2xl border-transparent bg-white";
  return (
    <Page>
      <PageHead art="screen" tag="Free download" title="Instracta Theme for Moodle." lead="A clean, accessible theme for Moodle 5. Free, in return for your email." />
      <div className="mt-14 grid md:grid-cols-[1fr_1fr] gap-8 items-start">
        <div className="space-y-4">
          {POINTS.map(([h, p]) => (
            <Tile key={h}><h3 className="text-2xl font-bold tracking-[-0.025em]">{h}</h3><p className="mt-2 text-[17px] leading-snug text-[#515154]">{p}</p></Tile>
          ))}
        </div>
        {status === "sent" ? (
          <div className="p-8 rounded-[32px] bg-[#f5f5f7] text-center" role="status">
            <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto" />
            <h3 className="mt-3 text-xl font-semibold text-[#1A2B4A]">Check your inbox</h3>
            <p className="mt-1 text-sm text-gray-500">We have emailed your download link. It works for 7 days. If it does not arrive, check spam or write to {CONTACT_EMAIL}.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 md:p-8 rounded-[32px] bg-[#f5f5f7] space-y-5">
            <div><label className={label} htmlFor="th-name">Name</label>
              <Input id="th-name" required autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} /></div>
            <div><label className={label} htmlFor="th-email">Email</label>
              <Input id="th-email" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={input} /></div>
            <div><label className={label} htmlFor="th-org">Organisation</label>
              <Input id="th-org" autoComplete="organization" value={f.org} onChange={(e) => setF({ ...f, org: e.target.value })} className={input} /></div>
            <div><label className={label} htmlFor="th-use">I will use it for</label>
              <select id="th-use" value={f.use} onChange={(e) => setF({ ...f, use: e.target.value })} className="w-full h-12 rounded-2xl border border-transparent bg-white px-3 text-sm">
                {USES.map((u) => <option key={u}>{u}</option>)}
              </select></div>
            <label className="flex gap-3 items-start text-sm text-gray-600">
              <input type="checkbox" required checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-1" />
              <span>I agree to receive emails from Instracta about this theme and related tools. I can unsubscribe at any time.</span>
            </label>
            {status === "error" && <p className="text-sm text-red-600" role="alert">{err || `Something went wrong. Please try again or email ${CONTACT_EMAIL}.`}</p>}
            <Button type="submit" disabled={status === "sending"} className="w-full h-12 rounded-full bg-[#1A2B4A] hover:bg-[#23385C] text-white text-[15px]">
              {status === "sending" ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Sending...</>) : "Email me the theme"}
            </Button>
          </form>
        )}
      </div>
    </Page>
  );
}
