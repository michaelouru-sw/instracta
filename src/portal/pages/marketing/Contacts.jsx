import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Upload, Download } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRows, useRefresh, listRows, save, adminApi, num, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, Btn, Modal, Field, inputCls, ErrorLine, cx } from "../../ui";
import { Select, useLists, useTags, useOpts, parseCsv, downloadCsv, useAction } from "./shared";

const STATUS = ["all", "subscribed", "pending", "unsubscribed", "bounced", "complained"];
const TONE = { subscribed: "active", pending: "past_due", unsubscribed: "cancelled", bounced: "void", complained: "void", cleaned: "void" };

export default function Contacts() {
  const nav = useNavigate();
  const refresh = useRefresh();
  const l = useList(25);
  const [st, setSt] = useState("all");
  const [tag, setTag] = useState("");
  const [list, setList] = useState("");
  const [modal, setModal] = useState(null);
  const tags = useOpts(useTags), lists = useOpts(useLists);

  const filters = [];
  if (st !== "all") filters.push(["status", "eq", st]);
  const sel = `*${tag ? ", mk_contact_tags!inner(tag_id)" : ""}${list ? ", mk_list_members!inner(list_id)" : ""}`;
  if (tag) filters.push(["mk_contact_tags.tag_id", "eq", tag]);
  if (list) filters.push(["mk_list_members.list_id", "eq", list]);
  const opts = { select: sel, filters, search: l.q, searchCols: ["email", "first_name", "last_name", "company"], order: ["created_at", false], page: l.page, size: l.size };
  const query = useRows("mk_contacts", opts);
  const exp = useAction();

  const exportAll = () => exp.run(async () => {
    const out = []; let p = 0;
    for (;;) {
      const { rows, total } = await listRows("mk_contacts", { ...opts, page: p, size: 1000 });
      out.push(...rows.map(({ email, first_name, last_name, phone, company, country, status, source, score, created_at }) => ({ email, first_name, last_name, phone, company, country, status, source, score, created_at })));
      p++; if (out.length >= total || p > 100) break;
    }
    downloadCsv("contacts.csv", out);
  });

  return (
    <>
      <PageTitle title="Contacts" sub="Everyone you can email, with proof of consent. People who unsubscribe are never emailed again."
        action={<div className="flex gap-2 flex-wrap"><Btn variant="ghost" onClick={exportAll} busy={exp.busy}><Download className="w-4 h-4" />Export</Btn><Btn variant="ghost" onClick={() => setModal("import")}><Upload className="w-4 h-4" />Import</Btn><Btn onClick={() => setModal("new")}><Plus className="w-4 h-4" />Add contact</Btn></div>} />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No contacts match." onRow={(r) => nav(`/portal/marketing/contacts/${r.id}`)}
          toolbar={<div className="flex flex-wrap gap-2 items-center">
            <Select value={tag} onChange={(v) => { setTag(v); l.setPage(0); }} options={tags} placeholder="Any tag" className="!w-40 !h-9" />
            <Select value={list} onChange={(v) => { setList(v); l.setPage(0); }} options={lists} placeholder="Any list" className="!w-40 !h-9" />
            <div className="flex gap-1 p-1 rounded-full bg-black/[.05] max-w-full overflow-x-auto">{STATUS.map((s) => <button key={s} onClick={() => { setSt(s); l.setPage(0); }} className={cx("h-8 px-3 rounded-full text-[12px] font-medium capitalize", st === s ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{s}</button>)}</div></div>}
          columns={[
            { key: "email", label: "Email", render: (r) => <span className="font-medium">{r.email}</span> },
            { key: "name", label: "Name", render: (r) => [r.first_name, r.last_name].filter(Boolean).join(" ") || "—" },
            { key: "source", label: "Source", cls: "text-[#6e6e73]" },
            { key: "status", label: "Status", render: (r) => <Badge tone={TONE[r.status]}>{r.status}</Badge> },
            { key: "score", label: "Score", right: true, render: (r) => <span className="tabular-nums">{r.score}</span> },
            { key: "created_at", label: "Added", render: (r) => day(r.created_at) },
          ]} />
      </Panel>
      {modal === "new" && <NewContact onClose={() => setModal(null)} onDone={refresh} lists={lists} tags={tags} />}
      {modal === "import" && <ImportModal onClose={() => setModal(null)} onDone={refresh} lists={lists} tags={tags} />}
    </>
  );
}

function NewContact({ onClose, onDone, lists, tags }) {
  const [f, setF] = useState({ email: "", first_name: "", last_name: "", company: "", country: "", list: "", tag: "", consent: false });
  const a = useAction();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => { e.preventDefault(); a.run(async () => {
    if (!f.consent) throw new Error("Confirm you have this person's permission to email them");
    const row = await save("mk_contacts", { email: f.email.trim().toLowerCase(), first_name: f.first_name || null, last_name: f.last_name || null, company: f.company || null, country: f.country || null, source: "manual", status: "subscribed", consent_text: "Added by admin with confirmed permission" });
    if (f.list) await supabase.from("mk_list_members").insert({ list_id: f.list, contact_id: row.id });
    if (f.tag) await supabase.from("mk_contact_tags").insert({ tag_id: f.tag, contact_id: row.id });
    onDone(); onClose();
  }); };
  return (
    <Modal title="Add contact" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email"><input required type="email" value={f.email} onChange={set("email")} className={inputCls} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Field label="First name"><input value={f.first_name} onChange={set("first_name")} className={inputCls} /></Field><Field label="Last name"><input value={f.last_name} onChange={set("last_name")} className={inputCls} /></Field></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Field label="Company"><input value={f.company} onChange={set("company")} className={inputCls} /></Field><Field label="Country"><input value={f.country} onChange={set("country")} className={inputCls} /></Field></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Field label="Add to list"><Select value={f.list} onChange={(v) => setF({ ...f, list: v })} options={lists} placeholder="None" /></Field><Field label="Tag"><Select value={f.tag} onChange={(v) => setF({ ...f, tag: v })} options={tags} placeholder="None" /></Field></div>
        <label className="flex items-start gap-3 text-sm text-[#424245]"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-1" />This person has agreed to receive emails from Instracta.</label>
        <ErrorLine error={a.err} /><Btn type="submit" busy={a.busy}>Add contact</Btn>
      </form>
    </Modal>
  );
}

function ImportModal({ onClose, onDone, lists, tags }) {
  const [rows, setRows] = useState([]);
  const [f, setF] = useState({ list: "", tag: "", consent: false, note: "" });
  const [res, setRes] = useState(null);
  const a = useAction();
  const onFile = async (e) => { const file = e.target.files?.[0]; if (file) setRows(parseCsv(await file.text())); };
  const valid = rows.filter((r) => /@/.test(r.email || "")).length;
  const submit = () => a.run(async () => setRes(await adminApi("mk-admin", { action: "import_contacts", rows, list_id: f.list || null, tag_id: f.tag || null, consent_confirmed: f.consent, consent_note: f.note || "CSV import", source: "import" })).then(onDone));
  return (
    <Modal title="Import contacts" onClose={onClose} wide>
      {res ? (
        <div className="space-y-3 text-[15px]"><p><b>{num(res.added)}</b> new contacts added, <b>{num(res.existing)}</b> already existed (unchanged), {num(res.invalid)} invalid, {num(res.duplicates)} duplicates in the file.</p><p className="text-[#6e6e73]">People who previously unsubscribed stay unsubscribed.</p><Btn onClick={onClose}>Done</Btn></div>
      ) : (
        <div className="space-y-4">
          <Field label="CSV file" hint="First row = headers. Needs an email column; first_name, last_name, phone, company, country are optional."><input type="file" accept=".csv,text/csv" onChange={onFile} className="text-sm" /></Field>
          {rows.length > 0 && <p className="text-sm text-[#424245]">{num(rows.length)} rows read, {num(valid)} with a valid-looking email. Preview: {rows.slice(0, 3).map((r) => r.email).join(", ")}…</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Field label="Add to list"><Select value={f.list} onChange={(v) => setF({ ...f, list: v })} options={lists} placeholder="None" /></Field><Field label="Tag"><Select value={f.tag} onChange={(v) => setF({ ...f, tag: v })} options={tags} placeholder="None" /></Field></div>
          <Field label="Where did this list come from?" hint="Kept as your consent record, e.g. 'Webinar sign-ups, March 2026'."><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={inputCls} /></Field>
          <label className="flex items-start gap-3 text-sm text-[#424245]"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-1" />Everyone in this file has agreed to receive emails from Instracta. I will not import purchased or scraped lists.</label>
          <ErrorLine error={a.err} /><Btn onClick={submit} busy={a.busy} disabled={!valid || !f.consent}>Import {valid ? num(valid) : ""} contacts</Btn>
        </div>
      )}
    </Modal>
  );
}
