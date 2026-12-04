import Showcase from "@/components/site/Showcase";
import { attribution } from "@/lib/attribution";
import { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Page, PageHead, Tile } from "@/components/site/parts";
import { THEME_FAQ as FAQ } from "@/content/themeFaq";
import Reveal from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CONTACT_EMAIL } from "@/lib/site";

const USES = ["University or college", "School", "Training provider or NGO", "Company", "Freelance or consultant", "Other"];
const POINTS = [
  ["Made for Moodle 5", "A clean, accessible theme with readable layouts that work on phones."],
  ["Free", "No licence fee. Enter your email and the download link arrives in your inbox."],
  ["Yours to adapt", "Released under the GPL, so you can change it to match your brand."],
];

// Drop real screenshots into public/img/theme/ and list them here: [file, caption].
const SHOTS = [
  ["front-page.jpg", "Home page", "A home page you build yourself, shown here on the Instracta theme."],
  ["course-page.jpg", "Course page", "A course page with progress, section tabs and clear activities."],
  ["learner-dashboard.jpg", "Learner dashboard", "Where to resume, progress, streak and the week at a glance."],
  ["home-page-builder.jpg", "Page builder", "The home page builder, with sections, live preview and settings."],
  ["analytics.jpg", "Analytics", "Built-in analytics for activity, enrolments and completions."],
  ["dark-mode.jpg", "Dark mode", "The same dashboard in dark mode."],
];
const FEATURES = [
  ["Reading first", "17 px text, 1.7 line height, 68-character lines, a dyslexia-friendly font option and a reading tools button for every learner."],
  ["Six course layouts", "Classic, Reading, Timeline, Cards, Compact and one section at a time, with four header styles."],
  ["Home page builder", "20 section types, live preview for desktop, tablet and phone, drag to reorder, undo, publish and restore."],
  ["Analytics", "Activity, enrolments, completion and a weekday heatmap, with CSV export, inside Moodle."],
  ["Learner dashboard", "Progress, streak and a resume strip so learners pick up where they left off."],
  ["Your brand", "Eight palettes or your own colours, bundled fonts with no outside requests, light and dark."],
];

function Frame({ src, alt }) {
  return (
    <div className="rounded-[20px] bg-white shadow-2xl ring-1 ring-black/10 overflow-hidden">
      <div className="flex gap-1.5 px-4 py-3 bg-[#f5f5f7]"><i className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" /><i className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" /><i className="w-2.5 h-2.5 rounded-full bg-[#28c840]" /></div>
      <img src={src} alt={alt} loading="lazy" className="w-full block" />
    </div>
  );
}

function Gallery() {
  const [i, setI] = useState(0);
  const [file, label, cap] = SHOTS[i];
  return (
    <div className="mt-12">
      <div role="tablist" aria-label="Theme screenshots" className="flex flex-wrap justify-center gap-2">
        {SHOTS.map(([, l], k) => (
          <button key={l} role="tab" aria-selected={k === i} onClick={() => setI(k)}
            className={`px-4 py-2 rounded-full text-[15px] font-medium transition ${k === i ? "bg-[#1A2B4A] text-white" : "bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]"}`}>{l}</button>
        ))}
      </div>
      <div className="mt-6"><Frame src={`/img/theme/${file}`} alt={`${label}: ${cap}`} /></div>
      <p className="mt-4 text-center text-[17px] text-[#515154]">{cap}</p>
    </div>
  );
}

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
        body: JSON.stringify({ action: "theme", name: f.name, email: f.email, org: f.org, use: f.use, consent: f.consent, hp: "", attrib: attribution() }),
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
      <PageHead tag="Free download" title="Instracta Theme for Moodle." lead="See it first, then decide. A clean, accessible theme for Moodle 5, free in return for your email." />
      <div className="mt-8 flex justify-center">
        <a href="#download" className="inline-flex items-center justify-center px-7 py-3.5 rounded-full text-[16px] font-medium bg-[#1A2B4A] hover:bg-[#23385C] text-white transition">Get the theme, free</a>
      </div>
      <Gallery />
      <div className="mt-16 grid md:grid-cols-3 gap-4">
        {POINTS.map(([h, p]) => (
          <Tile key={h}><h3 className="text-xl font-bold tracking-[-0.02em]">{h}</h3><p className="mt-2 text-[16px] leading-snug text-[#515154]">{p}</p></Tile>
        ))}
      </div>
      <div className="mt-24">
        <Reveal as="h2" className="text-4xl md:text-5xl font-bold tracking-[-0.035em] text-center">Everything a learning site needs.</Reveal>
        <div className="mt-10 grid md:grid-cols-3 gap-4">
          {FEATURES.map(([h, p]) => (
            <Tile key={h}><h3 className="text-xl font-bold tracking-[-0.02em]">{h}</h3><p className="mt-2 text-[16px] leading-snug text-[#515154]">{p}</p></Tile>
          ))}
        </div>
      </div>
      <div id="download" className="mt-24 scroll-mt-24 max-w-xl mx-auto">
        <Reveal as="h2" className="text-4xl md:text-5xl font-bold tracking-[-0.035em] text-center">Like what you see?</Reveal>
        <p className="mt-4 text-center text-[19px] text-[#515154]">Enter your email and the download link arrives in your inbox.</p>
        <div className="mt-8">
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
      </div>
      <Showcase contained title="Your brand, built in." lead="Change one colour and the whole course follows." items={[{ screen: "theme", caption: "The free Instracta Moodle theme." }]} />
      <div className="mt-24 max-w-3xl mx-auto">
        <Reveal as="h2" className="text-4xl md:text-5xl font-bold tracking-[-0.035em] text-center">Questions.</Reveal>
        <div className="mt-8 divide-y divide-black/10">
          {FAQ.map(([q, a]) => (
            <details key={q} className="py-5 group"><summary className="cursor-pointer text-xl font-semibold tracking-tight list-none flex justify-between">{q}<span className="text-[#86868b] group-open:rotate-45 transition-transform">+</span></summary><p className="mt-3 text-[17px] text-[#515154]">{a}</p></details>
          ))}
        </div>
      </div>
    </Page>
  );
}
