import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { supabase } from "@/lib/supabase";
import { useRows, adminApi, money2 } from "../../data";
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

const blank = { description: "", qty: 1, price: "" };
export function NewInvoiceModal({ org: fixedOrg, onClose, onDone }) {
  const { user } = useAuth();
  const plans = useRows("plans", { order: ["price_cents", true], size: 20 });
  const [org, setOrg] = useState(fixedOrg || null);
  const [lines, setLines] = useState([{ ...blank }]);
  const [due, setDue] = useState(() => new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10));
  const [notes, setNotes] = useState("Payment by bank transfer or M-Pesa. Please quote the invoice number.");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const total = lines.reduce((s, l) => s + Math.round(Number(l.qty || 0) * Number(l.price || 0) * 100), 0);
  const upd = (i, k, v) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const submit = (status) => (e) => {
    e.preventDefault();
    const valid = lines.filter((l) => l.description && Number(l.price) >= 0 && l.price !== "");
    if (!org) return setErr(new Error("Choose an organisation."));
    if (!valid.length) return setErr(new Error("Add at least one line."));
    run(async () => {
      const { data: inv, error } = await supabase.from("invoices").insert({ org_id: org.id, status, due_at: due, notes, created_by: user.id }).select("id").single();
      if (error) throw error;
      const { error: e2 } = await supabase.from("invoice_items").insert(valid.map((l) => ({ invoice_id: inv.id, description: l.description, qty: Number(l.qty) || 1, unit_cents: Math.round(Number(l.price) * 100) })));
      if (e2) throw e2;
    }, setBusy, setErr, () => { onDone?.(); onClose(); });
  };

  return (
    <Modal wide title="New invoice" onClose={onClose}>
      <form className="space-y-5">
        <div className="grid sm:grid-cols-[1.4fr_1fr] gap-4">
          <Field label="Bill to"><OrgPicker value={org} onChange={setOrg} /></Field>
          <Field label="Due date"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} /></Field>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2"><span className="text-[13px] font-medium text-[#424245]">Lines</span>
            <span className="flex gap-1.5">{(plans.data?.rows || []).map((p) => <button type="button" key={p.id} onClick={() => setLines([...lines.filter((l) => l.description || l.price), { description: `Instracta Author ${p.name}, 1 year`, qty: 1, price: p.price_cents / 100 }])} className="text-xs px-3 h-7 rounded-full bg-black/[.05] hover:bg-black/[.09]">+ {p.name}</button>)}</span></div>
          <div className="space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-[1fr_52px_84px_32px] sm:grid-cols-[1fr_64px_96px_32px] gap-2">
                <input placeholder="Description" value={l.description} onChange={(e) => upd(i, "description", e.target.value)} className={inputCls} />
                <input type="number" min="0.01" step="any" value={l.qty} onChange={(e) => upd(i, "qty", e.target.value)} className={cx(inputCls, "px-2.5")} />
                <input type="number" min="0" step="0.01" placeholder="Price" value={l.price} onChange={(e) => upd(i, "price", e.target.value)} className={inputCls} />
                <button type="button" onClick={() => setLines(lines.length > 1 ? lines.filter((_, j) => j !== i) : [{ ...blank }])} className="rounded-xl hover:bg-black/[.05] flex items-center justify-center"><Trash2 className="w-4 h-4 text-[#86868b]" /></button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setLines([...lines, { ...blank }])} className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#1A2B4A] font-medium"><Plus className="w-4 h-4" />Add line</button>
        </div>
        <Field label="Notes"><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={cx(inputCls, "h-auto py-2.5")} /></Field>
        <div className="flex items-center justify-between pt-1">
          <p className="text-lg font-semibold">Total <span className="tabular-nums">{money2(total)}</span></p>
          <div className="flex gap-2"><Btn variant="ghost" busy={busy} onClick={submit("draft")}>Save draft</Btn><Btn busy={busy} onClick={submit("sent")}>Save and mark sent</Btn></div>
        </div>
        <ErrorLine error={err} />
      </form>
    </Modal>
  );
}
