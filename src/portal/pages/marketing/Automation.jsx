import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Save, Mail, Clock, Tag, TagIcon, ListPlus, ListMinus, GitBranch, Flag, ArrowUp, ArrowDown, Trash2, Plus, UserPlus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useOne, useRows, useRefresh, save, num, day } from "../../data";
import { PageTitle, Panel, Badge, Btn, Field, inputCls, ErrorLine, Modal } from "../../ui";
import { Select, Toggle, useLists, useTags, useOffers, useOpts, useAction } from "./shared";
import EmailEditor from "./EmailEditor";
import { TRIGGERS } from "./Automations";

const STEP_TYPES = {
  email: { label: "Send email", icon: Mail, def: () => ({ subject: "", preheader: "", mode: "blocks", blocks: [{ type: "heading", text: "Hello {{first_name|there}}", size: "l" }, { type: "text", text: "" }], html: "" }) },
  wait: { label: "Wait", icon: Clock, def: () => ({ days: 1, hours: 0, minutes: 0 }) },
  tag: { label: "Add tag", icon: Tag, def: () => ({ tag_id: "" }) },
  untag: { label: "Remove tag", icon: TagIcon, def: () => ({ tag_id: "" }) },
  list_add: { label: "Add to list", icon: ListPlus, def: () => ({ list_id: "" }) },
  list_remove: { label: "Remove from list", icon: ListMinus, def: () => ({ list_id: "" }) },
  condition: { label: "Branch (if/else)", icon: GitBranch, def: () => ({ kind: "opened_last", yes: -1, no: -1 }) },
  end: { label: "End", icon: Flag, def: () => ({}) },
};
const uid = () => Math.random().toString(36).slice(2, 9);

export default function Automation() {
  const { id } = useParams();
  const refresh = useRefresh();
  const { data: saved } = useOne("mk_automations", id);
  const [a, setA] = useState(null);
  const [edit, setEdit] = useState(null); // index of email step being edited
  const act = useAction();
  const [note, setNote] = useState("");
  const tags = useOpts(useTags), lists = useOpts(useLists), offers = useOpts(useOffers);
  const runs = useRows("mk_runs", { select: "*, contact:mk_contacts(email)", filters: [["automation_id", "eq", id]], order: ["started_at", false], size: 12 });
  const counts = useRows("mk_runs", { select: "status", filters: [["automation_id", "eq", id]], order: null, size: 1000 });
  useEffect(() => { if (saved && !a) setA(saved); }, [saved]);
  if (!a) return <PageTitle title="Automation" sub="Loading…" />;
  const steps = a.steps || [];
  const setSteps = (s) => setA({ ...a, steps: s });
  const upd = (i, p) => setSteps(steps.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const move = (i, d) => { const n = [...steps]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setSteps(n); };
  const cfg = a.trigger_config || {};
  const C = { running: 0, completed: 0, exited: 0, failed: 0 }; (counts.data?.rows || []).forEach((r) => { C[r.status]++; });
  const stepOpts = [[-1, "End the flow"], ...steps.map((s, i) => [i, `Step ${i + 1}: ${STEP_TYPES[s.type]?.label}`])];

  const persist = (patch = {}) => act.run(async () => {
    const next = { ...a, ...patch };
    await save("mk_automations", { name: next.name, status: next.status, trigger_type: next.trigger_type, trigger_config: next.trigger_config, steps: next.steps, re_entry: next.re_entry }, id);
    setA(next); refresh(); setNote("Saved"); setTimeout(() => setNote(""), 1800);
  });
  const activate = () => {
    const emails = steps.filter((s) => s.type === "email");
    if (!steps.length) return act.setErr(new Error("Add at least one step first"));
    if (emails.some((s) => !s.subject?.trim())) return act.setErr(new Error("Every email step needs a subject"));
    return persist({ status: "active" });
  };
  const trigFields = {
    tag_added: <Field label="Which tag?"><Select value={cfg.tag_id || ""} onChange={(v) => setA({ ...a, trigger_config: { ...cfg, tag_id: v } })} options={tags} placeholder="Any tag" /></Field>,
    list_added: <Field label="Which list?"><Select value={cfg.list_id || ""} onChange={(v) => setA({ ...a, trigger_config: { ...cfg, list_id: v } })} options={lists} placeholder="Any list" /></Field>,
    preorder_placed: <Field label="Which offer?"><Select value={cfg.offer_id || ""} onChange={(v) => setA({ ...a, trigger_config: { ...cfg, offer_id: v } })} options={offers} placeholder="Any offer" /></Field>,
    order_paid: <Field label="Which offer?"><Select value={cfg.offer_id || ""} onChange={(v) => setA({ ...a, trigger_config: { ...cfg, offer_id: v } })} options={offers} placeholder="Any offer" /></Field>,
  };

  return (
    <>
      <Link to="/portal/marketing/automations" className="inline-flex items-center gap-1.5 text-sm text-[#6e6e73] mb-4"><ArrowLeft className="w-4 h-4" />Automations</Link>
      <PageTitle title={a.name} sub={`${num(C.running)} in progress · ${num(C.completed)} finished · ${num(C.exited)} left early`}
        action={<div className="flex items-center gap-3"><Badge tone={a.status === "active" ? "active" : a.status === "paused" ? "past_due" : "draft"}>{a.status}</Badge>
          {a.status === "active" ? <Btn variant="ghost" onClick={() => persist({ status: "paused" })}>Pause</Btn> : <Btn variant="ghost" onClick={activate}>Turn on</Btn>}
          <Btn onClick={() => persist()} busy={act.busy}><Save className="w-4 h-4" />{note || "Save"}</Btn></div>} />
      <ErrorLine error={act.err} />
      <div className="grid gap-6 lg:grid-cols-3 mt-2">
        <div className="lg:col-span-2 space-y-4">
          <Panel title="Start"><div className="grid sm:grid-cols-2 gap-4">
            <Field label="Name"><input value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} className={inputCls} /></Field>
            <Field label="Starts when"><Select value={a.trigger_type} onChange={(v) => setA({ ...a, trigger_type: v, trigger_config: {} })} options={Object.entries(TRIGGERS)} /></Field>
            {trigFields[a.trigger_type]}
            <div className="self-end pb-2"><Toggle checked={a.re_entry} onChange={(v) => setA({ ...a, re_entry: v })} label="Let people go through it again" /></div>
          </div></Panel>

          {steps.map((s, i) => {
            const T = STEP_TYPES[s.type] || STEP_TYPES.end; const Icon = T.icon;
            return (
              <div key={s.id} className="rounded-[24px] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04),0_10px_30px_rgba(0,0,0,.04)]">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-[#1A2B4A] text-white flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></span>
                  <div className="flex-1 min-w-0"><p className="text-xs text-[#86868b]">Step {i + 1}</p><p className="font-medium">{T.label}</p></div>
                  <button aria-label="Up" onClick={() => move(i, -1)} className="p-1.5 rounded-lg hover:bg-black/[.05]"><ArrowUp className="w-4 h-4" /></button>
                  <button aria-label="Down" onClick={() => move(i, 1)} className="p-1.5 rounded-lg hover:bg-black/[.05]"><ArrowDown className="w-4 h-4" /></button>
                  <button aria-label="Remove" onClick={() => setSteps(steps.filter((_, j) => j !== i))} className="p-1.5 rounded-lg hover:bg-[#fdeaea] text-[#b42318]"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="mt-4 pl-12">
                  {s.type === "email" && (<div className="flex flex-wrap items-center gap-3"><input value={s.subject || ""} onChange={(e) => upd(i, { subject: e.target.value })} placeholder="Subject line" className={`${inputCls} flex-1 min-w-[220px]`} /><Btn variant="ghost" onClick={() => setEdit(i)}>Edit email</Btn></div>)}
                  {s.type === "wait" && (<div className="flex items-center gap-3 text-sm">Wait {["days", "hours", "minutes"].map((u) => <span key={u} className="inline-flex items-center gap-1.5"><input type="number" min="0" value={s[u] ?? 0} onChange={(e) => upd(i, { [u]: Number(e.target.value) })} className={`${inputCls} !w-20 !h-10`} />{u}</span>)}</div>)}
                  {(s.type === "tag" || s.type === "untag") && <Select value={s.tag_id} onChange={(v) => upd(i, { tag_id: v })} options={tags} placeholder="Choose a tag…" className="!w-64" />}
                  {(s.type === "list_add" || s.type === "list_remove") && <Select value={s.list_id} onChange={(v) => upd(i, { list_id: v })} options={lists} placeholder="Choose a list…" className="!w-64" />}
                  {s.type === "condition" && (
                    <div className="space-y-3 text-sm">
                      <div className="flex flex-wrap gap-2 items-center">If <Select value={s.kind} onChange={(v) => upd(i, { kind: v })} options={[["opened_last", "they opened the last email"], ["clicked_last", "they clicked the last email"], ["has_tag", "they have a tag"], ["in_list", "they are in a list"], ["has_order", "they have paid for an order"]]} className="!w-64 !h-10" />
                        {s.kind === "has_tag" && <Select value={s.tag_id || ""} onChange={(v) => upd(i, { tag_id: v })} options={tags} placeholder="Tag…" className="!w-44 !h-10" />}
                        {s.kind === "in_list" && <Select value={s.list_id || ""} onChange={(v) => upd(i, { list_id: v })} options={lists} placeholder="List…" className="!w-44 !h-10" />}</div>
                      <div className="grid sm:grid-cols-2 gap-3"><Field label="Yes: go to"><Select value={s.yes} onChange={(v) => upd(i, { yes: Number(v) })} options={stepOpts} /></Field><Field label="No: go to"><Select value={s.no} onChange={(v) => upd(i, { no: Number(v) })} options={stepOpts} /></Field></div>
                      <p className="text-xs text-[#86868b]">Tip: put a Wait step before this one so there is time to open the email.</p>
                    </div>)}
                </div>
              </div>
            );
          })}
          <Panel title="Add a step"><div className="flex flex-wrap gap-2">{Object.entries(STEP_TYPES).map(([k, t]) => <Btn key={k} variant="ghost" className="!h-9 !px-4" onClick={() => setSteps([...steps, { id: uid(), type: k, ...t.def() }])}><t.icon className="w-3.5 h-3.5" />{t.label}</Btn>)}</div></Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Recent activity" pad={false}>
            <ul className="divide-y divide-black/[.05]">{(runs.data?.rows || []).map((r) => <li key={r.id} className="px-6 py-3 text-[13px]"><p className="font-medium truncate">{r.contact?.email}</p><p className="text-[#86868b]">{r.status} · step {Math.min(r.step_idx + 1, steps.length || 1)} · {day(r.started_at)}</p></li>)}
              {!(runs.data?.rows || []).length && <li className="px-6 py-8 text-center text-[#86868b] text-sm">Nobody has entered yet.</li>}</ul>
          </Panel>
          {a.trigger_type === "manual" && <ManualAdd automationId={id} onDone={refresh} />}
        </div>
      </div>
      {edit !== null && steps[edit] && (
        <Modal title={`Email: step ${edit + 1}`} huge onClose={() => setEdit(null)}>
          <div className="space-y-4">
            <Field label="Subject"><input value={steps[edit].subject || ""} onChange={(e) => upd(edit, { subject: e.target.value })} className={inputCls} /></Field>
            <EmailEditor value={steps[edit]} onChange={(v) => upd(edit, v)} />
            <Btn onClick={() => setEdit(null)}>Done</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}

function ManualAdd({ automationId, onDone }) {
  const [email, setEmail] = useState("");
  const act = useAction();
  return (
    <Panel title="Add someone now">
      <div className="space-y-3"><input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contact@email.com" className={inputCls} />
        <ErrorLine error={act.err} />
        <Btn variant="ghost" busy={act.busy} disabled={!email} onClick={() => act.run(async () => {
          const { data: c } = await supabase.from("mk_contacts").select("id,status").eq("email", email.trim().toLowerCase()).maybeSingle();
          if (!c) throw new Error("No contact with that email"); if (c.status !== "subscribed") throw new Error("That contact is not subscribed");
          const { error } = await supabase.from("mk_runs").insert({ automation_id: automationId, contact_id: c.id }); if (error) throw error;
          setEmail(""); onDone();
        })}><UserPlus className="w-4 h-4" />Start</Btn></div>
    </Panel>
  );
}
