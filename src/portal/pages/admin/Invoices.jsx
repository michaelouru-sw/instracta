import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useRows, useRefresh, money2, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, Btn, cx } from "../../ui";
import { NewInvoiceModal } from "./modals";

const FILTERS = ["all", "draft", "sent", "paid", "void"];
export default function Invoices() {
  const nav = useNavigate();
  const refresh = useRefresh();
  const l = useList(20);
  const [st, setSt] = useState("all");
  const [open, setOpen] = useState(false);
  const query = useRows("invoices", { select: "*, org:organisations(name)", filters: st === "all" ? [] : [["status", "eq", st]], search: l.q, searchCols: ["number"], order: ["created_at", false], page: l.page, size: l.size });
  return (
    <>
      <PageTitle title="Invoices" sub="Create, send and track invoices. Subscribers see theirs the moment you mark them sent." action={<Btn onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New invoice</Btn>} />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No invoices found." onRow={(r) => nav(`/portal/invoices/${r.id}`)}
          toolbar={<div className="flex gap-1 p-1 rounded-full bg-black/[.05] max-w-full overflow-x-auto">{FILTERS.map((s) => <button key={s} onClick={() => { setSt(s); l.setPage(0); }} className={cx("h-8 px-3.5 rounded-full text-[13px] font-medium capitalize", st === s ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{s}</button>)}</div>}
          columns={[
            { key: "number", label: "Invoice", render: (r) => <span className="font-medium">{r.number}</span> },
            { key: "org", label: "Billed to", render: (r) => r.org?.name },
            { key: "issued_at", label: "Issued", render: (r) => day(r.issued_at) },
            { key: "due_at", label: "Due", render: (r) => day(r.due_at) },
            { key: "status", label: "Status", render: (r) => <Badge>{r.status}</Badge> },
            { key: "total_cents", label: "Amount", right: true, render: (r) => <span className="tabular-nums">{money2(r.total_cents, r.currency)}</span> },
          ]} />
      </Panel>
      {open && <NewInvoiceModal onClose={() => setOpen(false)} onDone={refresh} />}
    </>
  );
}
