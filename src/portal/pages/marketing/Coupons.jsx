import { useState } from "react";
import { Plus, Trash2, Copy, Wand2 } from "lucide-react";
import { useRows, useRefresh, save, remove, adminApi, num, day, money2 } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, Btn, Modal, Field, inputCls, ErrorLine, copy } from "../../ui";
import { Tabs, Select, Toggle, useSegments, useOpts, useOffers, useAction, downloadCsv } from "./shared";

const KINDS = [["percent", "Percent off"], ["fixed", "Fixed amount off"], ["trial_days", "Free trial days"]];
const blank = () => ({ name: "", code: "", kind: "percent", value: 10, currency: "USD", plan_ids: [], offer_ids: [], min_cents: 0, max_discount_cents: null, max_redemptions: null, per_contact_limit: 1, starts_at: "", ends_at: "", first_purchase_only: false, segment_id: "", stackable: false, auto_apply: false, active: true, notes: "" });
const dt = (v) => (v ? new Date(v).toISOString().slice(0, 16) : "");
const label = (c) => (c.kind === "percent" ? `${c.value}% off` : c.kind === "fixed" ? `${money2(c.value, c.currency)} off` : `${c.value} free days`);

export default function Coupons() {
  const [tab, setTab] = useState("coupons");
  return (
    <>
      <PageTitle title="Coupons and discounts" sub="Codes people type, automatic discounts that apply themselves, and unique single-use codes in bulk." />
      <Tabs tabs={[["coupons", "Coupons"], ["redemptions", "Redemptions"]]} value={tab} onChange={setTab} />
      {tab === "coupons" ? <List /> : <Redemptions />}
    </>
  );
}

function List() {
  const refresh = useRefresh();
  const l = useList(20);
  const [f, setF] = useState(null);
  const [gen, setGen] = useState(null);
  const q = useRows("mk_coupons", { search: l.q, searchCols: ["name", "code"], order: ["created_at", false], page: l.page, size: l.size });
  const status = (c) => (!c.active ? "paused" : c.ends_at && new Date(c.ends_at) < new Date() ? "expired" : c.max_redemptions && c.redeemed >= c.max_redemptions ? "used up" : c.starts_at && new Date(c.starts_at) > new Date() ? "scheduled" : "active");
  return (
    <Panel pad={false}>
      <DataTable query={q} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No coupons yet." toolbar={<Btn onClick={() => setF(blank())}><Plus className="w-4 h-4" />New coupon</Btn>}
        columns={[
          { key: "name", label: "Coupon", render: (r) => <button onClick={() => setF({ ...r, starts_at: dt(r.starts_at), ends_at: dt(r.ends_at), segment_id: r.segment_id || "" })} className="text-left"><p className="font-medium hover:underline">{r.name}</p><p className="text-xs text-[#86868b]">{r.auto_apply ? "Automatic" : <span className="font-mono">{r.code}</span>}</p></button> },
          { key: "kind", label: "Discount", render: label },
          { key: "used", label: "Used", right: true, render: (r) => <span className="tabular-nums">{num(r.redeemed)}{r.max_redemptions ? ` / ${num(r.max_redemptions)}` : ""}</span> },
          { key: "ends_at", label: "Ends", render: (r) => (r.ends_at ? day(r.ends_at) : "Never") },
          { key: "status", label: "Status", render: (r) => <Badge tone={{ active: "active", paused: "draft", expired: "cancelled", "used up": "cancelled", scheduled: "trialing" }[status(r)]}>{status(r)}</Badge> },
          { key: "x", label: "", right: true, render: (r) => (<span className="inline-flex gap-3">
            <button title="Generate unique codes" onClick={() => setGen(r)} className="text-[#6e6e73] hover:text-[#1A2B4A]"><Wand2 className="w-4 h-4" /></button>
            <button title="Delete" onClick={() => confirm(`Delete coupon "${r.name}"? Redemption history is removed too.`) && remove("mk_coupons", r.id).then(refresh)} className="text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button></span>) },
        ]} />
      {f && <CouponForm f={f} setF={setF} onDone={refresh} />}
      {gen && <GenCodes coupon={gen} onClose={() => setGen(null)} onDone={refresh} />}
    </Panel>
  );
}

function CouponForm({ f, setF, onDone }) {
  const act = useAction();
  const segs = useOpts(useSegments), offers = useOpts(useOffers);
  const plans = useRows("plans", { order: ["price_cents", true], size: 20 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const num_ = (k) => (e) => setF({ ...f, [k]: e.target.value === "" ? null : Number(e.target.value) });
  const toggleArr = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  const dollars = f.kind === "fixed";
  const submit = (e) => { e.preventDefault(); act.run(async () => {
    const v = { name: f.name, code: f.auto_apply && !f.code ? null : f.code.trim() || null, kind: f.kind, value: Math.round(Number(f.value)), currency: f.currency, plan_ids: f.plan_ids, offer_ids: f.offer_ids, min_cents: f.min_cents || 0,
      max_discount_cents: f.max_discount_cents || null, max_redemptions: f.max_redemptions || null, per_contact_limit: f.per_contact_limit || 1, starts_at: f.starts_at ? new Date(f.starts_at).toISOString() : null,
      ends_at: f.ends_at ? new Date(f.ends_at).toISOString() : null, first_purchase_only: f.first_purchase_only, segment_id: f.segment_id || null, stackable: f.stackable, auto_apply: f.auto_apply, active: f.active, notes: f.notes || null };
    if (!v.code && !v.auto_apply) throw new Error("Give it a code, or switch on automatic discount");
    await save("mk_coupons", v, f.id); onDone(); setF(null);
  }); };
  return (
    <Modal title={f.id ? "Edit coupon" : "New coupon"} wide onClose={() => setF(null)}>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Name (for you)"><input required value={f.name} onChange={set("name")} className={inputCls} placeholder="Launch week 20%" /></Field>
          <Field label="Code" hint={f.auto_apply ? "Optional for automatic discounts" : "Customers type this. Not case sensitive."}><input value={f.code || ""} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/\s/g, "") })} className={`${inputCls} font-mono`} placeholder="LAUNCH20" /></Field>
          <Field label="Type"><Select value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={KINDS} /></Field>
          <Field label={f.kind === "percent" ? "Percent (1-100)" : dollars ? "Amount off (in cents)" : "Free days"} hint={dollars ? "e.g. 1000 = $10.00" : undefined}><input required type="number" min="1" max={f.kind === "percent" ? 100 : undefined} value={f.value} onChange={num_("value")} className={inputCls} /></Field>
          <Field label="Starts"><input type="datetime-local" value={f.starts_at} onChange={set("starts_at")} className={inputCls} /></Field>
          <Field label="Ends"><input type="datetime-local" value={f.ends_at} onChange={set("ends_at")} className={inputCls} /></Field>
          <Field label="Total uses allowed" hint="Blank = unlimited"><input type="number" min="1" value={f.max_redemptions ?? ""} onChange={num_("max_redemptions")} className={inputCls} /></Field>
          <Field label="Uses per customer"><input type="number" min="1" value={f.per_contact_limit} onChange={num_("per_contact_limit")} className={inputCls} /></Field>
          <Field label="Minimum order (cents)"><input type="number" min="0" value={f.min_cents ?? 0} onChange={num_("min_cents")} className={inputCls} /></Field>
          <Field label="Cap the discount at (cents)" hint="Useful for percent coupons"><input type="number" min="1" value={f.max_discount_cents ?? ""} onChange={num_("max_discount_cents")} className={inputCls} /></Field>
        </div>
        <Field label="Only for these plans" hint="None selected = all plans"><div className="flex flex-wrap gap-2">{(plans.data?.rows || []).map((p) => <button key={p.id} type="button" onClick={() => toggleArr("plan_ids", p.id)} className={`h-9 px-4 rounded-full text-sm ${f.plan_ids.includes(p.id) ? "bg-[#1A2B4A] text-white" : "bg-black/[.05]"}`}>{p.name}</button>)}</div></Field>
        <Field label="Only for these offers" hint="None selected = all offers"><div className="flex flex-wrap gap-2">{offers.map(([id, n]) => <button key={id} type="button" onClick={() => toggleArr("offer_ids", id)} className={`h-9 px-4 rounded-full text-sm ${f.offer_ids.includes(id) ? "bg-[#1A2B4A] text-white" : "bg-black/[.05]"}`}>{n}</button>)}{!offers.length && <span className="text-sm text-[#86868b]">No offers yet.</span>}</div></Field>
        <Field label="Only for a segment" hint="e.g. people who attended a webinar"><Select value={f.segment_id} onChange={(v) => setF({ ...f, segment_id: v })} options={segs} placeholder="Everyone" /></Field>
        <div className="grid sm:grid-cols-2 gap-3 rounded-2xl bg-[#f5f5f7] p-5">
          <Toggle checked={f.first_purchase_only} onChange={(v) => setF({ ...f, first_purchase_only: v })} label="First purchase only" />
          <Toggle checked={f.auto_apply} onChange={(v) => setF({ ...f, auto_apply: v })} label="Automatic (no code needed)" />
          <Toggle checked={f.stackable} onChange={(v) => setF({ ...f, stackable: v })} label="Can combine with other discounts" />
          <Toggle checked={f.active} onChange={(v) => setF({ ...f, active: v })} label="Active" />
        </div>
        <ErrorLine error={act.err} /><Btn type="submit" busy={act.busy}>{f.id ? "Save coupon" : "Create coupon"}</Btn>
      </form>
    </Modal>
  );
}

function GenCodes({ coupon, onClose, onDone }) {
  const [f, setF] = useState({ count: 50, prefix: "" });
  const [codes, setCodes] = useState(null);
  const act = useAction();
  return (
    <Modal title={`Unique codes for ${coupon.name}`} onClose={onClose}>
      {codes ? (
        <div className="space-y-4"><p className="text-sm text-[#424245]">{codes.length} codes created. Each can be used once. Download them or paste into an email.</p>
          <textarea readOnly value={codes.join("\n")} rows={8} className="w-full rounded-xl bg-[#f5f5f7] p-3 font-mono text-sm" />
          <div className="flex gap-3"><Btn variant="ghost" onClick={() => copy(codes.join("\n"))}><Copy className="w-4 h-4" />Copy</Btn><Btn variant="ghost" onClick={() => downloadCsv(`${coupon.name}-codes.csv`, codes.map((code) => ({ code })))}>Download CSV</Btn><Btn onClick={onClose}>Done</Btn></div></div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); act.run(async () => { const r = await adminApi("mk-admin", { action: "gen_codes", coupon_id: coupon.id, ...f }); setCodes(r.codes); onDone(); }); }}>
          <p className="text-sm text-[#6e6e73]">Single-use codes that all give this discount. Good for giving each person their own code.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Field label="How many (max 1000)"><input type="number" min="1" max="1000" value={f.count} onChange={(e) => setF({ ...f, count: Number(e.target.value) })} className={inputCls} /></Field><Field label="Prefix (optional)"><input value={f.prefix} onChange={(e) => setF({ ...f, prefix: e.target.value })} className={`${inputCls} font-mono uppercase`} placeholder="WEBINAR" /></Field></div>
          <ErrorLine error={act.err} /><Btn type="submit" busy={act.busy}>Generate</Btn>
        </form>
      )}
    </Modal>
  );
}

function Redemptions() {
  const l = useList(20);
  const q = useRows("mk_redemptions", { select: "*, coupon:mk_coupons(name, code)", search: l.q, searchCols: ["email", "code"], order: ["created_at", false], page: l.page, size: l.size });
  return (
    <Panel pad={false}>
      <DataTable query={q} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No redemptions yet."
        columns={[
          { key: "when", label: "Date", render: (r) => day(r.created_at) },
          { key: "coupon", label: "Coupon", render: (r) => r.coupon?.name },
          { key: "code", label: "Code", render: (r) => <span className="font-mono text-xs">{r.code || "auto"}</span> },
          { key: "email", label: "Customer" },
          { key: "d", label: "Discount", right: true, render: (r) => <span className="tabular-nums">{money2(r.discount_cents)}</span> },
        ]} />
    </Panel>
  );
}
