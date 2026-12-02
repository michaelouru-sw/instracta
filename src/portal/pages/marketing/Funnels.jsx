import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRows, useRefresh, save, remove, num, day } from "../../data";
import { PageTitle, Panel, DataTable, Badge, Btn, Modal, Field, inputCls, ErrorLine } from "../../ui";
import { STARTER_FUNNELS, STARTER_OFFERS } from "@/lib/starterFunnels";
import { STAGES, FUNNEL_STAGE, STARTER_JOURNEYS, STARTER_FORMS, STARTER_OFFER_SLUGS } from "@/lib/starterJourneys";
import { Select, slugify, useAction, pct } from "./shared";

export const GOALS = [["leads", "Collect leads"], ["preorder", "Sell a pre-order"], ["sales", "Sell a product"], ["webinar", "Webinar sign-up"]];

// Ready-made step layouts so a funnel is usable in one click.
const BLUEPRINTS = {
  leads: [
    { kind: "landing", slug: "start", title: "Landing page", content: { headline: "Your headline here", sub: "One sentence on what they get.", bullets: ["Benefit one", "Benefit two", "Benefit three"], cta: "Get it free" } },
    { kind: "optin", slug: "join", title: "Sign-up", content: { headline: "Where should we send it?", sub: "Enter your email to get instant access.", cta: "Send it to me" } },
    { kind: "thanks", slug: "thanks", title: "Thank you", content: { headline: "Check your inbox", sub: "We sent you a confirmation email. Click the link inside to finish." } },
  ],
  webinar: [
    { kind: "landing", slug: "start", title: "Webinar page", content: { headline: "Join our free live webinar", sub: "Date and time here.", bullets: ["What you will learn", "Live Q&A", "Free replay"], cta: "Save my seat" } },
    { kind: "optin", slug: "register", title: "Register", content: { headline: "Reserve your seat", sub: "We will email the link.", cta: "Register" } },
    { kind: "thanks", slug: "thanks", title: "You are registered", content: { headline: "You are in", sub: "Confirm your email so the reminder reaches you." } },
  ],
  preorder: [
    { kind: "landing", slug: "start", title: "Sales page", content: { headline: "Pre-order at the early-bird price", sub: "Limited spots.", bullets: ["Benefit one", "Benefit two", "Lifetime updates"], cta: "Reserve my spot" } },
    { kind: "checkout", slug: "checkout", title: "Checkout", content: { headline: "Reserve your spot", sub: "Choose a quantity and enter your details." } },
    { kind: "upsell", slug: "offer", title: "Add-on offer", content: { headline: "Add this for less", sub: "One-time offer, only on this page.", cta: "Yes, add it", decline_label: "No thanks" } },
    { kind: "thanks", slug: "thanks", title: "Thank you", content: { headline: "You are on the list", sub: "We emailed your reservation." } },
  ],
};
BLUEPRINTS.sales = BLUEPRINTS.preorder;

export default function Funnels() {
  const nav = useNavigate();
  const refresh = useRefresh();
  const [f, setF] = useState(null);
  const act = useAction();
  const q = useRows("mk_funnels", { order: ["created_at", false], size: 100 });
  const st = useRows("mk_funnel_stats", { order: null, size: 1000 });
  const first = {}, last = {};
  (st.data?.rows || []).forEach((r) => { if (!first[r.funnel_id] || r.position < first[r.funnel_id].position) first[r.funnel_id] = r; if (!last[r.funnel_id] || r.position > last[r.funnel_id].position) last[r.funnel_id] = r; });
  const create = () => act.run(async () => {
    const fn = await save("mk_funnels", { name: f.name, slug: f.slug, goal: f.goal });
    const steps = (BLUEPRINTS[f.goal] || BLUEPRINTS.leads).map((s, i) => ({ ...s, funnel_id: fn.id, position: i }));
    const { error } = await supabase.from("mk_funnel_steps").insert(steps); if (error) throw error;
    refresh(); nav(`/portal/marketing/funnels/${fn.id}`);
  });
  const addStarters = () => {
    const have = new Set((q.data?.rows || []).map((r) => r.slug));
    const todo = STARTER_FUNNELS.filter((x) => !have.has(x.slug));
    if (!todo.length) return alert("All starter funnels are already added.");
    if (!confirm(`Add ${todo.length} starter funnels as drafts, with 5 draft offers?`)) return;
    return act.run(async () => {
      const { data: have2 } = await supabase.from("mk_offers").select("id, slug");
      const oid = Object.fromEntries((have2 || []).map((o) => [o.slug, o.id]));
      for (const o of STARTER_OFFERS) if (!oid[o.slug]) { const r = await save("mk_offers", { ...o, status: "draft" }); oid[o.slug] = r.id; }
      for (const x of todo) {
        const fn = await save("mk_funnels", { name: x.name, slug: x.slug, goal: x.goal });
        const { error } = await supabase.from("mk_funnel_steps").insert(x.steps.map(({ offer, ...st }, i) => ({ ...st, funnel_id: fn.id, position: i, ...(offer ? { offer_id: oid[offer] } : {}) })));
        if (error) throw error;
      }
      refresh();
    });
  };
  const setupJourney = () => {
    if (!confirm("Set up the client journey (4 stage tags, 5 draft automations), create 3 sign-up forms and open the starter pre-orders and offers?")) return;
    return act.run(async () => {
      const { data: tg } = await supabase.from("mk_tags").select("id, name");
      const tid = Object.fromEntries((tg || []).map((t) => [t.name, t.id]));
      for (const n of STAGES) if (!tid[n]) { const r = await save("mk_tags", { name: n }); tid[n] = r.id; }
      for (const [slug, st] of Object.entries(FUNNEL_STAGE)) await supabase.from("mk_funnels").update({ tag_id: tid[STAGES[st]] }).eq("slug", slug);
      const { data: au } = await supabase.from("mk_automations").select("name");
      const have = new Set((au || []).map((a) => a.name));
      for (const j of STARTER_JOURNEYS) {
        if (have.has(j.name)) continue;
        const steps = j.steps.map(({ tagStage, ...st }) => (tagStage != null ? { ...st, tag_id: tid[STAGES[tagStage]] } : st));
        await save("mk_automations", { name: j.name, status: "draft", trigger_type: j.trigger_type, trigger_config: j.stage != null ? { tag_id: tid[STAGES[j.stage]] } : {}, steps, re_entry: j.re_entry });
      }
      const { data: fm } = await supabase.from("mk_forms").select("slug");
      const haveF = new Set((fm || []).map((x) => x.slug));
      for (const { stage, ...fo } of STARTER_FORMS) if (!haveF.has(fo.slug)) await save("mk_forms", { ...fo, tag_id: tid[STAGES[stage]] });
      await supabase.from("mk_offers").update({ status: "open" }).in("slug", STARTER_OFFER_SLUGS).eq("status", "draft");
      refresh();
      alert("Done. Sign-up forms are live and pre-orders are open. Review the 5 journeys in Marketing, Automations, then switch them on.");
    });
  };
  return (
    <>
      <PageTitle title="Funnels" sub="Guide visitors step by step: landing page, sign-up or checkout, upsell, thank-you. See where people drop off." action={<div className="flex gap-3"><Btn variant="ghost" busy={act.busy} onClick={addStarters}>Add 12 starter funnels</Btn><Btn variant="ghost" busy={act.busy} onClick={setupJourney}>Set up journey, forms and pre-orders</Btn><Btn onClick={() => setF({ name: "", slug: "", goal: "leads" })}><Plus className="w-4 h-4" />New funnel</Btn></div>} />
      <Panel pad={false}>
        <DataTable query={q} page={0} setPage={() => {}} size={100} empty="No funnels yet." onRow={(r) => nav(`/portal/marketing/funnels/${r.id}`)}
          columns={[
            { key: "name", label: "Funnel", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-[#86868b] font-mono">/f/{r.slug}</p></div> },
            { key: "goal", label: "Goal", render: (r) => GOALS.find((g) => g[0] === r.goal)?.[1] },
            { key: "v", label: "Visitors", right: true, render: (r) => <span className="tabular-nums">{num(first[r.id]?.visitors || 0)}</span> },
            { key: "c", label: "Reached the end", right: true, render: (r) => <span className="tabular-nums">{pct(last[r.id]?.visitors, first[r.id]?.visitors)}</span> },
            { key: "status", label: "Status", render: (r) => <Badge tone={r.status === "live" ? "active" : r.status === "paused" ? "past_due" : "draft"}>{r.status}</Badge> },
            { key: "created_at", label: "Created", render: (r) => day(r.created_at) },
            { key: "x", label: "", right: true, render: (r) => <button onClick={(e) => { e.stopPropagation(); confirm(`Delete funnel "${r.name}" and its analytics?`) && remove("mk_funnels", r.id).then(refresh); }} className="text-[#a1a1a6] hover:text-[#b42318]"><Trash2 className="w-4 h-4" /></button> },
          ]} />
      </Panel>
      {f && (
        <Modal title="New funnel" onClose={() => setF(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); create(); }}>
            <Field label="Name"><input required autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value, slug: slugify(e.target.value) })} className={inputCls} /></Field>
            <Field label="Address" hint={f.slug ? `${window.location.origin}/f/${f.slug}` : undefined}><input required value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} className={`${inputCls} font-mono`} /></Field>
            <Field label="Goal" hint="Pre-fills the right pages. You can change everything after."><Select value={f.goal} onChange={(v) => setF({ ...f, goal: v })} options={GOALS} /></Field>
            <ErrorLine error={act.err} /><Btn type="submit" busy={act.busy}>Create funnel</Btn>
          </form>
        </Modal>
      )}
    </>
  );
}
