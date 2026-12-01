import { Link } from "react-router-dom";

export const authInput = "mt-1.5 w-full h-12 rounded-2xl bg-white px-4 text-[15px] ring-1 ring-inset ring-black/10 focus:ring-2 focus:ring-[#1A2B4A] outline-none placeholder:text-[#a1a1a6]";
export const authBtn = "w-full h-12 rounded-2xl bg-[#1A2B4A] hover:bg-[#23385C] disabled:opacity-60 text-white text-[15px] font-medium transition-colors inline-flex items-center justify-center gap-2";

export default function AuthShell({ title, sub, children, foot }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1fr_1.05fr] bg-[#fbfbfd]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" className="inline-flex items-center gap-2.5 w-fit">
          <img src="/instracta-logo.png" alt="" className="h-7 w-auto" />
          <span className="text-lg font-semibold tracking-tight text-[#1A2B4A]">Instracta</span>
        </Link>
        <div className="flex-1 flex items-center">
          <div className="w-full max-w-sm mx-auto py-12">
            <h1 className="text-[34px] leading-tight font-semibold tracking-tight text-[#1d1d1f]">{title}</h1>
            {sub && <p className="mt-2 text-[15px] text-[#6e6e73]">{sub}</p>}
            <div className="mt-8">{children}</div>
            {foot && <p className="mt-8 text-sm text-[#6e6e73]">{foot}</p>}
          </div>
        </div>
      </div>
      <div className="hidden lg:flex relative overflow-hidden bg-[#1A2B4A] text-white p-14 items-end">
        <div className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full bg-[#5AB3C6]/25 blur-3xl" />
        <div className="absolute bottom-0 -left-20 w-[28rem] h-[28rem] rounded-full bg-[#D4A574]/20 blur-3xl" />
        <div className="relative max-w-md">
          <p className="text-[15px] font-semibold text-[#D4A574]">One account</p>
          <p className="mt-3 text-4xl font-semibold tracking-tight leading-[1.1]">Everything you have with Instracta, in one place.</p>
          <ul className="mt-8 space-y-3 text-[16px] text-white/75">
            <li>Funders: reports, reach and impact.</li>
            <li>Subscribers: licence keys, plan and invoices.</li>
            <li>Our team: funders, subscribers and billing.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
