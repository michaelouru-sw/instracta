import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { supabase } from "@/lib/supabase";

// True when the page runs as the installed app (desktop window or phone home-screen app).
export const isStandalone = () => typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

// The installed app is the portal only. These tags exist only while a /portal page is open,
// so the public website can never be installed as the app.
export function usePwa() {
  useEffect(() => {
    const added = [];
    const add = (tag, attrs) => { const el = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); document.head.appendChild(el); added.push(el); };
    add("link", { rel: "manifest", href: "/portal.webmanifest" });
    add("meta", { name: "mobile-web-app-capable", content: "yes" });
    add("meta", { name: "apple-mobile-web-app-capable", content: "yes" });
    add("meta", { name: "apple-mobile-web-app-title", content: "Instracta" });
    add("meta", { name: "apple-mobile-web-app-status-bar-style", content: "default" });
    const swap = (sel, href) => { const el = document.querySelector(sel); if (!el) return () => {}; const was = el.getAttribute("href"); el.setAttribute("href", href); return () => el.setAttribute("href", was); };
    const undo = [swap('link[rel="apple-touch-icon"]', "/portal-apple-touch.png"), swap('link[rel="icon"]', "/portal-32.png")];
    return () => { added.forEach((el) => el.remove()); undo.forEach((u) => u()); };
  }, []);
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
}

// The number on the app icon: support tickets waiting on this person.
// Admins: customer messages awaiting a reply. Everyone else: replies from Instracta on their own tickets.
export function usePortalBadge(userId, role) {
  const [c, setC] = useState({ tickets: 0 });
  const dead = useRef(false);
  useEffect(() => {
    if (!userId || !role) return;
    dead.current = false;
    const run = async () => {
      try {
        const tq = supabase.from("tickets").select("id", { count: "exact", head: true });
        const t = await (role === "admin" ? tq.eq("status", "open") : tq.eq("status", "pending").eq("created_by", userId));
        if (dead.current) return;
        const n = t.count || 0;
        setC({ tickets: n });
        n > 0 ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.();
      } catch {}
    };
    run();
    const iv = setInterval(run, 60000);
    window.addEventListener("focus", run);
    return () => { dead.current = true; clearInterval(iv); window.removeEventListener("focus", run); };
  }, [userId, role]);
  return c;
}

// Install button, shown where the browser allows installing.
export function PwaBar() {
  const [evt, setEvt] = useState(null);
  useEffect(() => {
    const h = (e) => { e.preventDefault(); setEvt(e); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (isStandalone()) return <p className="text-[13px] text-[#6e6e73]">Installed on this device.</p>;
  if (isIos()) return <p className="text-[13px] text-[#6e6e73]">On iPhone: tap Share, then Add to Home Screen.</p>;
  if (!evt) return <p className="text-[13px] text-[#6e6e73]">Use your browser's install option to add Instracta to this device.</p>;
  return <button onClick={async () => { evt.prompt(); await evt.userChoice; setEvt(null); }} className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-black/[.05] hover:bg-black/[.09] text-[13px] font-medium"><Download className="w-4 h-4" />Install app</button>;
}
