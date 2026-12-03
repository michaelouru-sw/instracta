import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Trash2, X, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useOne, useRows, useRefresh, save, adminApi, day, money2 } from "../../data";
import { PageTitle, Panel, Badge, Btn, Field, inputCls, ErrorLine } from "../../ui";
import { Select, useLists, useTags, useOpts, useAction } from "./shared";

const when = (d) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function ContactDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const refresh = useRefresh();
  const { data: c } = useOne("mk_contacts", id);
  const tagsQ = useRows("mk_contact_tags", { select: "tag_id, tag:mk_tags(name)", filters: [["contact_id", "eq", id]], order: null, size: 100 });
  const listsQ = useRows("mk_list_members", { select: "list_id, list:mk_lists(name)", filters: [["contact_id", "eq", id]], order: null, size: 100 });
  const events = useRows("mk_events", { filters: [["contact_id", "eq", id]], order: ["created_at", false], size: 30 });
  const msgs = useRows("mk_messages", { select: "*, campaign:mk_campaigns(name)", filters: [["contact_id", "eq", id]], order: ["created_at", false], size: 15 });
  const orders = useRows("mk_orders", { select: "*, offer:mk_offers(name)", filters: [["contact_id", "eq", id]], order: ["created_at", false], size: 10 });
  const allTags = useTags(), allLists = useLists();
  const tagOpts = useOpts(useTags), listOpts = useOpts(useLists);
  const [edit, setEdit] = useState(null);
  const a = useAction();
  if (!c) return <PageTitle title="Contact" sub="Loading…" />;
  const f = edit || c;
  const set = (k) => (e) => setEdit({ ...f, [k]: e.target.value });
  const mine = new Set((tagsQ.data?.rows || []).map((t) => t.tag_id)), myLists = new Set((listsQ.data?.rows || []).map((t) => t.list_id));

  const addTag = (tag_id) => tag_id && supabase.from("mk_contact_tags").insert({ contact_id: id, tag_id }).then(refresh);
  const addList = (list_id) => list_id && supabase.from("mk_list_members").insert({ contact_id: id, list_id }).then(refresh);
  return (
    <>
      <Link to="/portal/marketing/contacts" className="inline-flex items-center gap-1.5 text-sm text-[#6e6e73] mb-4"><ArrowLeft className="w-4 h-4" />Contacts</Link>
      <PageTitle title={[c.first_name, c.last_name].filter(Boolean).join(" ") || c.email} sub={`${c.email} · added ${day(c.created_at)} from ${c.source}${c.fields?.attribution ? ` · first seen via ${[c.fields.attribution.source, c.fields.attribution.medium, c.fields.attribution.campaign].filter(Boolean).join(' / ') || c.fields.attribution.referrer || 'direct'}${c.fields.attribution.landing ? ` on ${c.fields.attribution.landing}` : ''}` : ''}`} action={<Badge tone={{ subscribed: "active", pending: "past_due" }[c.status] || "cancelled"}>{c.status}</Badge>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Panel title="Details">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="First name"><input value={f.first_name || ""} onChange={set("first_name")} className={inputCls} /></Field>
              <Field label="Last name"><input value={f.last_name || ""} onChange={set("last_name")} className={inputCls} /></Field>
              <Field label="Phone"><input value={f.phone || ""} onChange={set("phone")} className={inputCls} /></Field>
              <Field label="Company"><input value={f.company || ""} onChange={set("company")} className={inputCls} /></Field>
              <Field label="Country"><input value={f.country || ""} onChange={set("country")} className={inputCls} /></Field>
              <Field label="Status"><Select value={f.status} onChange={(v) => setEdit({ ...f, status: v })} options={["subscribed", "pending", "unsubscribed", "bounced", "complained", "cleaned"]} /></Field>
            </div>
            <ErrorLine error={a.err} />
            <div className="mt-5 flex gap-3">
              <Btn busy={a.busy} disabled={!edit} onClick={() => a.run(async () => { const { id: _i, ...v } = edit; await save("mk_contacts", { first_name: v.first_name, last_name: v.last_name, phone: v.phone, company: v.company, country: v.country, status: v.status }, id); setEdit(null); refresh(); })}>Save changes</Btn>
              <Btn variant="danger" onClick={() => confirm("Erase this contact and all their activity? This cannot be undone.") && a.run(async () => { await adminApi("mk-admin", { action: "delete_contact", id }); refresh(); nav("/portal/marketing/contacts"); })}><Trash2 className="w-4 h-4" />Erase (GDPR)</Btn>
            </div>
            {c.consent_at && <p className="mt-4 text-xs text-[#86868b]">Consent recorded {when(c.consent_at)}{c.consent_ip ? ` from ${c.consent_ip}` : ""}: {c.consent_text || "—"}</p>}
          </Panel>
          <Panel title="Activity" pad={false}>
            <ul className="divide-y divide-black/[.05]">
              {(events.data?.rows || []).map((e) => <li key={e.id} className="px-6 py-3 flex justify-between gap-4 text-[14px]"><span className="capitalize">{e.type.replace(/_/g, " ")}{e.meta?.url ? <span className="text-[#86868b]"> · {String(e.meta.url).slice(0, 50)}</span> : null}</span><span className="text-[#86868b] shrink-0">{when(e.created_at)}</span></li>)}
              {!(events.data?.rows || []).length && <li className="px-6 py-8 text-center text-[#86868b] text-sm">No activity yet.</li>}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Engagement"><p className="text-4xl font-semibold tracking-tight">{c.score}</p><p className="text-sm text-[#6e6e73] mt-1">Score: +1 per open, +3 per click</p></Panel>
          <Panel title="Tags">
            <div className="flex flex-wrap gap-2">{(tagsQ.data?.rows || []).map((t) => <span key={t.tag_id} className="inline-flex items-center gap-1.5 rounded-full bg-[#e4f4f8] text-[#17657a] px-3 py-1 text-xs font-medium">{t.tag?.name}<button onClick={() => supabase.from("mk_contact_tags").delete().eq("contact_id", id).eq("tag_id", t.tag_id).then(refresh)}><X className="w-3 h-3" /></button></span>)}</div>
            <Select className="mt-3 !h-10" value="" onChange={addTag} options={tagOpts.filter(([k]) => !mine.has(k))} placeholder="Add tag…" />
          </Panel>
          <Panel title="Lists">
            <div className="flex flex-wrap gap-2">{(listsQ.data?.rows || []).map((t) => <span key={t.list_id} className="inline-flex items-center gap-1.5 rounded-full bg-[#faf0e4] text-[#7a4d1f] px-3 py-1 text-xs font-medium">{t.list?.name}<button onClick={() => supabase.from("mk_list_members").delete().eq("contact_id", id).eq("list_id", t.list_id).then(refresh)}><X className="w-3 h-3" /></button></span>)}</div>
            <Select className="mt-3 !h-10" value="" onChange={addList} options={listOpts.filter(([k]) => !myLists.has(k))} placeholder="Add to list…" />
          </Panel>
          <Panel title="Recent emails" pad={false}>
            <ul className="divide-y divide-black/[.05]">{(msgs.data?.rows || []).map((m) => <li key={m.id} className="px-6 py-3 text-[13px]"><p className="font-medium truncate">{m.campaign?.name || "Automation"}</p><p className="text-[#86868b]">{m.status}{m.opened_at ? " · opened" : ""}{m.clicks ? ` · ${m.clicks} clicks` : ""}</p></li>)}
              {!(msgs.data?.rows || []).length && <li className="px-6 py-6 text-center text-[#86868b] text-sm">None yet.</li>}</ul>
          </Panel>
          <Panel title="Orders" pad={false}>
            <ul className="divide-y divide-black/[.05]">{(orders.data?.rows || []).map((o) => <li key={o.id} className="px-6 py-3 text-[13px] flex justify-between"><span>{o.number} · {o.offer?.name}</span><span className="tabular-nums">{money2(o.total_cents)}</span></li>)}
              {!(orders.data?.rows || []).length && <li className="px-6 py-6 text-center text-[#86868b] text-sm">None yet.</li>}</ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
