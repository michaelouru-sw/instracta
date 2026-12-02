import { useState, useMemo } from "react";
import { Archive, Star, Send, PenSquare, Mail, ArchiveRestore } from "lucide-react";
import { useRows, useRefresh, save, adminApi } from "../../data";
import { PageTitle, Panel, Btn, Modal, Field, inputCls, ErrorLine, cx } from "../../ui";
import { useAction } from "./shared";

const when = (d) => {
  const x = new Date(d), n = new Date();
  return x.toDateString() === n.toDateString() ? x.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : x.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
const who = (m) => (m.direction === "out" ? `To ${m.to_email}` : m.from_name || m.from_email);

function Body({ m }) {
  // Sandboxed with no scripts: received HTML can never run code inside the portal.
  if (m.body_html) return <iframe title="message" sandbox="" srcDoc={`<base target="_blank"><style>body{font:15px/1.55 -apple-system,Segoe UI,Arial,sans-serif;color:#1d1d1f;margin:0;word-wrap:break-word}img{max-width:100%;height:auto}</style>${m.body_html}`} className="w-full min-h-[220px] rounded-xl bg-white" onLoad={(e) => { try { e.target.style.height = e.target.contentDocument.body.scrollHeight + 24 + "px"; } catch {} }} />;
  return <pre className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed text-[#1d1d1f]">{m.body_text || "(no content)"}</pre>;
}

function Compose({ init, onClose, onSent }) {
  const [f, setF] = useState(init);
  const a = useAction();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title={init.in_reply_to ? "Reply" : "New message"} onClose={onClose} wide>
      <div className="space-y-4">
        <Field label="To"><input className={inputCls} value={f.to} onChange={set("to")} placeholder="name@example.com" /></Field>
        <Field label="Subject"><input className={inputCls} value={f.subject} onChange={set("subject")} /></Field>
        <Field label="Message"><textarea className={cx(inputCls, "h-56 py-3 resize-y")} value={f.body} onChange={set("body")} /></Field>
        <ErrorLine error={a.err} />
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn busy={a.busy} onClick={() => a.run(async () => { await adminApi("mk-admin", { action: "mail_send", ...f }); onSent(); })}><Send className="w-4 h-4" />Send</Btn>
        </div>
      </div>
    </Modal>
  );
}

export default function Inbox() {
  const refresh = useRefresh();
  const [view, setView] = useState("inbox");
  const [sel, setSel] = useState(null);
  const [compose, setCompose] = useState(null);
  const filters = view === "archived" ? [["archived", "eq", true]] : view === "sent" ? [["direction", "eq", "out"], ["archived", "eq", false]] : view === "starred" ? [["starred", "eq", true]] : [["archived", "eq", false], ["direction", "eq", "in"]];
  const q = useRows("mk_mail", { select: "id, direction, from_email, from_name, to_email, subject, is_read, starred, archived, created_at, thread_key", filters, order: ["created_at", false], page: 0, size: 100 });
  const rows = q.data?.rows || [];
  const unread = rows.filter((r) => !r.is_read && r.direction === "in").length;
  const one = useRows("mk_mail", { filters: sel ? [["id", "eq", sel]] : [["id", "eq", "00000000-0000-0000-0000-000000000000"]], page: 0, size: 1 });
  const m = sel ? one.data?.rows?.[0] : null;
  const thread = useRows("mk_mail", { select: "id, direction, from_name, from_email, to_email, created_at, body_text", filters: m ? [["thread_key", "eq", m.thread_key], ["id", "neq", m.id]] : [["id", "eq", "00000000-0000-0000-0000-000000000000"]], order: ["created_at", true], page: 0, size: 20 });

  const open = async (r) => { setSel(r.id); if (!r.is_read && r.direction === "in") { await save("mk_mail", { is_read: true }, r.id); refresh(); } };
  const patch = async (v) => { await save("mk_mail", v, m.id); refresh(); };
  const reply = () => setCompose({ to: m.direction === "out" ? m.to_email : m.from_email, subject: /^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`, body: `\n\nOn ${new Date(m.created_at).toLocaleString("en-GB")}, ${m.from_name || m.from_email} wrote:\n${(m.body_text || "").split("\n").map((l) => "> " + l).join("\n")}`, in_reply_to: m.message_id || "" });

  return (
    <div>
      <PageTitle title="Inbox" sub="Mail sent to any address at instracta.com lands here." action={<Btn onClick={() => setCompose({ to: "", subject: "", body: "" })}><PenSquare className="w-4 h-4" />Compose</Btn>} />
      <div className="flex gap-2 mb-4 flex-wrap">
        {[["inbox", `Inbox${unread ? ` (${unread})` : ""}`], ["starred", "Starred"], ["sent", "Sent"], ["archived", "Archived"]].map(([k, l]) => (
          <button key={k} onClick={() => { setView(k); setSel(null); }} className={cx("h-9 px-4 rounded-full text-sm font-medium", view === k ? "bg-[#1A2B4A] text-white" : "bg-black/[.05] text-[#1d1d1f] hover:bg-black/[.09]")}>{l}</button>
        ))}
      </div>
      <div className="grid lg:grid-cols-[360px_1fr] gap-5 items-start">
        <Panel pad={false}>
          {!rows.length && <p className="p-8 text-center text-[15px] text-[#6e6e73]">{q.isLoading ? "Loading…" : "No messages here."}</p>}
          <ul className="divide-y divide-black/[.06] max-h-[70vh] overflow-auto">
            {rows.map((r) => (
              <li key={r.id}>
                <button onClick={() => open(r)} className={cx("w-full text-left px-4 py-3 hover:bg-black/[.03]", sel === r.id && "bg-black/[.05]")}>
                  <div className="flex items-center gap-2">
                    {!r.is_read && r.direction === "in" && <span className="w-2 h-2 rounded-full bg-[#1A2B4A] shrink-0" />}
                    <span className={cx("truncate text-[14px] flex-1", !r.is_read && r.direction === "in" ? "font-semibold" : "text-[#3a3a3c]")}>{who(r)}</span>
                    {r.starred && <Star className="w-3.5 h-3.5 fill-[#f5a623] text-[#f5a623]" />}
                    <span className="text-xs text-[#6e6e73] shrink-0">{when(r.created_at)}</span>
                  </div>
                  <p className="truncate text-[14px] text-[#1d1d1f] mt-0.5">{r.subject || "(no subject)"}</p>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          {!m ? <div className="py-20 text-center text-[#6e6e73]"><Mail className="w-8 h-8 mx-auto mb-3 opacity-50" />Select a message</div> : (
            <div>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <h2 className="text-[20px] font-semibold tracking-tight">{m.subject || "(no subject)"}</h2>
                  <p className="text-[14px] text-[#6e6e73] mt-1">{m.direction === "out" ? `To ${m.to_email}` : `${m.from_name ? m.from_name + " · " : ""}${m.from_email}`} · {new Date(m.created_at).toLocaleString("en-GB")}</p>
                  {m.direction === "in" && <p className="text-[13px] text-[#6e6e73]">Sent to {m.to_email}</p>}
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <Btn variant="ghost" className="!px-3" title="Star" onClick={() => patch({ starred: !m.starred })}><Star className={cx("w-4 h-4", m.starred && "fill-[#f5a623] text-[#f5a623]")} /></Btn>
                  <Btn variant="ghost" className="!px-3" title={m.archived ? "Move to inbox" : "Archive"} onClick={async () => { await patch({ archived: !m.archived }); setSel(null); }}>{m.archived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}</Btn>
                  <Btn onClick={reply}><Send className="w-4 h-4" />Reply</Btn>
                </div>
              </div>
              <Body m={m} />
              {!!m.attachments?.length && <p className="mt-4 text-[13px] text-[#6e6e73]">Attachments: {m.attachments.map((a) => a.filename).join(", ")} (view in the Resend dashboard)</p>}
              {!!thread.data?.rows?.length && (
                <div className="mt-6 pt-4 border-t border-black/[.06]">
                  <p className="text-[13px] font-medium text-[#6e6e73] mb-2">Earlier in this conversation</p>
                  {thread.data.rows.map((t) => (
                    <button key={t.id} onClick={() => setSel(t.id)} className="block w-full text-left py-2 text-[14px] hover:bg-black/[.03] rounded-lg px-2">
                      <span className="font-medium">{t.direction === "out" ? "You" : t.from_name || t.from_email}</span> <span className="text-[#6e6e73]">· {when(t.created_at)} · {(t.body_text || "").replace(/\s+/g, " ").slice(0, 80)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </Panel>
      </div>
      {compose && <Compose init={compose} onClose={() => setCompose(null)} onSent={() => { setCompose(null); refresh(); }} />}
    </div>
  );
}
