import { Link } from "react-router-dom";
import { ArrowRight, Globe, Server, GraduationCap, Smartphone, ShieldCheck, Brain, Layers, Landmark, Sparkles } from "lucide-react";
import Reveal from "@/components/site/Reveal";

const ICONS = { "oxfam-novib": Globe, "eswatini-unicef": Landmark, ctbto: Server, "kca-university": GraduationCap, "custom-elearning": Layers, "kca-moodle-app": Smartphone, "course-audit-tool": ShieldCheck, "moodle-ml-backend": Brain, "nexera-learning": Sparkles, "afcfta-elearning": Globe };
const TONES = [
  { bg: "from-[#E8F5F8] to-[#BFE3EB]", text: "text-[#1d1d1f]", sub: "text-[#3d5a63]", kick: "text-[#1F5B6B]" },
  { bg: "from-[#FBF1E5] to-[#EFD2B1]", text: "text-[#1d1d1f]", sub: "text-[#6b5236]", kick: "text-[#7a4d1f]" },
  { bg: "from-[#23385C] to-[#1A2B4A]", text: "text-white", sub: "text-white/80", kick: "text-[#D4A574]" },
  { bg: "from-[#f5f5f7] to-[#e5e7ec]", text: "text-[#1d1d1f]", sub: "text-[#515154]", kick: "text-[#7a4d1f]" },
];

// Apple-style product tile: tinted gradient, headline, big result, screenshot bleeding off the bottom.
export default function WorkCard({ w, i = 0, className = "" }) {
  const t = TONES[i % TONES.length];
  const Icon = ICONS[w.slug] || Layers;
  const stat = (w.results && w.results[0]) || w.metric;
  return (
    <Reveal className={className} style={{ transitionDelay: `${(i % 2) * 90}ms` }}>
      <Link to={`/work/${w.slug}`} className={`group relative flex flex-col h-full min-h-[560px] overflow-hidden rounded-[32px] bg-gradient-to-br ${t.bg} ${t.text} transition duration-500 hover:-translate-y-1 hover:shadow-[0_30px_70px_-25px_rgba(0,0,0,.45)]`}>
        <div className="p-8 md:p-10 pb-0 relative z-10">
          <span className={`text-[15px] font-semibold ${t.kick}`}>{w.year} · {w.sector}</span>
          {w.basis && <span className={`block mt-1 text-[13px] font-medium ${t.sub}`}>{w.basis}</span>}
          <h2 className="mt-2 text-3xl md:text-[34px] font-bold tracking-[-0.03em] leading-[1.08]">{w.title}</h2>
          <p className={`mt-2 text-[17px] ${t.sub}`}>{w.client}</p>
          <p className="mt-4 text-xl font-semibold tracking-tight">{stat}</p>
        </div>
        <div className="relative mt-8 flex-1 min-h-[250px]">
          {w.image ? (
            <img src={w.image.src} alt={w.image.alt} loading="lazy" className="absolute left-8 right-8 top-0 w-[calc(100%-4rem)] h-[110%] object-cover object-top rounded-t-[20px] shadow-[0_24px_60px_-12px_rgba(0,0,0,.45)] ring-1 ring-black/10 transition duration-700 group-hover:-translate-y-2 group-hover:scale-[1.02]" />
          ) : (
            <div className="absolute inset-x-8 top-0 bottom-0 rounded-t-[20px] bg-white/60 backdrop-blur ring-1 ring-black/5 flex items-center justify-center">
              <Icon className="w-24 h-24 text-[#5AB3C6] transition duration-700 group-hover:scale-110" strokeWidth={1.1} />
            </div>
          )}
        </div>
        <span className={`absolute right-6 top-6 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full ${t.bg.includes("23385C") ? "bg-white/15" : "bg-black/5"} transition group-hover:translate-x-1`}><ArrowRight className="w-5 h-5" /></span>
      </Link>
    </Reveal>
  );
}
