import { useState } from "react";
import { Plus, Trash2, ExternalLink, Copy } from "lucide-react";
import { useRows, useRefresh, save, remove, adminApi, num, day, money2 } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, Btn, Modal, Field, inputCls, ErrorLine, copy, cx } from "../../ui";
import { Tabs, Select, slugify, useAction, SITE } from "./shared";

const blank = () => ({ name: "", slug: "", headline: "", description: "", plan_id: "pro", seats: "", licence_days: 365, currency: "USD", price_cents: 9900, deposit_cents: 0, tiers: [], capacity: "", payment_url: "", opens_at: "", closes_at: "", release_at: "", status: "draft" });
const dt = (v) => (v ? new Date(v).toISOString().slice(0, 16) : "");

export default function Offers() {
  const [tab, setTab] = useState("offers");
  return (
    <>
      <PageTitle title="Pre-orders" sub="Sell before launch: early-bird price tiers, deposits and stock limits. Fulfil with a licence key when you release." />
      <Tabs tabs={[["offers", "Offers"], ["orders", "Orders"]]} value={tab} onChange={setTab} />
      {tab === "offers" ? <OfferList /> : <Orders />}
    </>
  );
}

function OfferList() {
  const refresh = useRefresh();
  const [f, setF] = useState(null);
  const q = useRows("mk_offers", { order: ["created_at", false], size: 100 });
  const sold = useRows("mk_orders", { select: "offer_id, qty, status", filters: [["status", "in", ["reserved", "paid", "fulfilled"]]], order: null, size: 1000 });
  const S = {}; (sold.data?.rows || []).forEach((o) => { S[o.offer_id] = (S[o.offer_id] || 0) + o.qty; });
  return (
    <Panel pad={false}>
      <div className="flex justify-end px-6 pt-5"><Btn onClick={() => setF(blank())}><Plus className="w-4 h-4" />New offer</Btn></div>
      <DataTable query={q} page={0} setPage={() => {}} size={100} empty="No offers yet."
        columns={[
          { key: "name", label: "Offer", render: (r) => <button onClick={() => setF({ ...r, capacity: r.capacity ?? "", seats: r.seats ?? "", opens_at: dt(r.opens_at), closes_at: dt(r.closes_at), release_at: dt(r.release_at), plan_id: r.plan_id || "" })} className="text-left"><p className="font-medium hover:underline">{r.name}</p><p className="text-xs text-[#86868b] font-mono">/preorder/{r.slug}</p></button> },
          { key: "price", label: "Price", right: true, render: (r) => <span className="tabular-nums">{money2(r.price_cents, r.currency)}</span> },
          { key: "sold", label: "Reserved", right: true, render: (r) => <span className="tabular-nums">{num(S[r.id] || 0)}{r.capacity ? ` / ${num(r.capacity)}` : ""}</span> },
          { key: "release_at", label: "Release", render: (r) => (r.release_at ? day(r.release_at) : "—") },
          { key: "status", label: "Status", render: (r) => <Badge tone={{ open: "active", draft: "draft", closed: "cancelled", released: "sent" }[r.status]}>{r.status}</Badge> },
          { key: "x", label: "", right: true, render: (r) => (<span className="inline-flex gap-3">
            {r.status !== "draft" && <a href={`/preorder/${r.slug}`} target="_blank" rel="noreferrer" title="Open page" className="text-[#6e6e73] hover:text-[#1A2B4A]"><ExternalLink className="w-4 h-4" /></a>}
            <button title="Delete" onClick={() => confirm(`Delete "${r.name}"?`) && remove("mk_offers", r.id).then(refresh).catch((e) => alert("This offer has orders, so close it instead of deleting."))} className="text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button></span>) },
        ]} />
      {f && <OfferForm f={f} setF={setF} onDone={refresh} />}
    </Panel>
  );
}

function OfferForm({ f, setF, onDone }) {
  const act = useAction();
  const plans = useRows("plans", { order: ["price_cents", true], size: 20 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const tiers = f.tiers || [];
  const setTier = (i, p) => setF({ ...f, tiers: tiers.map((t, j) => (j === i ? { ...t, ...p } : t)) });
  const url = `${SITE}/preorder/${f.slug}`;
  const submit = (e) => { e.preventDefault(); act.run(async () => {
    const v = { name: f.name, slug: f.slug, headline: f.headline || null, description: f.description || null, plan_id: f.plan_id || null, seats: f.seats ? Number(f.seats) : null, licence_days: Number(f.licence_days) || 365, currency: f.currency,
      price_cents: Math.round(Number(f.price_cents)), deposit_cents: Math.round(Number(f.deposit_cents) || 0), tiers: tiers.map((t) => ({ label: t.label, price_cents: Math.round(Number(t.price_cents)), limit: Math.round(Number(t.limit)) })),
      capacity: f.capacity ? Number(f.capacity) : null, payment_url: f.payment_url || null, opens_at: f.opens_at ? new Date(f.opens_at).toISOString() : null, closes_at: f.closes_at ? new Date(f.closes_at).toISOString() : null,
      release_at: f.release_at ? new Date(f.release_at).toISOString() : null, status: f.status };
    await save("mk_offers", v, f.id); onDone(); setF(null);
  }); };
  return (
    <Modal title={f.id ? "Edit offer" : "New offer"} wide onClose={() => setF(null)}>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Name"><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value, slug: f.id ? f.slug : slugify(e.target.value) })} className={inputCls} /></Field>
          <Field label="Page address" hint={f.slug ? url : undefined}><input required value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} className={`${inputCls} font-mono`} /></Field>
        </div>
        <Field label="Headline"><input value={f.headline || ""} onChange={set("headline")} className={inputCls} placeholder="Get Instracta Author before everyone else" /></Field>
        <Field label="Description"><textarea value={f.description || ""} onChange={set("description")} rows={3} className="w-full rounded-xl bg-[#f5f5f7] px-3.5 py-3 text-[15px] outline-none focus:ring-2 focus:ring-[#1A2B4A]" /></Field>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Price (cents)" hint="9900 = $99.00"><input required type="number" min="0" value={f.price_cents} onChange={set("price_cents")} className={inputCls} /></Field>
          <Field label="Deposit now (cents)" hint="0 = reserve free"><input type="number" min="0" value={f.deposit_cents} onChange={set("deposit_cents")} className={inputCls} /></Field>
          <Field label="Stock limit" hint="Blank = unlimited"><input type="number" min="1" value={f.capacity} onChange={set("capacity")} className={inputCls} /></Field>
        </div>
        <div className="rounded-2xl bg-[#f5f5f7] p-5 space-y-3">
          <div className="flex items-center justify-between"><p className="text-sm font-medium">Early-bird tiers</p><Btn type="button" variant="ghost" className="!h-8 !px-3" onClick={() => setF({ ...f, tiers: [...tiers, { label: "Early bird", price_cents: Math.round(Number(f.price_cents) * 0.7), limit: 50 }] })}><Plus className="w-3.5 h-3.5" />Tier</Btn></div>
          {tiers.map((t, i) => (<div key={i} className="grid grid-cols-[1fr_84px_70px_auto] sm:grid-cols-[1fr_110px_90px_auto] gap-2 items-center"><input value={t.label} onChange={(e) => setTier(i, { label: e.target.value })} className={`${inputCls} !h-10`} placeholder="Label" /><input type="number" value={t.price_cents} onChange={(e) => setTier(i, { price_cents: e.target.value })} className={`${inputCls} !h-10`} placeholder="Price ¢" /><input type="number" value={t.limit} onChange={(e) => setTier(i, { limit: e.target.value })} className={`${inputCls} !h-10`} placeholder="First N" /><button type="button" onClick={() => setF({ ...f, tiers: tiers.filter((_, j) => j !== i) })} className="text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button></div>))}
          <p className="text-xs text-[#6e6e73]">The first tier is used until its quantity is sold, then the next, then the normal price. Example: first 50 at $49, next 100 at $69, then $99.</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Opens"><input type="datetime-local" value={f.opens_at} onChange={set("opens_at")} className={inputCls} /></Field>
          <Field label="Closes"><input type="datetime-local" value={f.closes_at} onChange={set("closes_at")} className={inputCls} /></Field>
          <Field label="Release date (shown to buyers)"><input type="datetime-local" value={f.release_at} onChange={set("release_at")} className={inputCls} /></Field>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Licence plan to issue"><Select value={f.plan_id || ""} onChange={(v) => setF({ ...f, plan_id: v })} options={(plans.data?.rows || []).map((p) => [p.id, p.name])} placeholder="None" /></Field>
          <Field label="Devices" hint="Blank = plan default"><input type="number" min="1" value={f.seats} onChange={set("seats")} className={inputCls} /></Field>
          <Field label="Licence length (days)"><input type="number" min="1" value={f.licence_days} onChange={set("licence_days")} className={inputCls} /></Field>
        </div>
        <Field label="Payment link" hint="Where buyers pay their deposit or full amount (Paddle, M-Pesa, bank). Shown after they reserve."><input value={f.payment_url || ""} onChange={set("payment_url")} className={inputCls} placeholder="https://…" /></Field>
        <Field label="Status"><Select value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[["draft", "Draft (hidden)"], ["open", "Open for orders"], ["closed", "Closed"], ["released", "Released"]]} /></Field>
        <ErrorLine error={act.err} /><Btn type="submit" busy={act.busy}>{f.id ? "Save offer" : "Create offer"}</Btn>
      </form>
    </Modal>
  );
}

function Orders() {
  const refresh = useRefresh();
  const l = useList(20);
  const [st, setSt] = useState("all");
  const act = useAction();
  const q = useRows("mk_orders", { select: "*, offer:mk_offers(name)", filters: st === "all" ? [] : [["status", "eq", st]], search: l.q, searchCols: ["email", "number", "name"], order: ["created_at", false], page: l.page, size: l.size });
  const op = (id, o, extra) => act.run(async () => { await adminApi("mk-admin", { action: "order", id, op: o, ...extra }); refresh(); });
  return (
    <Panel pad={false}>
      <div className="px-6 pt-4"><ErrorLine error={act.err} /></div>
      <DataTable query={q} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No orders yet."
        toolbar={<div className="flex gap-1 p-1 rounded-full bg-black/[.05] flex-wrap">{["all", "reserved", "paid", "fulfilled", "cancelled", "refunded"].map((s) => <button key={s} onClick={() => { setSt(s); l.setPage(0); }} className={cx("h-8 px-3 rounded-full text-[12px] font-medium capitalize", st === s ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{s}</button>)}</div>}
        columns={[
          { key: "number", label: "Order", render: (r) => <div><p className="font-medium">{r.number}</p><p className="text-xs text-[#86868b]">{day(r.created_at)}</p></div> },
          { key: "who", label: "Customer", render: (r) => <div><p>{r.name || "—"}</p><p className="text-xs text-[#86868b]">{r.email}</p></div> },
          { key: "offer", label: "Offer", render: (r) => <div><p>{r.offer?.name} × {r.qty}</p>{r.tier_label && <p className="text-xs text-[#86868b]">{r.tier_label}{r.coupon_code ? ` · ${r.coupon_code}` : ""}</p>}</div> },
          { key: "total", label: "Total", right: true, render: (r) => <span className="tabular-nums">{money2(r.total_cents)}</span> },
          { key: "status", label: "Status", render: (r) => <Badge tone={{ reserved: "past_due", paid: "paid", fulfilled: "sent", cancelled: "cancelled", refunded: "void" }[r.status]}>{r.status}</Badge> },
          { key: "x", label: "", right: true, render: (r) => (<span className="inline-flex gap-2">
            {r.status === "reserved" && <Btn variant="ghost" className="!h-8 !px-3" onClick={() => op(r.id, "paid")}>Mark paid</Btn>}
            {r.status === "paid" && <Btn className="!h-8 !px-3" onClick={() => confirm(`Issue ${r.qty} licence key(s) and email ${r.email}?`) && op(r.id, "fulfil")}>Fulfil</Btn>}
            {["reserved", "paid"].includes(r.status) && <Btn variant="danger" className="!h-8 !px-3" onClick={() => confirm("Cancel this order?") && op(r.id, "cancel")}>Cancel</Btn>}
            {r.status === "fulfilled" && <Btn variant="danger" className="!h-8 !px-3" onClick={() => confirm("Mark refunded? Revoke the licence separately under Activation keys.") && op(r.id, "refund")}>Refund</Btn>}</span>) },
        ]} />
    </Panel>
  );
}
