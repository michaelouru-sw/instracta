import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Archive, ArchiveRestore, Star, Reply, ReplyAll, Forward, PenSquare, Mail, MailOpen, Inbox as InboxI, Send, FileText, ShieldAlert, Trash2, Search, Settings, Paperclip, ChevronLeft, Download, RefreshCw, X, Undo2, Ban, Users, ChevronDown, Check, PanelLeftClose, PanelLeftOpen, AlignJustify, Briefcase, Building2, Bell, ExternalLink, Receipt } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRows, useRefresh, save, remove, adminApi } from "../../data";
import { Modal, Btn, Field, ErrorLine, cx } from "../../ui";
import Compose from "./inbox/Compose";
import Mailboxes from "./inbox/Mailboxes";
import { PwaBar, PwaBanners, useBadge, useOnline, useOutbox } from "../../pwa";
import { idbGet, idbSet } from "../../offline";
import { useAuth } from "@/lib/AuthContext";

const ZERO = "00000000-0000-0000-0000-000000000000";
const BID = /tender|\bbids?\b|rfp|rfq|rfi|proposal|consultanc|expression of interest|\beoi\b|call for|grant|terms of reference|\btor\b/i;
const PUBLIC = /^(gmail|yahoo|outlook|hotmail|icloud|proton|live|aol|msn)\./i;
const domainOf = (e) => String(e || "").split("@")[1]?.toLowerCase() || "";
const bucket = (d) => { const x = new Date(d), n = new Date(); const day = (t) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime(); const diff = Math.round((day(n) - day(x)) / 864e5); return diff <= 0 ? "Today" : diff === 1 ? "Yesterday" : diff < 7 ? "This week" : "Earlier"; };
const store = { get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const Hit = ({ t, q }) => { const w = String(q || "").split(/\s+/).filter(Boolean)[0]; const s = String(t || ""); if (!w) return s; const i = s.toLowerCase().indexOf(w.toLowerCase()); return i < 0 ? s : <>{s.slice(0, i)}<mark className="bg-[#fbe7be] text-inherit rounded px-0.5">{s.slice(i, i + w.length)}</mark>{s.slice(i + w.length)}</>; };

// one-time nudge to switch on alerts; the diagnostics live in Settings
function NotifyNudge() {
  const nav = useNavigate();
  const [gone, setGone] = useState(() => store.get("mail-nudge", false));
  const can = typeof Notification !== "undefined" && "serviceWorker" in navigator && Notification.permission === "default";
  if (gone || !can) return null;
  return <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-[#fff6e8] border-b border-[#f3e2c2] text-[13px] text-[#5b4310]"><Bell className="w-3.5 h-3.5" /><span className="flex-1">Get alerts for new mail</span><button onClick={() => nav("/portal/settings")} className="font-semibold text-[#8a5a0a]">Turn on</button><button aria-label="Dismiss" onClick={() => { store.set("mail-nudge", true); setGone(true); }}><X className="w-4 h-4" /></button></div>;
}

const COLS = "id, direction, from_email, from_name, to_email, cc, subject, snippet, is_read, starred, archived, spam, trashed, created_at, thread_key, attachments";
const BASE = [["trashed", "eq", false]];
const FOLDERS = {
  inbox: { label: "Inbox", icon: InboxI, f: [["direction", "eq", "in"], ["archived", "eq", false], ["spam", "eq", false], ...BASE] },
  starred: { label: "Starred", icon: Star, f: [["starred", "eq", true], ["direction", "neq", "draft"], ...BASE] },
  sent: { label: "Sent", icon: Send, f: [["direction", "eq", "out"], ...BASE] },
  drafts: { label: "Drafts", icon: FileText, f: [["direction", "eq", "draft"], ...BASE] },
  archive: { label: "Archive", icon: Archive, f: [["archived", "eq", true], ["spam", "eq", false], ["direction", "neq", "draft"], ...BASE] },
  spam: { label: "Spam", icon: ShieldAlert, f: [["spam", "eq", true], ["direction", "neq", "draft"], ...BASE] },
  trash: { label: "Trash", icon: Trash2, f: [["trashed", "eq", true]] },
};
const ME = /@instracta\.com$/i;
const esc = (t) => String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const split = (s) => String(s || "").split(/[,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
const when = (d, long) => {
  const x = new Date(d), n = new Date();
  if (long) return x.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  if (x.toDateString() === n.toDateString()) return x.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return x.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(x.getFullYear() !== n.getFullYear() && { year: "2-digit" }) });
};
const nameOf = (m) => (m.direction === "in" ? m.from_name || m.from_email : m.direction === "draft" ? "Draft" : `To ${split(m.to_email)[0] || ""}`);
const HUES = ["#1A2B4A", "#2f6f6a", "#8a5a2b", "#5b4b8a", "#a33a4a", "#3a6ea5", "#4d7c3a"];
const Avatar = ({ s }) => { const t = String(s || "?"); const h = [...t].reduce((a, c) => a + c.charCodeAt(0), 0); return <span style={{ background: HUES[h % HUES.length] }} className="w-9 h-9 rounded-full text-white text-[13px] font-semibold flex items-center justify-center shrink-0">{t.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "?"}</span>; };

// strip anything executable from received HTML before it goes into the editor
function clean(html) {
  const d = new DOMParser().parseFromString(html || "", "text/html");
  d.querySelectorAll("script,style,iframe,object,embed,link,meta,form").forEach((n) => n.remove());
  d.querySelectorAll("*").forEach((n) => [...n.attributes].forEach((a) => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
  return d.body.innerHTML;
}

function Body({ m }) {
  const [img, setImg] = useState(false);
  const ref = useRef(null);
  const has = /<img\s/i.test(m.body_html || "");
  const fs = typeof window !== "undefined" && window.innerWidth < 1024 ? 16 : 15;
  const doc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: ${img ? "https: http:" : ""}; style-src 'unsafe-inline'"><base target="_blank"><style>*{box-sizing:border-box}html{overflow-x:hidden}body{font:${fs}px/1.6 -apple-system,Segoe UI,Arial,sans-serif;color:#1d1d1f;margin:0;overflow-wrap:anywhere;-webkit-text-size-adjust:100%}img{max-width:100%!important;height:auto}table{max-width:100%}a{color:#1A2B4A}blockquote{border-left:2px solid #ccc;margin:8px 0;padding-left:12px;color:#6e6e73}pre{white-space:pre-wrap}</style>${m.body_html || `<pre style="font:inherit">${esc(m.body_text || "(no content)")}</pre>`}`;
  // wide newsletters are scaled down to fit the screen, then the frame grows to the content's height
  const fit = () => {
    try {
      const f = ref.current, d = f.contentDocument, w = f.clientWidth;
      d.body.style.zoom = "1";
      const sw = Math.max(d.documentElement.scrollWidth, d.body.scrollWidth);
      if (sw > w + 2) d.body.style.zoom = String(w / sw);
      f.style.height = d.documentElement.scrollHeight + 8 + "px";
    } catch {}
  };
  // images arrive after the first fit and can widen the layout, so fit again as each one loads, and on rotate or resize
  const onLoad = () => {
    fit();
    try { ref.current.contentDocument.querySelectorAll("img").forEach((i) => { if (!i.complete) i.addEventListener("load", fit); }); } catch {}
  };
  useEffect(() => { const r = () => fit(); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  return (
    <div className="min-w-0 max-w-full overflow-x-hidden">
      {has && !img && <button onClick={() => setImg(true)} className="mb-2 text-[13px] px-3 h-8 rounded-full bg-black/[.05] hover:bg-black/[.09]">Images are hidden. Show images</button>}
      <iframe ref={ref} title="message" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" srcDoc={doc} onLoad={onLoad} className="w-full max-w-full min-h-[80px] bg-white block" />
    </div>
  );
}

function Attachments({ m }) {
  const [err, setErr] = useState("");
  if (!m.attachments?.length) return null;
  const get = async (a) => { try { setErr(""); const { url } = await adminApi("mk-admin", { action: "mail_attachment", id: m.id, att: a.id }); window.open(url, "_blank"); } catch (e) { setErr(e.message); } };
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {m.attachments.map((a, i) => (
        <button key={i} disabled={m.direction !== "in" || !a.id} onClick={() => get(a)} className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-[#f5f5f7] hover:bg-[#ececf0] text-[13px] disabled:cursor-default">
          <Paperclip className="w-3.5 h-3.5" />{a.filename}{a.size ? <span className="text-[#6e6e73]">{Math.max(1, Math.round(a.size / 1024))} KB</span> : null}{m.direction === "in" && a.id && <Download className="w-3.5 h-3.5" />}
        </button>
      ))}
      {err && <span className="text-[13px] text-[#b42318] self-center">{err}</span>}
    </div>
  );
}

function SignatureModal({ settings, onClose }) {
  const refresh = useRefresh();
  const [v, setV] = useState(settings?.mail_signature || "");
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null);
  return (
    <Modal title="Email signature" onClose={onClose} wide>
      <Field label="Added to every new message" hint="Plain text. Line breaks are kept."><textarea className="w-full h-40 rounded-xl bg-[#f5f5f7] p-3.5 text-[15px] outline-none focus:ring-2 focus:ring-[#1A2B4A]" value={v} onChange={(e) => setV(e.target.value)} placeholder={"Michael Ouru\nFounder, Instracta eLearning Solutions\ninstracta.com"} /></Field>
      <div className="mt-4"><ErrorLine error={err} /></div>
      <div className="flex justify-end gap-2 mt-4"><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn busy={busy} onClick={async () => { setBusy(true); try { await save("mk_settings", { mail_signature: v }, 1); await refresh(); onClose(); } catch (e) { setErr(e); } setBusy(false); }}>Save</Btn></div>
    </Modal>
  );
}

export default function Inbox() {
  const nav = useNavigate();
  const { user, isAdmin, signOut } = useAuth();
  const refresh = useRefresh();
  const [folder, setFolder] = useState("inbox");
  const [q, setQ] = useState(""), [qq, setQq] = useState("");
  const [sel, setSel] = useState(null);           // thread key
  const [checked, setChecked] = useState(new Set());
  const [compose, setCompose] = useState(null);
  const [sigOpen, setSigOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [open, setOpen] = useState(new Set());
  const [mb, setMb] = useState("all");
  const [manage, setManage] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [onlyFiles, setOnlyFiles] = useState(false), [onlyStar, setOnlyStar] = useState(false), [smart, setSmart] = useState(null);
  const [dense, setDense] = useState(() => store.get("mail-dense", false)), [rail, setRail] = useState(() => store.get("mail-rail", false)), [ctx, setCtx] = useState(false);
  const [sheet, setSheet] = useState(false), [searchOpen, setSearchOpen] = useState(false);
  const [off, setOff] = useState({ list: [], bodies: [] });
  const [swipe, setSwipe] = useState(null);
  const [pull, setPull] = useState(0);
  const online = useOnline();
  const outbox = useOutbox((n) => { setToast({ text: `${n} queued message${n > 1 ? "s" : ""} sent`, ms: 3500 }); refresh(); });
  const launched = useRef(false);
  const pending = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => { const t = setTimeout(() => setQq(q), 250); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && navigator.onLine && refresh(), 20000);
    const back = () => { if (document.visibilityState === "visible" && navigator.onLine) refresh(); };
    document.addEventListener("visibilitychange", back); window.addEventListener("online", back);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", back); window.removeEventListener("online", back); };
  }, []);

  const settings = useRows("mk_settings", { order: null, size: 1 }).data?.rows?.[0];
  const boxQ = useRows("mk_mailboxes", { order: ["address", true], page: 0, size: 100 });
  const boxes = (boxQ.data?.rows || []).filter((x) => x.active || isAdmin);
  const memQ = useRows("mk_mailbox_members", { filters: [["user_id", "eq", user?.id || "none"]], order: null, page: 0, size: 100 });
  const accessOf = (id) => (isAdmin ? "owner" : (memQ.data?.rows || []).find((m) => m.mailbox_id === id)?.access || null);
  const writable = (id) => ["owner", "agent"].includes(accessOf(id));
  useEffect(() => { if (!isAdmin && boxes.length === 1 && mb === "all") setMb(boxes[0].id); }, [boxes.length, isAdmin]);
  const tok = useMemo(() => ({ from: (qq.match(/from:(\S+)/i) || [])[1], client: (qq.match(/client:(\S+)/i) || [])[1], file: /has:file/i.test(qq), text: qq.replace(/(from|client):\S+/gi, "").replace(/has:file/gi, "").trim() }), [qq]);
  const effQ = [tok.text, tok.from, tok.client].filter(Boolean).join(" ");
  const mbf = mb !== "all" ? [["mailbox_id", "eq", mb]] : [];
  const list = useRows("mk_mail", { select: COLS + ", mailbox_id", filters: [...FOLDERS[folder].f, ...mbf, ...(onlyUnread ? [["is_read", "eq", false]] : [])], search: effQ, searchCols: ["subject", "from_email", "to_email", "snippet", "body_text"], order: ["created_at", false], page: 0, size: 120 });
  const clientsQ = useRows("clients", { select: "id, name, contact_name, email, phone", order: ["name", true], page: 0, size: 500, filters: [] });
  const clients = isAdmin ? clientsQ.data?.rows || [] : [];
  const clientOf = (email) => { const e = String(email || "").toLowerCase(), d = domainOf(e); return clients.find((c) => c.email && c.email.toLowerCase() === e) || (d && !PUBLIC.test(d) ? clients.find((c) => domainOf(c.email) === d) : null) || null; };
  const unreadRows = useRows("mk_mail", { select: "mailbox_id", filters: [["direction", "eq", "in"], ["is_read", "eq", false], ["archived", "eq", false], ["spam", "eq", false], ["trashed", "eq", false]], page: 0, size: 1000, order: null }).data?.rows || [];
  const unread = (mb === "all" ? unreadRows : unreadRows.filter((r) => r.mailbox_id === mb)).length;
  const unreadBy = (id) => unreadRows.filter((r) => r.mailbox_id === id).length;
  const draftsN = useRows("mk_mail", { select: "id", filters: [["direction", "eq", "draft"], ["trashed", "eq", false], ...mbf], page: 0, size: 1, order: null }).data?.total || 0;
  const useOff = !online || (list.isError && !list.data);
  const rows0 = useOff ? off.list.filter((r) => !onlyUnread || !r.is_read) : list.data?.rows || [];
  const rows = rows0.filter((r) => (!(tok.file || onlyFiles || smart === "files") || r.attachments?.length) && (!onlyStar || r.starred) && (smart !== "bids" || BID.test(r.subject || "")) && (smart !== "clients" || !!clientOf(r.direction === "out" ? split(r.to_email)[0] : r.from_email)));
  useBadge(unread);

  // keep a copy of recent mail on the device so the inbox opens and reads with no connection
  useEffect(() => { if (online && list.data && !qq && !onlyUnread && !smart && !onlyFiles && !onlyStar) idbSet(`list:${folder}:${mb}`, list.data.rows); }, [list.data, folder, mb, online, qq, onlyUnread, smart, onlyFiles, onlyStar]);
  const topId = folder === "inbox" ? list.data?.rows?.[0]?.id : null;
  useEffect(() => {
    if (!online || !topId) return;
    supabase.from("mk_mail").select("*").neq("direction", "draft").eq("trashed", false).order("created_at", { ascending: false }).limit(60).then(({ data }) => { if (data) idbSet("bodies", data); });
  }, [topId, online]);
  useEffect(() => {
    if (!useOff) return;
    (async () => setOff({ list: (await idbGet(`list:${folder}:${mb}`)) || (await idbGet("list:inbox:all")) || [], bodies: (await idbGet("bodies")) || [] }))();
  }, [useOff, folder, mb]);

  // one line per conversation (drafts stay separate)
  const groups = useMemo(() => {
    const map = new Map();
    for (const r of rows) {
      const k = folder === "drafts" || !r.thread_key ? r.id : `${r.mailbox_id}|${r.thread_key}`;
      const g = map.get(k) || { key: k, rep: r, ids: [], n: 0, unread: false, star: false };
      g.ids.push(r.id); g.n++; g.unread ||= !r.is_read && r.direction === "in"; g.star ||= r.starred;
      map.set(k, g);
    }
    return [...map.values()];
  }, [rows, folder]);

  const froms = useMemo(() => boxes.filter((x) => x.active && writable(x.id)).map((x) => ({ id: x.id, address: x.address, name: x.name })).sort((a, b) => (b.id === mb) - (a.id === mb)), [boxQ.data, memQ.data, isAdmin, mb]);
  const boxOf = (id) => boxes.find((x) => x.id === id);
  const listWritable = mb === "all" ? isAdmin || boxes.some((x) => writable(x.id)) : writable(mb);

  const thread = useRows("mk_mail", { filters: sel ? [["thread_key", "eq", sel.split("|").slice(1).join("|")], sel.startsWith("null|") ? ["mailbox_id", "is", null] : ["mailbox_id", "eq", sel.split("|")[0]], ["direction", "neq", "draft"], ["trashed", "eq", folder === "trash"]] : [["id", "eq", "00000000-0000-0000-0000-000000000000"]], order: ["created_at", true], page: 0, size: 60 });
  const msgs = sel ? (useOff ? off.bodies.filter((m) => `${m.mailbox_id}|${m.thread_key}` === sel).sort((a, b) => new Date(a.created_at) - new Date(b.created_at)) : thread.data?.rows || []) : [];
  const last = msgs[msgs.length - 1];
  const draftOpen = folder === "drafts";
  const canWrite = last ? writable(last.mailbox_id) : false;
  const ctxEmail = last ? (last.direction === "in" ? last.from_email : split(last.to_email)[0]) : "";
  const ctxClient = clientOf(ctxEmail);
  const ctxInv = useRows("invoices", { select: "id, number, status, total_cents, currency, issued_at", filters: [["client_id", "eq", ctxClient?.id || ZERO]], order: ["issued_at", false], page: 0, size: 5 }).data?.rows || [];
  const dated = useMemo(() => { let prev = ""; return groups.map((g) => { const b = bucket(g.rep.created_at); const head = b !== prev ? b : null; prev = b; return { g, head }; }); }, [groups]);


  const patch = async (ids, v) => { if (!ids.length) return; if (!navigator.onLine) return setToast({ text: "You are offline. Try again when you are back online.", err: true, ms: 3500 }); const { error } = await supabase.from("mk_mail").update(v).in("id", ids); if (error) setToast({ text: error.message, err: true }); await refresh(); };
  const idsOf = (key) => (key === sel && msgs.length ? msgs.map((m) => m.id) : groups.find((g) => g.key === key)?.ids || []);
  const targets = () => (checked.size ? [...checked].flatMap(idsOf) : sel ? idsOf(sel) : []);
  const say = (text) => setToast({ text, ms: 3500 });
  const act = async (kind) => {
    const ids = targets(); if (!ids.length) return;
    const v = { archive: { archived: true }, unarchive: { archived: false, spam: false }, trash: { trashed: true }, restore: { trashed: false, spam: false }, spam: { spam: true, archived: false }, notspam: { spam: false }, read: { is_read: true }, unread: { is_read: false } }[kind];
    if (kind === "forever") { if (!confirm("Delete permanently? This cannot be undone.")) return; for (const id of ids) await remove("mk_mail", id); await refresh(); }
    else if (kind === "unread" && last) await patch([last.id], v);
    else await patch(ids, v);
    if (["archive", "trash", "spam", "forever", "unarchive", "restore", "notspam"].includes(kind)) { say({ archive: "Archived", trash: "Moved to Trash", spam: "Marked as spam", forever: "Deleted", unarchive: "Moved to Inbox", restore: "Restored", notspam: "Moved to Inbox" }[kind]); closeThread(); }
    setChecked(new Set());
  };
  const blockSender = async () => {
    if (!last || !confirm(`Block ${last.from_email}? Future mail from them is refused.`)) return;
    const { error } = await supabase.from("mk_blocked_senders").upsert({ pattern: last.from_email.toLowerCase() });
    if (error) return setToast({ text: error.message, err: true });
    await act("spam"); say(`Blocked ${last.from_email}`);
  };
  // on a phone the open message is a full screen: the system Back gesture closes it instead of leaving the app
  const closeThread = () => { if (window.history.state?.mailThread) window.history.back(); else setSel(null); };
  useEffect(() => { const h = () => setSel(null); window.addEventListener("popstate", h); return () => window.removeEventListener("popstate", h); }, []);
  const openThread = async (g) => {
    if (draftOpen) return openDraft(g.rep.id);
    if (window.innerWidth < 1024 && !sel) window.history.pushState({ mailThread: 1 }, "");
    setSel(g.key); setOpen(new Set()); setChecked(new Set());
    if (g.unread) { await patch(g.ids, { is_read: true }); }
  };
  const openDraft = async (id) => {
    const { data: d } = await supabase.from("mk_mail").select("*").eq("id", id).maybeSingle(); if (!d) return;
    setCompose({ key: id, from: d.from_email, to: split(d.to_email), cc: split(d.cc), bcc: split(d.bcc), subject: d.subject, html: d.body_html || "", in_reply_to: d.in_reply_to, thread_key: d.thread_key, draft_id: d.id });
  };

  // --- compose builders
  const sigHtml = settings?.mail_signature ? `<br><div style="color:#6e6e73">${esc(settings.mail_signature).replace(/\n/g, "<br>")}</div>` : "";
  const quote = (m, fwd) => {
    const body = m.body_html ? clean(m.body_html) : esc(m.body_text).replace(/\n/g, "<br>");
    const who = esc(`${m.from_name ? m.from_name + " " : ""}<${m.from_email}>`);
    return fwd ? `<br><br><div>---------- Forwarded message ----------<br>From: ${who}<br>Date: ${esc(when(m.created_at, true))}<br>Subject: ${esc(m.subject)}<br>To: ${esc(m.to_email)}</div><br>${body}`
      : `${sigHtml}<br><div>On ${esc(when(m.created_at, true))}, ${who} wrote:</div><blockquote>${body}</blockquote>`;
  };
  const myAddr = (m) => (writable(m.mailbox_id) ? boxOf(m.mailbox_id)?.address : null) || froms[0]?.address;
  const start = (kind, m) => {
    if (!m || !froms.length) return;
    const from = myAddr(m);
    const sub = (p) => (new RegExp(`^${p}:`, "i").test(m.subject) ? m.subject : `${p}: ${m.subject}`);
    const mid = thread.data?.rows?.find((x) => x.id === m.id)?.message_id;
    if (kind === "fwd") return setCompose({ key: Math.random(), from, to: [], subject: sub("Fwd"), html: `<br>${sigHtml}${quote(m, true)}`, thread_key: "" });
    const primary = m.direction === "out" ? split(m.to_email) : [m.from_email];
    let to = primary, cc = [];
    if (kind === "all") { const mine = boxes.map((x) => x.address); const rest = [...split(m.to_email), ...split(m.cc)].filter((a) => !mine.includes(a) && !primary.includes(a)); cc = rest; if (m.direction === "in") to = [m.from_email]; }
    setCompose({ key: Math.random(), from, to, cc, subject: sub("Re"), html: `<br>${quote(m)}`, in_reply_to: mid || m.message_id, thread_key: m.thread_key });
  };
  const fresh = () => { if (!froms.length) return say("You have read-only access to this mailbox"); setCompose({ key: Math.random(), from: froms[0].address, to: [], subject: "", html: `<br>${sigHtml}`, thread_key: "" }); };

  // --- send with undo
  const doSend = async (p, snap) => {
    try { await adminApi("mk-admin", { action: "mail_send", ...p }); say("Message sent"); await refresh(); }
    catch (e) {
      if (/failed to fetch|network|load failed/i.test(e.message)) { await outbox.queue(p); return say("No connection. Your message will send when you are back online."); }
      setToast({ text: e.message, err: true }); setCompose({ ...snap, key: Math.random() }); }
  };
  const onSend = (p) => {
    const snap = { from: p.from, to: p.to, cc: p.cc, bcc: p.bcc, subject: p.subject, html: p.html, in_reply_to: p.in_reply_to, thread_key: p.thread_key, draft_id: p.draft_id };
    setCompose(null);
    if (!navigator.onLine) { outbox.queue(p); return say("You are offline. Your message will send when you reconnect."); }
    const timer = setTimeout(() => { pending.current = null; setToast(null); doSend(p, snap); }, 6000);
    pending.current = () => { clearTimeout(timer); pending.current = null; setToast(null); setCompose({ ...snap, key: Math.random() }); };
    setToast({ text: "Sending…", undo: true, hold: true });
  };
  useEffect(() => { if (toast && !toast.hold) { const t = setTimeout(() => setToast(null), toast.ms || 5000); return () => clearTimeout(t); } }, [toast]);

  // --- touch: swipe a row right to archive, left to delete; pull the list down to refresh
  const touch = useRef(null);
  const swipeAct = async (g, dx) => {
    if (!listWritable || folder === "trash") return;
    const back = dx > 0 && inArchNow ? { archived: false } : dx > 0 ? { archived: true } : { trashed: true };
    const undo = dx > 0 && inArchNow ? { archived: true } : dx > 0 ? { archived: false } : { trashed: false };
    await patch(g.ids, back);
    pending.current = async () => { pending.current = null; setToast(null); await patch(g.ids, undo); };
    setToast({ text: dx > 0 ? (inArchNow ? "Moved to Inbox" : "Archived") : "Moved to Trash", undo: true, ms: 5000 });
  };
  const inArchNow = folder === "archive";
  const rowTouch = (g) => ({
    onTouchStart: (e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY, mode: null, key: g.key }; },
    onTouchMove: (e) => {
      const c = touch.current; if (!c) return; const t = e.touches[0], dx = t.clientX - c.x, dy = t.clientY - c.y;
      if (!c.mode) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) c.mode = "x"; else if (Math.abs(dy) > 12) c.mode = "y"; }
      if (c.mode === "x") setSwipe({ key: g.key, dx: Math.max(-150, Math.min(150, dx)) });
    },
    onTouchEnd: () => { const c = touch.current, sw = swipe; touch.current = null; setSwipe(null); if (c?.mode === "x" && sw && Math.abs(sw.dx) > 90) swipeAct(g, sw.dx); },
  });
  const pullRef = useRef(null);
  const pullTouch = {
    onTouchStart: (e) => { pullRef.current = e.currentTarget.scrollTop <= 0 ? { y: e.touches[0].clientY, x: e.touches[0].clientX } : null; },
    onTouchMove: (e) => { const c = pullRef.current; if (!c || e.currentTarget.scrollTop > 0) return; const dy = e.touches[0].clientY - c.y, dx = Math.abs(e.touches[0].clientX - c.x); if (dy > 0 && dy > dx) setPull(Math.min(90, dy * 0.5)); },
    onTouchEnd: () => { if (pull > 40) refresh(); setPull(0); pullRef.current = null; },
  };


  // --- opened from the installed app: shortcuts, mailto: links and the share sheet
  useEffect(() => {
    if (launched.current || !froms.length) return;
    const sp = new URLSearchParams(location.search);
    const mailto = sp.get("mailto"), st = sp.get("share_title"), sx = sp.get("share_text"), su = sp.get("share_url");
    let did = false;
    if (sp.get("folder") === "unread") { setFolder("inbox"); setOnlyUnread(true); did = true; }
    if (mailto) {
      try { const u = new URL(mailto); const list = (v) => split(decodeURIComponent(v || "").replace(/\+/g, " "));
        setCompose({ key: Math.random(), from: froms[0].address, to: list(u.pathname), cc: list(u.searchParams.get("cc")), bcc: list(u.searchParams.get("bcc")), subject: u.searchParams.get("subject") || "", html: `${esc(u.searchParams.get("body") || "").replace(/\n/g, "<br>")}<br>${sigHtml}`, thread_key: "" }); did = true; } catch {}
    } else if (st || sx || su) {
      setCompose({ key: Math.random(), from: froms[0].address, to: [], subject: st || "", html: `${esc([sx, su].filter(Boolean).join("\n")).replace(/\n/g, "<br>")}<br>${sigHtml}`, thread_key: "" }); did = true;
    } else if (sp.get("compose")) { fresh(); did = true; }
    if (did || sp.toString()) { launched.current = true; history.replaceState(null, "", location.pathname); }
  }, [froms.length]);

  // --- keyboard
  useEffect(() => {
    const k = (e) => {
      const t = e.target; if (t.closest?.("input,textarea,select,[contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = groups.findIndex((g) => g.key === sel);
      const go = (n) => groups[n] && openThread(groups[n]);
      if (e.key === "c") { e.preventDefault(); fresh(); }
      else if (e.key === "/") { e.preventDefault(); searchRef.current?.focus(); }
      else if (e.key === "j") go(i + 1);
      else if (e.key === "k") go(Math.max(0, i - 1));
      else if (e.key === "Escape") closeThread();
      else if (sel && last && canWrite) {
        if (e.key === "r") start("reply", last); else if (e.key === "a") start("all", last); else if (e.key === "f") start("fwd", last);
        else if (e.key === "e") act(folder === "archive" ? "unarchive" : "archive"); else if (e.key === "#") act("trash"); else if (e.key === "!") act("spam");
        else if (e.key === "u") act("unread"); else if (e.key === "s") patch([last.id], { starred: !last.starred });
      }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  const Ic = ({ icon: I, label, on, active }) => <button title={label} onClick={on} className={cx("w-9 h-9 rounded-lg hover:bg-black/[.06] flex items-center justify-center text-[#3a3a3c]", active && "text-[#f5a623]")}><I className={cx("w-[18px] h-[18px]", active && "fill-[#f5a623]")} /></button>;
  const inTrash = folder === "trash", inSpam = folder === "spam", inArch = folder === "archive";
  const Actions = () => (
    <div className="flex items-center">
      {inTrash ? <><Ic icon={Undo2} label="Restore" on={() => act("restore")} /><Ic icon={Trash2} label="Delete forever" on={() => act("forever")} /></> : <>
        <Ic icon={inArch ? ArchiveRestore : Archive} label={inArch ? "Move to inbox" : "Archive (e)"} on={() => act(inArch ? "unarchive" : "archive")} />
        <Ic icon={ShieldAlert} label={inSpam ? "Not spam" : "Report spam (!)"} on={() => act(inSpam ? "notspam" : "spam")} />
        <Ic icon={Trash2} label="Delete (#)" on={() => act("trash")} />
        <Ic icon={MailOpen} label="Mark as read" on={() => act("read")} />
        <Ic icon={Mail} label="Mark as unread (u)" on={() => act("unread")} />
      </>}
    </div>
  );

  const curBox = mb === "all" ? null : boxOf(mb);
  const sheetRow = "w-full h-12 px-4 flex items-center gap-3 text-[15px] text-left active:bg-black/[.05]";
  const renderSheet = () => (
    <div className="lg:hidden fixed inset-0 z-[55] bg-black/40" onClick={() => setSheet(false)}>
      <div onClick={(e) => e.stopPropagation()} style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }} className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-auto rounded-t-[28px] bg-white pt-2">
        <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-black/15" />
        {Object.entries(FOLDERS).map(([k, F]) => (
          <button key={k} onClick={() => { setFolder(k); setSel(null); setChecked(new Set()); setSheet(false); }} className={cx(sheetRow, folder === k && "font-semibold text-[#1A2B4A]")}>
            <F.icon className="w-5 h-5" />{F.label}
            {k === "inbox" && unread > 0 && <span className="ml-auto text-xs rounded-full px-2 py-0.5 bg-[#1A2B4A] text-white">{unread}</span>}
            {k === "drafts" && draftsN > 0 && <span className="ml-auto text-xs text-[#6e6e73]">{draftsN}</span>}
            {folder === k && k !== "inbox" && k !== "drafts" && <Check className="w-4 h-4 ml-auto" />}
          </button>
        ))}
        {(isAdmin || boxes.length > 1) && <>
          <p className="px-4 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#a1a1a6]">Mailboxes</p>
          {[{ id: "all", name: "All mail", address: "" }, ...boxes].map((x) => (
            <button key={x.id} onClick={() => { setMb(x.id); setSel(null); setChecked(new Set()); setSheet(false); }} className={cx(sheetRow, "h-11 text-[14px]", mb === x.id && "font-semibold text-[#1A2B4A]")}>
              <span className="truncate">{x.name || x.address}</span>
              {(x.id === "all" ? unreadRows.length : unreadBy(x.id)) > 0 && <span className="ml-auto text-[11px] rounded-full px-1.5 bg-[#1A2B4A] text-white">{x.id === "all" ? unreadRows.length : unreadBy(x.id)}</span>}
            </button>
          ))}
        </>}
        <div className="mt-2 border-t border-black/[.06] px-4 pt-3 pb-1"><PwaBar quiet boxes={boxes.filter((x) => x.active)} /></div>
        {isAdmin && <button onClick={() => { setSheet(false); setManage(true); }} className={sheetRow}><Users className="w-5 h-5" />Mailboxes and access</button>}
        {isAdmin && <button onClick={() => { setSheet(false); setSigOpen(true); }} className={sheetRow}><Settings className="w-5 h-5" />Signature</button>}
        <button onClick={signOut} className={cx(sheetRow, "text-[#b42318]")}><X className="w-5 h-5" />Sign out</button>
      </div>
    </div>
  );

  const renderRow = (g) => { const r = g.rep; const cl = isAdmin ? clientOf(r.direction === "out" ? split(r.to_email)[0] : r.from_email) : null; return (
    <li key={g.key} className="relative overflow-hidden" {...rowTouch(g)}>
      {swipe?.key === g.key && <div className={cx("absolute inset-0 flex items-center px-5 text-white text-[13px] font-semibold", swipe.dx > 0 ? "bg-[#2f7d4f] justify-start" : "bg-[#b42318] justify-end")}>{swipe.dx > 0 ? (inArchNow ? "Inbox" : "Archive") : "Delete"}</div>}
      <div style={{ transform: swipe?.key === g.key ? `translateX(${swipe.dx}px)` : undefined, transition: swipe?.key === g.key ? "none" : "transform .2s" }} className={cx("group relative flex items-start gap-3 px-4 lg:px-3 py-3 cursor-pointer lg:hover:bg-[#f1f4f8] active:bg-black/[.04] lg:border-l-[3px]", dense ? "lg:py-1.5" : "lg:py-2.5", sel === g.key ? "lg:bg-[#e8eef6] lg:border-[#1A2B4A] bg-white" : "bg-white lg:border-transparent")} onClick={() => openThread(g)}>
        <input type="checkbox" aria-label="Select conversation" checked={checked.has(g.key)} onClick={(e) => e.stopPropagation()} onChange={(e) => { const n = new Set(checked); e.target.checked ? n.add(g.key) : n.delete(g.key); setChecked(n); }} className={cx("hidden lg:block w-4 h-4 mt-2.5 accent-[#1A2B4A] shrink-0", dense && "lg:mt-1", !checked.size && "lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100")} />
        <span className={cx("shrink-0", dense && "lg:hidden")}><Avatar s={nameOf(r)} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={cx("truncate text-[15px] lg:text-[14px] flex-1", g.unread ? "font-semibold text-[#1d1d1f]" : "text-[#3a3a3c]")}>{nameOf(r)}{g.n > 1 && <span className="ml-1.5 text-xs font-normal text-[#6e6e73]">{g.n}</span>}</span>
            {g.star && <Star className="w-3.5 h-3.5 fill-[#f5a623] text-[#f5a623]" />}
            {!!r.attachments?.length && <Paperclip className="w-3.5 h-3.5 text-[#6e6e73]" />}
            <span className={cx("text-xs shrink-0 lg:group-hover:hidden", g.unread ? "text-[#1A2B4A] font-semibold" : "text-[#6e6e73]")}>{when(r.created_at)}</span>
            {listWritable && <span className="hidden lg:group-hover:flex shrink-0 gap-0.5 -my-1">
              <button title="Archive" onClick={(e) => { e.stopPropagation(); patch(g.ids, { archived: !inArchNow }); }} className="w-7 h-7 rounded-md hover:bg-black/[.08] flex items-center justify-center"><Archive className="w-4 h-4 text-[#3a3a3c]" /></button>
              <button title="Star" onClick={(e) => { e.stopPropagation(); patch(g.ids, { starred: !g.star }); }} className="w-7 h-7 rounded-md hover:bg-black/[.08] flex items-center justify-center"><Star className={cx("w-4 h-4", g.star ? "fill-[#f5a623] text-[#f5a623]" : "text-[#3a3a3c]")} /></button>
              <button title="Delete" onClick={(e) => { e.stopPropagation(); patch(g.ids, { trashed: true }); }} className="w-7 h-7 rounded-md hover:bg-black/[.08] flex items-center justify-center"><Trash2 className="w-4 h-4 text-[#3a3a3c]" /></button>
            </span>}
          </div>
          <p className={cx("truncate text-[14px] lg:text-[13px]", g.unread ? "font-semibold" : "")}><Hit t={r.subject || "(no subject)"} q={tok.text} /></p>
          {cl && <span className="hidden lg:inline-block mt-0.5 mr-1 text-[11px] px-1.5 rounded bg-[#e3f5f9] text-[#0b5b6e] font-medium">{cl.name}</span>}
          <p className={cx("truncate text-[13px] text-[#6e6e73]", dense && "lg:hidden")}>{r.snippet}</p>
        </div>
        {g.unread && <span className="w-2 h-2 rounded-full bg-[#1CADCC] mt-2 shrink-0" />}
      </div>
    </li>
  ); };

  return (
    <div className="mail-shell">
      {/* phone: one compact bar. Folder switcher, search, refresh. Everything else lives in the sheet. */}
      <div className="lg:hidden shrink-0 border-b border-black/[.06] bg-white">
        <div className="h-12 px-2 flex items-center gap-1">
          <button onClick={() => setSheet(true)} className="h-10 px-3 rounded-xl flex items-center gap-1.5 text-[18px] font-semibold tracking-tight active:bg-black/[.05]">
            {FOLDERS[folder].label}{curBox && <span className="text-[13px] font-normal text-[#6e6e73] max-w-[90px] truncate">· {curBox.name || curBox.address}</span>}
            {folder === "inbox" && unread > 0 && <span className="text-xs rounded-full px-2 py-0.5 bg-[#1A2B4A] text-white font-medium">{unread}</span>}
            <ChevronDown className="w-4 h-4 text-[#6e6e73]" />
          </button>
          <span className="flex-1" />
          <button aria-label="Search" onClick={() => { setSearchOpen((v) => !v); if (searchOpen) setQ(""); }} className={cx("w-10 h-10 rounded-full flex items-center justify-center active:bg-black/[.08]", searchOpen && "bg-black/[.06]")}><Search className="w-5 h-5" /></button>
          <button aria-label="Refresh" onClick={() => refresh()} className="w-10 h-10 rounded-full flex items-center justify-center active:bg-black/[.08]"><RefreshCw className="w-[18px] h-[18px]" /></button>
        </div>
        {searchOpen && <div className="px-3 pb-2 relative"><Search className="w-4 h-4 absolute left-6 top-1/2 -translate-y-[calc(50%+4px)] text-[#6e6e73]" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search mail" className="w-full h-10 rounded-full bg-black/[.05] pl-10 pr-4 text-[15px] outline-none focus:ring-2 focus:ring-[#1A2B4A]" /></div>}
        <div className="px-3 pb-2 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          <button onClick={() => setOnlyUnread(false)} className={cx("h-8 px-3.5 rounded-full text-[13px] font-medium shrink-0", !onlyUnread ? "bg-[#1A2B4A] text-white" : "bg-black/[.05] text-[#3a3a3c]")}>All</button>
          <button onClick={() => setOnlyUnread(true)} className={cx("h-8 px-3.5 rounded-full text-[13px] font-medium shrink-0", onlyUnread ? "bg-[#1A2B4A] text-white" : "bg-black/[.05] text-[#3a3a3c]")}>Unread</button>
        </div>
      </div>

      <div className="px-3 pt-2 lg:px-4 lg:pt-3"><PwaBanners outbox={outbox} /></div>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row lg:items-stretch">
        <nav aria-label="Mailboxes" className={cx("hidden lg:flex lg:flex-col shrink-0 gap-0.5 bg-[#f6f4f0] border-r border-[#e6e1d8] p-2.5 overflow-y-auto overflow-x-hidden transition-[width]", rail ? "lg:w-[64px]" : "lg:w-[216px]")}>
          <button onClick={() => store.set("mail-rail", !rail) || setRail(!rail)} title={rail ? "Expand sidebar" : "Collapse sidebar"} className="self-end w-8 h-8 rounded-lg hover:bg-black/[.06] flex items-center justify-center text-[#3a3a3c] mb-1">{rail ? <PanelLeftOpen className="w-[18px] h-[18px]" /> : <PanelLeftClose className="w-[18px] h-[18px]" />}</button>
          {!!froms.length && <button onClick={fresh} title="Compose (c)" className="h-10 mb-3 rounded-xl bg-[#EBA14D] text-[#042A54] font-semibold text-[14px] flex items-center justify-center gap-2 hover:brightness-95"><PenSquare className="w-4 h-4" />{!rail && "Compose"}</button>}
          {Object.entries(FOLDERS).map(([k, F]) => {
            const on = folder === k && !smart;
            return (
            <button key={k} title={F.label} onClick={() => { setFolder(k); setSmart(null); setSel(null); setChecked(new Set()); }} className={cx("h-9 px-3 rounded-lg flex items-center gap-3 text-[14px] whitespace-nowrap", rail && "justify-center px-0", on ? "bg-[#e3e9f1] text-[#042A54] font-semibold" : "text-[#3a3a3c] hover:bg-black/[.05]")}>
              <F.icon className="w-[18px] h-[18px] shrink-0" />{!rail && F.label}
              {!rail && k === "inbox" && unread > 0 && <span className="ml-auto text-xs font-medium">{unread}</span>}
              {!rail && k === "drafts" && draftsN > 0 && <span className="ml-auto text-xs text-[#6e6e73]">{draftsN}</span>}
            </button>
          ); })}
          {!rail && (isAdmin || boxes.length > 1) && (
            <div className="flex flex-col gap-0.5 mt-4">
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#5e6a78]">Mailboxes</p>
              {[{ id: "all", name: "All mail", address: "" }, ...boxes].map((x) => (
                <button key={x.id} title={x.address} onClick={() => { setMb(x.id); setSel(null); setChecked(new Set()); }} className={cx("h-8 px-3 rounded-lg flex items-center gap-2 text-[13px] whitespace-nowrap", mb === x.id ? "bg-[#e3e9f1] text-[#042A54] font-semibold" : "text-[#3a3a3c] hover:bg-black/[.05]", !x.active && x.id !== "all" && "opacity-50")}>
                  <span className="truncate flex-1 text-left">{x.name || x.address}</span>
                  {(x.id === "all" ? unreadRows.length : unreadBy(x.id)) > 0 && <span className="text-xs">{x.id === "all" ? unreadRows.length : unreadBy(x.id)}</span>}
                </button>
              ))}
            </div>
          )}
          {!rail && (
            <div className="flex flex-col gap-0.5 mt-4">
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#5e6a78]">Smart views</p>
              {[["bids", "Bids and tenders", Briefcase], ["files", "Has attachment", Paperclip], ...(isAdmin ? [["clients", "From clients", Building2]] : [])].map(([k, label, I]) => (
                <button key={k} onClick={() => { setFolder("inbox"); setSmart(smart === k ? null : k); setSel(null); setChecked(new Set()); }} className={cx("h-8 px-3 rounded-lg flex items-center gap-2.5 text-[13px] whitespace-nowrap", smart === k ? "bg-[#e3e9f1] text-[#042A54] font-semibold" : "text-[#3a3a3c] hover:bg-black/[.05]")}><I className="w-4 h-4 shrink-0" />{label}</button>
              ))}
            </div>
          )}
          <div className="mt-auto pt-4 flex flex-col gap-0.5">
            {isAdmin && <button onClick={() => setManage(true)} title="Mailboxes and access" className={cx("h-8 px-3 rounded-lg flex items-center gap-2.5 text-[13px] text-[#3a3a3c] hover:bg-black/[.05] whitespace-nowrap", rail && "justify-center px-0")}><Users className="w-4 h-4 shrink-0" />{!rail && "Mailboxes and access"}</button>}
            {isAdmin && <button onClick={() => setSigOpen(true)} title="Signature" className={cx("h-8 px-3 rounded-lg flex items-center gap-2.5 text-[13px] text-[#3a3a3c] hover:bg-black/[.05] whitespace-nowrap", rail && "justify-center px-0")}><Settings className="w-4 h-4 shrink-0" />{!rail && "Signature"}</button>}
          </div>
        </nav>

        {/* message list: edge to edge on a phone, a card on desktop */}
        <section className="flex-1 min-h-0 w-full flex flex-col bg-white lg:flex-none lg:w-[372px] lg:shrink-0 lg:border-r lg:border-black/[.07]">
          <div className="hidden lg:flex flex-col gap-2.5 px-4 pt-4 pb-3 border-b border-black/[.06]">
            <div className="flex items-baseline gap-2">
              <h1 className="text-[20px] font-bold tracking-tight text-[#042A54]">{smart ? { bids: "Bids and tenders", files: "Has attachment", clients: "From clients" }[smart] : FOLDERS[folder].label}</h1>
              {folder === "inbox" && !smart && unread > 0 && <span className="text-[13px] text-[#5e6a78]">{unread} unread</span>}
              <span className="flex-1" />
              <button title={dense ? "Comfortable rows" : "Compact rows"} onClick={() => { store.set("mail-dense", !dense); setDense(!dense); }} className={cx("w-8 h-8 rounded-lg hover:bg-black/[.06] flex items-center justify-center", dense && "bg-[#e3e9f1]")}><AlignJustify className="w-[18px] h-[18px] text-[#3a3a3c]" /></button>
              <button title="Refresh" onClick={() => refresh()} className="w-8 h-8 rounded-lg hover:bg-black/[.06] flex items-center justify-center"><RefreshCw className="w-4 h-4 text-[#3a3a3c]" /></button>
            </div>
            <div className="relative"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5e6a78]" /><input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people, subjects, files  ( / )" className="w-full h-9 rounded-[10px] bg-[#f1f3f6] pl-9 pr-8 text-[14px] outline-none focus:bg-white focus:ring-2 focus:ring-[#1CADCC]" />{q && <button aria-label="Clear search" onClick={() => setQ("")} className="absolute right-2.5 top-1/2 -translate-y-1/2"><X className="w-4 h-4 text-[#5e6a78]" /></button>}</div>
            {checked.size ? (
              <div role="toolbar" aria-label="Bulk actions" className="flex items-center gap-1 rounded-[10px] bg-[#e8eef6] pl-3 pr-1 h-9 text-[13px] text-[#042A54]"><b className="font-semibold">{checked.size} selected</b>{listWritable && <span className="ml-auto flex"><Actions /></span>}<button aria-label="Clear selection" onClick={() => setChecked(new Set())} className="w-8 h-8 flex items-center justify-center"><X className="w-4 h-4" /></button></div>
            ) : (
              <div className="flex gap-1.5 flex-wrap">
                {[["All", !onlyUnread && !onlyFiles && !onlyStar, () => { setOnlyUnread(false); setOnlyFiles(false); setOnlyStar(false); }], ["Unread", onlyUnread, () => setOnlyUnread((v) => !v)], ["Files", onlyFiles, () => setOnlyFiles((v) => !v)], ["Starred", onlyStar, () => setOnlyStar((v) => !v)]].map(([l, on, fn]) => <button key={l} onClick={fn} className={cx("h-7 px-3 rounded-full text-[13px] font-medium", on ? "bg-[#042A54] text-white" : "bg-[#f1f3f6] text-[#3a3a3c] hover:bg-[#e7eaee]")}>{l}</button>)}
              </div>
            )}
          </div>
          <NotifyNudge />
          {!!qq && <div className="hidden lg:block px-4 py-3 border-b border-black/[.06] text-[13px]">
            <div className="flex gap-1.5 flex-wrap mb-2">{[["has:file"], ["from:"], ["client:"]].map(([t]) => <button key={t} onClick={() => setQ((v) => (v.includes(t) ? v : `${v} ${t}`.trim()))} className="px-2.5 h-6 rounded-full border border-black/10 text-[12px] text-[#3a3a3c] hover:bg-black/[.04]">{t}</button>)}</div>
            {!!groups.length && <>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5e6a78] mb-1">People</p>
              <div className="flex gap-1.5 flex-wrap mb-2">{[...new Map(rows.filter((r) => r.direction === "in").map((r) => [r.from_email, r])).values()].slice(0, 4).map((r) => <button key={r.from_email} onClick={() => setQ(`from:${r.from_email}`)} className="flex items-center gap-1.5 h-7 pl-1 pr-2.5 rounded-full bg-[#f1f3f6] hover:bg-[#e7eaee]"><span className="scale-75 -m-1.5 origin-center"><Avatar s={r.from_name || r.from_email} /></span><span className="max-w-[120px] truncate">{r.from_name || r.from_email}</span></button>)}</div>
              {rows.some((r) => r.attachments?.length) && <><p className="text-[11px] font-semibold uppercase tracking-wider text-[#5e6a78] mb-1">Files</p>
              <div className="flex flex-col gap-1 mb-1">{rows.filter((r) => r.attachments?.length).slice(0, 3).map((r) => <button key={r.id} onClick={() => { const g = groups.find((x) => x.ids.includes(r.id)); g && openThread(g); }} className="flex items-center gap-2 text-left hover:underline"><Paperclip className="w-3.5 h-3.5 text-[#a12a2a] shrink-0" /><span className="truncate">{r.attachments[0].filename}</span><span className="text-[#5e6a78] shrink-0">{nameOf(r)}</span></button>)}</div></>}
            </>}
          </div>}
          {!groups.length && <p className="py-16 text-center text-[15px] text-[#6e6e73]">{list.isLoading ? "Loading…" : qq ? "Nothing matches your search." : onlyUnread ? "No unread mail." : "Nothing here."}</p>}
          {pull > 0 && <div style={{ height: pull }} className="flex items-center justify-center text-[12px] text-[#6e6e73] overflow-hidden">{pull > 40 ? "Release to refresh" : "Pull to refresh"}</div>}
          <ul {...pullTouch} className="flex-1 min-h-0 overflow-auto overscroll-contain pb-24 lg:pb-0 divide-y divide-black/[.05]">
            {dated.map(({ g, head }) => <Fragment key={g.key}>{head && <li className="hidden lg:block px-4 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#5e6a78] bg-white !border-t-0">{head}</li>}{renderRow(g)}</Fragment>)}
          </ul>
          <p className="hidden lg:flex gap-3 px-4 py-2 border-t border-black/[.06] text-[12px] text-[#5e6a78]"><span>j / k move</span><span>e archive</span><span>r reply</span><span>c compose</span></p>
        </section>

        {/* message: a full screen on a phone, the right-hand pane on desktop */}
        <section className={cx("bg-white min-w-0 lg:flex-1 lg:relative lg:overflow-hidden", sel ? "fixed inset-0 z-[45] flex flex-col lg:static lg:flex" : "hidden lg:flex lg:flex-col")}>
          {!sel || !last ? (
            <div className="py-28 lg:m-auto text-center text-[#6e6e73]"><Mail className="w-9 h-9 mx-auto mb-3 opacity-40" /><p className="text-[15px]">Select a conversation</p><p className="text-xs mt-3 opacity-70">c compose · r reply · a reply all · f forward · e archive · # delete · j/k next/previous</p></div>
          ) : (
            <div className="flex flex-col flex-1 min-h-0">
              <div className="shrink-0 min-h-12 lg:h-[52px] px-1.5 lg:px-4 pt-[env(safe-area-inset-top)] lg:pt-0 flex items-center justify-between border-b border-black/[.06]">
                <div className="flex items-center"><button aria-label="Back" className="lg:hidden w-10 h-10 flex items-center justify-center active:bg-black/[.06] rounded-full" onClick={closeThread}><ChevronLeft className="w-6 h-6" /></button>{canWrite ? <Actions /> : <span className="text-[13px] text-[#6e6e73] px-2">Read-only</span>}{isAdmin && last.direction === "in" && <Ic icon={Ban} label="Block sender" on={blockSender} />}</div>
                <div className="flex items-center gap-1">
                  {canWrite && <Ic icon={Star} label="Star (s)" active={last.starred} on={() => patch([last.id], { starred: !last.starred })} />}
                  {isAdmin && <button onClick={() => setCtx((v) => !v)} aria-pressed={ctx} className={cx("hidden lg:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium text-[#042A54] hover:bg-black/[.06]", ctx && "bg-[#e3e9f1]")}><Building2 className="w-4 h-4" />Client</button>}
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 lg:px-10 pt-4 lg:pt-7 pb-6 lg:pb-10"><div className="lg:max-w-[760px] lg:mx-auto">
                <h2 className="text-[20px] lg:text-[22px] leading-snug font-semibold tracking-tight text-[#042A54] mb-2 lg:mb-1 break-words">{last.subject || "(no subject)"}</h2>
                <p className="hidden lg:block text-[13px] text-[#5e6a78] mb-5">{msgs.length} message{msgs.length > 1 ? "s" : ""}{ctxClient ? <> · <button onClick={() => setCtx(true)} className="text-[#0b5b6e] font-medium hover:underline">{ctxClient.name}</button></> : null}</p>
                {msgs.map((m, i) => {
                  const isLast = i === msgs.length - 1, isOpen = isLast || open.has(m.id);
                  return (
                    <article key={m.id} className={cx("py-3 lg:py-4", i > 0 && "border-t border-black/[.06]")}>
                      <header className="flex items-start gap-3 cursor-pointer" onClick={() => !isLast && setOpen((s) => { const n = new Set(s); n.has(m.id) ? n.delete(m.id) : n.add(m.id); return n; })}>
                        <Avatar s={m.direction === "in" ? m.from_name || m.from_email : "Me"} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2 flex-wrap"><span className="font-semibold text-[15px] lg:text-[14px]">{m.direction === "in" ? m.from_name || m.from_email : "You"}</span>{m.direction === "in" && m.from_name && <span className="hidden sm:inline text-[13px] text-[#6e6e73]">&lt;{m.from_email}&gt;</span>}</div>
                          <p className="text-[13px] text-[#6e6e73] truncate">{isOpen ? <>to {m.to_email}{m.cc ? ` · cc ${m.cc}` : ""}{m.bcc ? ` · bcc ${m.bcc}` : ""}</> : m.snippet}</p>
                        </div>
                        <span className="text-xs text-[#6e6e73] shrink-0 pt-1">{when(m.created_at, isOpen && window.innerWidth >= 1024)}</span>
                      </header>
                      {isOpen && <div className="mt-3 lg:pl-12"><Body m={m} /><Attachments m={m} /></div>}
                    </article>
                  );
                })}
                {isAdmin && last.contact_id && <button onClick={() => nav(`/portal/marketing/contacts/${last.contact_id}`)} className="mt-2 text-[13px] text-[#1A2B4A] underline">View contact record</button>}
                {canWrite && <div className="hidden lg:block mt-6">
                  <button onClick={() => start("reply", last)} className="w-full text-left rounded-2xl border border-black/10 hover:border-[#042A54] px-5 py-3.5 text-[14px] text-[#5e6a78] flex items-center gap-2"><Reply className="w-4 h-4" />Reply to {last.direction === "in" ? last.from_name || last.from_email : "this conversation"}…<span className="ml-auto text-[11px] border border-black/15 border-b-2 rounded px-1.5">r</span></button>
                  <div className="flex gap-2 mt-2"><Btn variant="ghost" onClick={() => start("all", last)}><ReplyAll className="w-4 h-4" />Reply all</Btn><Btn variant="ghost" onClick={() => start("fwd", last)}><Forward className="w-4 h-4" />Forward</Btn></div>
                </div>}
              </div></div>
              {ctx && isAdmin && <aside aria-label="Client" className="hidden lg:block absolute right-0 top-[52px] bottom-0 w-[300px] z-20 bg-[#fafbfc] border-l border-black/[.08] shadow-[-10px_0_28px_rgba(4,42,84,.10)] overflow-y-auto p-5">
                <div className="flex items-center mb-3"><p className="text-[11px] font-semibold uppercase tracking-wider text-[#5e6a78] flex-1">Client</p><button aria-label="Close" onClick={() => setCtx(false)}><X className="w-4 h-4" /></button></div>
                {ctxClient ? <>
                  <p className="font-semibold text-[15px]">{ctxClient.name}</p>
                  <p className="text-[13px] text-[#5e6a78]">{[ctxClient.contact_name, ctxClient.email, ctxClient.phone].filter(Boolean).join(" · ")}</p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5e6a78] mt-5 mb-2">Invoices</p>
                  {ctxInv.length ? <ul className="flex flex-col gap-1.5">{ctxInv.map((i) => <li key={i.id}><button onClick={() => nav(`/portal/invoices/${i.id}`)} className="w-full flex items-center gap-2 text-[13px] text-left hover:underline"><Receipt className="w-3.5 h-3.5 shrink-0" /><span className="flex-1 truncate">{i.number}</span><span className={cx("px-2 rounded-full text-[11px] font-semibold", i.status === "paid" ? "bg-[#e6f4ea] text-[#14612c]" : i.status === "sent" ? "bg-[#fff1d6] text-[#7a4a00]" : "bg-black/[.06] text-[#3a3a3c]")}>{i.status}</span></button></li>)}</ul> : <p className="text-[13px] text-[#5e6a78]">No invoices yet.</p>}
                  <div className="mt-5 flex flex-col gap-2"><Btn variant="ghost" onClick={() => nav("/portal/invoices")}><Receipt className="w-4 h-4" />Invoices</Btn><Btn variant="ghost" onClick={() => nav("/portal/clients")}><ExternalLink className="w-4 h-4" />Open clients</Btn></div>
                </> : <>
                  <p className="text-[14px]">{ctxEmail} is not a client yet.</p>
                  <div className="mt-4"><Btn variant="ghost" onClick={() => nav("/portal/clients")}><Building2 className="w-4 h-4" />Add as client</Btn></div>
                </>}
              </aside>}
              {canWrite && <div style={{ paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom))" }} className="lg:hidden shrink-0 flex gap-2 px-3 pt-2 border-t border-black/[.06] bg-white">
                <button onClick={() => start("reply", last)} className="flex-1 h-12 rounded-full bg-[#1A2B4A] text-white font-medium text-[15px] flex items-center justify-center gap-2 active:opacity-90"><Reply className="w-5 h-5" />Reply</button>
                <button aria-label="Reply all" onClick={() => start("all", last)} className="w-12 h-12 rounded-full bg-black/[.06] flex items-center justify-center active:bg-black/[.1]"><ReplyAll className="w-5 h-5" /></button>
                <button aria-label="Forward" onClick={() => start("fwd", last)} className="w-12 h-12 rounded-full bg-black/[.06] flex items-center justify-center active:bg-black/[.1]"><Forward className="w-5 h-5" /></button>
              </div>}
            </div>
          )}
        </section>
      </div>

      {sheet && renderSheet()}
      {!!froms.length && !compose && !sel && <button onClick={fresh} aria-label="Compose" style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom))" }} className="lg:hidden fixed right-5 z-40 w-14 h-14 rounded-full bg-[#1A2B4A] text-white shadow-xl flex items-center justify-center active:scale-95"><PenSquare className="w-6 h-6" /></button>}
      {compose && <Compose key={compose.key} init={compose} froms={froms} signature={settings?.mail_signature || ""} onClose={(gone) => { setCompose(null); refresh(); }} onSend={onSend} />}
      {manage && <Mailboxes onClose={() => setManage(false)} />}
      {sigOpen && <SignatureModal settings={settings} onClose={() => setSigOpen(false)} />}
      {toast && (
        <div className={cx("fixed left-1/2 -translate-x-1/2 bottom-24 lg:bottom-6 z-[60] flex items-center gap-4 rounded-full px-5 h-12 text-[14px] shadow-2xl", toast.err ? "bg-[#b42318] text-white" : "bg-[#1d1d1f] text-white")}>
          {toast.text}
          {toast.undo && <button className="font-semibold underline" onClick={() => pending.current?.()}>Undo</button>}
          {!toast.hold && <button onClick={() => setToast(null)}><X className="w-4 h-4" /></button>}
        </div>
      )}
    </div>
  );
}
