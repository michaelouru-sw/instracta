import { useEffect, useRef, useState } from "react";
import { Bold, Italic, Underline, Link2, List, ListOrdered, Paperclip, Send, X, Minus, Trash2, Maximize2, MoreHorizontal } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { save, remove } from "../../../data";
import { cx } from "../../../ui";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
const parse = (v) => String(v || "").split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);

function Chips({ label, value, onChange, autoFocus }) {
  const [txt, setTxt] = useState("");
  const [sug, setSug] = useState([]);
  useEffect(() => {
    const q = txt.trim();
    if (q.length < 2) return setSug([]);
    const t = setTimeout(async () => {
      const { data } = await supabase.from("mk_contacts").select("email, first_name, last_name").or(`email.ilike.%${q}%,first_name.ilike.%${q}%,last_name.ilike.%${q}%`).limit(6);
      setSug((data || []).filter((c) => !value.includes(c.email)));
    }, 180);
    return () => clearTimeout(t);
  }, [txt]);
  const add = (raw) => { const n = parse(raw).filter((x) => !value.includes(x)); if (n.length) onChange([...value, ...n]); setTxt(""); setSug([]); };
  return (
    <div className="relative flex items-start gap-2 border-b border-black/[.06] px-4 py-1.5">
      <span className="text-[13px] text-[#6e6e73] w-9 pt-2 shrink-0">{label}</span>
      <div className="flex flex-wrap gap-1.5 flex-1 min-w-0 items-center">
        {value.map((a) => (
          <span key={a} className={cx("inline-flex items-center gap-1 h-7 pl-2.5 pr-1.5 rounded-full text-[13px]", EMAIL.test(a) ? "bg-[#eef1f6] text-[#1A2B4A]" : "bg-[#fdeaea] text-[#b42318]")}>
            {a}<button type="button" onClick={() => onChange(value.filter((x) => x !== a))} className="w-4 h-4 rounded-full hover:bg-black/10 flex items-center justify-center"><X className="w-3 h-3" /></button>
          </span>
        ))}
        <input autoFocus={autoFocus} value={txt} onChange={(e) => setTxt(e.target.value)} onBlur={() => txt && add(txt)} onPaste={(e) => { const t = e.clipboardData.getData("text"); if (/[,;\s]/.test(t.trim())) { e.preventDefault(); add(t); } }}
          onKeyDown={(e) => { if (["Enter", ",", ";", " ", "Tab"].includes(e.key) && txt.trim()) { e.preventDefault(); add(txt); } else if (e.key === "Backspace" && !txt && value.length) onChange(value.slice(0, -1)); }}
          className="flex-1 min-w-[100px] h-8 bg-transparent outline-none text-[14px]" />
      </div>
      {!!sug.length && (
        <ul className="absolute left-14 top-full z-10 mt-1 w-72 rounded-xl bg-white shadow-xl ring-1 ring-black/10 py-1">
          {sug.map((c) => <li key={c.email}><button type="button" onMouseDown={(e) => { e.preventDefault(); add(c.email); }} className="w-full text-left px-3 py-1.5 hover:bg-black/[.04] text-[13px]"><span className="font-medium">{[c.first_name, c.last_name].filter(Boolean).join(" ") || c.email}</span><span className="block text-[#6e6e73]">{c.email}</span></button></li>)}
        </ul>
      )}
    </div>
  );
}

const fileToB64 = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(f); });

// init: { from, to[], cc[], bcc[], subject, html, in_reply_to, thread_key, draft_id }
export default function Compose({ init, froms, signature, onClose, onSend }) {
  const [f, setF] = useState({ from: init.from || froms[0]?.address, to: init.to || [], cc: init.cc || [], bcc: init.bcc || [], subject: init.subject || "" });
  const [showCc, setShowCc] = useState(!!(init.cc?.length || init.bcc?.length));
  const [atts, setAtts] = useState([]);
  const [min, setMin] = useState(false);
  const [big, setBig] = useState(false);
  const [state, setState] = useState("");
  const hasQuote = typeof init.html === "string" && /<blockquote/i.test(init.html);
  const [qOpen, setQOpen] = useState(!hasQuote || (init.html || "").length < 1500);
  const ed = useRef(null), draft = useRef(init.draft_id || null), dirty = useRef(false), file = useRef(null);
  const sig = signature ? `<br><div data-sig style="color:#6e6e73">${signature.replace(/\n/g, "<br>")}</div>` : "";
  useEffect(() => { if (ed.current) ed.current.innerHTML = init.html != null ? init.html : `<br>${sig}`; if (!init.to?.length) return; ed.current?.focus(); }, []);

  const cmd = (c, v) => { ed.current?.focus(); document.execCommand(c, false, v); dirty.current = true; };
  const link = () => { const u = prompt("Link address"); if (u) cmd("createLink", /^https?:|^mailto:/.test(u) ? u : `https://${u}`); };
  const html = () => ed.current?.innerHTML || "";
  const empty = () => !f.to.length && !f.subject && !(ed.current?.innerText || "").replace(signature || "", "").trim() && !atts.length;

  // autosave to Drafts whenever something changed (and once more on close)
  const flush = async () => {
    if (!dirty.current || empty()) return;
    dirty.current = false;
    const text = ed.current?.innerText || "";
    const row = { direction: "draft", mailbox_id: froms.find((x) => x.address === f.from)?.id || null, from_email: f.from, to_email: f.to.join(", "), cc: f.cc.join(", ") || null, bcc: f.bcc.join(", ") || null, subject: f.subject, body_html: html(), body_text: text, snippet: text.replace(/\s+/g, " ").slice(0, 160), in_reply_to: init.in_reply_to || null, thread_key: init.thread_key || "", is_read: true };
    try { const r = await save("mk_mail", row, draft.current || undefined); draft.current = r?.id || draft.current; setState("Draft saved"); } catch { setState(""); }
  };
  useEffect(() => { const t = setInterval(flush, 2500); return () => clearInterval(t); }, [f, atts]);
  const touch = (n) => { dirty.current = true; setF((x) => ({ ...x, ...n })); };

  const attach = async (files) => {
    const list = [...files]; const total = atts.reduce((n, a) => n + a.size, 0) + list.reduce((n, a) => n + a.size, 0);
    if (total > 3e6) return setState("Attachments are limited to 3 MB in total");
    const add = await Promise.all(list.map(async (x) => ({ filename: x.name, content_type: x.type, size: x.size, content: await fileToB64(x) })));
    setAtts((a) => [...a, ...add]); dirty.current = true;
  };

  const send = () => {
    const bad = [...f.to, ...f.cc, ...f.bcc].find((a) => !EMAIL.test(a));
    if (!f.to.length) return setState("Add a recipient");
    if (bad) return setState(`"${bad}" is not a valid address`);
    if (!f.subject.trim() && !confirm("Send without a subject?")) return;
    onSend({ ...f, html: html(), attachments: atts, in_reply_to: init.in_reply_to, thread_key: init.thread_key, draft_id: draft.current });
  };
  const discard = async () => { if (draft.current) { try { await remove("mk_mail", draft.current); } catch {} } onClose(true); };
  const close = async () => { await flush(); onClose(false); };
  const key = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); send(); } };

  const Tb = ({ icon: I, on, t }) => <button type="button" title={t} onMouseDown={(e) => { e.preventDefault(); on(); }} className="w-8 h-8 rounded-lg hover:bg-black/[.06] flex items-center justify-center text-[#3a3a3c]"><I className="w-4 h-4" /></button>;

  return (
    <div onKeyDown={key} className={cx("fixed z-50 bg-white shadow-2xl ring-1 ring-black/10 flex flex-col", big ? "inset-4 sm:inset-10 rounded-3xl" : "right-0 sm:right-6 bottom-0 w-full sm:w-[600px] rounded-t-2xl", min ? "h-12" : !big && "max-h-[min(88dvh,820px)]")}>
      <header className="h-12 shrink-0 px-4 flex items-center justify-between bg-[#1A2B4A] text-white rounded-t-2xl cursor-pointer" onClick={() => setMin(!min)}>
        <span className="text-[14px] font-medium truncate">{f.subject || (init.in_reply_to ? "Reply" : "New message")}</span>
        <span className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button title="Minimise" onClick={() => setMin(!min)} className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center"><Minus className="w-4 h-4" /></button>
          <button title="Expand" onClick={() => { setBig(!big); setMin(false); }} className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center"><Maximize2 className="w-3.5 h-3.5" /></button>
          <button title="Save and close" onClick={close} className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center"><X className="w-4 h-4" /></button>
        </span>
      </header>
      {!min && (
        <>
          <div className="shrink-0 max-h-[34dvh] overflow-y-auto overscroll-contain">
            <div className="flex items-center gap-2 border-b border-black/[.06] px-4 h-10">
              <span className="text-[13px] text-[#6e6e73] w-9">From</span>
              <select value={f.from} onChange={(e) => touch({ from: e.target.value })} className="flex-1 bg-transparent outline-none text-[14px]">{froms.map((a) => <option key={a.address} value={a.address}>{a.name ? `${a.name} <${a.address}>` : a.address}</option>)}</select>
              {!showCc && <button className="text-[13px] text-[#1A2B4A] font-medium" onClick={() => setShowCc(true)}>Cc Bcc</button>}
            </div>
            <Chips label="To" value={f.to} onChange={(v) => touch({ to: v })} autoFocus={!init.to?.length} />
            {showCc && <><Chips label="Cc" value={f.cc} onChange={(v) => touch({ cc: v })} /><Chips label="Bcc" value={f.bcc} onChange={(v) => touch({ bcc: v })} /></>}
            <input value={f.subject} onChange={(e) => touch({ subject: e.target.value })} placeholder="Subject" className="w-full h-11 px-4 border-b border-black/[.06] outline-none text-[14px] font-medium shrink-0" />
          </div>
          <div className="flex-1 min-h-[160px] overflow-y-auto overscroll-contain flex flex-col">
            <div ref={ed} contentEditable suppressContentEditableWarning onInput={() => (dirty.current = true)} onPaste={(e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); }} className={cx("flex-auto shrink-0 min-h-[160px] px-4 py-3 outline-none text-[15px] leading-relaxed break-words [overflow-wrap:anywhere] [&_img]:max-w-full [&_table]:max-w-full [&_pre]:whitespace-pre-wrap", !qOpen && "[&_blockquote]:hidden") + " [&_blockquote]:border-l-2 [&_blockquote]:border-black/15 [&_blockquote]:pl-3 [&_blockquote]:text-[#6e6e73] [&_a]:text-[#1A2B4A] [&_a]:underline [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5"} />
            {hasQuote && <button type="button" onClick={() => setQOpen(!qOpen)} title={qOpen ? "Hide quoted text" : "Show quoted text"} className="mx-4 mb-3 self-start inline-flex items-center gap-1 h-6 px-2 rounded-md bg-black/[.06] hover:bg-black/10 text-[#6e6e73]"><MoreHorizontal className="w-4 h-4" /></button>}
          </div>
          {!!atts.length && (
            <div className="shrink-0 border-t border-black/[.06] px-4 pt-2 pb-2 bg-[#fafafa]">
              <div className="flex items-center justify-between text-[12px] text-[#6e6e73] mb-1.5"><span>{atts.length} {atts.length === 1 ? "file" : "files"} · {(atts.reduce((n, a) => n + a.size, 0) / 1048576).toFixed(1)} of 3 MB</span><button type="button" onClick={() => setAtts([])} className="hover:text-[#b42318]">Remove all</button></div>
              <div className="flex flex-nowrap gap-1.5 overflow-x-auto overscroll-contain pb-1">
                {atts.map((a, i) => <span key={i} title={a.filename} className="inline-flex items-center gap-1.5 h-7 pl-2.5 pr-1.5 rounded-full bg-black/[.05] text-[13px] shrink-0"><Paperclip className="w-3.5 h-3.5 shrink-0" /><span className="truncate max-w-[140px] sm:max-w-[180px]">{a.filename}</span><span className="text-[#6e6e73] shrink-0 text-[12px]">{Math.max(1, Math.round(a.size / 1024))} KB</span><button type="button" aria-label={`Remove ${a.filename}`} onClick={() => setAtts(atts.filter((_, j) => j !== i))} className="w-5 h-5 rounded-full hover:bg-black/10 flex items-center justify-center shrink-0"><X className="w-3 h-3" /></button></span>)}
              </div>
            </div>
          )}
          <footer className="shrink-0 border-t border-black/[.06] px-3 py-2 flex items-center gap-1">
            <button onClick={send} className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#1A2B4A] text-white text-sm font-medium hover:bg-[#23385C] mr-2"><Send className="w-4 h-4" />Send</button>
            <Tb icon={Bold} t="Bold" on={() => cmd("bold")} /><Tb icon={Italic} t="Italic" on={() => cmd("italic")} /><Tb icon={Underline} t="Underline" on={() => cmd("underline")} />
            <Tb icon={List} t="Bullets" on={() => cmd("insertUnorderedList")} /><Tb icon={ListOrdered} t="Numbers" on={() => cmd("insertOrderedList")} /><Tb icon={Link2} t="Link" on={link} />
            <Tb icon={Paperclip} t="Attach files" on={() => file.current.click()} />
            <input ref={file} type="file" multiple hidden onChange={(e) => { attach(e.target.files); e.target.value = ""; }} />
            <span className="flex-1 text-right text-[12px] text-[#6e6e73] pr-2 truncate">{state}</span>
            <button title="Discard draft" onClick={discard} className="w-8 h-8 rounded-lg hover:bg-black/[.06] flex items-center justify-center text-[#6e6e73]"><Trash2 className="w-4 h-4" /></button>
          </footer>
        </>
      )}
    </div>
  );
}
