import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useOne, useRows, useRefresh, save, day, adminApi } from "../../data";
import { Panel, Badge, Btn, inputCls, ErrorLine, cx } from "../../ui";
import { CATEGORIES, statusTone } from "./Tickets";

export default function Ticket() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const refresh = useRefresh();
  const t = useOne("tickets", id, "*, org:organisations(name, contact_email), creator:profiles(full_name, email)");
  const msgs = useRows("ticket_messages", { select: "*, author:profiles(full_name)", filters: [["ticket_id", "eq", id]], order: ["created_at", true], size: 200 });
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const k = t.data;
  if (t.isLoading) return null;
  if (!k) return <p className="text-[#6e6e73]">Ticket not found.</p>;

  const send = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try { await save("ticket_messages", { ticket_id: id, body, internal: isAdmin && internal }); adminApi("push", { action: "notify_ticket", ticket: id, internal: isAdmin && internal }).catch(() => {}); window.dispatchEvent(new Event("portal-badge")); setBody(""); setInternal(false); await refresh(); }
    catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const setStatus = async (status) => { try { await save("tickets", { status }, id); refresh(); window.dispatchEvent(new Event("portal-badge")); } catch (x) { setErr(x); } };
  const closed = k.status === "closed";

  return (
    <>
      <Link to="/portal/support" className="inline-flex items-center gap-2 text-sm text-[#6e6e73] hover:text-black mb-5"><ArrowLeft className="w-4 h-4" />Tickets</Link>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{k.subject}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-[14px] text-[#6e6e73]">{k.number}<Badge tone={statusTone(k.status)}>{k.status}</Badge><Badge tone="draft">{CATEGORIES[k.category]}</Badge>{k.priority === "high" && <Badge tone="void">high priority</Badge>}
            {isAdmin && <span>· {k.org?.name}{k.creator ? `, ${k.creator.full_name || k.creator.email}` : ""}</span>}</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && !["resolved", "closed"].includes(k.status) && <Btn variant="ghost" onClick={() => setStatus("resolved")}>Mark resolved</Btn>}
          {closed || k.status === "resolved" ? <Btn variant="ghost" onClick={() => setStatus("open")}>Reopen</Btn> : !isAdmin && <Btn variant="ghost" onClick={() => setStatus("closed")}>Close ticket</Btn>}
          {isAdmin && k.status !== "closed" && <Btn variant="ghost" onClick={() => setStatus("closed")}>Close</Btn>}
        </div>
      </div>
      <div className="space-y-3 max-w-3xl">
        {(msgs.data?.rows || []).map((m) => {
          const mine = isAdmin ? m.is_staff : !m.is_staff;
          return (
            <div key={m.id} className={cx("rounded-[22px] px-5 py-4", m.internal ? "bg-[#fff8e6] ring-1 ring-[#f0d98a]" : mine ? "bg-[#1A2B4A] text-white ml-10" : "bg-white mr-10 shadow-[0_1px_2px_rgba(0,0,0,.04)]")}>
              <p className={cx("text-[12px] mb-1.5", mine && !m.internal ? "text-white/60" : "text-[#86868b]")}>
                {m.is_staff ? (m.author?.full_name ? `${m.author.full_name}, Instracta support` : "Instracta support") : m.author?.full_name || "You"}{m.internal ? " · internal note" : ""} · {new Date(m.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
              </p>
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{m.body}</p>
            </div>
          );
        })}
      </div>
      {!closed ? (
        <Panel className="mt-6 max-w-3xl"><form onSubmit={send} className="space-y-3">
          <textarea required rows={4} maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a reply" className={cx(inputCls, "h-auto py-3")} />
          <div className="flex items-center justify-between gap-3">
            {isAdmin ? <label className="flex items-center gap-2 text-sm text-[#6e6e73]"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />Internal note (not shown to the user)</label> : <span />}
            <Btn type="submit" busy={busy}>{internal ? "Add note" : "Send reply"}</Btn>
          </div>
          <ErrorLine error={err} />
        </form></Panel>
      ) : <p className="mt-6 text-sm text-[#6e6e73]">This ticket is closed. Reopen it to reply.</p>}
    </>
  );
}
