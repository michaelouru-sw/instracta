import { useState } from "react";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";

const navLinks = [
  { label: "Initiatives", href: "/initiatives" },
  { label: "Services", href: "/services" },
  { label: "Products", href: "/products" },
  { label: "Author", href: "/author" },
  { label: "Evidence", href: "/research" },
  { label: "About", href: "/stand" },
];

// eslint-disable-next-line react/prop-types
export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const active = (href) => location.pathname === href || location.pathname.startsWith(href + "/");

  const go = (href) => { setMobileOpen(false); navigate(href); window.scrollTo(0, 0); };

  return (
    <div className="min-h-screen bg-[#fbfbfd] text-[#1d1d1f]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
        html { scroll-behavior: smooth; }
      `}</style>

      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#fbfbfd]/75 backdrop-blur-xl backdrop-saturate-150 border-b border-black/[.08]">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between h-14">
          <Link to="/" className="flex items-center gap-2.5" onClick={() => window.scrollTo(0, 0)}>
            <img src="/instracta-logo.png" alt="" className="h-7 w-auto" />
            <span className="text-[17px] font-semibold tracking-tight text-[#1A2B4A]">Instracta</span>
          </Link>

          <div className="hidden lg:flex items-center gap-7 whitespace-nowrap">
            {navLinks.map((l) => (
              <Link key={l.href} to={l.href} onClick={() => window.scrollTo(0, 0)} className={`text-[13px] transition-colors ${active(l.href) ? "text-black" : "text-[#424245] hover:text-black"}`}>{l.label}</Link>
            ))}
            {user ? (
              <>
                <Link to="/dashboard" className="text-[13px] text-[#424245] hover:text-black">Dashboard</Link>
                <button onClick={signOut} className="text-[13px] px-4 py-1.5 rounded-full bg-[#1A2B4A] text-white hover:bg-[#23385C]">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-[13px] text-[#424245] hover:text-black">Login</Link>
                <Link to="/contact" onClick={() => window.scrollTo(0, 0)} className="text-[13px] px-4 py-1.5 rounded-full bg-[#1A2B4A] text-white hover:bg-[#23385C]">Contact</Link>
              </>
            )}
          </div>

          <button className="lg:hidden" aria-label="Menu" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className="text-[#1d1d1f]" /> : <Menu className="text-[#1d1d1f]" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="lg:hidden bg-[#fbfbfd] border-t border-black/[.08] overflow-hidden">
              <div className="px-6 py-3">
                {navLinks.map((l) => (
                  <button key={l.href} onClick={() => go(l.href)} className="block w-full text-left text-2xl font-semibold tracking-tight py-3 border-b border-black/[.06]">{l.label}</button>
                ))}
                <div className="flex gap-3 py-5">
                  {user ? (
                    <>
                      <button onClick={() => go("/dashboard")} className="flex-1 ring-1 ring-inset ring-[#1A2B4A]/30 text-[#1A2B4A] py-3 rounded-full text-sm font-medium">Dashboard</button>
                      <button onClick={() => { setMobileOpen(false); signOut(); }} className="flex-1 bg-[#1A2B4A] text-white py-3 rounded-full text-sm font-medium">Logout</button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => go("/login")} className="flex-1 ring-1 ring-inset ring-[#1A2B4A]/30 text-[#1A2B4A] py-3 rounded-full text-sm font-medium">Login</button>
                      <button onClick={() => go("/contact")} className="flex-1 bg-[#1A2B4A] text-white py-3 rounded-full text-sm font-medium">Contact</button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main>{children}</main>

      <footer className="bg-[#f5f5f7] text-[#6e6e73] text-xs">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid md:grid-cols-[2fr_1fr_1fr_1fr] gap-10 pb-8 border-b border-black/10">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <img src="/instracta-logo.png" alt="" className="h-7 w-auto" />
                <span className="text-base font-semibold text-[#1A2B4A] tracking-tight">Instracta</span>
              </div>
              <p className="max-w-xs leading-relaxed text-[13px]">Learning programmes and tools that track what changes. Nairobi, Kenya.</p>
            </div>
            <div>
              <h4 className="text-[#1d1d1f] font-semibold mb-3">Explore</h4>
              <ul className="space-y-2">
                {[["Initiatives", "/initiatives"], ["Services", "/services"], ["Sample work", "/work"], ["Evidence", "/research"], ["About", "/stand"]].map(([l, h]) => (
                  <li key={h}><Link to={h} className="hover:text-[#1d1d1f] hover:underline">{l}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[#1d1d1f] font-semibold mb-3">Products</h4>
              <ul className="space-y-2">
                {[["All products", "/products"], ["Instracta Author", "/author"], ["Instracta Builder", "/pricing"], ["Start free", "/signup"]].map(([l, h]) => (
                  <li key={h}><Link to={h} className="hover:text-[#1d1d1f] hover:underline">{l}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[#1d1d1f] font-semibold mb-3">Company</h4>
              <ul className="space-y-2">
                {[["For funders", "/funders"], ["Contact", "/contact"], ["Log in", "/login"]].map(([l, h]) => (
                  <li key={h}><Link to={h} className="hover:text-[#1d1d1f] hover:underline">{l}</Link></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="pt-6 flex flex-col md:flex-row md:justify-between gap-2 leading-relaxed">
            <span>© 2026 Instracta eLearning Solutions · Business name BN-6ASR3RYZ · Eagle House, Ndemi Road, Kilimani, Nairobi</span>
            <span>All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
