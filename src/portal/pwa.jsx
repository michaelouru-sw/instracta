import { useEffect, useState } from "react";
import { Bell, BellOff, Download } from "lucide-react";
import { adminApi } from "./data";

// Makes the portal installable as "Instracta Mail": manifest, service worker and push.
export function usePwa() {
  useEffect(() => {
    if (!document.querySelector('link[rel="manifest"]')) {
      const l = document.createElement("link"); l.rel = "manifest"; l.href = "/mail.webmanifest"; document.head.appendChild(l);
    }
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
}

const b64 = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

export function PwaBar() {
  const [evt, setEvt] = useState(null);
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState("");
  const canPush = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

  useEffect(() => {
    const h = (e) => { e.preventDefault(); setEvt(e); };
    window.addEventListener("beforeinstallprompt", h);
    if (canPush) navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setOn(!!s && Notification.permission === "granted")).catch(() => {});
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, [canPush]);

  const toggle = async () => {
    setMsg("");
    try {
      const reg = await navigator.serviceWorker.ready;
      const cur = await reg.pushManager.getSubscription();
      if (cur) { await adminApi("push", { action: "unsubscribe", endpoint: cur.endpoint }); await cur.unsubscribe(); setOn(false); return; }
      if ((await Notification.requestPermission()) !== "granted") return setMsg("Notifications are blocked in your browser settings.");
      const { key } = await adminApi("push", { action: "key" });
      if (!key) return setMsg("Notifications are not switched on yet.");
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
      await adminApi("push", { action: "subscribe", sub: sub.toJSON() });
      setOn(true);
      adminApi("push", { action: "test" }).catch(() => {});
    } catch (e) { setMsg(e.message || "Could not turn on notifications."); }
  };

  const iosNeedsInstall = isIos() && !standalone();
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {evt && !standalone() && (
        <button onClick={async () => { evt.prompt(); await evt.userChoice; setEvt(null); }} className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-black/[.05] hover:bg-black/[.09] text-[13px] font-medium"><Download className="w-4 h-4" />Install app</button>
      )}
      {canPush && !iosNeedsInstall && (
        <button onClick={toggle} className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-black/[.05] hover:bg-black/[.09] text-[13px] font-medium">{on ? <><BellOff className="w-4 h-4" />Notifications on</> : <><Bell className="w-4 h-4" />Turn on notifications</>}</button>
      )}
      {iosNeedsInstall && <span className="text-[13px] text-[#6e6e73]">On iPhone: tap Share, then Add to Home Screen, to install and get notifications.</span>}
      {msg && <span className="text-[13px] text-[#b42318]">{msg}</span>}
    </div>
  );
}
