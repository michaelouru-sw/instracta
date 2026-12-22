import Showcase from "@/components/site/Showcase";
import PinnedStory from "@/components/site/PinnedStory";
import { useEffect } from "react";
import { useLocation, Link } from "react-router-dom";
import { Btn, Chip, Tile } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";

// No card checkout for now: licences are sold by M-Pesa or bank transfer against an invoice.
// Each Get button opens the contact form with the licence topic and plan filled in.
const licence = (plan) => `/contact?topic=licence&plan=${encodeURIComponent(plan)}`;
const RELEASES = "https://github.com/michaelouru-sw/instracta-releases/releases/latest";

const PLANS = [
  ["Pro", "For one designer working on up to two computers.", "$99", "2 device activations", false],
  ["Team", "For a small L&D team or agency.", "$399", "5 device activations", true],
  ["Institution", "For universities, training centres and large departments.", "$1,999", "50 device activations", false],
];
const FORMATS = [["SCORM 1.2", "LMS"], ["SCORM 2004", "LMS"], ["xAPI", "LRS"], ["cmi5", "LMS"], ["HTML5", "Web"], ["Offline PWA", "App"], ["PowerPoint", "Export"], ["MP4 video", "Export"]];
const FAQ = [
  ["Is there a free trial?", "The free edition never expires. You can open courses, edit text, check spelling and preview. Building new content and exporting need a paid licence."],
  ["How do I pay?", "Choose a plan and send us the form. We email an invoice, payable by M-Pesa or bank transfer. Your licence key is emailed once the payment arrives."],
  ["How does licensing work?", "You receive a licence key after payment. Enter it under Help → Activate licence. The app checks in periodically and keeps working offline for up to 14 days between checks."],
  ["How many computers can I use?", "Pro allows 2 devices, Team 5 and Institution 50. You can deactivate a device inside the app to free its seat."],
  ["Which LMS can I publish to?", "Any LMS that accepts SCORM 1.2, SCORM 2004, xAPI or cmi5, including Moodle, Canvas and Blackboard. You can also publish HTML5 or an offline web app."],
  ["What happens when my year ends?", "We send a renewal invoice before your year ends, and nothing renews unless you pay it. If a licence lapses, the app returns to the free edition. Your course files stay yours and open normally."],
  ["Do I need the AI features?", "No. They are optional and use your own Anthropic API key, which stays encrypted on your computer."],
];
const COMPARE = [["Open and view courses", 1, 1], ["Edit text and correct spelling", 1, 1], ["Preview courses", 1, 1], ["Save your work", 1, 1], ["Add slides, objects and media", 0, 1], ["Quizzes, triggers, layers, simulations", 0, 1], ["Instructional design tools", 0, 1], ["Publish and export (SCORM, xAPI, cmi5, HTML5 and more)", 0, 1]];

const SecH = ({ kick, title, lead, dark }) => (
  <Reveal className="max-w-3xl mx-auto text-center mb-12 md:mb-14">
    <span className={`text-[15px] font-semibold ${dark ? "text-[#D4A574]" : "text-[#7a4d1f]"}`}>{kick}</span>
    <h2 className="mt-2 text-4xl md:text-6xl font-bold tracking-[-0.04em] leading-[1.05]">{title}</h2>
    {lead && <p className={`mt-4 text-xl md:text-2xl leading-snug tracking-tight ${dark ? "text-[#b9b9be]" : "text-[#515154]"}`}>{lead}</p>}
  </Reveal>
);
const T = ({ children }) => <h3 className="text-2xl md:text-[28px] font-bold tracking-[-0.025em] leading-[1.1]">{children}</h3>;
const P = ({ children, dark }) => <p className={`mt-2 text-[17px] leading-snug ${dark ? "text-white/80" : "text-[#515154]"}`}>{children}</p>;

export default function Author() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" }), 80);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden pt-32 md:pt-44 pb-10 text-center">
        <div className="glow-teal absolute left-1/2 -translate-x-1/2 -top-56 w-[900px] h-[620px] pointer-events-none" />
        <div className="glow-tan absolute left-[62%] -top-32 w-[700px] h-[520px] pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-6">
          <Reveal>
            <span className="text-[15px] font-semibold text-[#7a4d1f]">Rapid eLearning authoring for Mac and Windows</span>
            <h1 className="mt-2 text-5xl sm:text-6xl md:text-8xl font-bold tracking-[-0.045em] leading-[1.02] max-w-5xl mx-auto">Build interactive courses as easily as slides.</h1>
            <p className="mt-6 text-xl md:text-3xl text-[#515154] leading-snug tracking-tight max-w-3xl mx-auto">A familiar ribbon, real interactivity and instructional-design tools built in. Publish to your LMS as SCORM, xAPI or cmi5, or as plain HTML5.</p>
            <div className="mt-9 flex flex-wrap gap-3 justify-center">
              <a href={RELEASES} className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium bg-[#D4A574] text-[#2b1a05] hover:bg-[#dcb184] transition">Download free</a>
              <Btn to="/author#pricing" ghost>See pricing</Btn>
            </div>
            <p className="mt-4 text-sm text-[#515154]">Free edition lets you view, edit text, spell-check and preview. No card needed.</p>
          </Reveal>
          <Reveal className="mt-14">
            <img src="/img/author/editor.jpg" alt="Instracta Author editor with the sample course open" width="1600" height="960" className="w-full max-w-5xl mx-auto rounded-[28px] shadow-[0_40px_100px_-20px_rgba(0,0,0,.35)] ring-1 ring-black/[.06]" />
          </Reveal>
          <Reveal className="mt-12 flex flex-wrap justify-center gap-x-16 gap-y-6">
            {[["8", "export formats"], ["15+", "question types"], ["WCAG 2.2", "AA checker built in"], ["0", "per-learner fees"]].map(([b, s]) => (
              <div key={s}><div className="text-4xl font-bold tracking-[-0.03em]">{b}</div><div className="text-sm text-[#515154]">{s}</div></div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Try it */}
      <section id="try" className="bg-[#f5f5f7] py-24 md:py-32 mt-16 scroll-mt-14">
        <div className="max-w-6xl mx-auto px-6">
          <SecH kick="Try it now" title="This course was built in Instracta Author." lead="Click through it. Reveal cards, drag and match, make a choice in a scenario, answer graded questions and watch video. No code." />
          <Reveal className="max-w-5xl mx-auto">
            <div className="aspect-[16/10] rounded-[28px] overflow-hidden bg-[#f5f5f7] shadow-[0_40px_100px_-24px_rgba(0,0,0,.4)] ring-1 ring-black/[.06]">
              <iframe src="/author-demo/index.html" title="Design Learning That Sticks, a sample course built with Instracta Author" loading="lazy" allowFullScreen className="w-full h-full border-0 block" />
            </div>
            <p className="mt-4 text-center text-sm text-[#515154]">Published as plain HTML5. The same course also exports to SCORM, xAPI and cmi5.</p>
          </Reveal>
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[["course-cover", "Branded cover"], ["course-habits", "Click to reveal"], ["course-match", "Drag and match"], ["course-scenario", "Video"]].map(([f, c]) => (
              <Reveal as="figure" key={f} className="m-0">
                <img src={`/img/author/${f}.jpg`} alt={c} loading="lazy" className="w-full rounded-[20px] shadow-[0_1px_2px_rgba(0,0,0,.04),0_18px_40px_rgba(0,0,0,.07)]" />
                <figcaption className="mt-2.5 text-sm text-center text-[#515154]">{c}</figcaption>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="max-w-6xl mx-auto px-6 py-24 md:py-32">
        <SecH kick="Why Instracta Author" title="Everything a course needs. One desktop app." lead="Storyline-class interactivity without the learning curve or the per-seat price." />
        <div className="grid md:grid-cols-2 gap-4">
          <Tile tone="white" className="min-h-[340px] flex flex-col">
            <T>A ribbon you already know.</T><P>Home, Insert, Design, Animations, Interact, Quiz and Publish. Press Cmd/Ctrl+K and ask for any command.</P>
            <div className="mt-auto pt-7">
              <div className="flex gap-0.5 bg-[#f5f5f7] rounded-2xl p-1.5 text-[11px] font-semibold text-[#515154] whitespace-nowrap overflow-hidden">
                {["Home", "Insert", "Design", "Animations", "Interact", "Quiz", "Publish"].map((x) => <span key={x} className={`px-2.5 py-1.5 rounded-lg ${x === "Design" ? "bg-white text-[#1d1d1f] shadow" : ""}`}>{x}</span>)}
              </div>
              <div className="mt-3 bg-white rounded-2xl shadow-lg px-4 py-3 text-sm text-[#515154] flex justify-between"><span>Tell me what you want to do…</span><kbd className="text-[#424245] bg-[#f0f0f3] rounded px-1.5 text-xs">⌘K</kbd></div>
            </div>
          </Tile>
          <Tile tone="navy" className="min-h-[340px] flex flex-col">
            <T>Real interactivity.</T><P dark>Layers, states, triggers with conditions, variables, drag-and-drop and lightboxes.</P>
            <div className="mt-auto pt-7 flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f]">
              {[["Click card", "bg-white"], ["If score > 50", "bg-[#1A2B4A] !text-white ring-1 ring-white/40"], ["Show layer", "bg-[#D4A574]"], ["Next slide", "bg-[#5AB3C6] !text-[#0b2530]"]].map(([x, c], i) => (
                <span key={x} className="contents"><span className={`rounded-xl px-3 py-2.5 whitespace-nowrap ${c}`}>{x}</span>{i < 3 && <span className="text-white/50">→</span>}</span>
              ))}
            </div>
          </Tile>
          <Tile tone="teal" className="min-h-[340px] flex flex-col">
            <T>Instructional design, built in.</T><P>Objectives, storyboard, coverage matrix and pilot analytics sit next to your slides.</P>
            <div className="mt-auto pt-7 space-y-3">
              {[["Objective 1", 92], ["Objective 2", 68], ["Objective 3", 100]].map(([n, w]) => (
                <div key={n} className="flex items-center gap-3 text-sm font-semibold text-[#424245]"><span className="w-24 shrink-0">{n}</span><span className="flex-1 h-2.5 rounded-full bg-white/70 overflow-hidden"><span className="block h-full rounded-full bg-[#5AB3C6]" style={{ width: `${w}%` }} /></span></div>
              ))}
            </div>
          </Tile>
          <Tile tone="white" className="min-h-[340px] flex flex-col">
            <T>Accessibility first.</T><P>WCAG 2.2 AA checker, reading-order editor, captions and a learner accessibility panel.</P>
            <div className="mt-auto pt-7 flex justify-center"><div className="w-32 h-32 rounded-full flex items-center justify-center" style={{ background: "conic-gradient(#2FA36B 0 94%, #e5e5ea 0)" }}><div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center"><span className="text-3xl font-bold tracking-tighter">94</span><span className="text-[11px] font-semibold text-[#515154]">AA score</span></div></div></div>
          </Tile>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-[#f5f5f7] py-24 md:py-32 scroll-mt-14">
        <div className="max-w-6xl mx-auto px-6">
          <SecH kick="Features" title="From a quick check to a full simulation." />
          <div className="grid md:grid-cols-6 gap-4">
            <Tile tone="white" className="md:col-span-4 min-h-[300px] flex flex-col !shadow-none">
              <T>Objects and timeline.</T><P>Text, shape, button, image, video, audio, web object, hotspot, slider, dial, drag item and drop zone, each with its own start, duration and animation.</P>
              <div className="mt-auto pt-7 space-y-2">
                {[["Title", 0, 40, "#1A2B4A"], ["Video", 12, 70, "#5AB3C6"], ["Button", 55, 40, "#D4A574"]].map(([n, l, w, c]) => (
                  <div key={n} className="flex items-center gap-3 text-xs font-semibold text-[#515154]"><span className="w-14">{n}</span><span className="relative flex-1 h-5 rounded-md bg-[#f0f0f3]"><span className="absolute top-0 h-full rounded-md" style={{ left: `${l}%`, width: `${w}%`, background: c }} /></span></div>
                ))}
              </div>
            </Tile>
            <Tile tone="white" className="md:col-span-2 min-h-[300px] flex flex-col !shadow-none">
              <T>Questions and quizzes.</T><P>Every common type, with banks and a results slide.</P>
              <div className="mt-auto pt-6 space-y-2 text-sm font-semibold">
                {[["Re-reading the notes", 0], ["Trying to recall it first", 1], ["Highlighting key lines", 0]].map(([x, ok]) => (
                  <div key={x} className={`rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 ${ok ? "bg-[#e4f5ec] text-[#16714a]" : "bg-[#f5f5f7]"}`}><i className={`w-4 h-4 rounded-full border-2 ${ok ? "bg-[#2FA36B] border-[#2FA36B]" : "border-[#c7c7cc]"}`} />{x}</div>
                ))}
              </div>
            </Tile>
            <Tile tone="black" className="md:col-span-2 min-h-[280px] flex flex-col">
              <T>Engage.</T><P dark>Points, levels, badges and pause-and-ask video.</P>
              <div className="mt-auto pt-6 flex gap-2.5 flex-wrap">{[["240", "points"], ["Lv 3", "Practitioner"], ["2", "badges"]].map(([b, s]) => <div key={s} className="rounded-2xl bg-white/10 px-4 py-3 text-xs text-[#b9b9be]"><b className="block text-2xl text-white tracking-tight">{b}</b>{s}</div>)}</div>
            </Tile>
            <Tile tone="white" className="md:col-span-2 min-h-[280px] flex flex-col !shadow-none">
              <T>Player designer.</T><P>Brand the player your learners see.</P>
              <div className="mt-auto pt-6">
                <div className="flex gap-2.5 mb-4">{["#1A2B4A", "#5AB3C6", "#D4A574", "#7B61D9"].map((c) => <i key={c} className="w-10 h-10 rounded-full ring-1 ring-black/10" style={{ background: c }} />)}</div>
                <div className="flex items-center gap-3 bg-[#f5f5f7] rounded-full pl-4 pr-1.5 py-1.5 text-xs font-semibold text-[#515154]">‹ Back <span>3 / 12</span><span className="ml-auto bg-[#D4A574] text-[#2b1a05] rounded-full px-4 py-1.5">Next ›</span></div>
              </div>
            </Tile>
            <Tile tone="tan" className="md:col-span-2 min-h-[280px] flex flex-col">
              <T>Mobile ready.</T><P>Portrait layouts with per-object overrides.</P>
              <div className="mt-auto pt-6 h-40 overflow-hidden flex justify-center"><div className="w-32 h-60 rounded-[26px] bg-white ring-[6px] ring-[#1d1d1f] p-3 shadow-xl"><div className="h-16 rounded-xl bg-gradient-to-br from-[#5AB3C6] to-[#1A2B4A]" /><div className="mt-3 h-2 rounded bg-[#e5e5ea] w-4/5" /><div className="mt-2 h-2 rounded bg-[#e5e5ea] w-3/5" /><div className="mt-4 h-6 rounded-full bg-[#D4A574]" /></div></div>
            </Tile>
            <Tile tone="white" className="md:col-span-2 min-h-[260px] flex flex-col !shadow-none">
              <T>Bring your content.</T><P>Import PowerPoint and Storyline files. Start from templates.</P>
              <div className="mt-auto pt-6 flex gap-2.5">{[[".pptx", "PowerPoint"], [".story", "Storyline"]].map(([a, b]) => <div key={a} className="flex-1 rounded-2xl bg-[#f5f5f7] py-4 text-center text-sm font-bold">{a}<small className="block font-medium text-[#515154] text-xs mt-0.5">{b}</small></div>)}</div>
            </Tile>
            <Tile tone="white" className="md:col-span-2 min-h-[260px] flex flex-col !shadow-none">
              <T>Capture and media.</T><P>Record software simulations (Show me, Try me, Test me). Trim video, add captions and generate narration.</P>
              <div className="mt-auto pt-6"><div className="flex items-center gap-3 bg-[#f5f5f7] rounded-2xl px-4 py-3.5 text-sm font-semibold"><i className="w-3.5 h-3.5 rounded-full bg-[#ff3b30] shadow-[0_0_0_5px_rgba(255,59,48,.2)]" />Recording simulation · 00:42</div></div>
            </Tile>
            <Tile tone="white" className="md:col-span-2 min-h-[260px] flex flex-col !shadow-none">
              <T>Translate.</T><P>Export XLIFF 1.2, send it to a translator or CAT tool, and import the result back.</P>
              <div className="mt-auto pt-6 flex flex-wrap gap-2">{["English", "Français", "Kiswahili", "العربية", "Español", "Português"].map((l) => <span key={l} className="bg-[#f5f5f7] rounded-xl px-3 py-2 text-[13px] font-semibold">{l}</span>)}</div>
            </Tile>
            <Tile tone="white" className="md:col-span-6 !shadow-none grid md:grid-cols-2 gap-8 items-center">
              <div><T>AI assistant, optional.</T><P>Bring your own Anthropic API key, stored encrypted on your computer. Draft a course from an outline, write a quiz from a slide, add alt text and narration scripts, translate.</P></div>
              <div className="rounded-2xl bg-gradient-to-br from-[#f3efff] to-[#e8f6fb] p-5 text-[15px] text-[#424245]"><b className="text-[#5a41b5]">✦ Draft</b><br />“Create a 5-slide course on safe lifting with a scenario and a 3-question quiz.”</div>
            </Tile>
          </div>
        </div>
      </section>

      {/* Instructional design */}
      <section className="max-w-6xl mx-auto px-6 py-24 md:py-32 grid md:grid-cols-[1fr_1.1fr] gap-12 md:gap-16 items-center">
        <Reveal>
          <span className="text-[15px] font-semibold text-[#7a4d1f]">Instructional design</span>
          <h2 className="mt-2 text-4xl md:text-6xl font-bold tracking-[-0.04em] leading-[1.05]">Plan it. Build it. Prove it works.</h2>
          <p className="mt-5 text-xl md:text-2xl text-[#515154] leading-snug">Most authoring tools start at the slide. Instracta Author starts at the learning objective.</p>
          <ul className="mt-7 space-y-3.5 text-lg">
            {["Write objectives with Bloom levels and tag slides to them", "Build slides straight from a storyboard table", "See objective coverage and get warned before export", "Send a single-file review pack to stakeholders", "Analyse pilot results: difficulty, pass and fail rates"].map((x) => (
              <li key={x} className="flex gap-3"><span className="mt-1 w-5 h-5 rounded-full bg-[#1A2B4A] text-white text-[11px] flex items-center justify-center shrink-0">✓</span>{x}</li>
            ))}
          </ul>
        </Reveal>
        <Reveal><img src="/img/author/templates.jpg" alt="Template library: compliance, onboarding, microlearning, quiz, branching scenario" width="950" height="810" loading="lazy" className="w-full h-auto rounded-[28px] shadow-[0_30px_70px_-20px_rgba(0,0,0,.3)]" /></Reveal>
      </section>

      {/* Publish */}
      <section className="relative overflow-hidden bg-black text-[#f5f5f7] py-24 md:py-32">
        <div className="relative max-w-6xl mx-auto px-6">
          <SecH dark kick="Publish" title="Works with the LMS you already use." lead="One course, many outputs. Moodle, Canvas, Blackboard, TalentLMS and any system that accepts these standards." />
          <Reveal className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {FORMATS.map(([a, b]) => <div key={a} className="rounded-[22px] bg-[#1c1c1e] py-7 px-3 text-center text-lg font-bold tracking-tight">{a}<small className="block text-[13px] font-medium text-[#b9b9be] mt-1">{b}</small></div>)}
          </Reveal>
        </div>
      </section>

      {/* Pricing */}
      <PinnedStory heading="Author it. Track it." steps={[{ label: "Build", title: "Design it like slides.", text: "Place text, video and quizzes on a canvas with a timeline.", screen: "author" }, { label: "Publish", title: "Send it anywhere.", text: "Export to SCORM, xAPI, cmi5 or HTML5 for your LMS.", screen: "learner" }, { label: "Track", title: "See how learners do.", text: "Follow completion and scores once the course is live.", screen: "cohort" }]} />

      <section id="pricing" className="max-w-6xl mx-auto px-6 py-24 md:py-32 scroll-mt-14">
        <SecH kick="Pricing" title="Simple yearly pricing. No per-learner fees." lead="All paid plans include every feature. Plans differ only by how many devices can be activated. Prices in US dollars; tax is added to the invoice where it applies." />
        <div className="grid md:grid-cols-3 gap-4">
          {PLANS.map(([n, who, price, dev, feat]) => (
            <Reveal key={n} className={`relative rounded-[32px] p-9 flex flex-col ${feat ? "bg-[#1A2B4A] text-white shadow-[0_30px_70px_-20px_rgba(26,43,74,.6)]" : "bg-white soft-shadow"}`}>
              {feat && <span className="absolute -top-3 left-8 bg-[#D4A574] text-[#2b1a05] text-xs font-bold px-3.5 py-1 rounded-full">Most popular</span>}
              <h3 className="text-2xl font-bold tracking-tight">{n}</h3>
              <p className={`mt-1.5 mb-5 min-h-[52px] ${feat ? "text-white/80" : "text-[#515154]"}`}>{who}</p>
              <div className="text-6xl font-bold tracking-[-0.045em] leading-none">{price}<small className={`text-lg font-medium tracking-normal ${feat ? "text-white/80" : "text-[#515154]"}`}> / year</small></div>
              <ul className="my-7 space-y-2.5 flex-1">{["All features and all export formats", dev].map((x) => <li key={x} className="flex gap-2.5 text-base"><span className="mt-0.5 w-4 h-4 rounded-full bg-[#5AB3C6] text-white text-[10px] flex items-center justify-center shrink-0">✓</span>{x}</li>)}</ul>
              <Link to={licence(n)} className={`text-center rounded-full py-3 text-[15px] font-medium transition active:scale-[.97] ${feat ? "bg-[#D4A574] text-[#2b1a05] hover:bg-[#dcb184]" : "bg-[#1A2B4A] text-white hover:bg-[#23385C]"}`}>Get {n}</Link>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-[#515154]">Pay by M-Pesa or bank transfer. We email your invoice, then your licence key once the payment arrives.</p>

        <Reveal className="mt-14">
          <h3 className="text-3xl font-bold tracking-[-0.03em] mb-5">Free edition vs paid</h3>
          <div className="rounded-[28px] bg-white soft-shadow overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-[#f5f5f7] text-sm text-[#515154]"><tr><th className="px-6 py-4 font-semibold">What you can do</th><th className="px-6 py-4 font-semibold">Free</th><th className="px-6 py-4 font-semibold">Paid</th></tr></thead>
              <tbody>{COMPARE.map(([x, f, p]) => (
                <tr key={x} className="border-t border-[#ececf0]"><td className="px-6 py-4">{x}</td><td className={`px-6 py-4 font-bold ${f ? "text-[#1c7a4e]" : "text-[#515154]"}`}>{f ? "Yes" : "No"}</td><td className={`px-6 py-4 font-bold ${p ? "text-[#1c7a4e]" : "text-[#515154]"}`}>{p ? "Yes" : "No"}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </Reveal>
      </section>

      {/* Download */}
      <section id="download" className="bg-[#f5f5f7] py-20 md:py-28 scroll-mt-14">
        <div className="max-w-6xl mx-auto px-6">
          <Reveal className="relative overflow-hidden rounded-[40px] bg-black text-white text-center px-6 py-20">
            <div className="glow-teal absolute -right-24 -top-40 w-[520px] h-[520px] pointer-events-none" />
            <div className="glow-tan absolute -left-24 -bottom-52 w-[520px] h-[520px] pointer-events-none" />
            <div className="relative">
              <h2 className="text-4xl md:text-6xl font-bold tracking-[-0.04em]">Download Instracta Author.</h2>
              <p className="mt-4 text-xl text-[#b9b9be] max-w-xl mx-auto leading-snug">Free to install on Mac and Windows. Activate a licence key any time to unlock building and publishing.</p>
              <div className="mt-8 flex flex-wrap gap-3 justify-center">
                <a href={RELEASES} className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium bg-[#D4A574] text-[#2b1a05] hover:bg-[#dcb184] transition">Download for Mac (Apple Silicon)</a>
                <a href={RELEASES} className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium text-white ring-1 ring-inset ring-white/50 hover:ring-white transition">Download for Windows (x64)</a>
              </div>
              <p className="mt-6 text-sm text-[#8e8e93] max-w-xl mx-auto">First launch may show a one-time security prompt: on Mac right-click the app and choose Open; on Windows choose More info, then Run anyway.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-6 py-24 md:py-32 scroll-mt-14">
        <Reveal><h2 className="text-4xl md:text-5xl font-bold tracking-[-0.04em] mb-8">Questions.</h2></Reveal>
        <div className="space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group rounded-[22px] bg-white soft-shadow px-6 py-5">
              <summary className="cursor-pointer list-none flex justify-between items-center text-lg font-semibold tracking-tight">{q}<span className="text-2xl text-[#515154] group-open:rotate-45 transition-transform">+</span></summary>
              <p className="mt-3 text-[#515154] leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 flex items-center gap-3"><Chip>Made in Nairobi</Chip><span className="text-sm text-[#515154]">By Instracta eLearning Solutions.</span></div>
      </section>
    </div>
  );
}
