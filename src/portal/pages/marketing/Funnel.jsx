import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Save, ExternalLink, Plus, Trash2, ArrowUp, ArrowDown, Copy } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useOne, useRows, useRefresh, save, num } from "../../data";
import { PageTitle, Panel, Badge, Btn, Modal, Field, inputCls, ErrorLine, copy } from "../../ui";
import { Tabs, Select, Toggle, useLists, useTags, useOffers, useOpts, useAction, pct, slugify, SITE } from "./shared";
import { GOALS } from "./Funnels";

const KINDS = [["landing", "Landing page"], ["optin", "Sign-up (email)"], ["checkout", "Checkout (pre-order)"], ["upsell", "Upsell"], ["downsell", "Downsell"], ["thanks", "Thank you"]];
const TA = "w-full rounded-xl bg-[#f5f5f7] px-3.5 py-3 text-[15px] outline-none focus:ring-2 focus:ring-[#1A2B4A]";

export default function Funnel() {
  const { id } = useParams();
  const refresh = useRefresh();
  const { data: saved } = useOne("mk_funnels", id);
  const [fn, setFn] = useState(null);
  const [tab, setTab] = useState("steps");
  const [edit, setEdit] = useState(null);
  const act = useAction();
  const [note, setNote] = useState("");
  const lists = useOpts(useLists), tags = useOpts(useTags);
  const steps = useRows("mk_funnel_steps", { filters: [["funnel_id", "eq", id]], order: ["position", true], size: 50 });
  const stats = useRows("mk_funnel_stats", { filters: [["funnel_id", "eq", id]], order: ["position", true], size: 50 });
  useEffect(() => { if (saved && !fn) setFn(saved); }, [saved]);
  if (!fn) return <PageTitle title="Funnel" sub="Loading…" />;
  const S = steps.data?.rows || [];
  const url = `${SITE}/f/${fn.slug}`;
  const persist = (patch = {}) => act.run(async () => {
    const n = { ...fn, ...patch };
    await save("mk_funnels", { name: n.name, slug: n.slug, goal: n.goal, status: n.status, list_id: n.list_id || null, tag_id: n.tag_id || null }, id);
    setFn(n); refresh(); setNote("Saved"); setTimeout(() => setNote(""), 1800);
  });
  const reorder = (i, d) => act.run(async () => {
    const j = i + d; if (j < 0 || j >= S.length) return;
    await Promise.all([supabase.from("mk_funnel_steps").update({ position: S[j].position }).eq("id", S[i].id), supabase.from("mk_funnel_steps").update({ position: S[i].position }).eq("id", S[j].id)]); refresh();
  });
  const newStep = () => setEdit({ kind: "landing", slug: "", title: "", content: { headline: "", sub: "", bullets: [], cta: "Continue" }, content_b: null, split: 0, offer_id: "", coupon_code: "", on_accept: "", on_decline: "", position: (S.at(-1)?.position ?? -1) + 1 });
  return (
    <>
      <Link to="/portal/marketing/funnels" className="inline-flex items-center gap-1.5 text-sm text-[#6e6e73] mb-4"><ArrowLeft className="w-4 h-4" />Funnels</Link>
      <PageTitle title={fn.name} sub={GOALS.find((g) => g[0] === fn.goal)?.[1]} action={<div className="flex items-center gap-3 flex-wrap">
        <Badge tone={fn.status === "live" ? "active" : fn.status === "paused" ? "past_due" : "draft"}>{fn.status}</Badge>
        {fn.status === "live" ? <Btn variant="ghost" onClick={() => persist({ status: "paused" })}>Pause</Btn> : <Btn variant="ghost" onClick={() => S.length ? persist({ status: "live" }) : act.setErr(new Error("Add a step first"))}>Publish</Btn>}
        <a href={`${url}?preview=1`} target="_blank" rel="noreferrer"><Btn variant="ghost"><ExternalLink className="w-4 h-4" />Preview</Btn></a>
        <Btn onClick={() => persist()} busy={act.busy}><Save className="w-4 h-4" />{note || "Save"}</Btn></div>} />
      <ErrorLine error={act.err} />
      <Tabs tabs={[["steps", "Steps"], ["analytics", "Analytics"], ["settings", "Settings"]]} value={tab} onChange={setTab} />

      {tab === "steps" && (
        <div className="space-y-4">
          {S.map((s, i) => (
            <div key={s.id} className="rounded-[24px] bg-white p-5 flex items-center gap-4 shadow-[0_1px_2px_rgba(0,0,0,.04),0_10px_30px_rgba(0,0,0,.04)]">
              <span className="w-9 h-9 rounded-full bg-[#1A2B4A] text-white flex items-center justify-center text-sm font-semibold shrink-0">{i + 1}</span>
              <button onClick={() => setEdit({ ...s, offer_id: s.offer_id || "", coupon_code: s.coupon_code || "", on_accept: s.on_accept || "", on_decline: s.on_decline || "" })} className="flex-1 min-w-0 text-left"><p className="font-medium truncate">{s.title}</p><p className="text-xs text-[#86868b]">{KINDS.find((k) => k[0] === s.kind)?.[1]} · /{s.slug}{s.content_b ? " · split test" : ""}</p></button>
              <button aria-label="Up" onClick={() => reorder(i, -1)} className="p-1.5 rounded-lg hover:bg-black/[.05]"><ArrowUp className="w-4 h-4" /></button>
              <button aria-label="Down" onClick={() => reorder(i, 1)} className="p-1.5 rounded-lg hover:bg-black/[.05]"><ArrowDown className="w-4 h-4" /></button>
              <button aria-label="Delete" onClick={() => confirm(`Delete step "${s.title}"?`) && supabase.from("mk_funnel_steps").delete().eq("id", s.id).then(refresh)} className="p-1.5 rounded-lg hover:bg-[#fdeaea] text-[#b42318]"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          <Btn variant="ghost" onClick={newStep}><Plus className="w-4 h-4" />Add step</Btn>
          <Panel title="Share this funnel"><div className="flex items-center gap-3 flex-wrap"><code className="text-sm bg-[#f5f5f7] rounded-xl px-3 py-2">{url}</code><Btn variant="ghost" className="!h-9" onClick={() => copy(url)}><Copy className="w-4 h-4" />Copy</Btn></div><p className="mt-3 text-xs text-[#86868b]">Add ?utm_source=… to the link to see where visitors come from.</p></Panel>
        </div>
      )}

      {tab === "analytics" && <Analytics rows={stats.data?.rows || []} />}

      {tab === "settings" && (
        <Panel><div className="grid sm:grid-cols-2 gap-5 max-w-3xl">
          <Field label="Name"><input value={fn.name} onChange={(e) => setFn({ ...fn, name: e.target.value })} className={inputCls} /></Field>
          <Field label="Address" hint={url}><input value={fn.slug} onChange={(e) => setFn({ ...fn, slug: slugify(e.target.value) })} className={`${inputCls} font-mono`} /></Field>
          <Field label="Goal"><Select value={fn.goal} onChange={(v) => setFn({ ...fn, goal: v })} options={GOALS} /></Field>
          <span />
          <Field label="Add sign-ups to list"><Select value={fn.list_id || ""} onChange={(v) => setFn({ ...fn, list_id: v })} options={lists} placeholder="None" /></Field>
          <Field label="Tag sign-ups with"><Select value={fn.tag_id || ""} onChange={(v) => setFn({ ...fn, tag_id: v })} options={tags} placeholder="None" /></Field>
        </div></Panel>
      )}
      {edit && <StepEditor s={edit} setS={setEdit} steps={S} funnelId={id} onDone={refresh} />}
    </>
  );
}

function Analytics({ rows }) {
  if (!rows.length) return <Panel><p className="text-[#86868b]">No steps yet.</p></Panel>;
  const top = Math.max(1, rows[0].visitors);
  return (
    <div className="space-y-6">
      <Panel title="Where people go"><div className="space-y-4">
        {rows.map((r, i) => {
          const conv = r.kind === "optin" ? r.submits : r.kind === "checkout" ? r.purchases : r.kind === "upsell" || r.kind === "downsell" ? r.accepts : null;
          return (
            <div key={r.step_id}>
              <div className="flex justify-between text-sm mb-1.5"><span className="font-medium">{i + 1}. {r.title}</span><span className="text-[#6e6e73] tabular-nums">{num(r.visitors)} visitors{conv != null ? ` · ${num(conv)} converted (${pct(conv, r.visitors)})` : ""}{r.declines ? ` · ${num(r.declines)} declined` : ""}</span></div>
              <div className="h-3 rounded-full bg-black/[.06] overflow-hidden"><div className="h-full rounded-full bg-[#1A2B4A]" style={{ width: `${(r.visitors / top) * 100}%` }} /></div>
              {i > 0 && rows[i - 1].visitors > 0 && <p className="text-xs text-[#86868b] mt-1">{pct(r.visitors, rows[i - 1].visitors)} of the previous step continued</p>}
            </div>
          );
        })}
      </div></Panel>
      {rows.some((r) => r.views_b > 0) && (
        <Panel title="Split tests"><div className="space-y-3 text-sm">{rows.filter((r) => r.views_b > 0).map((r) => (
          <div key={r.step_id} className="grid sm:grid-cols-2 gap-3"><div className="rounded-2xl bg-[#f5f5f7] p-4"><p className="font-medium">{r.title}: version A</p><p className="text-[#6e6e73] mt-1">{num(r.views_a)} visitors · {pct(r.wins_a, r.views_a)} converted</p></div><div className="rounded-2xl bg-[#f5f5f7] p-4"><p className="font-medium">{r.title}: version B</p><p className="text-[#6e6e73] mt-1">{num(r.views_b)} visitors · {pct(r.wins_b, r.views_b)} converted</p></div></div>))}</div>
          <p className="text-xs text-[#86868b] mt-3">Wait for a few hundred visitors per version before picking a winner.</p></Panel>
      )}
    </div>
  );
}

function ContentFields({ c, set }) {
  const ch = (k) => (e) => set({ ...c, [k]: e.target.value });
  return (
    <div className="space-y-3">
      <Field label="Headline"><input value={c.headline || ""} onChange={ch("headline")} className={inputCls} /></Field>
      <Field label="Sub-headline"><input value={c.sub || ""} onChange={ch("sub")} className={inputCls} /></Field>
      <Field label="Body text" hint="Blank line = new paragraph"><textarea rows={4} value={c.body || ""} onChange={ch("body")} className={TA} /></Field>
      <Field label="Bullet points" hint="One per line"><textarea rows={3} value={(c.bullets || []).join("\n")} onChange={(e) => set({ ...c, bullets: e.target.value.split("\n").filter((x) => x.trim()) })} className={TA} /></Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Button text"><input value={c.cta || ""} onChange={ch("cta")} className={inputCls} /></Field>
        <Field label="Decline link text" hint="Upsell/downsell"><input value={c.decline_label || ""} onChange={ch("decline_label")} className={inputCls} /></Field>
        <Field label="Image URL"><input value={c.image || ""} onChange={ch("image")} className={inputCls} /></Field>
        <Field label="Video URL (YouTube/Vimeo embed)"><input value={c.video || ""} onChange={ch("video")} className={inputCls} /></Field>
        <Field label="Countdown to" hint="Shows a timer"><input type="datetime-local" value={c.countdown_to ? new Date(c.countdown_to).toISOString().slice(0, 16) : ""} onChange={(e) => set({ ...c, countdown_to: e.target.value ? new Date(e.target.value).toISOString() : "" })} className={inputCls} /></Field>
      </div>
    </div>
  );
}

function StepEditor({ s, setS, steps, funnelId, onDone }) {
  const act = useAction();
  const offers = useOpts(useOffers);
  const [v, setV] = useState("a");
  const other = steps.filter((x) => x.id !== s.id).map((x) => [x.id, x.title]);
  const submit = (e) => { e.preventDefault(); act.run(async () => {
    const row = { funnel_id: funnelId, position: s.position, kind: s.kind, slug: s.slug, title: s.title, content: s.content, content_b: s.content_b || null, split: s.content_b ? Number(s.split) || 50 : 0, offer_id: s.offer_id || null, coupon_code: s.coupon_code ? s.coupon_code.toUpperCase() : null, on_accept: s.on_accept || null, on_decline: s.on_decline || null };
    await save("mk_funnel_steps", row, s.id); onDone(); setS(null);
  }); };
  return (
    <Modal title={s.id ? "Edit step" : "New step"} wide onClose={() => setS(null)}>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Type"><Select value={s.kind} onChange={(k) => setS({ ...s, kind: k })} options={KINDS} /></Field>
          <Field label="Title (for you)"><input required value={s.title} onChange={(e) => setS({ ...s, title: e.target.value, slug: s.id || s.slug ? s.slug : slugify(e.target.value) })} className={inputCls} /></Field>
          <Field label="Page address"><input required value={s.slug} onChange={(e) => setS({ ...s, slug: slugify(e.target.value) })} className={`${inputCls} font-mono`} /></Field>
        </div>
        {(s.kind === "checkout" || s.kind === "upsell" || s.kind === "downsell") && (
          <div className="grid sm:grid-cols-2 gap-4"><Field label="Offer sold on this page"><Select value={s.offer_id} onChange={(x) => setS({ ...s, offer_id: x })} options={offers} placeholder="Choose an offer…" /></Field><Field label="Pre-filled coupon (optional)"><input value={s.coupon_code} onChange={(e) => setS({ ...s, coupon_code: e.target.value.toUpperCase() })} className={`${inputCls} font-mono`} /></Field></div>
        )}
        <div className="rounded-2xl bg-[#f5f5f7] p-5">
          <div className="flex items-center justify-between mb-4"><div className="flex gap-1 p-1 rounded-full bg-black/[.06]">{[["a", "Version A"], ["b", "Version B"]].map(([k, l]) => <button key={k} type="button" onClick={() => { setV(k); if (k === "b" && !s.content_b) setS({ ...s, content_b: { ...s.content } }); }} className={`h-8 px-3.5 rounded-full text-[13px] font-medium ${v === k ? "bg-white shadow-sm" : "text-[#6e6e73]"}`}>{l}</button>)}</div>
            {s.content_b && <div className="flex items-center gap-3 text-sm">Send <input type="number" min="1" max="99" value={s.split || 50} onChange={(e) => setS({ ...s, split: Number(e.target.value) })} className={`${inputCls} !w-16 !h-9`} />% to B<button type="button" className="text-[#b42318] underline" onClick={() => { setS({ ...s, content_b: null, split: 0 }); setV("a"); }}>remove test</button></div>}</div>
          <ContentFields c={v === "b" && s.content_b ? s.content_b : s.content} set={(c) => setS(v === "b" && s.content_b ? { ...s, content_b: c } : { ...s, content: c })} />
        </div>
        {["upsell", "downsell", "optin", "checkout", "landing"].includes(s.kind) && (
          <div className="grid sm:grid-cols-2 gap-4"><Field label={s.kind === "upsell" || s.kind === "downsell" ? "If they accept, go to" : "Next step"} hint="Blank = the next step in order"><Select value={s.on_accept} onChange={(x) => setS({ ...s, on_accept: x })} options={other} placeholder="Next in order" /></Field>
            {(s.kind === "upsell" || s.kind === "downsell") && <Field label="If they decline, go to"><Select value={s.on_decline} onChange={(x) => setS({ ...s, on_decline: x })} options={other} placeholder="Next in order" /></Field>}</div>
        )}
        <ErrorLine error={act.err} /><Btn type="submit" busy={act.busy}>Save step</Btn>
      </form>
    </Modal>
  );
}
