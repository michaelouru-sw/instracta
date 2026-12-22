import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Btn, Tile } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import { ScrollScale, ScrollFade, ScrubText, CountUp, Parallax } from "@/components/site/motion";
import Showcase from "@/components/site/Showcase";
import Reviews from "@/components/site/Reviews";
import { Art } from "@/components/site/Artefacts";
import { MiniSteps, MiniChecklist, MiniChips, MiniSwatches, MiniAtRisk, MiniBubbles, MiniToolbar } from "@/components/site/Mini";
import { CLIENTS } from "@/lib/site";

// One door per audience: funders, institutions, and people who need tools.
const DOORS = [
  ["Hire us", "Learning design, done for you.", "Courses, Moodle set-up, training and evaluation for donor programmes, companies and universities.", "/services", "See our services", "navy", <MiniChecklist key="b" dark items={["Course design", "Moodle set-up", "Training"]} done={2} />],
  ["Use our tools", "Build, run and track learning.", "Author, LMS, Retain and Moodle plugins.", "/products", "See our products", "teal", <MiniChips key="c" items={["Author", "Theme", "Audit", "Retain", "Nudge"]} />],
  ["Fund us", "Free skills for young Kenyans.", "Sponsor seats in Instracta Reach. We report the results.", "/initiatives", "Become a sponsor", "tan", <MiniSteps key="a" steps={["Fund", "Teach", "Report"]} active={1} />],
];

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden pt-32 md:pt-44 pb-10 text-center">
        <div className="glow-teal absolute left-1/2 -translate-x-1/2 -top-56 w-[900px] h-[620px] pointer-events-none" />
        <div className="glow-tan absolute left-[62%] -top-32 w-[700px] h-[520px] pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-6">
          <ScrollFade>
          <Reveal>
            <h1 className="text-5xl sm:text-6xl md:text-8xl font-bold tracking-[-0.045em] leading-[1.02] text-[#1d1d1f] max-w-5xl mx-auto">Learning that shows its results.</h1>
            <p className="mt-6 text-xl md:text-3xl text-[#515154] leading-snug tracking-tight max-w-3xl mx-auto">We build learning programmes and tools that track what changes.</p>
            <p className="mt-3 text-lg md:text-xl text-[#515154] max-w-3xl mx-auto">A Nairobi team and a network of vetted experts.</p>
            <div className="mt-9 flex flex-wrap gap-3 justify-center">
              <Btn to="/contact">Talk to us</Btn>
              <Btn to="/about" ghost>What we stand for</Btn>
            </div>
          </Reveal>
          </ScrollFade>
          <ScrollScale from={0.9} className="mt-14">
            <figure className="relative m-0 mx-auto max-w-5xl">
              <Reveal className="hidden md:block absolute z-10 -left-10 bottom-[26%] w-[250px]" delay={300}>
                <div className="art-float-b rounded-[24px] bg-white/90 backdrop-blur-xl soft-shadow ring-1 ring-black/[.05] p-5 text-left [&>div:last-child]:pt-4 [&>div:last-child]:mt-0">
                  <div className="text-[11px] font-semibold uppercase tracking-[.12em] text-[#86868b]">Every cohort</div><MiniSteps steps={["Teach", "Measure", "Report"]} active={1} />
                </div>
              </Reveal>
              <Reveal className="hidden md:block absolute z-10 -right-10 top-[14%] w-[250px]" delay={500}>
                <div className="art-float rounded-[24px] bg-white/90 backdrop-blur-xl soft-shadow ring-1 ring-black/[.05] p-5 text-left [&>div:last-child]:pt-4 [&>div:last-child]:mt-0">
                  <div className="text-[11px] font-semibold uppercase tracking-[.12em] text-[#86868b]">What funders get</div><MiniChecklist items={["Completion", "Skills gain"]} done={2} />
                </div>
              </Reveal>
              <img src="/img/hero-team.jpg" alt="Three people looking together at a laptop and smiling" width="1600" height="1067" className="w-full aspect-[16/9] object-cover rounded-[36px] shadow-[0_40px_100px_-30px_rgba(0,0,0,.35)]" />
              <div className="mt-3 md:mt-4 grid grid-cols-3 gap-2 md:gap-4">
                {[["600,000+", "learners trained"], ["10", "happy clients"], ["5", "solutions deployed"]].map(([n, l]) => (
                  <div key={l} className="bg-[#f5f5f7] rounded-2xl px-3 py-3 md:px-6 md:py-5 text-left">
                    <div className="text-xl md:text-4xl font-bold tracking-tight text-[#1A2B4A] leading-none"><CountUp value={n} /></div>
                    <div className="mt-1 text-[11px] md:text-base text-[#515154] leading-tight">{l}</div>
                  </div>
                ))}
              </div>
            </figure>
          </ScrollScale>
        </div>
      </section>

      {/* One statement, read as you scroll */}
      <section className="max-w-4xl mx-auto px-6 py-24 md:py-40">
        <ScrubText as="h2" className="text-3xl md:text-6xl font-bold tracking-[-0.035em] leading-[1.1] text-[#1d1d1f]" text="We open learning to young Kenyans, measure what changes, and leave the skills with local teams." />
      </section>

      {/* Three doors */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-24">
        <Reveal className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-4xl md:text-6xl font-bold tracking-[-0.035em] leading-[1.05]">Three ways to work with us.</h2>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-4">
          {DOORS.map(([tag, h, p, to, cta, tone, vis]) => (
            <Tile key={to} tone={tone} className="min-h-[480px] flex flex-col">
              <span className={`text-[15px] font-semibold ${tone === "navy" ? "text-[#D4A574]" : "text-[#7a4d1f]"}`}>{tag}</span>
              <h3 className="mt-2 text-3xl md:text-4xl font-bold tracking-[-0.03em] leading-[1.08]">{h}</h3>
              <p className={`mt-4 text-lg leading-snug ${tone === "navy" ? "text-white/80" : "text-[#515154]"}`}>{p}</p>
              {vis}
              <Link to={to} className={`group pt-6 inline-flex items-center text-[17px] font-medium ${tone === "navy" ? "text-[#7fcadb]" : "text-[#1A2B4A]"}`}>{cta} <ArrowRight className="ml-1.5 w-5 h-5 group-hover:translate-x-1 transition-transform" /></Link>
            </Tile>
          ))}
        </div>
        <Reveal className="mt-4 rounded-[32px] bg-[#f5f5f7] px-8 py-8 md:px-12 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="text-[15px] font-semibold text-[#7a4d1f]">Experts and bid partners</span>
            <p className="mt-1 text-lg md:text-xl text-[#1d1d1f] font-medium">Bid with us, or join the experts who write and deliver our work.</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/partners" className="inline-flex items-center text-[17px] font-medium text-[#1A2B4A] hover:underline">Partner on a bid <ArrowRight className="ml-1.5 w-5 h-5" /></Link>
            <Link to="/experts" className="inline-flex items-center text-[17px] font-medium text-[#1A2B4A] hover:underline">Join our expert network <ArrowRight className="ml-1.5 w-5 h-5" /></Link>
          </div>
        </Reveal>
      </section>

      {/* Author spotlight */}
      <section className="bg-black text-[#f5f5f7] py-20 md:py-28 overflow-hidden relative">
        <div className="glow-teal absolute -right-40 -top-40 w-[560px] h-[560px] pointer-events-none" />
        <div className="glow-tan absolute -left-40 bottom-[-240px] w-[560px] h-[560px] pointer-events-none" />
        <Art kind="tunnel" dark className="hidden md:block absolute -left-56 -bottom-48 w-[560px] opacity-50 [&_svg]:w-full [&_svg]:h-auto" />
        <div className="relative max-w-6xl mx-auto px-6 text-center">
          <Reveal>
            <span className="text-[15px] font-semibold text-[#D4A574]">New · Instracta Author</span>
            <h2 className="mt-2 text-4xl md:text-7xl font-bold tracking-[-0.04em] leading-[1.04] max-w-4xl mx-auto">Build interactive courses as easily as slides.</h2>
            <p className="mt-5 text-xl md:text-2xl text-[#b9b9be] max-w-2xl mx-auto leading-snug">A desktop authoring app for Mac and Windows. Publish to SCORM, xAPI, cmi5 or HTML5.</p>
            <div className="mt-8 flex flex-wrap gap-3 justify-center">
              <Btn to="/author" light>Learn more</Btn>
              <Link to="/author#try" className="inline-flex items-center px-6 py-3 rounded-full text-[15px] font-medium text-white ring-1 ring-inset ring-white/40 hover:ring-white">Try the sample course</Link>
            </div>
          </Reveal>
          <ScrollScale from={0.82} lift={70} className="art-host relative mt-14">
            <Parallax speed={0.22} className="hidden md:block absolute -right-24 -top-10 w-[440px] opacity-95 pointer-events-none"><Art kind="ring" dark className="[&_svg]:w-full [&_svg]:h-auto" /></Parallax>
            <img src="/img/author/editor.jpg" alt="Instracta Author editor with a course open" width="1600" height="960" className="w-full max-w-5xl mx-auto rounded-[28px] shadow-[0_40px_100px_-20px_rgba(0,0,0,.8)] ring-1 ring-white/10" />
          </ScrollScale>
        </div>
      </section>

      {/* Tools bento */}
      <section className="max-w-6xl mx-auto px-6 py-20 md:py-28">
        <Reveal className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-[15px] font-semibold text-[#7a4d1f]">Instracta tools</span>
          <h2 className="mt-2 text-4xl md:text-6xl font-bold tracking-[-0.035em] leading-[1.05]">Tools that do the work.</h2>
          <p className="mt-4 text-xl text-[#515154] leading-snug">Made for Moodle. Built to help every learner finish.</p>
        </Reveal>
        <div className="grid md:grid-cols-6 gap-4">
          <Tile tone="tan" className="md:col-span-3 min-h-[420px] flex flex-col"><span className="text-[15px] font-semibold text-[#7a4d1f]">Instracta Retain</span><h3 className="mt-2 text-3xl md:text-4xl font-bold tracking-[-0.03em] leading-[1.08]">See who needs help, early.</h3><p className="mt-3 text-lg leading-snug text-[#515154]">Flags students at risk of dropping out, inside Moodle.</p><MiniAtRisk /></Tile>
          <Tile tone="white" className="md:col-span-3 min-h-[420px] flex flex-col"><span className="text-[15px] font-semibold text-[#1F5B6B]">Instracta Nudge</span><h3 className="mt-2 text-3xl md:text-4xl font-bold tracking-[-0.03em] leading-[1.08]">A friendly reminder, on time.</h3><p className="mt-3 text-lg leading-snug text-[#515154]">Reaches learners who are falling behind, based on their activity.</p><MiniBubbles /></Tile>
          <Tile tone="teal" className="md:col-span-2 min-h-[380px] flex flex-col"><h3 className="text-2xl md:text-3xl font-bold tracking-[-0.03em]">Instracta Theme</h3><p className="mt-2 text-[17px] leading-snug text-[#515154]">A clean, accessible Moodle theme. Free.</p><MiniSwatches /></Tile>
          <Tile tone="light" className="md:col-span-2 min-h-[380px] flex flex-col"><h3 className="text-2xl md:text-3xl font-bold tracking-[-0.03em]">Instracta Audit</h3><p className="mt-2 text-[17px] leading-snug text-[#515154]">Checks courses against a quality checklist.</p><MiniChecklist items={["Outcomes stated", "Assessment matches", "Alt text on images"]} done={2} /></Tile>
          <Tile tone="navy" className="md:col-span-2 min-h-[380px] flex flex-col"><h3 className="text-2xl md:text-3xl font-bold tracking-[-0.03em]">Instracta Access</h3><p className="mt-2 text-[17px] leading-snug text-white/80">Accessibility for every learner. Planned.</p><MiniToolbar /></Tile>
        </div>
        <Reveal className="mt-8 text-center"><Link to="/products" className="inline-flex items-center text-[17px] font-medium text-[#1A2B4A] hover:underline">See all products <ArrowRight className="ml-1.5 w-5 h-5" /></Link></Reveal>
      </section>

      <Showcase />

      <Reviews />

      {/* Proof */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-24">
        <Reveal className="rounded-[32px] bg-[#f5f5f7] px-8 py-8 md:px-12 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <p className="text-lg md:text-xl text-[#1d1d1f] font-medium">Our team has worked with {CLIENTS}.</p>
          <Link to="/work" className="inline-flex items-center text-[17px] font-medium text-[#1A2B4A] hover:underline">See sample work <ArrowRight className="ml-1.5 w-5 h-5" /></Link>
        </Reveal>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            ["/img/facilitator.jpg", "A facilitator speaking with learners at a shared desk", "20% center", "Training that sticks", "/services"],
            ["/img/collaboration.jpg", "Three colleagues working through a task on a laptop", "50% center", "Learning by doing", "/initiatives"],
            ["/img/interview.jpg", "A woman in conversation across a desk with a laptop open", "45% center", "Evidence from every cohort", "/work"],
          ].map(([src, alt, pos, cap, to]) => (
            <Reveal key={src}>
              <Link to={to} className="group relative block overflow-hidden rounded-[28px]">
                <img src={src} alt={alt} loading="lazy" width="1600" height="1067" style={{ objectPosition: pos }} className="w-full aspect-[4/3] object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-5 pb-4 pt-12 text-white text-[17px] font-medium inline-flex items-end justify-between">{cap} <ArrowRight className="w-5 h-5 mb-0.5" /></span>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal className="relative mt-20 text-center">
          <Art kind="community" className="mx-auto mb-2 w-[240px] md:w-[300px] [&_svg]:w-full [&_svg]:h-auto" depth={10} />
          <Link to="/about" className="inline-flex items-center text-[17px] font-semibold text-[#1F5B6B] hover:underline">Access · Evidence · Local ownership <ArrowRight className="ml-1.5 w-5 h-5" /></Link>
          <h2 className="mt-4 text-4xl md:text-6xl font-bold tracking-[-0.035em]">Let's talk.</h2>
          <div className="mt-7"><Btn to="/contact">Talk to us</Btn></div>
        </Reveal>
      </section>
    </div>
  );
}
