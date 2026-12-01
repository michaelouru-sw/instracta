import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Page, Btn } from "@/components/site/parts";
import { CLIENTS, PORTFOLIO_URL } from "@/lib/site";

// One door per audience: funders, institutions, and people who need tools.
const DOORS = [
  ["Fund us", "Free skills for young Kenyans", "Sponsor seats in Instracta Reach. We report the results.", "/initiatives", "Become a sponsor"],
  ["Hire us", "Learning design, done for you", "Courses, Moodle set-up, training and evaluation for institutions and NGOs.", "/services", "See our services"],
  ["Use our tools", "Build, run and track learning", "Builder, LMS, Retain and Moodle plugins.", "/products", "See our products"],
];

export default function Home() {
  return (
    <Page>
      <div className="grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-14 items-center">
        <div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[#1A2B4A] leading-[1.08]">Learning that shows its results.</h1>
          <p className="mt-6 text-xl text-gray-500 leading-relaxed">We build learning programmes and tools that track what changes.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Btn to="/contact">Talk to us</Btn>
            <Btn to="/stand" ghost>What we stand for</Btn>
          </div>
        </div>
        <figure className="relative m-0">
          <img src="/img/hero-team.jpg" alt="Three people looking together at a laptop and smiling" width="1600" height="1067" className="w-full aspect-[4/3] object-cover rounded-3xl" />
          <span className="absolute left-4 bottom-4 bg-white rounded-xl px-2.5 py-2 shadow-md">
            <img src="/instracta-logo.png" alt="Instracta" className="h-7 w-auto" />
          </span>
        </figure>
      </div>

      {/* Three doors */}
      <div className="mt-16 grid md:grid-cols-3 gap-6">
        {DOORS.map(([tag, h, p, to, cta]) => (
          <Link key={to} to={to} className="group flex flex-col rounded-2xl border border-gray-200 p-7 hover:border-[#5AB3C6] hover:shadow-sm transition">
            <span className="text-xs uppercase tracking-[0.2em] text-[#5AB3C6] font-semibold">{tag}</span>
            <h2 className="mt-3 text-xl font-semibold text-[#1A2B4A]">{h}</h2>
            <p className="mt-2 text-gray-500 text-sm leading-relaxed">{p}</p>
            <span className="mt-5 inline-flex items-center text-sm font-medium text-[#1A2B4A]">{cta} <ArrowRight className="ml-1.5 w-4 h-4 group-hover:translate-x-1 transition-transform" /></span>
          </Link>
        ))}
      </div>

      {/* Proof */}
      <div className="mt-6 rounded-2xl bg-[#F7F8FA] px-7 py-6 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <p className="text-sm text-gray-600">Past clients include {CLIENTS}.</p>
        <a href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#1A2B4A] underline">See sample work</a>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-5">
        {[
          ["/img/facilitator.jpg", "A facilitator speaking with learners at a shared desk", "20% center"],
          ["/img/collaboration.jpg", "Three colleagues working through a task on a laptop", "50% center"],
          ["/img/interview.jpg", "A woman in conversation across a desk with a laptop open", "45% center"],
        ].map(([src, alt, pos]) => (
          <img key={src} src={src} alt={alt} loading="lazy" width="1600" height="1067" style={{ objectPosition: pos }} className="w-full aspect-[4/3] object-cover rounded-2xl" />
        ))}
      </div>

      {/* Brand line + one contact action */}
      <div className="mt-16 text-center">
        <Link to="/stand" className="text-sm uppercase tracking-[0.2em] text-[#1F5B6B] font-semibold hover:underline">Access · Evidence · Local ownership</Link>
        <div className="mt-6"><Btn to="/contact">Talk to us</Btn></div>
      </div>
    </Page>
  );
}
