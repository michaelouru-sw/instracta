import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useRows, useRefresh, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, Btn, cx } from "../../ui";
import { InviteModal } from "./modals";

// One list screen for both funders and subscribers; the columns differ by type.
export default function Orgs({ type }) {
  const nav = useNavigate();
  const l = useList(20);
  const [status, setStatus] = useState("active");
  const [add, setAdd] = useState(false);
  const refresh = useRefresh();
  const funder = type === "funder";
  const query = useRows("organisation_summary", { filters: [["type", "eq", type], ["status", "eq", status]], search: l.q, searchCols: ["name", "contact_email", "country"], order: ["name", true], page: l.page, size: l.size });
  const cols = funder
    ? [
        { key: "name", label: "Funder", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-[13px] text-[#86868b]">{r.owner_email || r.contact_email || ""}</p></div> },
        { key: "country", label: "Country" },
        { key: "members", label: "People" },
        { key: "reports", label: "Reports" },
        { key: "created_at", label: "Added", render: (r) => day(r.created_at) },
        { key: "status", label: "Status", render: (r) => <Badge>{r.status}</Badge> },
      ]
    : [
        { key: "name", label: "Subscriber", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-[13px] text-[#86868b]">{r.owner_email || r.contact_email || ""}</p></div> },
        { key: "plan_id", label: "Plan", render: (r) => r.plan_id ? <span className="capitalize">{r.plan_id}</span> : <span className="text-[#a1a1a6]">None</span> },
        { key: "seats", label: "Devices" },
        { key: "renews_at", label: "Renews", render: (r) => day(r.renews_at) },
        { key: "created_at", label: "Joined", render: (r) => day(r.created_at) },
        { key: "status", label: "Status", render: (r) => <Badge>{r.sub_status && r.status === "active" ? r.sub_status : r.status}</Badge> },
      ];
  return (
    <>
      <PageTitle title={funder ? "Funders" : "Subscribers"} sub={funder ? "Organisations that fund our work. They see their own reports and impact." : "Accounts that use Instracta Author, and what they have paid for."}
        action={<Btn onClick={() => setAdd(true)}><Plus className="w-4 h-4" />Add {type}</Btn>} />
      <Panel pad={false}>
        <DataTable query={query} columns={cols} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch}
          onRow={(r) => nav(`/portal/${type}s/${r.id}`)} empty={`No ${type}s found.`}
          toolbar={<div className="flex gap-1 p-1 rounded-full bg-black/[.05] max-w-full overflow-x-auto">{["active", "archived"].map((s) => <button key={s} onClick={() => { setStatus(s); l.setPage(0); }} className={cx("h-8 px-4 rounded-full text-[13px] font-medium capitalize", status === s ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{s}</button>)}</div>} />
      </Panel>
      {add && <InviteModal role={type} onClose={() => setAdd(false)} onDone={refresh} />}
    </>
  );
}
