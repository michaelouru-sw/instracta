import { useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { supabase } from "@/lib/supabase";
import { useRows, useOne, adminApi, money2, save } from "../../data";
import { Modal, Field, inputCls, Btn, ErrorLine, cx } from "../../ui";
import { KeyCell } from "../subscriber/Keys";

// Type-ahead organisation picker: searches the database, so it stays fast with thousands of orgs.
export function OrgPicker({ value, onChange, type }) {
  const [q, setQ] = useState("");
  const res = useRows("organisations", { filters: [...(type ? [["type", "eq", type]] : []), ["status", "eq", "active"]], search: q, searchCols: ["name", "contact_email"], order: ["name", true], size: 6 });
  if (value) return (
    <div className="flex items-center justify-between h-11 rounded-xl bg-[#f5f5f7] px-3.5"><span className="font-medium">{value.name}</span><button type="button" onClick={() => onChange(null)} className="text-sm text-[#6e6e73] hover:underline">Change</button></div>
  );
  return (
    <div>
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search organisations" className={inputCls} />
      <ul className="mt-2 max-h-44 overflow-auto rounded-xl ring-1 ring-black/[.06]">
        {(res.data?.rows || []).map((o) => <li key={o.id}><button type="button" onClick={() => onChange(o)} className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f7] text-[14px]">{o.name} <span className="text-[#a1a1a6]">{o.type}</span></button></li>)}
        {!res.isLoading && !(res.data?.rows || []).length && <li className="px-3.5 py-3 text-sm text-[#86868b]">No match.</li>}
      </ul>
    </div>
  );
}

const run = async (fn, setBusy, setErr, done) => { setBusy(true); setErr(null); try { await fn(); done(); } catch (e) { setErr(e); } finally { setBusy(false); } };

// Adds a funder / subscriber / admin: creates the organisation (if new), emails an invitation,
// and attaches the person to it.
export function InviteModal({ role, orgId, orgName, onClose, onDone }) {
  const [f, setF] = useState({ org_name: "", full_name: "", email: "", country: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [res, setRes] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => { e.preventDefault(); run(async () => setRes(await adminApi("admin-users", { action: "invite", role, org_id: orgId, ...f })), setBusy, setErr, onDone); };
  const label = { funder: "funder", subscriber: "subscriber", admin: "administrator" }[role];
  return (
    <Modal title={orgId ? `Add a person to ${orgName}` : `Add ${label}`} onClose={onClose}>
      {res ? (
        <div><p className="text-[15px] text-[#424245]">{res.invited ? "Invitation sent. They will receive an email to set a password." : "This person already had a login; they now have access."}</p><Btn className="mt-6" onClick={onClose}>Done</Btn></div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {!orgId && role !== "admin" && <Field label={role === "funder" ? "Funder organisation" : "Organisation or account name"}><input required value={f.org_name} onChange={set("org_name")} className={inputCls} /></Field>}
          <Field label="Contact name"><input required value={f.full_name} onChange={set("full_name")} className={inputCls} /></Field>
          <Field label="Email"><input required type="email" value={f.email} onChange={set("email")} className={inputCls} /></Field>
          {!orgId && role !== "admin" && <Field label="Country"><input value={f.country} onChange={set("country")} className={inputCls} /></Field>}
          <ErrorLine error={err} />
          <Btn type="submit" busy={busy}>Send invitation</Btn>
        </form>
      )}
    </Modal>
  );
}

export function IssueKeyModal({ org: fixedOrg, onClose, onDone }) {
  const plans = useRows("plans", { order: ["price_cents", true], size: 20 });
  const [org, setOrg] = useState(fixedOrg || null);
  const [f, setF] = useState({ plan_id: "pro", seats: "", days: "365", email: org?.contact_email || "", send: true });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [res, setRes] = useState(null);
  const submit = (e) => { e.preventDefault(); run(async () => setRes(await adminApi("admin-keys", { action: "issue", org_id: org.id, ...f })), setBusy, setErr, onDone); };
  return (
    <Modal title="Generate activation key" onClose={onClose}>
      {res ? (
        <div className="space-y-4">
          <p className="text-[15px] text-[#424245]">Key created{res.emailed ? " and emailed" : ""}. It is also visible to {org.name} in their portal.</p>
          <KeyCell k={res.key} /><div><Btn onClick={onClose}>Done</Btn></div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Organisation"><OrgPicker value={org} onChange={(o) => { setOrg(o); if (o) setF((x) => ({ ...x, email: o.contact_email || x.email })); }} /></Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Plan"><select value={f.plan_id} onChange={(e) => setF({ ...f, plan_id: e.target.value })} className={inputCls}>{(plans.data?.rows || []).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.seats} devices)</option>)}</select></Field>
            <Field label="Devices" hint="Blank = plan default"><input type="number" min="1" value={f.seats} onChange={(e) => setF({ ...f, seats: e.target.value })} className={inputCls} /></Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Valid for (days)"><input type="number" min="1" value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} className={inputCls} /></Field>
            <Field label="Send to"><input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={inputCls} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.send} onChange={(e) => setF({ ...f, send: e.target.checked })} />Email the key to this address</label>
          <ErrorLine error={err} />
          <Btn type="submit" busy={busy} disabled={!org}>Generate key</Btn>
        </form>
      )}
    </Modal>
  );
}

const CURRENCIES = ["USD", "KES", "EUR", "GBP"];
const KINDS = [
  { id: "consultancy", label: "Consultancy", unit: "days", hint: "Day or hourly rates, deliverables" },
  { id: "product", label: "Product sale", unit: "items", hint: "Physical or digital goods" },
  { id: "subscription", label: "Subscription", unit: "", hint: "Instracta Author licences" },
  { id: "service", label: "Service", unit: "", hint: "Design, development, training" },
  { id: "other", label: "Other", unit: "", hint: "Anything else" },
];
const blank = { description: "", qty: 1, unit: "", price: "" };

export function ClientModal({ client, onClose, onDone }) {
  const [f, setF] = useState({ name: "", contact_name: "", email: "", phone: "", address1: "", address2: "", city: "", region: "", postal_code: "", country: "", tax_pin: "", currency: "USD", notes: "", ...(client || {}) });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr(new Error("Client name is required."));
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return setErr(new Error("That email address is not valid."));
    const row = Object.fromEntries(["name", "contact_name", "email", "phone", "address1", "address2", "city", "region", "postal_code", "country", "tax_pin", "currency", "notes"].map((k) => [k, typeof f[k] === "string" ? (f[k].trim() || null) : f[k]]));
    row.name = f.name.trim(); row.currency = f.currency;
    run(async () => { const r = await save("clients", row, client?.id); onDone?.(r); }, setBusy, setErr, () => {});
  };
  return (
    <Modal wide title={client ? "Edit client" : "New client"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Client or company name"><input autoFocus value={f.name} onChange={set("name")} className={inputCls} /></Field>
          <Field label="Contact person"><input value={f.contact_name || ""} onChange={set("contact_name")} className={inputCls} /></Field>
          <Field label="Email"><input type="email" value={f.email || ""} onChange={set("email")} className={inputCls} /></Field>
          <Field label="Phone"><input value={f.phone || ""} onChange={set("phone")} className={inputCls} /></Field>
        </div>
        <p className="text-[13px] font-medium text-[#424245] pt-1">Billing address</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Address line 1"><input value={f.address1 || ""} onChange={set("address1")} className={inputCls} /></Field>
          <Field label="Address line 2"><input value={f.address2 || ""} onChange={set("address2")} className={inputCls} /></Field>
          <Field label="City"><input value={f.city || ""} onChange={set("city")} className={inputCls} /></Field>
          <Field label="Region or state"><input value={f.region || ""} onChange={set("region")} className={inputCls} /></Field>
          <Field label="Postal code"><input value={f.postal_code || ""} onChange={set("postal_code")} className={inputCls} /></Field>
          <Field label="Country"><input value={f.country || ""} onChange={set("country")} className={inputCls} /></Field>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Tax PIN or VAT number" hint="Printed on their invoices"><input value={f.tax_pin || ""} onChange={set("tax_pin")} className={inputCls} /></Field>
          <Field label="Default currency"><select value={f.currency} onChange={set("currency")} className={inputCls}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <Field label="Internal notes"><textarea value={f.notes || ""} onChange={set("notes")} rows={2} className={cx(inputCls, "h-auto py-2.5")} /></Field>
        <ErrorLine error={err} />
        <div className="flex justify-end gap-2"><Btn variant="ghost" type="button" onClick={onClose}>Cancel</Btn><Btn type="submit" busy={busy}>{client ? "Save changes" : "Add client"}</Btn></div>
      </form>
    </Modal>
  );
}

// Type-ahead client picker with "new client" built in.
function ClientPicker({ value, onChange }) {
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [adding, setAdding] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDq(q), 250); return () => clearTimeout(t); }, [q]);   // wait for a pause in typing
  const res = useRows("clients", { search: dq, searchCols: ["name", "contact_name", "email", "phone", "city", "tax_pin"], order: ["name", true], size: 8 });
  if (value) return (
    <div className="flex items-center justify-between min-h-11 rounded-xl bg-[#f5f5f7] px-3.5 py-2"><span><span className="font-medium">{value.name}</span>{value.email && <span className="block text-[12px] text-[#6e6e73]">{value.email}</span>}</span><button type="button" onClick={() => onChange(null)} className="text-sm text-[#6e6e73] hover:underline">Change</button></div>
  );
  return (
    <div>
      <div className="flex gap-2"><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, contact, email or city" className={inputCls} /><Btn type="button" variant="ghost" className="shrink-0" onClick={() => setAdding(true)}><Plus className="w-4 h-4" />New</Btn></div>
      <ul className="mt-2 max-h-40 overflow-auto rounded-xl ring-1 ring-black/[.06]">
        {(res.data?.rows || []).map((c) => <li key={c.id}><button type="button" onClick={() => onChange({ ...c, _kind: "client" })} className="w-full text-left px-3.5 py-2.5 hover:bg-[#f5f5f7] text-[14px]">{c.name} <span className="text-[#a1a1a6]">{c.email || c.city || ""}</span></button></li>)}
        {res.isError && <li className="px-3.5 py-3 text-sm text-red-600">Could not load clients: {res.error?.message}</li>}
        {res.isLoading && <li className="px-3.5 py-3 text-sm text-[#86868b]">Searching…</li>}
        {!res.isLoading && !res.isError && !(res.data?.rows || []).length && <li className="px-3.5 py-3 text-sm text-[#86868b]">{q.trim() ? `No client matches “${q.trim()}”. Use New to add one.` : "No clients yet. Use New to add one."}</li>}
      </ul>
      {adding && <ClientModal onClose={() => setAdding(false)} onDone={(c) => { setAdding(false); if (c) onChange({ ...c, _kind: "client" }); }} />}
    </div>
  );
}

export function NewInvoiceModal({ org: fixedOrg, client: fixedClient, invoiceId, onClose, onDone }) {
  const { user } = useAuth();
  const plans = useRows("plans", { order: ["price_cents", true], size: 20 });
  const cfg = useRows("billing_settings", { size: 1, order: ["id", true] });
  const st = cfg.data?.rows?.[0];
  const [kind, setKind] = useState(fixedOrg ? "subscription" : "consultancy");
  const [to, setTo] = useState(fixedClient ? { ...fixedClient, _kind: "client" } : fixedOrg ? { ...fixedOrg, _kind: "org" } : null);
  const [target, setTarget] = useState(fixedOrg ? "org" : "client");
  const [title, setTitle] = useState("");
  const [reference, setReference] = useState("");
  const [currency, setCurrency] = useState(fixedClient?.currency || "USD");
  const [lines, setLines] = useState([{ ...blank, unit: "days" }]);
  const [issued, setIssued] = useState(() => new Date().toISOString().slice(0, 10));
  const [due, setDue] = useState(() => new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10));
  const [discount, setDiscount] = useState("");
  const [taxOn, setTaxOn] = useState(false);
  const [taxRate, setTaxRate] = useState("16");
  const [taxLabel, setTaxLabel] = useState("VAT");
  const [notes, setNotes] = useState("Payment details\nAccount name: INSTRACTA ELEARNING SOLUTIONS\nAccount number: 1013620758 (KES)\nCustomer number: 1257411\nBank: NCBA\nBank code: 07000\nBranch code: 123\nSwift code: CBAFKENX\nPlease quote the invoice number as the payment reference.");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const loaded = useRef(!!invoiceId);        // editing: keep the invoice's own values, not the defaults
  const refEdited = useRef(!!invoiceId);
  const editing = useOne("invoices", invoiceId, "*, org:organisations(id, name, contact_email, country), client:clients(*)");
  const editItems = useRows("invoice_items", { filters: [["invoice_id", "eq", invoiceId || "00000000-0000-0000-0000-000000000000"]], order: ["description", true], size: 200 });
  const hydrated = useRef(false);
  useEffect(() => {
    const i = editing.data;
    if (!invoiceId || !i || !editItems.data || hydrated.current) return; hydrated.current = true;
    setKind(i.kind); setTarget(i.client_id ? "client" : "org");
    setTo(i.client ? { ...i.client, _kind: "client" } : i.org ? { ...i.org, _kind: "org" } : null);
    setTitle(i.title || ""); setReference(i.reference || ""); setCurrency(i.currency || "USD");
    setIssued(String(i.issued_at).slice(0, 10)); setDue(String(i.due_at).slice(0, 10));
    setDiscount(i.discount_cents ? String(i.discount_cents / 100) : "");
    setTaxOn(Number(i.tax_rate) > 0); setTaxRate(String(Number(i.tax_rate) || 16)); setTaxLabel(i.tax_label || "VAT");
    setNotes(i.notes || "");
    const rows = editItems.data.rows || [];
    setLines(rows.length ? rows.map((r) => ({ id: r.id, description: r.description, qty: Number(r.qty), unit: r.unit || "", price: r.unit_cents / 100 })) : [{ ...blank }]);
  }, [editing.data, editItems.data]);
  useEffect(() => {      // auto-number: PO-<year>-<month>-0001, next after the highest used this month; stays editable
    const d0 = new Date(), pre = `PO-${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, "0")}-`;
    supabase.from("invoices").select("reference").like("reference", `${pre}%`).order("reference", { ascending: false }).limit(1).then(({ data }) => {
      if (refEdited.current) return;
      const last = parseInt((data?.[0]?.reference || "").slice(pre.length), 10);
      setReference(pre + String((Number.isFinite(last) ? last : 0) + 1).padStart(4, "0"));
    });
  }, []);
  useEffect(() => {      // pull defaults from Billing details once
    if (!st || loaded.current) return; loaded.current = true;
    if (!fixedClient) setCurrency(st.default_currency || "USD");
    setNotes(st.payment_info || notes);
    setDue(new Date(Date.now() + (st.default_terms_days || 14) * 864e5).toISOString().slice(0, 10));
    if (Number(st.default_tax_rate) > 0) { setTaxOn(true); setTaxRate(String(st.default_tax_rate)); }
  }, [st]);
  const cents = (l) => Math.round(Number(l.qty || 0) * Number(l.price || 0) * 100);
  const sub = lines.reduce((s, l) => s + cents(l), 0);
  const disc = Math.min(sub, Math.round(Number(discount || 0) * 100));
  const tax = taxOn ? Math.round((sub - disc) * Number(taxRate || 0) / 100) : 0;
  const total = sub - disc + tax;
  const upd = (i, k, v) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const pickKind = (k) => { setKind(k); const u = KINDS.find((x) => x.id === k).unit; setLines((ls) => ls.map((l) => (l.description || l.price ? l : { ...l, unit: u }))); if (k === "subscription" && target === "client" && !fixedClient) { /* subscriptions normally bill a subscriber account */ } };

  const submit = (status) => (e) => {
    e.preventDefault();
    const valid = lines.filter((l) => l.description && Number(l.price) >= 0 && l.price !== "");
    if (!to) return setErr(new Error(target === "org" ? "Choose a subscriber organisation." : "Choose or add a client."));
    if (!valid.length) return setErr(new Error("Add at least one line with a description and price."));
    if (due < issued) return setErr(new Error("The due date is before the issue date."));
    run(async () => {
      const row = { org_id: to._kind === "org" ? to.id : null, client_id: to._kind === "client" ? to.id : null, kind, title: title.trim() || null, reference: reference.trim() || null, currency, status, issued_at: issued, due_at: due, notes, discount_cents: disc, tax_label: taxLabel || "VAT", tax_rate: taxOn ? Number(taxRate || 0) : 0 };
      const mk = (id) => valid.map((l) => ({ invoice_id: id, description: l.description, qty: Number(l.qty) || 1, unit: l.unit || null, unit_cents: Math.round(Number(l.price) * 100) }));
      if (invoiceId) {     // edit a draft: add the new lines, drop the old ones, then save the invoice (totals recalculate)
        const oldIds = (editItems.data?.rows || []).map((r) => r.id);
        const { error: e1 } = await supabase.from("invoice_items").insert(mk(invoiceId));
        if (e1) throw e1;
        if (oldIds.length) { const { error: e3 } = await supabase.from("invoice_items").delete().in("id", oldIds); if (e3) throw e3; }
        const { error: e4 } = await supabase.from("invoices").update(row).eq("id", invoiceId).eq("status", "draft");
        if (e4) throw e4;
        return;
      }
      const { data: inv, error } = await supabase.from("invoices").insert({ ...row, created_by: user.id }).select("id").single();
      if (error) throw error;
      const { error: e2 } = await supabase.from("invoice_items").insert(mk(inv.id));
      if (e2) { await supabase.from("invoices").delete().eq("id", inv.id); throw e2; }
    }, setBusy, setErr, () => { onDone?.(); onClose(); });
  };
  const money = (c) => money2(c, currency);

  return (
    <Modal wide title={invoiceId ? "Edit draft invoice" : "New invoice"} onClose={onClose}>
      <form className="space-y-5">
        <div>
          <p className="text-[13px] font-medium text-[#424245] mb-2">What are you invoicing?</p>
          <div className="flex flex-wrap gap-1.5">{KINDS.map((k) => <button type="button" key={k.id} title={k.hint} onClick={() => pickKind(k.id)} className={cx("h-9 px-4 rounded-full text-[13px] font-medium", kind === k.id ? "bg-[#1A2B4A] text-white" : "bg-black/[.05] hover:bg-black/10")}>{k.label}</button>)}</div>
        </div>
        <div className="grid sm:grid-cols-[1.4fr_1fr] gap-4">
          <div>
            <div className="flex items-center justify-between mb-1.5"><span className="text-[13px] font-medium text-[#424245]">Bill to</span>
              {!fixedClient && !fixedOrg && <span className="flex gap-1 p-0.5 rounded-full bg-black/[.05] text-[12px]">{[["client", "Client"], ["org", "Subscriber"]].map(([k, l]) => <button type="button" key={k} onClick={() => { setTarget(k); setTo(null); }} className={cx("h-6 px-2.5 rounded-full", target === k ? "bg-white shadow-sm font-medium" : "text-[#6e6e73]")}>{l}</button>)}</span>}
            </div>
            {target === "org" ? <OrgPicker value={to} onChange={(o) => setTo(o && { ...o, _kind: "org" })} /> : <ClientPicker value={to} onChange={(c) => { setTo(c); if (c?.currency) setCurrency(c.currency); }} />}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Issued"><input type="date" value={issued} onChange={(e) => setIssued(e.target.value)} className={inputCls} /></Field>
            <Field label="Due"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} /></Field>
          </div>
        </div>
        <div className="grid sm:grid-cols-[1.4fr_1fr_90px] gap-4">
          <Field label="Invoice title" hint="Optional, e.g. “LMS audit, phase 1”"><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} /></Field>
          <Field label="PO number" hint="Auto-numbered, you can edit it"><input value={reference} onChange={(e) => { refEdited.current = true; setReference(e.target.value); }} className={inputCls} /></Field>
          <Field label="Currency"><select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <div>
          <div className="flex items-center justify-between gap-2 mb-2"><span className="text-[13px] font-medium text-[#424245]">Lines</span>
            {kind === "subscription" && <span className="flex flex-wrap justify-end gap-1.5">{(plans.data?.rows || []).map((p) => <button type="button" key={p.id} onClick={() => setLines([...lines.filter((l) => l.description || l.price), { description: `Instracta Author ${p.name}, 1 year`, qty: 1, unit: "", price: p.price_cents / 100 }])} className="text-xs px-3 h-7 rounded-full bg-black/[.05] hover:bg-black/10">+ {p.name}</button>)}</span>}
          </div>
          <div className="hidden sm:grid grid-cols-[1fr_64px_72px_104px_32px] gap-2 px-0.5 mb-1 text-[11px] uppercase tracking-wide text-[#86868b]"><span>Description</span><span>Qty</span><span>Unit</span><span>Price</span><span /></div>
          <div className="space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-[1fr_56px_64px_32px] sm:grid-cols-[1fr_64px_72px_104px_32px] gap-2">
                <input placeholder="Description" value={l.description} onChange={(e) => upd(i, "description", e.target.value)} className={cx(inputCls, "col-span-4 sm:col-span-1")} />
                <input type="number" aria-label="Quantity" min="0.01" step="any" value={l.qty} onChange={(e) => upd(i, "qty", e.target.value)} className={cx(inputCls, "px-2.5")} />
                <input aria-label="Unit" placeholder="Unit" value={l.unit} onChange={(e) => upd(i, "unit", e.target.value)} className={cx(inputCls, "px-2.5")} />
                <input type="number" aria-label="Unit price" min="0" step="0.01" placeholder="Price" value={l.price} onChange={(e) => upd(i, "price", e.target.value)} className={cx(inputCls, "col-start-1 sm:col-start-auto")} />
                <button type="button" aria-label="Remove line" onClick={() => setLines(lines.length > 1 ? lines.filter((_, j) => j !== i) : [{ ...blank }])} className="rounded-xl hover:bg-black/[.05] flex items-center justify-center"><Trash2 className="w-4 h-4 text-[#86868b]" /></button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setLines([...lines, { ...blank, unit: KINDS.find((k) => k.id === kind).unit }])} className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#1A2B4A] font-medium"><Plus className="w-4 h-4" />Add line</button>
        </div>
        <div className="grid sm:grid-cols-2 gap-5 items-start">
          <Field label="Notes and payment details"><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} className={cx(inputCls, "h-auto py-2.5")} /></Field>
          <div className="rounded-2xl bg-[#f5f5f7] p-4 space-y-2.5 text-[14px]">
            <div className="flex justify-between"><span className="text-[#6e6e73]">Subtotal</span><span className="tabular-nums">{money(sub)}</span></div>
            <div className="flex items-center justify-between gap-3"><span className="text-[#6e6e73]">Discount</span><input type="number" min="0" step="0.01" placeholder="0.00" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-28 h-9 rounded-lg bg-white px-2.5 text-right outline-none ring-1 ring-black/10 text-[14px]" /></div>
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-[#6e6e73]"><input type="checkbox" checked={taxOn} onChange={(e) => setTaxOn(e.target.checked)} />Add tax</label>
              {taxOn ? <span className="flex items-center gap-1.5"><input value={taxLabel} onChange={(e) => setTaxLabel(e.target.value)} className="w-16 h-9 rounded-lg bg-white px-2 outline-none ring-1 ring-black/10 text-[14px]" aria-label="Tax name" /><input type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-16 h-9 rounded-lg bg-white px-2 text-right outline-none ring-1 ring-black/10 text-[14px]" aria-label="Tax rate" />%<span className="tabular-nums w-24 text-right">{money(tax)}</span></span> : <span className="text-[#a1a1a6]">None</span>}
            </div>
            <div className="flex justify-between border-t border-black/10 pt-2.5 text-lg font-semibold"><span>Total</span><span className="tabular-nums">{money(total)}</span></div>
          </div>
        </div>
        <ErrorLine error={err} />
        <div className="flex justify-end gap-2"><Btn variant="ghost" busy={busy} onClick={submit("draft")}>Save draft</Btn><Btn busy={busy} onClick={submit("sent")}>Save and mark sent</Btn></div>
      </form>
    </Modal>
  );
}

// "Who is invoicing": printed at the top and bottom of every invoice.
export function BillingSettingsModal({ onClose, onDone }) {
  const q = useRows("billing_settings", { size: 1, order: ["id", true] });
  const row = q.data?.rows?.[0];
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  useEffect(() => { if (row && !f) setF(row); }, [row]);
  if (!f) return <Modal title="Billing details" onClose={onClose}><p className="text-sm text-[#6e6e73]">Loading…</p></Modal>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => { e.preventDefault(); run(async () => { await save("billing_settings", { legal_name: f.legal_name, address: f.address, email: f.email || null, phone: f.phone || null, tax_pin: f.tax_pin || null, payment_info: f.payment_info, default_terms_days: Number(f.default_terms_days) || 14, default_tax_rate: Number(f.default_tax_rate) || 0, default_currency: f.default_currency, footer: f.footer || null }, 1); }, setBusy, setErr, () => { onDone?.(); onClose(); }); };
  return (
    <Modal wide title="Billing details" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Business name"><input value={f.legal_name} onChange={set("legal_name")} className={inputCls} /></Field>
          <Field label="Tax PIN or VAT number"><input value={f.tax_pin || ""} onChange={set("tax_pin")} className={inputCls} /></Field>
          <Field label="Email on invoices"><input type="email" value={f.email || ""} onChange={set("email")} className={inputCls} /></Field>
          <Field label="Phone on invoices"><input value={f.phone || ""} onChange={set("phone")} className={inputCls} /></Field>
        </div>
        <Field label="Address"><textarea value={f.address} onChange={set("address")} rows={2} className={cx(inputCls, "h-auto py-2.5")} /></Field>
        <Field label="Payment instructions" hint="Bank account, M-Pesa paybill, PayPal. Printed on every invoice."><textarea value={f.payment_info} onChange={set("payment_info")} rows={3} className={cx(inputCls, "h-auto py-2.5")} /></Field>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Payment terms (days)"><input type="number" min="0" value={f.default_terms_days} onChange={set("default_terms_days")} className={inputCls} /></Field>
          <Field label="Default tax %"><input type="number" min="0" max="100" step="0.01" value={f.default_tax_rate} onChange={set("default_tax_rate")} className={inputCls} /></Field>
          <Field label="Default currency"><select value={f.default_currency} onChange={set("default_currency")} className={inputCls}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <Field label="Footer line"><input value={f.footer || ""} onChange={set("footer")} placeholder="Thank you for your business." className={inputCls} /></Field>
        <ErrorLine error={err} />
        <div className="flex justify-end gap-2"><Btn variant="ghost" type="button" onClick={onClose}>Cancel</Btn><Btn type="submit" busy={busy}>Save</Btn></div>
      </form>
    </Modal>
  );
}
