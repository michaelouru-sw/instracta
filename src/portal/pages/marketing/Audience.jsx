import { useEffect, useState } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRows, useRefresh, save, remove, num, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Btn, Modal, Field, inputCls, ErrorLine } from "../../ui";
import { Tabs, Select, useLists, useTags, useOpts, useAction } from "./shared";

export default function Audience() {
  const [tab, setTab] = useState("lists");
  return (
    <>
      <PageTitle title="Lists and segments" sub="Lists are groups you fill. Segments are rules that always stay up to date." />
      <Tabs tabs={[["lists", "Lists"], ["segments", "Segments"], ["tags", "Tags"]]} value={tab} onChange={setTab} />
      {tab === "lists" && <Lists />}
      {tab === "segments" && <Segments />}
      {tab === "tags" && <Tags />}
    </>
  );
}

function Simple({ table, noun, extra }) {
  const refresh = useRefresh();
  const l = useList(20);
  const [f, setF] = useState(null);
  const a = useAction();
  const q = useRows(table, { search: l.q, searchCols: ["name"], order: ["created_at", false], page: l.page, size: l.size });
  const counts = useRows(table === "mk_lists" ? "mk_list_members" : "mk_contact_tags", { select: table === "mk_lists" ? "list_id" : "tag_id", order: null, size: 1000 });
  const key = table === "mk_lists" ? "list_id" : "tag_id";
  const n = {}; (counts.data?.rows || []).forEach((r) => { n[r[key]] = (n[r[key]] || 0) + 1; });
  return (
    <Panel pad={false}>
      <DataTable query={q} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty={`No ${noun}s yet.`}
        toolbar={<Btn onClick={() => setF({ name: "", description: "" })}><Plus className="w-4 h-4" />New {noun}</Btn>}
        columns={[
          { key: "name", label: "Name", render: (r) => <button onClick={() => setF(r)} className="font-medium hover:underline text-left">{r.name}</button> },
          ...(extra ? [{ key: "description", label: "Description", cls: "text-[#6e6e73]" }] : []),
          { key: "n", label: "Contacts", right: true, render: (r) => <span className="tabular-nums">{num(n[r.id] || 0)}</span> },
          { key: "created_at", label: "Created", render: (r) => day(r.created_at) },
          { key: "x", label: "", right: true, render: (r) => <button aria-label="Delete" onClick={() => confirm(`Delete ${noun} "${r.name}"? Contacts are kept.`) && remove(table, r.id).then(refresh)} className="text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button> },
        ]} />
      {f && (
        <Modal title={f.id ? `Edit ${noun}` : `New ${noun}`} onClose={() => setF(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); a.run(async () => { await save(table, extra ? { name: f.name, description: f.description } : { name: f.name }, f.id); refresh(); setF(null); }); }}>
            <Field label="Name"><input required autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></Field>
            {extra && <Field label="Description"><input value={f.description || ""} onChange={(e) => setF({ ...f, description: e.target.value })} className={inputCls} /></Field>}
            <ErrorLine error={a.err} /><Btn type="submit" busy={a.busy}>Save</Btn>
          </form>
        </Modal>
      )}
    </Panel>
  );
}
const Lists = () => <Simple table="mk_lists" noun="list" extra />;
const Tags = () => <Simple table="mk_tags" noun="tag" />;

// ---------------------------------------------------------------- segment builder
const FIELDS = {
  status: { label: "Status", ops: [["is", "is"], ["is_not", "is not"]], values: ["subscribed", "pending", "unsubscribed", "bounced"] },
  tag: { label: "Tag", ops: [["is", "has tag"], ["is_not", "does not have tag"]], pick: "tag" },
  list: { label: "List", ops: [["is", "is in list"], ["is_not", "is not in list"]], pick: "list" },
  source: { label: "Source", ops: [["is", "is"], ["is_not", "is not"]], text: true },
  country: { label: "Country", ops: [["is", "is"], ["is_not", "is not"]], text: true },
  email_domain: { label: "Email domain", ops: [["is", "is"], ["is_not", "is not"]], text: true },
  created_days: { label: "Joined", ops: [["newer", "in the last (days)"], ["older", "more than (days) ago"]], num: true },
  active_days: { label: "Activity", ops: [["active", "active in last (days)"], ["inactive", "inactive for (days)"]], num: true },
  score: { label: "Engagement score", ops: [["gte", "at least"], ["lte", "at most"]], num: true },
  event: { label: "Did event", ops: [["did", "has done"], ["not_did", "has not done"]], values: ["email_open", "email_click", "form_submitted", "preorder_placed", "order_paid", "coupon_redeemed", "unsubscribed"], days: true },
  campaign_opened: { label: "Campaign", ops: [["did", "opened"], ["not_did", "did not open"]], pick: "campaign" },
  campaign_clicked: { label: "Campaign", ops: [["did", "clicked"], ["not_did", "did not click"]], pick: "campaign" },
  has_order: { label: "Purchases", ops: [["is", "has paid for an order"], ["is_not", "has no paid order"]], none: true },
};
const FIELD_KEYS = Object.keys(FIELDS);
const label = (k, c) => (k === "campaign_opened" ? "Opened campaign" : k === "campaign_clicked" ? "Clicked campaign" : FIELDS[k].label);

export function SegmentBuilder({ rules, onChange }) {
  const tags = useOpts(useTags), lists = useOpts(useLists);
  const camps = useRows("mk_campaigns", { order: ["created_at", false], size: 100 });
  const campOpts = (camps.data?.rows || []).map((c) => [c.id, c.name]);
  const [count, setCount] = useState(null);
  const conds = rules.conditions || [];
  const upd = (i, patch) => onChange({ ...rules, conditions: conds.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => { const { data } = await supabase.rpc("mk_segment_count", { p_rules: rules }); if (live) setCount(data); }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [JSON.stringify(rules)]);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm">Contacts must match
        <Select value={rules.match || "all"} onChange={(v) => onChange({ ...rules, match: v })} options={[["all", "ALL"], ["any", "ANY"]]} className="!w-24 !h-9" /> of these:</div>
      {conds.map((c, i) => {
        const def = FIELDS[c.field] || FIELDS.status;
        return (
          <div key={i} className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#f5f5f7] p-3">
            <Select value={c.field} onChange={(v) => upd(i, { field: v, op: FIELDS[v].ops[0][0], value: "" })} options={FIELD_KEYS.map((k) => [k, label(k)])} className="!w-44 !h-10" />
            <Select value={c.op} onChange={(v) => upd(i, { op: v })} options={def.ops} className="!w-52 !h-10" />
            {def.none ? null : def.pick ? <Select value={c.value} onChange={(v) => upd(i, { value: v })} options={def.pick === "tag" ? tags : def.pick === "list" ? lists : campOpts} placeholder="Choose…" className="!w-48 !h-10" />
              : def.values ? <Select value={c.value} onChange={(v) => upd(i, { value: v })} options={def.values} placeholder="Choose…" className="!w-48 !h-10" />
              : <input value={c.value || ""} onChange={(e) => upd(i, { value: e.target.value })} type={def.num ? "number" : "text"} placeholder={def.num ? "30" : "value"} className={`${inputCls} !w-32 !h-10`} />}
            {def.days && <input value={c.days || ""} onChange={(e) => upd(i, { days: e.target.value })} type="number" placeholder="in last N days" className={`${inputCls} !w-36 !h-10`} />}
            <button type="button" onClick={() => onChange({ ...rules, conditions: conds.filter((_, j) => j !== i) })} className="ml-auto text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button>
          </div>
        );
      })}
      <div className="flex items-center justify-between">
        <Btn type="button" variant="ghost" onClick={() => onChange({ ...rules, conditions: [...conds, { field: "status", op: "is", value: "subscribed" }] })}><Plus className="w-4 h-4" />Add condition</Btn>
        <span className="inline-flex items-center gap-2 text-sm text-[#424245]"><Users className="w-4 h-4" /><b>{count == null ? "…" : num(count)}</b> subscribers match</span>
      </div>
    </div>
  );
}

function Segments() {
  const refresh = useRefresh();
  const q = useRows("mk_segments", { order: ["created_at", false], size: 100 });
  const [f, setF] = useState(null);
  const a = useAction();
  return (
    <Panel pad={false}>
      <div className="flex justify-end px-6 pt-5"><Btn onClick={() => setF({ name: "", rules: { match: "all", conditions: [{ field: "status", op: "is", value: "subscribed" }] } })}><Plus className="w-4 h-4" />New segment</Btn></div>
      <DataTable query={q} page={0} setPage={() => {}} size={100} empty="No segments yet. Try 'Joined in the last 30 days' or 'Opened campaign X but did not click'."
        columns={[
          { key: "name", label: "Name", render: (r) => <button onClick={() => setF(r)} className="font-medium hover:underline text-left">{r.name}</button> },
          { key: "rules", label: "Rules", cls: "text-[#6e6e73]", render: (r) => `${(r.rules.conditions || []).length} condition(s), match ${r.rules.match === "any" ? "any" : "all"}` },
          { key: "created_at", label: "Created", render: (r) => day(r.created_at) },
          { key: "x", label: "", right: true, render: (r) => <button onClick={() => confirm(`Delete segment "${r.name}"?`) && remove("mk_segments", r.id).then(refresh)} className="text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button> },
        ]} />
      {f && (
        <Modal title={f.id ? "Edit segment" : "New segment"} wide onClose={() => setF(null)}>
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); a.run(async () => { await save("mk_segments", { name: f.name, rules: f.rules }, f.id); refresh(); setF(null); }); }}>
            <Field label="Name"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></Field>
            <SegmentBuilder rules={f.rules} onChange={(rules) => setF({ ...f, rules })} />
            <ErrorLine error={a.err} /><Btn type="submit" busy={a.busy}>Save segment</Btn>
          </form>
        </Modal>
      )}
    </Panel>
  );
}
