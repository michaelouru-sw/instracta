import { useState } from "react";
import { Link } from "react-router-dom";
import { HeartHandshake, Users, KeyRound, Receipt, Wallet, Plus } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useRpc, useRows, useRefresh, money, day } from "../../data";
import { PageTitle, Panel, Stat, Btn, Badge } from "../../ui";
import { InviteModal, IssueKeyModal, NewInvoiceModal } from "./modals";

export const actionLabel = (a) => a.replace("admin.", "").replace(/_/g, " ");

export default function AdminOverview() {
  const { profile } = useAuth();
  const stats = useRpc("admin_stats");
  const recent = useRows("audit_log", { select: "id, at, action, entity, meta, actor:profiles(full_name, email)", order: ["at", false], size: 7 });
  const due = useRows("invoices", { select: "id, number, total_cents, currency, due_at, org:organisations(name)", filters: [["status", "eq", "sent"]], order: ["due_at", true], size: 5 });
  const tix = useRows("tickets", { select: "id, number, subject, priority, org:organisations(name)", filters: [["status", "eq", "open"]], order: ["updated_at", false], size: 5 });
  const refresh = useRefresh();
  const [modal, setModal] = useState(null);
  const s = stats.data || {};

  return (
    <>
      <PageTitle title={`Welcome, ${(profile.full_name || "").split(" ")[0] || "admin"}`} sub="Funders, subscribers and billing at a glance."
        action={<div className="flex flex-wrap gap-2"><Btn onClick={() => setModal("funder")}><Plus className="w-4 h-4" />Funder</Btn><Btn variant="ghost" onClick={() => setModal("subscriber")}><Plus className="w-4 h-4" />Subscriber</Btn><Btn variant="ghost" onClick={() => setModal("invoice")}><Receipt className="w-4 h-4" />Invoice</Btn><Btn variant="ghost" onClick={() => setModal("key")}><KeyRound className="w-4 h-4" />Key</Btn></div>} />
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Stat tone="navy" icon={HeartHandshake} label="Funders" value={s.funders ?? "—"} sub="Active organisations" />
        <Stat icon={Users} label="Subscribers" value={s.subscribers ?? "—"} sub={`${s.active_subs ?? 0} with an active plan`} />
        <Stat tone="teal" icon={KeyRound} label="Active keys" value={s.active_keys ?? "—"} sub={`${s.users ?? 0} user accounts`} />
        <Stat tone="tan" icon={Wallet} label="Outstanding" value={money(s.outstanding_cents)} sub={`${money(s.paid_cents_90d)} paid in 90 days`} />
      </div>
      <div className="grid lg:grid-cols-2 gap-5 mt-5">
        <Panel title="Invoices awaiting payment" action={<Link to="/portal/invoices" className="text-sm font-medium text-[#1A2B4A]">All invoices</Link>}>
          <ul className="divide-y divide-black/[.06]">
            {(due.data?.rows || []).map((i) => <li key={i.id}><Link to={`/portal/invoices/${i.id}`} className="py-3 flex justify-between hover:opacity-70"><span><span className="font-medium">{i.number}</span> <span className="text-[#86868b]">{i.org?.name}</span></span><span className="tabular-nums text-right">{money(i.total_cents, i.currency)}<span className="block text-xs text-[#86868b]">due {day(i.due_at)}</span></span></Link></li>)}
            {!due.isLoading && !(due.data?.rows || []).length && <li className="text-[#6e6e73]">Nothing outstanding.</li>}
          </ul>
        </Panel>
        <Panel title="Recent activity" action={<Link to="/portal/audit" className="text-sm font-medium text-[#1A2B4A]">Audit log</Link>}>
          <ul className="divide-y divide-black/[.06]">
            {(recent.data?.rows || []).map((a) => <li key={a.id} className="py-2.5 flex justify-between gap-3 text-[14px]"><span className="capitalize">{actionLabel(a.action)} <span className="text-[#86868b] normal-case">{a.entity.replace("_", " ")}</span></span><span className="text-[#86868b] shrink-0">{a.actor?.full_name || "System"}</span></li>)}
          </ul>
        </Panel>
      </div>
      <Panel className="mt-5" title={`Open tickets${s.open_tickets ? ` (${s.open_tickets})` : ""}`} action={<Link to="/portal/support" className="text-sm font-medium text-[#1A2B4A]">All tickets</Link>}>
        <ul className="divide-y divide-black/[.06]">
          {(tix.data?.rows || []).map((t) => <li key={t.id}><Link to={`/portal/support/${t.id}`} className="py-3 flex justify-between gap-3 hover:opacity-70"><span><span className="font-medium">{t.subject}</span> <span className="text-[#86868b]">{t.org?.name}</span></span>{t.priority === "high" && <Badge tone="void">high</Badge>}</Link></li>)}
          {!tix.isLoading && !(tix.data?.rows || []).length && <li className="text-[#6e6e73]">No open tickets.</li>}
        </ul>
      </Panel>
      {["funder", "subscriber"].includes(modal) && <InviteModal role={modal} onClose={() => setModal(null)} onDone={refresh} />}
      {modal === "invoice" && <NewInvoiceModal onClose={() => setModal(null)} onDone={refresh} />}
      {modal === "key" && <IssueKeyModal onClose={() => setModal(null)} onDone={refresh} />}
    </>
  );
}
