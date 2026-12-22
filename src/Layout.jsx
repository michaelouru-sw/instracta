import { useState, useEffect } from "react";
import { CONTACT_EMAIL } from "@/lib/site";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import FooterSignup from "@/components/site/FooterSignup";
import { useScrolled } from "@/components/site/motion";
import Lenis from "lenis";
import { Analytics } from "@vercel/analytics/react";

const navLinks = [
  { label: "Initiatives", href: "/initiatives" },
  { label: "Services", href: "/services" },
  { label: "Products", href: "/products" },
  { label: "Author", href: "/author" },
  { label: "Evidence", href: "/research" },
  { label: "Partners", href: "/partners" },
  { label: "About", href: "/about" },
];

// eslint-disable-next-line react/prop-types
export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const scrolled = useScrolled();
  // Smooth, inertial scrolling (off for visitors who prefer reduced motion)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 3), smoothWheel: true });
    let raf; const loop = (t) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, []);
  const active = (href) => location.pathname === href || location.pathname.startsWith(href + "/");

  const go = (href) => { setMobileOpen(false); navigate(href); window.scrollTo(0, 0); };

  return (
    <div className="min-h-screen bg-[#fbfbfd] text-[#1d1d1f]">
      <style>{`
        html { scroll-behavior: smooth; }
      `}</style>

      <nav className={`nav-bar fixed top-0 left-0 right-0 z-50 backdrop-blur-xl backdrop-saturate-[1.8] border-b ${scrolled || mobileOpen ? "bg-[#fbfbfd]/80 border-black/[.1]" : "bg-[#fbfbfd]/0 border-transparent"}`}>
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between h-14">
          <Link to="/" className="flex items-center gap-2.5" onClick={() => window.scrollTo(0, 0)}>
            <img src="/instracta-logo.png" alt="" className="h-7 w-auto" />
            <span className="text-[17px] font-semibold tracking-tight text-[#1A2B4A]">Instracta</span>
          </Link>

          <div className="hidden lg:flex items-center gap-7 whitespace-nowrap">
            {navLinks.map((l) => (
              <Link key={l.href} to={l.href} onClick={() => window.scrollTo(0, 0)} className={`text-[14px] transition-colors ${active(l.href) ? "text-black font-medium" : "text-[#3a3a3d] hover:text-black"}`}>{l.label}</Link>
            ))}
            {user ? (
              <>
                <Link to="/portal" className="text-[14px] text-[#3a3a3d] hover:text-black">Portal</Link>
                <button onClick={signOut} className="text-[14px] font-medium px-4 py-1.5 rounded-full bg-gradient-to-b from-[#28406a] to-[#1A2B4A] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.16),0_1px_2px_rgba(10,20,40,.3)] hover:from-[#2f4a79] hover:to-[#203558]">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-[14px] text-[#3a3a3d] hover:text-black">Login</Link>
                <Link to="/contact" onClick={() => window.scrollTo(0, 0)} className="text-[14px] font-medium px-4 py-1.5 rounded-full bg-gradient-to-b from-[#28406a] to-[#1A2B4A] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.16),0_1px_2px_rgba(10,20,40,.3)] hover:from-[#2f4a79] hover:to-[#203558]">Contact</Link>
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
                      <button onClick={() => go("/portal")} className="flex-1 ring-1 ring-inset ring-[#1A2B4A]/30 text-[#1A2B4A] py-3 rounded-full text-sm font-medium">Portal</button>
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

      <main key={location.pathname} className="page-in">{children}</main>
      <Analytics />

      <footer className="bg-[#f5f5f7] text-[#515154] text-[13px] border-t border-black/[.06]">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid md:grid-cols-[2fr_1fr_1fr_1fr] gap-10 pb-8 border-b border-black/10">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <img src="/instracta-logo.png" alt="" className="h-7 w-auto" />
                <span className="text-base font-semibold text-[#1A2B4A] tracking-tight">Instracta</span>
              </div>
              <p className="max-w-xs leading-relaxed text-[14px]">Learning programmes and tools that track what changes. Nairobi, Kenya.</p>
              <a href={`mailto:${CONTACT_EMAIL}`} className="inline-block mt-3 text-[14px] font-medium text-[#1A2B4A] hover:underline">{CONTACT_EMAIL}</a>
            </div>
            <div>
              <h4 className="text-[#1d1d1f] text-[13px] font-semibold mb-3">Explore</h4>
              <ul className="space-y-2">
                {[["Initiatives", "/initiatives"], ["Services", "/services"], ["Sample work", "/work"], ["Evidence", "/research"], ["About", "/about"]].map(([l, h]) => (
                  <li key={h}><Link to={h} className="hover:text-[#1d1d1f] hover:underline">{l}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[#1d1d1f] text-[13px] font-semibold mb-3">Products</h4>
              <ul className="space-y-2">
                {[["All products", "/products"], ["Instracta Author", "/author"], ["Author pricing", "/author#pricing"], ["Free Moodle theme", "/theme"], ["Create an account", "/signup"]].map(([l, h]) => (
                  <li key={h}><Link to={h} className="hover:text-[#1d1d1f] hover:underline">{l}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[#1d1d1f] text-[13px] font-semibold mb-3">Company</h4>
              <ul className="space-y-2">
                {[["For funders", "/funders"], ["Partner on a bid", "/partners"], ["Join our expert network", "/experts"], ["Sponsor pack", "/f/sponsor-pack"], ["Free discovery call", "/f/discovery-call"], ["Contact", "/contact"], ["Log in", "/login"]].map(([l, h]) => (
                  <li key={h}><Link to={h} className="hover:text-[#1d1d1f] hover:underline">{l}</Link></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="py-8 border-b border-black/10"><FooterSignup /></div>
          <div className="pt-6 flex flex-col md:flex-row md:justify-between gap-2 leading-relaxed">
            <span>© 2026 Instracta eLearning Solutions · Eagle House, Ndemi Road, Kilimani, Nairobi</span>
            <span className="flex gap-4"><Link to="/privacy" className="hover:underline">Privacy</Link><Link to="/terms" className="hover:underline">Terms</Link><Link to="/refunds" className="hover:underline">Refunds</Link><Link to="/help/connect-claude" className="hover:underline">Help</Link></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
