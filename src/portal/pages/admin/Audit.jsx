import { useRows } from "../../data";
import { PageTitle, Panel, DataTable, useList } from "../../ui";
import { actionLabel } from "./Overview";

export default function Audit() {
  const l = useList(25);
  const query = useRows("audit_log", { select: "id, at, action, entity, entity_id, meta, actor:profiles(full_name, email)", search: l.q, searchCols: ["action", "entity"], order: ["at", false], page: l.page, size: l.size });
  return (
    <>
      <PageTitle title="Audit log" sub="Every change to accounts, organisations, plans, keys, reports and invoices is recorded automatically by the database." />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="Nothing recorded yet."
          columns={[
            { key: "at", label: "When", render: (r) => new Date(r.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), cls: "whitespace-nowrap" },
            { key: "actor", label: "Who", render: (r) => r.actor?.full_name || r.actor?.email || "System" },
            { key: "action", label: "Action", render: (r) => <span className="capitalize">{actionLabel(r.action)}</span> },
            { key: "entity", label: "On", render: (r) => <span>{r.entity.replace("_", " ")} <span className="text-[#a1a1a6]">{r.meta?.name || r.meta?.number || r.meta?.email || ""}</span></span> },
          ]} />
      </Panel>
    </>
  );
}
