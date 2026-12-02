import { Link } from "react-router-dom";
import { ShieldCheck, KeyRound, Users } from "lucide-react";
import { Art } from "@/components/site/Artefacts";

export const authInput = "mt-1.5 w-full h-12 rounded-2xl bg-white px-4 text-[15px] text-[#1d1d1f] ring-1 ring-inset ring-black/15 focus:ring-2 focus:ring-[#1A2B4A] outline-none placeholder:text-[#6e6e73]";
export const authBtn = "w-full h-12 rounded-2xl bg-[#1A2B4A] hover:bg-[#23385C] disabled:opacity-60 text-white text-[15px] font-medium transition-colors inline-flex items-center justify-center gap-2";

const ROLES = [
  [ShieldCheck, "Funders", "Reports, reach and impact."],
  [KeyRound, "Subscribers", "Licence keys, plan and invoices."],
  [Users, "Our team", "Funders, subscribers and billing."],
];

export default function AuthShell({ title, sub, children, foot }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1fr_1.05fr] bg-[#fbfbfd]">
      <div className="relative overflow-hidden flex flex-col px-6 py-8 sm:px-12">
        <div className="absolute -left-40 -top-40 w-[420px] h-[420px] rounded-full bg-[#5AB3C6]/15 blur-3xl pointer-events-none" />
        <Link to="/" className="relative inline-flex items-center gap-2.5 w-fit">
          <img src="/instracta-logo.png" alt="" className="h-7 w-auto" />
          <span className="text-lg font-semibold tracking-tight text-[#1A2B4A]">Instracta</span>
        </Link>
        <div className="relative flex-1 flex items-center">
          <div className="w-full max-w-sm mx-auto py-12">
            <h1 className="text-[34px] leading-tight font-semibold tracking-tight text-[#1d1d1f]">{title}</h1>
            {sub && <p className="mt-2 text-[16px] text-[#515154]">{sub}</p>}
            <div className="mt-8">{children}</div>
            {foot && <p className="mt-8 text-sm text-[#515154]">{foot}</p>}
          </div>
        </div>
      </div>
      <div className="hidden lg:flex relative overflow-hidden bg-[#0d1a30] text-white p-14 items-end">
        <div className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full bg-[#5AB3C6]/25 blur-3xl" />
        <div className="absolute bottom-0 -left-20 w-[28rem] h-[28rem] rounded-full bg-[#D4A574]/20 blur-3xl" />
        <Art kind="ring" dark depth={26} className="absolute -right-32 -top-24 w-[640px] opacity-95" />
        <Art kind="tunnel" dark depth={14} className="absolute -left-48 -bottom-56 w-[560px] opacity-45" />
        <div className="relative max-w-md">
          <p className="text-[15px] font-semibold text-[#E8B98A]">One account</p>
          <p className="mt-3 text-4xl font-semibold tracking-tight leading-[1.1]">Everything you have with Instracta, in one place.</p>
          <ul className="mt-8 space-y-3">
            {ROLES.map(([Icon, h, p]) => (
              <li key={h} className="flex items-center gap-4 rounded-2xl bg-white/[0.08] ring-1 ring-inset ring-white/20 backdrop-blur-md px-4 py-3.5">
                <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0"><Icon className="w-5 h-5 text-[#E8B98A]" strokeWidth={1.7} /></span>
                <span><span className="block text-[16px] font-semibold text-white">{h}</span><span className="block text-[15px] text-white/80">{p}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
