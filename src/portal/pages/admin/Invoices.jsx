import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Settings2 } from "lucide-react";
import { useRows, useRefresh, money2, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, Btn, cx } from "../../ui";
import { NewInvoiceModal, BillingSettingsModal } from "./modals";

const FILTERS = ["all", "draft", "sent", "paid", "void"];
export default function Invoices() {
  const nav = useNavigate();
  const refresh = useRefresh();
  const l = useList(20);
  const [st, setSt] = useState("all");
  const [open, setOpen] = useState(false);
  const [cfg, setCfg] = useState(false);
  const [kind, setKind] = useState("all");
  const query = useRows("invoices", { select: "*, org:organisations(name), client:clients(name)", filters: [...(st === "all" ? [] : [["status", "eq", st]]), ...(kind === "all" ? [] : [["kind", "eq", kind]])], search: l.q, searchCols: ["number", "title"], order: ["created_at", false], page: l.page, size: l.size });
  return (
    <>
      <PageTitle title="Invoices" sub="Invoice anyone: consultancy, product sales, subscriptions. Subscribers see theirs the moment you mark them sent." action={<span className="flex gap-2"><Btn variant="ghost" onClick={() => setCfg(true)}><Settings2 className="w-4 h-4" />Billing details</Btn><Btn onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New invoice</Btn></span>} />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No invoices found." onRow={(r) => nav(`/portal/invoices/${r.id}`)}
          toolbar={<div className="flex items-center gap-2 flex-wrap"><select aria-label="Type" value={kind} onChange={(e) => { setKind(e.target.value); l.setPage(0); }} className="h-10 rounded-full bg-black/[.05] px-3 text-[13px] outline-none"><option value="all">All types</option><option value="consultancy">Consultancy</option><option value="product">Product sale</option><option value="subscription">Subscription</option><option value="service">Service</option><option value="other">Other</option></select><div className="flex gap-1 p-1 rounded-full bg-black/[.05] max-w-full overflow-x-auto">{FILTERS.map((s) => <button key={s} onClick={() => { setSt(s); l.setPage(0); }} className={cx("h-8 px-3.5 rounded-full text-[13px] font-medium capitalize", st === s ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{s}</button>)}</div></div>}
          columns={[
            { key: "number", label: "Invoice", render: (r) => <span className="font-medium">{r.number}</span> },
            { key: "org", label: "Billed to", render: (r) => <span>{r.client?.name || r.org?.name}{r.title && <span className="block text-[13px] text-[#6e6e73]">{r.title}</span>}</span> },
            { key: "kind", label: "Type", render: (r) => <span className="capitalize text-[#6e6e73]">{r.kind === "product" ? "product sale" : r.kind}</span> },
            { key: "issued_at", label: "Issued", render: (r) => day(r.issued_at) },
            { key: "due_at", label: "Due", render: (r) => day(r.due_at) },
            { key: "status", label: "Status", render: (r) => <Badge>{r.status}</Badge> },
            { key: "total_cents", label: "Amount", right: true, render: (r) => <span className="tabular-nums">{money2(r.total_cents, r.currency)}</span> },
          ]} />
      </Panel>
      {cfg && <BillingSettingsModal onClose={() => setCfg(false)} />}
      {open && <NewInvoiceModal onClose={() => setOpen(false)} onDone={refresh} />}
    </>
  );
}
