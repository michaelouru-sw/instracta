import { Fragment, Suspense } from "react";
import { Routes, Route, Navigate, NavLink, Link, useLocation } from "react-router-dom";
import { Loader2, LogOut, Home } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { ROLES } from "./registry";
import { Badge, cx } from "./ui";
import { usePwa, usePortalBadge, isStandalone } from "./pwa";

const Spinner = () => <div className="py-24 flex justify-center text-[#a1a1a6]"><Loader2 className="w-6 h-6 animate-spin" /></div>;

export default function Portal() {
  const { user, profile, role, org, loading, signOut, supabaseConfigured } = useAuth();
  const loc = useLocation();
  usePwa();
  const counts = usePortalBadge(user?.id, role);

  if (!supabaseConfigured) return <Notice title="Accounts are not switched on yet" body="This site needs its Supabase keys (see the README) before sign-in works." />;
  if (loading) return <div className="min-h-screen"><Spinner /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (!profile) return <div className="min-h-screen"><Spinner /></div>;
  const cfg = ROLES[role];
  if (!cfg) return <Notice title="Your account has no access yet" body="Please contact the Instracta team." action={<button onClick={signOut} className="underline">Sign out</button>} />;

  const nav = cfg.routes.filter((r) => r.label);
  const here = loc.pathname.replace(/^\/portal\/?/, "");
  const matches = nav.filter((r) => (r.path === "" ? here === "" : here === r.path || here.startsWith(`${r.path}/`)));
  const best = matches.sort((x, y) => y.path.length - x.path.length)[0];
  const activeNav = (r) => r === best;
  const mailMode = best?.label === "Inbox";   // desktop inbox: slim icon rail, full-width workspace
  const navCount = (r) => (r.label === "Inbox" ? counts.mail : r.path === "support" ? counts.tickets : 0);

  return (
    <div style={{ paddingTop: "env(safe-area-inset-top)" }} className="portal-app min-h-screen bg-[#f5f5f7] lg:flex">
      <aside style={{ paddingBottom: "env(safe-area-inset-bottom)" }} className={cx("fixed bottom-0 inset-x-0 z-40 border-t border-black/[.08] lg:border-t-0 lg:static lg:pb-0 lg:h-screen lg:sticky lg:top-0 shrink-0 bg-white/95 backdrop-blur lg:bg-white lg:border-r flex lg:flex-col", mailMode ? "lg:w-[72px]" : "lg:w-[260px]")}>
        <div className={cx("hidden lg:flex items-center gap-2.5 h-[72px]", mailMode ? "justify-center px-0" : "px-6")}>
          <Link to={isStandalone() ? "/portal/mail" : "/"} className="flex items-center gap-2.5"><img src="/instracta-logo.png" alt="" className="h-7 w-auto" /><span className={cx("text-lg font-semibold tracking-tight text-[#1A2B4A]", mailMode && "lg:hidden")}>Instracta</span></Link>
        </div>
        <div className={cx("hidden lg:block px-6 pb-4", mailMode && "lg:hidden")}><Badge tone={role}>{cfg.label}</Badge></div>
        <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto px-2 lg:px-3 py-1 lg:py-0 lg:flex-1 w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {nav.map((r, i) => (
            <Fragment key={r.path}>
            {r.group && nav[i - 1]?.group !== r.group && <p className={cx("hidden lg:block px-3.5 pt-5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#a1a1a6]", mailMode && "lg:hidden")}>{r.group}</p>}
            <NavLink to={`/portal/${r.path}`.replace(/\/$/, "")} end title={r.label}
              className={cx("flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-1 lg:gap-3 whitespace-nowrap rounded-xl px-3 min-w-[76px] lg:min-w-0 h-14 lg:h-11 ", mailMode ? "lg:justify-center lg:px-0" : "lg:px-3.5", " text-[11px] lg:text-[14px] font-medium transition-colors shrink-0",
                activeNav(r) ? "text-[#1A2B4A] font-semibold lg:bg-[#1A2B4A] lg:text-white" : "text-[#6e6e73] lg:text-[#424245] lg:hover:bg-black/[.05]")}>
              <span className="relative"><r.icon className="w-[22px] h-[22px] lg:w-[18px] lg:h-[18px]" />
                {navCount(r) > 0 && <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#ff3b30] text-white text-[10px] font-semibold leading-4 text-center lg:hidden">{navCount(r) > 99 ? "99+" : navCount(r)}</span>}
              </span><span className={cx(mailMode && "lg:hidden")}>{r.label}</span>
              {navCount(r) > 0 && <span className={cx("hidden lg:inline ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-[#ff3b30] text-white text-[11px] font-semibold leading-5 text-center", mailMode && "lg:hidden")}>{navCount(r) > 99 ? "99+" : navCount(r)}</span>}
            </NavLink>
            </Fragment>
          ))}
        </nav>
        <div className={cx("hidden lg:block border-t border-black/[.06]", mailMode ? "p-2" : "p-4")}>
          <p className={cx("px-2 text-sm font-medium text-[#1d1d1f] truncate", mailMode && "lg:hidden")}>{profile.full_name || user.email}</p>
          <p className={cx("px-2 text-xs text-[#86868b] truncate", mailMode && "lg:hidden")}>{org?.name || profile.email}</p>
          <div className={cx("flex gap-2", mailMode ? "flex-col" : "mt-3")}>
            {!isStandalone() && <Link to="/" className="flex-1 inline-flex items-center justify-center gap-2 h-9 rounded-full bg-black/[.05] hover:bg-black/[.09] text-[13px] font-medium"><Home className="w-4 h-4" /><span className={cx(mailMode && "lg:hidden")}>Site</span></Link>}
            <button onClick={signOut} className="flex-1 inline-flex items-center justify-center gap-2 h-9 rounded-full bg-black/[.05] hover:bg-black/[.09] text-[13px] font-medium"><LogOut className="w-4 h-4" /><span className={cx(mailMode && "lg:hidden")}>Sign out</span></button>
          </div>
        </div>
      </aside>
      <main className={cx("flex-1 min-w-0 px-3 sm:px-10 pt-4 sm:pt-8 pb-24 sm:pb-28", mailMode ? "lg:p-0 lg:max-w-none" : "lg:py-12 max-w-[1200px]")}>
        <Suspense fallback={<Spinner />}>
          <Routes>
            {cfg.routes.map((r) => <Route key={r.path} path={r.path} element={<r.component {...(r.props || {})} />} />)}
            <Route path="mail" element={<Navigate to={(role === "staff" ? "/portal" : "/portal/inbox") + loc.search} replace />} />
            <Route path="*" element={<Navigate to="/portal" replace />} />
          </Routes>
        </Suspense>
        <div className={cx("lg:hidden mt-10 flex gap-3", best?.label === "Inbox" && "hidden")}>
          <button onClick={signOut} className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-white text-sm font-medium"><LogOut className="w-4 h-4" />Sign out</button>
        </div>
      </main>
    </div>
  );
}

function Notice({ title, body, action }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f5f5f7] px-6">
      <div className="max-w-md text-center"><h1 className="text-2xl font-semibold tracking-tight">{title}</h1><p className="mt-3 text-[#6e6e73]">{body}</p><div className="mt-4">{action}</div></div>
    </div>
  );
}
