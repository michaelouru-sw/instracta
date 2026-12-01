import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { useRows, money2, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge } from "../../ui";

export default function Invoices() {
  const { org } = useAuth();
  const nav = useNavigate();
  const l = useList(15);
  const query = useRows("invoices", { filters: [["org_id", "eq", org?.id]], search: l.q, searchCols: ["number"], order: ["issued_at", false], page: l.page, size: l.size });
  return (
    <>
      <PageTitle title="Invoices" sub="Open an invoice to print it or save it as a PDF." />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No invoices yet." onRow={(r) => nav(`/portal/invoices/${r.id}`)}
          columns={[
            { key: "number", label: "Invoice", render: (r) => <span className="font-medium">{r.number}</span> },
            { key: "issued_at", label: "Issued", render: (r) => day(r.issued_at) },
            { key: "due_at", label: "Due", render: (r) => day(r.due_at) },
            { key: "status", label: "Status", render: (r) => <Badge>{r.status}</Badge> },
            { key: "total_cents", label: "Amount", right: true, render: (r) => <span className="tabular-nums">{money2(r.total_cents, r.currency)}</span> },
          ]} />
      </Panel>
    </>
  );
}
