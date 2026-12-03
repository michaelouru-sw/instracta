// First-touch attribution: remembers where a visitor first came from (UTM tags or referrer)
// so the portal can show which channel produced each sign-up. Stored only in this browser.
const KEY = "instracta_attrib";
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

export function captureAttribution() {
  try {
    if (localStorage.getItem(KEY)) return;
    const q = new URLSearchParams(window.location.search);
    const a = {};
    UTM.forEach((k) => { const v = q.get(k); if (v) a[k.slice(4)] = v.slice(0, 100); });
    let ref = "";
    try { const h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; if (h && h !== window.location.hostname.replace(/^www\./, "")) ref = h; } catch { /* ignore */ }
    if (ref) a.referrer = ref;
    a.landing = window.location.pathname.slice(0, 120);
    a.at = new Date().toISOString().slice(0, 10);
    localStorage.setItem(KEY, JSON.stringify(a));
  } catch { /* storage unavailable */ }
}

export function attribution() {
  try { return JSON.parse(localStorage.getItem(KEY) || "null") || undefined; } catch { return undefined; }
}
