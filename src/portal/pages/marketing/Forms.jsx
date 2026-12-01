import { useState } from "react";
import { Plus, Trash2, Copy, ExternalLink } from "lucide-react";
import { useRows, useRefresh, save, remove, day } from "../../data";
import { PageTitle, Panel, DataTable, Badge, Btn, Modal, Field, inputCls, ErrorLine, copy } from "../../ui";
import { Select, Toggle, useLists, useTags, useOpts, useAction, slugify, SITE } from "./shared";

const FIELD_CHOICES = [["first_name", "First name"], ["last_name", "Last name"], ["company", "Organisation"], ["country", "Country"], ["phone", "Phone"]];
const blank = () => ({ name: "", slug: "", headline: "Stay in the loop", description: "News, courses and tools from Instracta. No spam.", button_label: "Subscribe", fields: [{ key: "first_name", label: "First name", required: false }], list_id: "", tag_id: "", double_opt_in: true, consent_text: "I agree to receive emails from Instracta. I can unsubscribe at any time.", success_message: "Thanks. Please check your inbox to confirm.", redirect_url: "", status: "active" });

export default function Forms() {
  const refresh = useRefresh();
  const [f, setF] = useState(null);
  const q = useRows("mk_forms", { order: ["created_at", false], size: 100 });
  const members = useRows("mk_contacts", { select: "source", filters: [["source", "like", "form:%"]], order: null, size: 1000 });
  const N = {}; (members.data?.rows || []).forEach((r) => { N[r.source] = (N[r.source] || 0) + 1; });
  return (
    <>
      <PageTitle title="Sign-up forms" sub="Hosted pages and embeddable forms with spam protection and double opt-in." action={<Btn onClick={() => setF(blank())}><Plus className="w-4 h-4" />New form</Btn>} />
      <Panel pad={false}>
        <DataTable query={q} page={0} setPage={() => {}} size={100} empty="No forms yet."
          columns={[
            { key: "name", label: "Form", render: (r) => <button onClick={() => setF({ ...r, list_id: r.list_id || "", tag_id: r.tag_id || "", redirect_url: r.redirect_url || "" })} className="text-left"><p className="font-medium hover:underline">{r.name}</p><p className="text-xs text-[#86868b] font-mono">/subscribe/{r.slug}</p></button> },
            { key: "n", label: "Sign-ups", right: true, render: (r) => <span className="tabular-nums">{N[`form:${r.slug}`] || 0}</span> },
            { key: "double_opt_in", label: "Double opt-in", render: (r) => (r.double_opt_in ? "Yes" : "No") },
            { key: "status", label: "Status", render: (r) => <Badge tone={r.status === "active" ? "active" : "past_due"}>{r.status}</Badge> },
            { key: "created_at", label: "Created", render: (r) => day(r.created_at) },
            { key: "x", label: "", right: true, render: (r) => (<span className="inline-flex gap-3"><a href={`/subscribe/${r.slug}`} target="_blank" rel="noreferrer" className="text-[#6e6e73] hover:text-[#1A2B4A]"><ExternalLink className="w-4 h-4" /></a><button onClick={() => confirm(`Delete form "${r.name}"? Existing contacts are kept.`) && remove("mk_forms", r.id).then(refresh)} className="text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button></span>) },
          ]} />
      </Panel>
      {f && <FormEditor f={f} setF={setF} onDone={refresh} />}
    </>
  );
}

function FormEditor({ f, setF, onDone }) {
  const act = useAction();
  const lists = useOpts(useLists), tags = useOpts(useTags);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const has = (k) => f.fields.some((x) => x.key === k);
  const togg = (k, l) => setF({ ...f, fields: has(k) ? f.fields.filter((x) => x.key !== k) : [...f.fields, { key: k, label: l, required: false }] });
  const url = `${SITE}/subscribe/${f.slug}`;
  const embed = `<iframe src="${url}?embed=1" width="100%" height="420" style="border:0;max-width:480px" title="Subscribe"></iframe>`;
  return (
    <Modal title={f.id ? "Edit form" : "New form"} wide onClose={() => setF(null)}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); act.run(async () => {
        await save("mk_forms", { name: f.name, slug: f.slug, headline: f.headline, description: f.description, button_label: f.button_label, fields: f.fields, list_id: f.list_id || null, tag_id: f.tag_id || null, double_opt_in: f.double_opt_in, consent_text: f.consent_text, success_message: f.success_message, redirect_url: f.redirect_url || null, status: f.status }, f.id); onDone(); setF(null); }); }}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Name (for you)"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value, slug: f.id ? f.slug : slugify(e.target.value) })} className={inputCls} /></Field>
          <Field label="Page address" hint={f.slug ? url : undefined}><input required value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} className={`${inputCls} font-mono`} /></Field>
        </div>
        <Field label="Headline"><input value={f.headline || ""} onChange={set("headline")} className={inputCls} /></Field>
        <Field label="Description"><input value={f.description || ""} onChange={set("description")} className={inputCls} /></Field>
        <Field label="Extra fields (email is always asked)"><div className="flex flex-wrap gap-2">{FIELD_CHOICES.map(([k, l]) => <button key={k} type="button" onClick={() => togg(k, l)} className={`h-9 px-4 rounded-full text-sm ${has(k) ? "bg-[#1A2B4A] text-white" : "bg-black/[.05]"}`}>{l}</button>)}</div></Field>
        <div className="grid sm:grid-cols-2 gap-4"><Field label="Add to list"><Select value={f.list_id} onChange={(v) => setF({ ...f, list_id: v })} options={lists} placeholder="None" /></Field><Field label="Tag with"><Select value={f.tag_id} onChange={(v) => setF({ ...f, tag_id: v })} options={tags} placeholder="None" /></Field></div>
        <Field label="Consent text" hint="Shown next to the tick box. Stored as proof of consent."><input value={f.consent_text} onChange={set("consent_text")} className={inputCls} /></Field>
        <div className="grid sm:grid-cols-2 gap-4"><Field label="Button text"><input value={f.button_label} onChange={set("button_label")} className={inputCls} /></Field><Field label="Redirect after sign-up (optional)"><input value={f.redirect_url} onChange={set("redirect_url")} className={inputCls} placeholder="https://…" /></Field></div>
        <Field label="Success message"><input value={f.success_message} onChange={set("success_message")} className={inputCls} /></Field>
        <div className="flex flex-wrap gap-6"><Toggle checked={f.double_opt_in} onChange={(v) => setF({ ...f, double_opt_in: v })} label="Double opt-in (recommended)" /><Toggle checked={f.status === "active"} onChange={(v) => setF({ ...f, status: v ? "active" : "paused" })} label="Active" /></div>
        {f.slug && <Field label="Embed on any website"><div className="flex gap-2"><input readOnly value={embed} className={`${inputCls} font-mono text-xs`} /><Btn type="button" variant="ghost" onClick={() => copy(embed)}><Copy className="w-4 h-4" /></Btn></div></Field>}
        <ErrorLine error={act.err} /><Btn type="submit" busy={act.busy}>{f.id ? "Save form" : "Create form"}</Btn>
      </form>
    </Modal>
  );
}
