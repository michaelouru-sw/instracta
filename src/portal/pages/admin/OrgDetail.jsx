import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useOne, useRows, useRefresh, save, remove, adminApi, day, money2, month, num } from "../../data";
import { Panel, DataTable, useList, Badge, Btn, Field, inputCls, Modal, ErrorLine, cx } from "../../ui";
import { KeyCell } from "../subscriber/Keys";
import { InviteModal, IssueKeyModal, NewInvoiceModal } from "./modals";

const TABS = {
  funder: [["details", "Details"], ["people", "People"], ["reports", "Reports"], ["impact", "Impact data"]],
  subscriber: [["details", "Details"], ["people", "People"], ["plan", "Plan"], ["keys", "Keys"], ["invoices", "Invoices"]],
};
const confirmAct = (msg) => window.confirm(msg);

export default function OrgDetail({ type }) {
  const { id } = useParams();
  const nav = useNavigate();
  const refresh = useRefresh();
  const org = useOne("organisations", id);
  const [tab, setTab] = useState("details");
  const o = org.data;
  if (org.isLoading) return null;
  if (!o) return <p className="text-[#6e6e73]">Not found.</p>;

  const setStatus = async (status) => { await save("organisations", { status }, o.id); refresh(); };
  const del = async () => {
    if (!confirmAct(`Delete ${o.name} and all of its data? This cannot be undone. People attached to it keep their logins.`)) return;
    await remove("organisations", o.id); await refresh(); nav(`/portal/${type}s`);
  };

  return (
    <>
      <Link to={`/portal/${type}s`} className="inline-flex items-center gap-2 text-sm text-[#6e6e73] hover:text-black mb-5"><ArrowLeft className="w-4 h-4" />{type === "funder" ? "Funders" : "Subscribers"}</Link>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3"><h1 className="text-[32px] leading-tight font-semibold tracking-tight">{o.name}</h1><Badge>{o.status}</Badge></div>
        <div className="flex gap-2">
          {o.status === "active" ? <Btn variant="ghost" onClick={() => setStatus("archived")}>Archive</Btn> : <Btn variant="ghost" onClick={() => setStatus("active")}>Restore</Btn>}
          <Btn variant="danger" onClick={del}>Delete</Btn>
        </div>
      </div>
      <div className="flex gap-1 p-1 rounded-full bg-black/[.05] w-fit max-w-full overflow-x-auto mb-5">
        {TABS[type].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cx("h-9 px-5 rounded-full text-sm font-medium whitespace-nowrap", tab === k ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{l}</button>)}
      </div>
      {tab === "details" && <Details o={o} />}
      {tab === "people" && <People o={o} type={type} />}
      {tab === "reports" && <Reports o={o} />}
      {tab === "impact" && <Impact o={o} />}
      {tab === "plan" && <Plan o={o} />}
      {tab === "keys" && <Keys o={o} />}
      {tab === "invoices" && <Invoices o={o} />}
    </>
  );
}

function Details({ o }) {
  const refresh = useRefresh();
  const [f, setF] = useState({ name: o.name, contact_email: o.contact_email || "", country: o.country || "", website: o.website || "", notes: o.notes || "" });
  const [msg, setMsg] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); try { await save("organisations", f, o.id); refresh(); setMsg("Saved."); } catch (x) { setMsg(x.message); } };
  return (
    <Panel><form onSubmit={submit} className="grid sm:grid-cols-2 gap-4 max-w-3xl">
      <Field label="Name"><input required value={f.name} onChange={set("name")} className={inputCls} /></Field>
      <Field label="Contact email"><input type="email" value={f.contact_email} onChange={set("contact_email")} className={inputCls} /></Field>
      <Field label="Country"><input value={f.country} onChange={set("country")} className={inputCls} /></Field>
      <Field label="Website"><input value={f.website} onChange={set("website")} className={inputCls} /></Field>
      <div className="sm:col-span-2"><Field label="Internal notes (never shown to them)"><textarea rows={3} value={f.notes} onChange={set("notes")} className={cx(inputCls, "h-auto py-2.5")} /></Field></div>
      <div className="sm:col-span-2 flex items-center gap-3"><Btn type="submit">Save</Btn><span className="text-sm text-[#6e6e73]">{msg}</span></div>
    </form></Panel>
  );
}

function People({ o, type }) {
  const refresh = useRefresh();
  const [add, setAdd] = useState(false);
  const [err, setErr] = useState(null);
  const l = useList(15);
  const query = useRows("member_directory", { filters: [["org_id", "eq", o.id]], order: ["created_at", true], page: l.page, size: l.size });
  const act = (body, ask) => async () => { if (ask && !confirmAct(ask)) return; try { await adminApi("admin-users", body); refresh(); } catch (e) { setErr(e); } };
  return (
    <Panel pad={false}>
      <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} empty="Nobody is attached yet."
        toolbar={<Btn onClick={() => setAdd(true)}><Plus className="w-4 h-4" />Add person</Btn>}
        columns={[
          { key: "full_name", label: "Name", render: (r) => <div><p className="font-medium">{r.full_name || "—"}</p><p className="text-[13px] text-[#86868b]">{r.email}</p></div> },
          { key: "role", label: "Role", render: (r) => <Badge tone={r.role}>{r.role}</Badge> },
          { key: "status", label: "Status", render: (r) => <Badge>{r.status}</Badge> },
          { key: "created_at", label: "Joined", render: (r) => day(r.created_at) },
          { key: "act", label: "", right: true, render: (r) => (
            <span className="inline-flex gap-2">
              <Btn variant="ghost" className="h-8 px-3" onClick={act({ action: "status", user_id: r.user_id, status: r.status === "active" ? "suspended" : "active" })}>{r.status === "active" ? "Suspend" : "Reactivate"}</Btn>
              <Btn variant="danger" className="h-8 px-3" onClick={act({ action: "remove", user_id: r.user_id }, `Remove ${r.email}? Their login is deleted.`)}>Remove</Btn>
            </span>) },
        ]} />
      <div className="px-6 pb-4"><ErrorLine error={err} /></div>
      {add && <InviteModal role={type} orgId={o.id} orgName={o.name} onClose={() => setAdd(false)} onDone={refresh} />}
    </Panel>
  );
}

function Reports({ o }) {
  const refresh = useRefresh();
  const l = useList(10);
  const [open, setOpen] = useState(false);
  const query = useRows("funder_reports", { filters: [["org_id", "eq", o.id]], order: ["created_at", false], page: l.page, size: l.size });
  const toggle = async (r) => { await save("funder_reports", { published: !r.published, published_at: !r.published ? new Date().toISOString() : null }, r.id); refresh(); };
  const del = async (r) => { if (confirmAct(`Delete "${r.title}"?`)) { await remove("funder_reports", r.id); refresh(); } };
  return (
    <Panel pad={false}>
      <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} empty="No reports yet." toolbar={<Btn onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New report</Btn>}
        columns={[
          { key: "title", label: "Report", render: (r) => <span className="font-medium">{r.title}</span> },
          { key: "kind", label: "Type", render: (r) => <Badge tone="draft">{r.kind}</Badge> },
          { key: "period_label", label: "Period" },
          { key: "published", label: "Visible to funder", render: (r) => <Badge tone={r.published ? "published" : "draft"}>{r.published ? "published" : "draft"}</Badge> },
          { key: "act", label: "", right: true, render: (r) => <span className="inline-flex gap-2"><Btn variant="ghost" className="h-8 px-3" onClick={() => toggle(r)}>{r.published ? "Unpublish" : "Publish"}</Btn><Btn variant="danger" className="h-8 px-3" onClick={() => del(r)}>Delete</Btn></span> },
        ]} />
      {open && <ReportModal org={o} onClose={() => setOpen(false)} onDone={refresh} />}
    </Panel>
  );
}
function ReportModal({ org, onClose, onDone }) {
  const [f, setF] = useState({ title: "", kind: "quarterly", period_label: "", summary: "", file_url: "", published: true });
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); try { await save("funder_reports", { ...f, org_id: org.id, published_at: f.published ? new Date().toISOString() : null }); onDone(); onClose(); } catch (x) { setErr(x); } };
  return (
    <Modal title="New report" onClose={onClose}><form onSubmit={submit} className="space-y-4">
      <Field label="Title"><input required value={f.title} onChange={set("title")} className={inputCls} /></Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Type"><select value={f.kind} onChange={set("kind")} className={inputCls}>{["quarterly", "annual", "impact", "financial", "other"].map((k) => <option key={k}>{k}</option>)}</select></Field>
        <Field label="Period"><input placeholder="Q1 2027" value={f.period_label} onChange={set("period_label")} className={inputCls} /></Field>
      </div>
      <Field label="Link to the file" hint="A Google Drive or other shareable link"><input type="url" value={f.file_url} onChange={set("file_url")} className={inputCls} /></Field>
      <Field label="Short summary"><textarea rows={3} value={f.summary} onChange={set("summary")} className={cx(inputCls, "h-auto py-2.5")} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} />Publish now (visible to the funder)</label>
      <ErrorLine error={err} /><Btn type="submit">Save report</Btn>
    </form></Modal>
  );
}

function Impact({ o }) {
  const refresh = useRefresh();
  const l = useList(12);
  const defs = useRows("metric_defs", { order: ["sort", true], size: 50 });
  const query = useRows("impact_metrics", { select: "id, period, value, note, def:metric_defs(label, unit)", filters: [["org_id", "eq", o.id]], order: ["period", false], page: l.page, size: l.size });
  const [f, setF] = useState({ period: new Date().toISOString().slice(0, 7), metric: "learners_reached", value: "", note: "" });
  const [err, setErr] = useState(null);
  const submit = async (e) => {
    e.preventDefault(); setErr(null);
    const { error } = await supabase.from("impact_metrics").upsert({ org_id: o.id, period: `${f.period}-01`, metric: f.metric, value: Number(f.value), note: f.note || null }, { onConflict: "org_id,period,metric" });
    if (error) return setErr(error);
    setF({ ...f, value: "", note: "" }); refresh();
  };
  return (
    <div className="space-y-5">
      <Panel title="Add or update a figure">
        <form onSubmit={submit} className="grid sm:grid-cols-[1fr_1.4fr_1fr_1.4fr_auto] gap-3 items-end">
          <Field label="Month"><input type="month" required value={f.period} onChange={(e) => setF({ ...f, period: e.target.value })} className={inputCls} /></Field>
          <Field label="Measure"><select value={f.metric} onChange={(e) => setF({ ...f, metric: e.target.value })} className={inputCls}>{(defs.data?.rows || []).map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}</select></Field>
          <Field label="Value"><input type="number" step="any" required value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} className={inputCls} /></Field>
          <Field label="Note"><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={inputCls} /></Field>
          <Btn type="submit">Save</Btn>
        </form>
        <div className="mt-3"><ErrorLine error={err} /></div>
      </Panel>
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} empty="No figures yet."
          columns={[
            { key: "period", label: "Month", render: (r) => month(r.period) },
            { key: "def", label: "Measure", render: (r) => r.def?.label },
            { key: "value", label: "Value", render: (r) => <span className="tabular-nums">{num(r.value)}{r.def?.unit || ""}</span> },
            { key: "note", label: "Note" },
            { key: "act", label: "", right: true, render: (r) => <Btn variant="danger" className="h-8 px-3" onClick={async () => { await remove("impact_metrics", r.id); refresh(); }}>Delete</Btn> },
          ]} />
      </Panel>
    </div>
  );
}

function Plan({ o }) {
  const refresh = useRefresh();
  const plans = useRows("plans", { order: ["price_cents", true], size: 20 });
  const sub = useRows("subscriptions", { filters: [["org_id", "eq", o.id]], order: ["created_at", false], size: 1 });
  const cur = sub.data?.rows?.[0];
  if (sub.isLoading) return null;
  return <PlanForm key={cur?.id || "new"} o={o} cur={cur} plans={plans.data?.rows || []} onDone={refresh} />;
}
function PlanForm({ o, cur, plans, onDone }) {
  const [f, setF] = useState({ plan_id: cur?.plan_id || "pro", seats: cur?.seats || "", status: cur?.status || "active", renews_at: cur?.renews_at?.slice(0, 10) || "" });
  const [msg, setMsg] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    const seats = Number(f.seats) || plans.find((p) => p.id === f.plan_id)?.seats || 1;
    try { await save("subscriptions", { org_id: o.id, plan_id: f.plan_id, seats, status: f.status, renews_at: f.renews_at || null }, cur?.id); onDone(); setMsg("Saved."); } catch (x) { setMsg(x.message); }
  };
  return (
    <Panel title={cur ? "Current subscription" : "Start a subscription"}><form onSubmit={submit} className="grid sm:grid-cols-2 gap-4 max-w-2xl">
      <Field label="Plan"><select value={f.plan_id} onChange={(e) => setF({ ...f, plan_id: e.target.value })} className={inputCls}>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      <Field label="Devices" hint="Blank = plan default"><input type="number" min="1" value={f.seats} onChange={(e) => setF({ ...f, seats: e.target.value })} className={inputCls} /></Field>
      <Field label="Status"><select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className={inputCls}>{["active", "trialing", "past_due", "cancelled", "expired"].map((s) => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Renews on"><input type="date" value={f.renews_at} onChange={(e) => setF({ ...f, renews_at: e.target.value })} className={inputCls} /></Field>
      <div className="sm:col-span-2 flex items-center gap-3"><Btn type="submit">Save</Btn><span className="text-sm text-[#6e6e73]">{msg}</span></div>
    </form></Panel>
  );
}

export function KeyActions({ r, onDone, setErr }) {
  const act = async (action) => { try { await adminApi("admin-keys", { action, id: r.id }); onDone(); } catch (e) { setErr?.(e); } };
  return r.status === "active" ? <Btn variant="danger" className="h-8 px-3" onClick={() => confirmAct("Revoke this key? The licence stops working at its next check.") && act("revoke")}>Revoke</Btn> : <Btn variant="ghost" className="h-8 px-3" onClick={() => act("restore")}>Restore</Btn>;
}
function Keys({ o }) {
  const refresh = useRefresh();
  const l = useList(10);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState(null);
  const query = useRows("activation_keys", { filters: [["org_id", "eq", o.id]], order: ["created_at", false], page: l.page, size: l.size });
  return (
    <Panel pad={false}>
      <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} empty="No keys issued." toolbar={<Btn onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Generate key</Btn>}
        columns={[
          { key: "key", label: "Key", render: (r) => <KeyCell k={r.key} /> },
          { key: "plan_id", label: "Plan", render: (r) => <span className="capitalize">{r.plan_id}</span> },
          { key: "seats", label: "Devices" },
          { key: "status", label: "Status", render: (r) => <Badge>{r.status}</Badge> },
          { key: "expires_at", label: "Valid until", render: (r) => day(r.expires_at) },
          { key: "act", label: "", right: true, render: (r) => <KeyActions r={r} onDone={refresh} setErr={setErr} /> },
        ]} />
      <div className="px-6 pb-4"><ErrorLine error={err} /></div>
      {open && <IssueKeyModal org={o} onClose={() => setOpen(false)} onDone={refresh} />}
    </Panel>
  );
}
function Invoices({ o }) {
  const refresh = useRefresh();
  const nav = useNavigate();
  const l = useList(10);
  const [open, setOpen] = useState(false);
  const query = useRows("invoices", { filters: [["org_id", "eq", o.id]], order: ["issued_at", false], page: l.page, size: l.size });
  return (
    <Panel pad={false}>
      <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} empty="No invoices." onRow={(r) => nav(`/portal/invoices/${r.id}`)} toolbar={<Btn onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New invoice</Btn>}
        columns={[
          { key: "number", label: "Invoice", render: (r) => <span className="font-medium">{r.number}</span> },
          { key: "issued_at", label: "Issued", render: (r) => day(r.issued_at) },
          { key: "status", label: "Status", render: (r) => <Badge>{r.status}</Badge> },
          { key: "total_cents", label: "Amount", right: true, render: (r) => <span className="tabular-nums">{money2(r.total_cents, r.currency)}</span> },
        ]} />
      {open && <NewInvoiceModal org={o} onClose={() => setOpen(false)} onDone={refresh} />}
    </Panel>
  );
}
