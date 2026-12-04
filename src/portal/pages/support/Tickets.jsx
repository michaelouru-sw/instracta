import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useRows, useRefresh, save, day, adminApi } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, Btn, Modal, Field, inputCls, ErrorLine, cx } from "../../ui";

export const CATEGORIES = { licence: "Licence or activation", billing: "Billing or invoice", technical: "Something is not working", account: "My account", other: "Something else" };
const FILTERS = ["all", "open", "pending", "resolved", "closed"];
export const statusTone = (s) => ({ open: "sent", pending: "past_due", resolved: "paid", closed: "draft" }[s]);

function NewTicket({ onClose, onDone }) {
  const { org } = useAuth();
  const [f, setF] = useState({ subject: "", category: "technical", priority: "normal", body: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const t = await save("tickets", { org_id: org.id, subject: f.subject, category: f.category, priority: f.priority });
      await save("ticket_messages", { ticket_id: t.id, body: f.body });
      adminApi("push", { action: "notify_ticket", ticket: t.id, is_new: true }).catch(() => {});
      onDone(t);
    } catch (x) { setErr(x); setBusy(false); }
  };
  return (
    <Modal title="Raise a ticket" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="What is the problem?"><input required minLength={3} maxLength={200} value={f.subject} onChange={set("subject")} placeholder="Short summary" className={inputCls} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Topic"><select value={f.category} onChange={set("category")} className={inputCls}>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="How urgent?"><select value={f.priority} onChange={set("priority")} className={inputCls}><option value="low">Low</option><option value="normal">Normal</option><option value="high">Blocking my work</option></select></Field>
        </div>
        <Field label="Details" hint="What did you do, and what happened? Include any error message."><textarea required rows={5} maxLength={8000} value={f.body} onChange={set("body")} className={cx(inputCls, "h-auto py-2.5")} /></Field>
        <ErrorLine error={err} /><Btn type="submit" busy={busy}>Send to support</Btn>
      </form>
    </Modal>
  );
}

// Same screen for everyone: users see their organisation's tickets, admins see all (the database decides).
export default function Tickets() {
  const { isAdmin } = useAuth();
  const nav = useNavigate();
  const refresh = useRefresh();
  const l = useList(20);
  const [st, setSt] = useState(isAdmin ? "open" : "all");
  const [open, setOpen] = useState(false);
  const query = useRows("tickets", {
    select: "*, org:organisations(name), creator:profiles(full_name, email)",
    filters: st === "all" ? [] : [["status", "eq", st]], search: l.q, searchCols: ["subject", "number"], order: ["updated_at", false], page: l.page, size: l.size,
  });
  const base = "/portal/support";
  return (
    <>
      <PageTitle title={isAdmin ? "Support tickets" : "Support"} sub={isAdmin ? "Problems raised by funders and subscribers." : "Tell us what is wrong and we will reply here."}
        action={!isAdmin && <Btn onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Raise a ticket</Btn>} />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} onRow={(r) => nav(`${base}/${r.id}`)}
          empty={isAdmin ? "No tickets here." : "You have not raised any tickets."}
          toolbar={<div className="flex gap-1 p-1 rounded-full bg-black/[.05] overflow-x-auto">{FILTERS.map((s) => <button key={s} onClick={() => { setSt(s); l.setPage(0); }} className={cx("h-8 px-3.5 rounded-full text-[13px] font-medium capitalize", st === s ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{s}</button>)}</div>}
          columns={[
            { key: "number", label: "Ticket", render: (r) => <div><p className="font-medium">{r.subject}</p><p className="text-[13px] text-[#86868b]">{r.number}{isAdmin && r.org ? ` · ${r.org.name}` : ""}</p></div> },
            { key: "category", label: "Topic", render: (r) => CATEGORIES[r.category] },
            { key: "priority", label: "Priority", render: (r) => <Badge tone={r.priority === "high" ? "void" : "draft"}>{r.priority}</Badge> },
            { key: "status", label: "Status", render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
            { key: "updated_at", label: "Updated", render: (r) => day(r.updated_at) },
          ]} />
      </Panel>
      {open && <NewTicket onClose={() => setOpen(false)} onDone={(t) => { refresh(); setOpen(false); nav(`${base}/${t.id}`); }} />}
    </>
  );
}
