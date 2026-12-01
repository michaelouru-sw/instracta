import { useNavigate } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { useRows, useRefresh, save, remove, num, day } from "../../data";
import { PageTitle, Panel, DataTable, Badge, Btn } from "../../ui";
import { useAction } from "./shared";

export const TRIGGERS = {
  subscribed: "Someone subscribes",
  tag_added: "A tag is added",
  list_added: "Added to a list",
  form_submitted: "A form is submitted",
  preorder_placed: "A pre-order is placed",
  order_paid: "An order is paid",
  coupon_redeemed: "A coupon is used",
  manual: "Manual (added by me)",
};

export default function Automations() {
  const nav = useNavigate();
  const refresh = useRefresh();
  const a = useAction();
  const q = useRows("mk_automations", { order: ["created_at", false], size: 100 });
  const runs = useRows("mk_runs", { select: "automation_id, status", filters: [["status", "eq", "running"]], order: null, size: 1000 });
  const R = {}; (runs.data?.rows || []).forEach((r) => { R[r.automation_id] = (R[r.automation_id] || 0) + 1; });
  const create = () => a.run(async () => { const x = await save("mk_automations", { name: "Welcome series", steps: [] }); refresh(); nav(`/portal/marketing/automations/${x.id}`); });
  return (
    <>
      <PageTitle title="Automations" sub="Emails and actions that run by themselves when someone does something, such as a welcome series after sign-up." action={<Btn onClick={create} busy={a.busy}><Plus className="w-4 h-4" />New automation</Btn>} />
      <Panel pad={false}>
        <DataTable query={q} page={0} setPage={() => {}} size={100} empty="No automations yet." onRow={(r) => nav(`/portal/marketing/automations/${r.id}`)}
          columns={[
            { key: "name", label: "Name", render: (r) => <span className="font-medium">{r.name}</span> },
            { key: "trigger_type", label: "Starts when", render: (r) => TRIGGERS[r.trigger_type] },
            { key: "steps", label: "Steps", right: true, render: (r) => (r.steps || []).length },
            { key: "run", label: "In progress", right: true, render: (r) => num(R[r.id] || 0) },
            { key: "status", label: "Status", render: (r) => <Badge tone={r.status === "active" ? "active" : r.status === "paused" ? "past_due" : "draft"}>{r.status}</Badge> },
            { key: "created_at", label: "Created", render: (r) => day(r.created_at) },
            { key: "x", label: "", right: true, render: (r) => <button onClick={(e) => { e.stopPropagation(); confirm(`Delete "${r.name}" and stop everyone in it?`) && remove("mk_automations", r.id).then(refresh); }} className="text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button> },
          ]} />
      </Panel>
    </>
  );
}
