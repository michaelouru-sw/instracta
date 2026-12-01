import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Send, Pause, Play, XCircle, Save, CheckCircle2, Circle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useOne, useRows, useRefresh, save, adminApi, num, day } from "../../data";
import { PageTitle, Panel, Stat, Badge, Btn, Field, inputCls, ErrorLine, DataTable, useList } from "../../ui";
import { Tabs, Select, Toggle, useLists, useTags, useSegments, useOpts, useAction, pct } from "./shared";
import EmailEditor from "./EmailEditor";

const TONE = { draft: "draft", scheduled: "trialing", sending: "trialing", sent: "active", paused: "past_due", cancelled: "cancelled" };

function AudiencePicker({ value, onChange, allowNone }) {
  const lists = useOpts(useLists), tags = useOpts(useTags), segs = useOpts(useSegments);
  const v = value || { type: allowNone ? "" : "all" };
  const opts = v.type === "list" ? lists : v.type === "tag" ? tags : v.type === "segment" ? segs : [];
  return (
    <div className="flex flex-wrap gap-2">
      <Select value={v.type} onChange={(t) => onChange(t ? { type: t, id: "" } : null)} options={[...(allowNone ? [] : [["all", "All subscribers"]]), ["list", "A list"], ["segment", "A segment"], ["tag", "A tag"]]} placeholder={allowNone ? "Nobody" : undefined} className="!w-52" />
      {opts.length >= 0 && v.type && v.type !== "all" && <Select value={v.id || ""} onChange={(id) => onChange({ ...v, id })} options={opts} placeholder="Choose…" className="!w-60" />}
    </div>
  );
}

export default function Campaign() {
  const { id } = useParams();
  const refresh = useRefresh();
  const { data: saved } = useOne("mk_campaigns", id);
  const [c, setC] = useState(null);
  const [tab, setTab] = useState("details");
  const [count, setCount] = useState(null);
  const [testTo, setTestTo] = useState("");
  const [when, setWhen] = useState("");
  const [note, setNote] = useState("");
  const a = useAction();
  useEffect(() => { if (saved && !c) { setC(saved); if (saved.status !== "draft") setTab("report"); } }, [saved]);
  const aud = JSON.stringify([c?.audience, c?.exclude]);
  useEffect(() => {
    if (!c) return; let live = true;
    const t = setTimeout(async () => { const { data } = await supabase.rpc("mk_audience_count", { p_aud: c.audience, p_exclude: c.exclude?.type ? c.exclude : null }); if (live) setCount(data); }, 300);
    return () => { live = false; clearTimeout(t); };
  }, [aud]);
  const brandQ = useRows("mk_settings", { order: null, size: 1 });
  const settings = brandQ.data?.rows?.[0];
  if (!c) return <PageTitle title="Campaign" sub="Loading…" />;
  const locked = !["draft", "paused"].includes(c.status);
  const set = (k) => (e) => setC({ ...c, [k]: e.target.value });
  const doSave = () => a.run(async () => {
    const { id: _i, created_at, created_by, started_at, finished_at, ...v } = c;
    await save("mk_campaigns", v, id); refresh(); setNote("Saved"); setTimeout(() => setNote(""), 2000);
  });
  const hasContent = c.mode === "blocks" ? (c.blocks || []).length > 0 : (c.html || "").trim().length > 0;
  const audOk = c.audience?.type === "all" || !!c.audience?.id;
  const checks = [[!!c.subject.trim(), "Subject line"], [hasContent, "Email content"], [audOk, "Audience"], [(count || 0) > 0, `Recipients (${count == null ? "…" : num(count)})`]];
  const ready = checks.every(([ok]) => ok);
  const send = (now) => a.run(async () => {
    await save("mk_campaigns", { ...(({ id: _i, created_at, created_by, started_at, finished_at, ...v }) => v)(c) }, id);
    if (!now && !when) throw new Error("Pick a date and time");
    await adminApi("mk-admin", { action: "campaign_send", id, when: now ? "now" : new Date(when).toISOString() });
    refresh(); const { data } = await supabase.from("mk_campaigns").select("*").eq("id", id).single(); setC(data); setTab("report");
  });
  const ctl = (action) => a.run(async () => { await adminApi("mk-admin", { action, id }); refresh(); const { data } = await supabase.from("mk_campaigns").select("*").eq("id", id).single(); setC(data); });

  return (
    <>
      <Link to="/portal/marketing/campaigns" className="inline-flex items-center gap-1.5 text-sm text-[#6e6e73] mb-4"><ArrowLeft className="w-4 h-4" />Campaigns</Link>
      <PageTitle title={c.name} sub={c.subject || "No subject yet"} action={<div className="flex items-center gap-3"><Badge tone={TONE[c.status]}>{c.status}</Badge>{!locked && <Btn onClick={doSave} busy={a.busy}><Save className="w-4 h-4" />{note || "Save"}</Btn>}</div>} />
      <Tabs tabs={[["details", "Details"], ["content", "Content"], ["audience", "Audience"], ["send", "Review and send"], ["report", "Report"]]} value={tab} onChange={setTab} />
      <ErrorLine error={a.err} />

      {tab === "details" && (
        <Panel><div className="grid gap-5 sm:grid-cols-2 max-w-3xl">
          <Field label="Internal name"><input disabled={locked} value={c.name} onChange={set("name")} className={inputCls} /></Field>
          <Field label="Subject line"><input disabled={locked} value={c.subject} onChange={set("subject")} className={inputCls} placeholder="Use {{first_name}} to personalise" /></Field>
          <Field label="From name" hint="Blank = your default sender"><input disabled={locked} value={c.from_name || ""} onChange={set("from_name")} className={inputCls} /></Field>
          <Field label="From email" hint="Must be on your verified domain"><input disabled={locked} value={c.from_email || ""} onChange={set("from_email")} className={inputCls} /></Field>
          <Field label="Reply-to"><input disabled={locked} value={c.reply_to || ""} onChange={set("reply_to")} className={inputCls} /></Field>
          <div className="self-end pb-2"><Toggle checked={c.utm} onChange={(v) => setC({ ...c, utm: v })} label="Add UTM tracking to links" /></div>
          <div className="sm:col-span-2 rounded-2xl bg-[#f5f5f7] p-5 space-y-4">
            <Toggle checked={!!c.ab?.enabled} onChange={(v) => setC({ ...c, ab: { ...c.ab, enabled: v } })} label="A/B test the subject line" />
            {c.ab?.enabled && (<>
              <Field label="Subject B"><input disabled={locked} value={c.subject_b || ""} onChange={set("subject_b")} className={inputCls} /></Field>
              <div className="grid sm:grid-cols-3 gap-4">
                <Field label="Test group (% of audience)"><input type="number" min="5" max="50" value={c.ab.test_pct} onChange={(e) => setC({ ...c, ab: { ...c.ab, test_pct: Number(e.target.value) } })} className={inputCls} /></Field>
                <Field label="Wait (hours)"><input type="number" min="1" value={c.ab.wait_hours} onChange={(e) => setC({ ...c, ab: { ...c.ab, wait_hours: Number(e.target.value) } })} className={inputCls} /></Field>
                <Field label="Winner by"><Select value={c.ab.metric} onChange={(v) => setC({ ...c, ab: { ...c.ab, metric: v } })} options={[["opens", "Open rate"], ["clicks", "Click rate"]]} /></Field>
              </div>
              <p className="text-xs text-[#6e6e73]">The test group is split in half (A and B). After the wait, the better subject goes to everyone else automatically. Needs at least 20 recipients.</p>
            </>)}
          </div>
        </div></Panel>
      )}

      {tab === "content" && (
        <div className="space-y-6">
          <EmailEditor value={c} onChange={(v) => !locked && setC({ ...c, ...v })} brand={settings?.brand} address={settings?.address} />
          <Panel title="Send a test"><div className="flex flex-wrap gap-3 items-end"><Field label="Send to"><input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@example.com" className={`${inputCls} !w-72`} /></Field>
            <Btn variant="ghost" busy={a.busy} disabled={!testTo} onClick={() => a.run(async () => { await adminApi("mk-admin", { action: "send_test", to: testTo, subject: c.subject, content: { mode: c.mode, blocks: c.blocks, html: c.html, preheader: c.preheader }, from_name: c.from_name, from_email: c.from_email, reply_to: c.reply_to }); setNote("Test sent"); setTimeout(() => setNote(""), 2500); })}><Send className="w-4 h-4" />Send test</Btn></div></Panel>
        </div>
      )}

      {tab === "audience" && (
        <Panel><div className="space-y-6 max-w-3xl">
          <Field label="Send to"><AudiencePicker value={c.audience} onChange={(v) => !locked && setC({ ...c, audience: v || { type: "all" } })} /></Field>
          <Field label="Except (optional)"><AudiencePicker allowNone value={c.exclude} onChange={(v) => !locked && setC({ ...c, exclude: v })} /></Field>
          <p className="text-[15px]"><b>{count == null ? "…" : num(count)}</b> subscribers will receive this. Unsubscribed, bounced and unconfirmed contacts are always excluded.</p>
        </div></Panel>
      )}

      {tab === "send" && (
        <Panel><div className="max-w-2xl space-y-6">
          <ul className="space-y-2">{checks.map(([ok, l]) => <li key={l} className="flex items-center gap-2.5 text-[15px]">{ok ? <CheckCircle2 className="w-5 h-5 text-[#16714a]" /> : <Circle className="w-5 h-5 text-[#c7c7cc]" />}{l}</li>)}</ul>
          {locked ? <p className="text-[#6e6e73]">This campaign is {c.status}. See the Report tab.</p> : (
            <div className="space-y-4">
              <Btn disabled={!ready} busy={a.busy} onClick={() => confirm(`Send to ${num(count)} subscribers now?`) && send(true)}><Send className="w-4 h-4" />Send now</Btn>
              <div className="flex flex-wrap items-end gap-3"><Field label="Or schedule for"><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={`${inputCls} !w-64`} /></Field><Btn variant="ghost" disabled={!ready || !when} busy={a.busy} onClick={() => send(false)}>Schedule</Btn></div>
              <p className="text-xs text-[#86868b]">Your time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone}. Emails go out in batches, within a few minutes.</p>
            </div>
          )}
          {["sending", "scheduled"].includes(c.status) && <div className="flex gap-3"><Btn variant="ghost" onClick={() => ctl("campaign_pause")}><Pause className="w-4 h-4" />Pause</Btn><Btn variant="danger" onClick={() => confirm("Cancel the remaining emails?") && ctl("campaign_cancel")}><XCircle className="w-4 h-4" />Cancel</Btn></div>}
          {c.status === "paused" && <div className="flex gap-3"><Btn onClick={() => ctl("campaign_resume")}><Play className="w-4 h-4" />Resume</Btn><Btn variant="danger" onClick={() => confirm("Cancel the remaining emails?") && ctl("campaign_cancel")}><XCircle className="w-4 h-4" />Cancel</Btn></div>}
        </div></Panel>
      )}

      {tab === "report" && <Report id={id} c={c} />}
    </>
  );
}

function Report({ id, c }) {
  const s = useRows("mk_campaign_stats", { filters: [["campaign_id", "eq", id]], order: null, size: 1 }).data?.rows?.[0];
  const clicks = useRows("mk_clicks", { select: "url", filters: [["campaign_id", "eq", id]], order: null, size: 1000 });
  const l = useList(15);
  const [st, setSt] = useState("all");
  const msgs = useRows("mk_messages", { select: "*, contact:mk_contacts(email)", filters: [["campaign_id", "eq", id], ...(st !== "all" ? [["status", "eq", st]] : [])], order: ["created_at", false], page: l.page, size: l.size });
  const byUrl = {}; (clicks.data?.rows || []).forEach((r) => { byUrl[r.url] = (byUrl[r.url] || 0) + 1; });
  const top = Object.entries(byUrl).sort((x, y) => y[1] - x[1]).slice(0, 8);
  const refreshQ = useRefresh();
  useEffect(() => { const t = setInterval(refreshQ, 15000); return () => clearInterval(t); }, []);
  if (!s) return null;
  const abOn = c.ab?.enabled && c.subject_b;
  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="navy" label="Delivered to" value={num(s.sent)} sub={s.pending ? `${num(s.pending)} still sending` : s.failed ? `${num(s.failed)} failed` : "All sent"} />
        <Stat tone="teal" label="Opened" value={pct(s.opened, s.sent)} sub={`${num(s.opened)} people`} />
        <Stat tone="tan" label="Clicked" value={pct(s.clicked, s.sent)} sub={`${num(s.clicked)} people`} />
        <Stat label="Unsubscribed / bounced" value={`${num(s.unsubscribed)} / ${num(s.bounced)}`} sub={pct(s.unsubscribed, s.sent) + " unsubscribed"} />
      </div>
      <p className="text-xs text-[#86868b] -mt-2">Open counts are approximate: some inboxes block tracking images or open every email automatically. Clicks are more reliable.</p>
      {abOn && (
        <Panel title="A/B subject test">
          <div className="grid sm:grid-cols-2 gap-4 text-[14px]">
            {["a", "b"].map((v) => (
              <div key={v} className={`rounded-2xl p-5 ${c.ab_winner === v ? "bg-[#e4f5ec]" : "bg-[#f5f5f7]"}`}>
                <p className="text-xs font-semibold uppercase text-[#86868b]">Subject {v.toUpperCase()}{c.ab_winner === v ? " · winner" : ""}</p>
                <p className="mt-1 font-medium">{v === "a" ? c.subject : c.subject_b}</p>
                <p className="mt-3 text-[#424245]">{num(s[`sent_${v}`])} sent · {pct(s[`opened_${v}`], s[`sent_${v}`])} opened · {pct(s[`clicked_${v}`], s[`sent_${v}`])} clicked</p>
              </div>))}
          </div>
        </Panel>
      )}
      {top.length > 0 && <Panel title="Links clicked"><ul className="divide-y divide-black/[.05]">{top.map(([u, n]) => <li key={u} className="py-2.5 flex justify-between gap-4 text-sm"><span className="truncate">{u}</span><b className="tabular-nums">{n}</b></li>)}</ul></Panel>}
      <Panel title="Recipients" pad={false}>
        <DataTable query={msgs} page={l.page} setPage={l.setPage} size={l.size} empty="No recipients yet."
          toolbar={<Select value={st} onChange={(v) => { setSt(v); l.setPage(0); }} options={["all", "sent", "queued", "held", "failed", "skipped"]} className="!w-36 !h-9" />}
          columns={[
            { key: "email", label: "Email", render: (r) => r.contact?.email },
            { key: "variant", label: "Subject", render: (r) => r.variant.toUpperCase() },
            { key: "status", label: "Status", render: (r) => <Badge tone={r.status === "sent" ? "sent" : r.status === "failed" ? "void" : "draft"}>{r.status}</Badge> },
            { key: "opened_at", label: "Opened", render: (r) => (r.opened_at ? day(r.opened_at) : "—") },
            { key: "clicks", label: "Clicks", right: true },
          ]} />
      </Panel>
    </div>
  );
}
