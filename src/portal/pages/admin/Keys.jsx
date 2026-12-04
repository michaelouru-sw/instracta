import { useState } from "react";
import { Plus } from "lucide-react";
import { useRows, useRefresh, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, Btn, ErrorLine, cx } from "../../ui";
import { KeyCell } from "../subscriber/Keys";
import { KeyActions } from "./OrgDetail";
import { IssueKeyModal } from "./modals";

export default function Keys() {
  const refresh = useRefresh();
  const l = useList(20);
  const [st, setSt] = useState("all");
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState(null);
  const query = useRows("activation_keys", { select: "*, org:organisations(name)", filters: st === "all" ? [] : [["status", "eq", st]], search: l.q, searchCols: ["key", "issued_to_email"], order: ["created_at", false], page: l.page, size: l.size });
  return (
    <>
      <PageTitle title="Activation keys" sub="Real Instracta Author licences. Revoking a key here switches it off in the licence server." action={<Btn onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Generate key</Btn>} />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No keys yet."
          toolbar={<div className="flex gap-1 p-1 rounded-full bg-black/[.05] max-w-full overflow-x-auto">{["all", "active", "revoked"].map((s) => <button key={s} onClick={() => { setSt(s); l.setPage(0); }} className={cx("h-8 px-3.5 rounded-full text-[13px] font-medium capitalize", st === s ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{s}</button>)}</div>}
          columns={[
            { key: "key", label: "Key", render: (r) => <KeyCell k={r.key} /> },
            { key: "org", label: "Organisation", render: (r) => <div><p className="font-medium">{r.org?.name}</p><p className="text-[13px] text-[#86868b]">{r.issued_to_email}</p></div> },
            { key: "plan_id", label: "Plan", render: (r) => <span className="capitalize">{r.plan_id}</span> },
            { key: "seats", label: "Devices" },
            { key: "status", label: "Status", render: (r) => <Badge>{r.status}</Badge> },
            { key: "expires_at", label: "Valid until", render: (r) => day(r.expires_at) },
            { key: "act", label: "", right: true, render: (r) => <KeyActions r={r} onDone={refresh} setErr={setErr} /> },
          ]} />
        <div className="px-6 pb-4"><ErrorLine error={err} /></div>
      </Panel>
      {open && <IssueKeyModal onClose={() => setOpen(false)} onDone={refresh} />}
    </>
  );
}
