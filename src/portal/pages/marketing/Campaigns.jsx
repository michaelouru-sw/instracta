import { STARTER_TEMPLATES } from "@/lib/starterTemplates";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { useRows, useRefresh, save, remove, num, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, Btn, Modal, Field, inputCls, ErrorLine } from "../../ui";
import { Tabs, pct, useAction } from "./shared";
import EmailEditor from "./EmailEditor";

const TONE = { draft: "draft", scheduled: "trialing", sending: "trialing", sent: "active", paused: "past_due", cancelled: "cancelled" };

export default function Campaigns() {
  const [tab, setTab] = useState("campaigns");
  return (
    <>
      <PageTitle title="Campaigns" sub="One-off emails to a list, segment or everyone. Test two subject lines, schedule, and see who opened and clicked." />
      <Tabs tabs={[["campaigns", "Campaigns"], ["templates", "Templates"]]} value={tab} onChange={setTab} />
      {tab === "campaigns" ? <List /> : <Templates />}
    </>
  );
}

function List() {
  const nav = useNavigate();
  const refresh = useRefresh();
  const l = useList(20);
  const a = useAction();
  const q = useRows("mk_campaigns", { search: l.q, searchCols: ["name", "subject"], order: ["created_at", false], page: l.page, size: l.size });
  const stats = useRows("mk_campaign_stats", { order: null, size: 500 });
  const S = Object.fromEntries((stats.data?.rows || []).map((s) => [s.campaign_id, s]));
  const create = () => a.run(async () => { const c = await save("mk_campaigns", { name: "Untitled campaign", subject: "" }); refresh(); nav(`/portal/marketing/campaigns/${c.id}`); });
  return (
    <Panel pad={false}>
      <DataTable query={q} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No campaigns yet." onRow={(r) => nav(`/portal/marketing/campaigns/${r.id}`)}
        toolbar={<Btn onClick={create} busy={a.busy}><Plus className="w-4 h-4" />New campaign</Btn>}
        columns={[
          { key: "name", label: "Campaign", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-[#86868b] truncate max-w-xs">{r.subject || "No subject yet"}</p></div> },
          { key: "status", label: "Status", render: (r) => <Badge tone={TONE[r.status]}>{r.status}</Badge> },
          { key: "sent", label: "Sent", right: true, render: (r) => <span className="tabular-nums">{num(S[r.id]?.sent || 0)}</span> },
          { key: "open", label: "Opened", right: true, render: (r) => <span className="tabular-nums">{pct(S[r.id]?.opened, S[r.id]?.sent)}</span> },
          { key: "click", label: "Clicked", right: true, render: (r) => <span className="tabular-nums">{pct(S[r.id]?.clicked, S[r.id]?.sent)}</span> },
          { key: "when", label: "Date", render: (r) => day(r.finished_at || r.scheduled_at || r.created_at) },
        ]} />
    </Panel>
  );
}

function Templates() {
  const refresh = useRefresh();
  const q = useRows("mk_templates", { order: ["created_at", false], size: 100 });
  const [f, setF] = useState(null);
  const addStarters = async () => {
    const have = new Set((q.data?.rows || []).map((r) => r.name));
    const todo = STARTER_TEMPLATES.filter((x) => !have.has(x.name));
    if (!todo.length) return alert("All 30 starter templates are already added.");
    if (!confirm(`Add ${todo.length} starter templates?`)) return;
    await a.run(async () => { for (const x of todo) await save("mk_templates", { name: x.name, subject: x.subject, preheader: x.preheader, mode: x.mode, blocks: x.blocks, html: "" }); refresh(); });
  };
  const a = useAction();
  return (
    <Panel pad={false}>
      <div className="flex justify-end gap-3 px-6 pt-5"><Btn variant="ghost" busy={a.busy} onClick={addStarters}>Add 30 starter templates</Btn><Btn onClick={() => setF({ name: "", subject: "", mode: "blocks", blocks: [{ type: "heading", text: "Hello {{first_name|there}}", size: "l" }, { type: "text", text: "Write your message here." }], html: "", preheader: "" })}><Plus className="w-4 h-4" />New template</Btn></div>
      <DataTable query={q} page={0} setPage={() => {}} size={100} empty="Templates let you reuse a layout across campaigns and automations."
        columns={[
          { key: "name", label: "Name", render: (r) => <button onClick={() => setF(r)} className="font-medium hover:underline">{r.name}</button> },
          { key: "mode", label: "Type", cls: "text-[#6e6e73] capitalize" },
          { key: "created_at", label: "Created", render: (r) => day(r.created_at) },
          { key: "x", label: "", right: true, render: (r) => <button onClick={() => confirm(`Delete template "${r.name}"?`) && remove("mk_templates", r.id).then(refresh)} className="text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button> },
        ]} />
      {f && (
        <Modal title={f.id ? "Edit template" : "New template"} huge onClose={() => setF(null)}>
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); a.run(async () => { await save("mk_templates", { name: f.name, mode: f.mode, blocks: f.blocks, html: f.html, preheader: f.preheader }, f.id); refresh(); setF(null); }); }}>
            <Field label="Template name"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></Field>
            <EmailEditor value={f} onChange={(v) => setF({ ...f, ...v })} />
            <ErrorLine error={a.err} /><Btn type="submit" busy={a.busy}>Save template</Btn>
          </form>
        </Modal>
      )}
    </Panel>
  );
}
