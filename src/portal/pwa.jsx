import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellOff, Download, WifiOff, RefreshCw, Send, SlidersHorizontal } from "lucide-react";
import { adminApi, useRefresh } from "./data";
import { supabase } from "@/lib/supabase";
import { Modal, Btn } from "./ui";
import { idbGet, idbSet } from "./offline";

// True when the page runs as the installed Mail app (desktop window or phone home-screen app).
export const isStandalone = () => typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

// ---------------------------------------------------------------- install, service worker, updates
export function usePwa() {
  const refresh = useRefresh();
  useEffect(() => {
    // The Mail app is the portal only. These tags exist only while a /portal page is open, so the public website can never be installed as "Mail".
    const added = [];
    const add = (tag, attrs) => { const el = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); document.head.appendChild(el); added.push(el); };
    add("link", { rel: "manifest", href: "/mail.webmanifest" });
    add("meta", { name: "mobile-web-app-capable", content: "yes" });
    add("meta", { name: "apple-mobile-web-app-capable", content: "yes" });
    add("meta", { name: "apple-mobile-web-app-title", content: "Mail" });
    add("meta", { name: "apple-mobile-web-app-status-bar-style", content: "default" });
    const swap = (sel, href) => { const el = document.querySelector(sel); if (!el) return () => {}; const was = el.getAttribute("href"); el.setAttribute("href", href); return () => el.setAttribute("href", was); };
    const undo = [swap('link[rel="apple-touch-icon"]', "/mail-apple-touch.png"), swap('link[rel="icon"]', "/mail-32.png")];
    return () => { added.forEach((el) => el.remove()); undo.forEach((u) => u()); };
  }, []);
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
    // a push arrived (or an action was taken on a notification): refresh the lists at once
    const onMsg = (e) => { if (e.data?.type === "mail") refresh(); };
    navigator.serviceWorker.addEventListener("message", onMsg);
    return () => navigator.serviceWorker.removeEventListener("message", onMsg);
  }, []);
}

export const useOnline = () => {
  const [on, setOn] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => { const u = () => setOn(true), d = () => setOn(false); window.addEventListener("online", u); window.addEventListener("offline", d); return () => { window.removeEventListener("online", u); window.removeEventListener("offline", d); }; }, []);
  return on;
};

const BUILD = "2026-12-04.6";
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const b64 = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };

// Unread count on the app icon and in the tab title.
export function useBadge(n) {
  useEffect(() => {
    document.title = n > 0 ? `(${n}) Instracta Mail` : "Instracta Mail";
    window.dispatchEvent(new Event("portal-badge"));
  }, [n]);
  useEffect(() => () => { document.title = "Instracta"; }, []);
}

// The number on the app icon, for the whole portal: unread mail plus support tickets waiting on this person.
// Admins: customer messages awaiting a reply. Everyone else: replies from Instracta on their own tickets.
// Recounted on a timer, when the app regains focus, when a push arrives and when the inbox changes.
export function usePortalBadge(userId, role) {
  const [c, setC] = useState({ mail: 0, tickets: 0 });
  const last = useRef({ mail: 0, tickets: 0 });
  useEffect(() => {
    if (!userId || !role) return;
    let dead = false;
    const run = async () => {
      try {
        const mailQ = supabase.from("mk_mail").select("id", { count: "exact", head: true }).eq("direction", "in").eq("is_read", false).eq("archived", false).eq("spam", false).eq("trashed", false);
        const tq = supabase.from("tickets").select("id", { count: "exact", head: true });
        const [m, t] = await Promise.all([
          role === "admin" || role === "staff" ? mailQ : Promise.resolve({ count: 0 }),
          role === "admin" ? tq.eq("status", "open") : tq.eq("status", "pending").eq("created_by", userId),
        ]);
        if (dead) return;
        const next = { mail: m.count || 0, tickets: t.count || 0 };
        setC(next);
        const n = next.mail + next.tickets;
        n > 0 ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.();
        last.current = next;
        if (document.visibilityState === "hidden") summary(next); else closeSummary();
      } catch {}
    };
    // Android launchers show the icon dot or number from notifications in the tray: while the app is in the
    // background keep one quiet summary notification there, and remove it the moment the app is opened.
    const reg = () => navigator.serviceWorker?.getRegistration("/");
    const closeSummary = async () => { try { (await (await reg())?.getNotifications({ tag: "unread-summary" }))?.forEach((x) => x.close()); } catch {} };
    const summary = async (k) => {
      const n = k.mail + k.tickets;
      if (!n) return closeSummary();
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const parts = [k.mail ? `${k.mail} unread email${k.mail > 1 ? "s" : ""}` : "", k.tickets ? `${k.tickets} ticket${k.tickets > 1 ? "s" : ""} waiting` : ""].filter(Boolean);
      try { (await reg())?.showNotification("Instracta", { body: parts.join(" · "), tag: "unread-summary", silent: true, icon: "/mail-192.png", badge: "/mail-192.png", data: { url: "/portal" } }); } catch {}
    };
    run();
    const iv = setInterval(run, 60000);
    const vis = () => { if (document.visibilityState === "visible") { closeSummary(); run(); } else summary(last.current); };
    const onMsg = (e) => { if (e.data?.type === "badge" || e.data?.type === "mail") run(); };
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("focus", run);
    window.addEventListener("portal-badge", run);
    navigator.serviceWorker?.addEventListener("message", onMsg);
    return () => { dead = true; clearInterval(iv); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", run); window.removeEventListener("portal-badge", run); navigator.serviceWorker?.removeEventListener("message", onMsg); };
  }, [userId, role]);
  return c;
}

// ---------------------------------------------------------------- offline outbox
// Mail written with no connection waits here and goes out by itself when the device is back online.
export function useOutbox(onSent) {
  const [n, setN] = useState(0);
  const busy = useRef(false), cb = useRef(onSent);
  cb.current = onSent;
  const count = async () => setN(((await idbGet("outbox")) || []).length);
  const flush = useCallback(async () => {
    if (busy.current || !navigator.onLine) return;
    busy.current = true;
    try {
      let q = (await idbGet("outbox")) || [], sent = 0;
      for (const item of [...q]) {
        try { await adminApi("mk-admin", { action: "mail_send", ...item }); q = q.filter((x) => x !== item && x.__id !== item.__id); await idbSet("outbox", q); sent++; }
        catch (e) { if (/network|failed to fetch/i.test(e.message)) break; q = q.filter((x) => x.__id !== item.__id); await idbSet("outbox", q); }
      }
      if (sent) cb.current?.(sent);
    } finally { busy.current = false; count(); }
  }, []);
  useEffect(() => { count(); flush(); window.addEventListener("online", flush); return () => window.removeEventListener("online", flush); }, [flush]);
  const queue = async (p) => { const q = (await idbGet("outbox")) || []; q.push({ ...p, __id: Math.random().toString(36).slice(2) }); await idbSet("outbox", q); count(); };
  return { count: n, queue, flush };
}

// ---------------------------------------------------------------- banners
export function PwaBanners({ outbox }) {
  const online = useOnline();
  const [updated, setUpdated] = useState(false);
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const had = !!navigator.serviceWorker.controller;
    const h = () => { if (had) setUpdated(true); };
    navigator.serviceWorker.addEventListener("controllerchange", h);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", h);
  }, []);
  const bar = "mb-3 flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[13px]";
  return (
    <>
      {!online && <div className={`${bar} bg-[#fff4e5] text-[#8a5a00]`}><WifiOff className="w-4 h-4 shrink-0" />You are offline. You can read recent mail{outbox?.count ? "" : ", and replies you write will send when you reconnect"}.</div>}
      {!!outbox?.count && <div className={`${bar} bg-[#eef1f6] text-[#1A2B4A]`}><Send className="w-4 h-4 shrink-0" />{outbox.count} message{outbox.count > 1 ? "s" : ""} waiting to send{online ? "" : " until you are back online"}.{online && <button onClick={outbox.flush} className="ml-auto font-semibold underline">Send now</button>}</div>}
      {updated && <div className={`${bar} bg-[#eaf6ee] text-[#1e6b3a]`}><RefreshCw className="w-4 h-4 shrink-0" />A new version of Instracta Mail is ready.<button onClick={() => location.reload()} className="ml-auto font-semibold underline">Reload</button></div>}
    </>
  );
}

// ---------------------------------------------------------------- install + notifications
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const hh = (h) => `${String(h).padStart(2, "0")}:00`;

function NotifySettings({ boxes, onClose, on, setOn, toggle }) {
  const [p, setP] = useState(null), [devices, setDevices] = useState(0), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [ok, setOk] = useState("");
  useEffect(() => { adminApi("push", { action: "prefs_get" }).then((r) => { setP(r.prefs); setDevices(r.devices); }).catch((e) => setErr(e.message)); }, []);
  if (!p) return <Modal title="Notifications" onClose={onClose}><p className="py-8 text-center text-[#6e6e73]">{err || "Loading…"}</p></Modal>;
  const set = (k, v) => setP((x) => ({ ...x, [k]: v }));
  const mute = (id) => set("muted_mailboxes", p.muted_mailboxes.includes(id) ? p.muted_mailboxes.filter((x) => x !== id) : [...p.muted_mailboxes, id]);
  const save = async () => {
    setBusy(true); setErr(""); setOk("");
    try { await adminApi("push", { action: "prefs_set", prefs: { ...p, tz_offset: -new Date().getTimezoneOffset() } }); setOk("Saved."); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const row = "flex items-center justify-between gap-4 py-3 border-b border-black/[.06] text-[14px]";
  return (
    <Modal title="Notifications" onClose={onClose}>
      <div className={row}><span>New mail alerts</span><input type="checkbox" className="w-5 h-5 accent-[#1A2B4A]" checked={p.enabled} onChange={(e) => set("enabled", e.target.checked)} /></div>
      <div className={row}><span>This device</span><button onClick={toggle} className="h-9 px-4 rounded-full bg-black/[.05] hover:bg-black/[.09] text-[13px] font-medium">{on ? "Turn off" : "Turn on"}</button></div>
      <div className={row}><span>Quiet hours <span className="block text-[12px] text-[#6e6e73]">Alerts arrive silently, and the badge still updates.</span></span>
        <span className="flex items-center gap-1.5">
          <select value={p.quiet_from ?? ""} onChange={(e) => set("quiet_from", e.target.value === "" ? null : Number(e.target.value))} className="h-9 rounded-lg bg-black/[.05] px-2"><option value="">Off</option>{HOURS.map((h) => <option key={h} value={h}>{hh(h)}</option>)}</select>
          to
          <select value={p.quiet_to ?? ""} onChange={(e) => set("quiet_to", e.target.value === "" ? null : Number(e.target.value))} className="h-9 rounded-lg bg-black/[.05] px-2"><option value="">Off</option>{HOURS.map((h) => <option key={h} value={h}>{hh(h)}</option>)}</select>
        </span>
      </div>
      {!!boxes?.length && <div className="py-3 border-b border-black/[.06]"><p className="text-[14px] mb-2">Mailboxes to alert for</p>
        {boxes.map((x) => <label key={x.id} className="flex items-center gap-3 py-1.5 text-[14px]"><input type="checkbox" className="w-4 h-4 accent-[#1A2B4A]" checked={!p.muted_mailboxes.includes(x.id)} onChange={() => mute(x.id)} />{x.name || x.address}<span className="text-[12px] text-[#6e6e73]">{x.address}</span></label>)}</div>}
      <p className="py-3 text-[13px] text-[#6e6e73]">{devices} device{devices === 1 ? "" : "s"} receiving alerts. On Android you can archive or mark mail read from the alert itself.</p>
      {err && <p className="text-[13px] text-[#b42318] mb-2">{err}</p>}{ok && <p className="text-[13px] text-[#1e6b3a] mb-2">{ok}</p>}
      <div className="flex justify-between gap-2">
        <Btn variant="ghost" onClick={() => adminApi("push", { action: "test" }).then(() => setOk("Test sent.")).catch((e) => setErr(e.message))}>Send test</Btn>
        <div className="flex gap-2"><Btn variant="ghost" onClick={onClose}>Close</Btn><Btn busy={busy} onClick={save}>Save</Btn></div>
      </div>
    </Modal>
  );
}

export function PwaBar({ boxes, quiet }) {
  const [evt, setEvt] = useState(null);
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(false);
  const canPush = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

  useEffect(() => {
    const h = (e) => { e.preventDefault(); setEvt(e); };
    window.addEventListener("beforeinstallprompt", h);
    if (canPush) navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setOn(!!s && Notification.permission === "granted")).catch(() => {});
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, [canPush]);

  const [diag, setDiag] = useState("");
  const probe = useCallback(async () => {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration("/").catch(() => null) : null;
    const sub = reg ? await reg.pushManager?.getSubscription().catch(() => null) : null;
    setDiag(`build ${BUILD} · permission ${typeof Notification === "undefined" ? "n/a" : Notification.permission} · worker ${reg ? (reg.active ? "active" : "starting") : "none"} · device ${sub ? "subscribed" : "not subscribed"} · ${standalone() ? "installed" : "browser"}`);
  }, []);
  useEffect(() => { probe(); }, [probe]);
  const resetApp = async () => {
    try { (await navigator.serviceWorker.getRegistrations()).forEach((r) => r.unregister()); (await caches.keys()).forEach((k) => caches.delete(k)); } catch {}
    location.reload();
  };
  const toggle = async () => {
    let step = "permission";
    const T = (p, ms = 12000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("no response after " + ms / 1000 + "s")), ms))]);
    const at = (x) => { step = x; setMsg("Working… " + x); };
    try {
      at("permission");
      const needAsk = Notification.permission === "default";
      // Some Android browsers never settle this promise: wait briefly, then let subscribe() ask instead.
      const perm = needAsk ? await Promise.race([Notification.requestPermission(), new Promise((r) => setTimeout(() => r("pending"), 6000))]) : Notification.permission;
      if (perm === "denied") return setMsg("Notifications are blocked. Allow them for Instracta in your phone or browser settings, then try again.");
      at("service worker");
      let reg = await T(navigator.serviceWorker.getRegistration("/"));
      if (!reg) reg = await T(navigator.serviceWorker.register("/sw.js"));
      reg = await T(navigator.serviceWorker.ready, 8000).catch(() => { throw new Error("the app worker is not running. Tap Reload app and try again."); });
      at("checking this device");
      const cur = await T(reg.pushManager.getSubscription());
      if (cur) { at("turning off"); await T(adminApi("push", { action: "unsubscribe", endpoint: cur.endpoint })); await cur.unsubscribe(); setOn(false); setMsg(""); return; }
      at("server key");
      const { key } = await T(adminApi("push", { action: "key" }));
      if (!key) return setMsg("Notifications are not switched on on the server yet.");
      at("registering this device with Apple/Google");
      const sub = await T(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }), 60000).catch((e) => { throw new Error(/permission|denied|not allowed/i.test(e.message) ? "Notifications are blocked. Open Android Settings > Apps > Instracta (or Chrome) > Notifications and switch them on." : e.message); });
      at("saving");
      await T(adminApi("push", { action: "subscribe", sub: sub.toJSON() }));
      setOn(true); setMsg("");
      adminApi("push", { action: "test" }).catch(() => {});
    } catch (e) { setMsg(`Could not turn on notifications (${step}): ${e.message || e}`); }
    finally { probe(); }
  };

  const iosNeedsInstall = isIos() && !standalone();
  const chip = "inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-black/[.05] hover:bg-black/[.09] text-[13px] font-medium";
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {evt && !standalone() && <button onClick={async () => { evt.prompt(); await evt.userChoice; setEvt(null); }} className={chip}><Download className="w-4 h-4" />Install app</button>}
      {canPush && !iosNeedsInstall && <button onClick={toggle} className={chip}>{on ? <><BellOff className="w-4 h-4" />Notifications on</> : <><Bell className="w-4 h-4" />Turn on notifications</>}</button>}
      {canPush && !iosNeedsInstall && on && <button onClick={() => setOpen(true)} className={chip} title="Notification settings"><SlidersHorizontal className="w-4 h-4" />Settings</button>}
      {iosNeedsInstall && <span className="text-[13px] text-[#6e6e73]">On iPhone: tap Share, then Add to Home Screen, to install and get notifications.</span>}
      {msg && <span className="text-[13px] text-[#b42318]">{msg}</span>}
      {diag && !quiet && <p className="basis-full text-[11px] text-[#86868b]">{diag} · <button type="button" onClick={resetApp} className="underline">Reload app</button></p>}
      {open && <NotifySettings boxes={boxes} on={on} setOn={setOn} toggle={async () => { await toggle(); }} onClose={() => setOpen(false)} />}
    </div>
  );
}
