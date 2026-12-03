import { useEffect, useState } from "react";
import { attribution } from "@/lib/attribution";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";

const post = async (body) => {
  const r = await fetch("/api/mk-public", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, attrib: attribution() }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong. Please try again.");
  return j;
};
const money = (c, cur) => new Intl.NumberFormat("en", { style: "currency", currency: cur || "USD" }).format((c || 0) / 100);
const inp = "w-full h-12 rounded-xl bg-[#f5f5f7] px-4 text-[16px] outline-none focus:ring-2 focus:ring-[#1A2B4A]";
const btn = "w-full h-12 rounded-full bg-[#1A2B4A] text-white font-medium text-[16px] disabled:opacity-50";
const visitorId = () => { try { let v = localStorage.getItem("mk_vid"); if (!v) { v = crypto.randomUUID(); localStorage.setItem("mk_vid", v); } return v; } catch { return crypto.randomUUID(); } };

function Shell({ children, embed }) {
  return <div className={embed ? "p-4" : "min-h-screen bg-[#fbfbfd] px-5 py-10 flex items-start justify-center"}><div className={`w-full ${embed ? "" : "max-w-xl bg-white rounded-[28px] p-8 sm:p-10 shadow-[0_1px_2px_rgba(0,0,0,.04),0_20px_50px_rgba(0,0,0,.06)]"}`}>{children}</div></div>;
}
const Err = ({ e }) => (e ? <p role="alert" className="text-sm text-[#b42318]">{e}</p> : null);

function Countdown({ to }) {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(i); }, []);
  const s = Math.max(0, Math.floor((new Date(to) - t) / 1000));
  if (!s) return null;
  const u = [["d", Math.floor(s / 86400)], ["h", Math.floor(s / 3600) % 24], ["m", Math.floor(s / 60) % 60], ["s", s % 60]];
  return <div className="flex gap-3 my-5">{u.map(([k, v]) => <div key={k} className="flex-1 rounded-2xl bg-[#f5f5f7] py-3 text-center"><p className="text-2xl font-semibold tabular-nums">{String(v).padStart(2, "0")}</p><p className="text-xs text-[#515154]">{k}</p></div>)}</div>;
}

function Content({ c }) {
  const video = c.video && /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)\//.test(c.video) ? c.video : null;
  return (
    <>
      {c.image && /^https?:\/\//.test(c.image) && <img src={c.image} alt="" className="w-full rounded-2xl mb-6" />}
      {c.headline && <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#1d1d1f]">{c.headline}</h1>}
      {c.sub && <p className="mt-3 text-lg text-[#515154]">{c.sub}</p>}
      {video && <div className="mt-6 aspect-video"><iframe src={video} title="Video" className="w-full h-full rounded-2xl" allowFullScreen /></div>}
      {c.countdown_to && <Countdown to={c.countdown_to} />}
      {c.body && c.body.split(/\n\s*\n/).map((p, i) => <p key={i} className="mt-4 text-[16px] leading-relaxed text-[#424245]">{p}</p>)}
      {c.bullets?.length > 0 && <ul className="mt-5 space-y-2">{c.bullets.map((b, i) => <li key={i} className="flex gap-2.5 text-[16px]"><span className="text-[#16714a]">✓</span>{b}</li>)}</ul>}
    </>
  );
}

export function FormPage() {
  const { slug } = useParams(); const [sp] = useSearchParams(); const embed = sp.get("embed") === "1";
  const [form, setForm] = useState(null), [err, setErr] = useState(""), [done, setDone] = useState(null), [busy, setBusy] = useState(false);
  const [v, setV] = useState({ email: "", fields: {}, consent: false, hp: "" });
  useEffect(() => { post({ action: "form_get", slug }).then((r) => setForm(r.form)).catch((e) => setErr(e.message)); }, [slug]);
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(""); try { const r = await post({ action: "subscribe", form: slug, ...v }); if (r.redirect) { window.top.location.href = r.redirect; return; } setDone(r.message); } catch (x) { setErr(x.message); } setBusy(false); };
  if (err && !form) return <Shell embed={embed}><p>{err}</p></Shell>;
  if (!form) return <Shell embed={embed}><p className="text-[#515154]">Loading…</p></Shell>;
  if (done) return <Shell embed={embed}><h1 className="text-2xl font-semibold">Thank you</h1><p className="mt-3 text-[#515154]">{done}</p></Shell>;
  return (
    <Shell embed={embed}>
      <h1 className="text-2xl font-semibold tracking-tight">{form.headline}</h1>
      {form.description && <p className="mt-2 text-[#515154]">{form.description}</p>}
      <form onSubmit={submit} className="mt-6 space-y-3">
        {(form.fields || []).map((f) => <input key={f.key} placeholder={f.label} required={f.required} value={v.fields[f.key] || ""} onChange={(e) => setV({ ...v, fields: { ...v.fields, [f.key]: e.target.value } })} className={inp} />)}
        <input type="email" required placeholder="Email address" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={inp} />
        <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={v.hp} onChange={(e) => setV({ ...v, hp: e.target.value })} style={{ position: "absolute", left: "-9999px", opacity: 0 }} name="website" />
        <label className="flex gap-2.5 text-sm text-[#515154] items-start"><input type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} className="mt-1" />{form.consent_text}</label>
        <Err e={err} /><button disabled={busy} className={btn}>{busy ? "Please wait…" : form.button_label}</button>
      </form>
    </Shell>
  );
}

function OrderForm({ offer, state, funnel, step, variant, visitor, coupon0, onDone }) {
  const [v, setV] = useState({ name: "", email: "", qty: 1, code: coupon0 || "", marketing: true });
  const [cp, setCp] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const unit = state?.price_cents ?? offer.price_cents;
  const check = async () => { setErr(""); setCp(null); if (!v.code) return; try { const r = await post({ action: "coupon_check", code: v.code, email: v.email, offer_id: offer.id, amount: unit * v.qty }); r.ok ? setCp(r) : setErr(r.error || "Code not valid"); } catch (e) { setErr(e.message); } };
  const total = Math.max(0, unit * v.qty - (cp?.discount_cents || 0));
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(""); try { const r = await post({ action: "order", offer_id: offer.id, ...v, funnel_id: funnel?.id, step_id: step?.id, visitor, variant }); onDone(r); } catch (x) { setErr(x.message); } setBusy(false); };
  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      <div className="rounded-2xl bg-[#f5f5f7] p-4 flex justify-between items-center"><div><p className="font-medium">{offer.name}</p>{state?.tier && <p className="text-xs text-[#515154]">{state.tier}{state.left_in_tier != null ? ` · ${state.left_in_tier} left at this price` : ""}</p>}</div><p className="text-xl font-semibold">{money(unit, offer.currency)}</p></div>
      {state && state.open === false ? <p className="text-[#b42318]">This offer is closed or sold out.</p> : <>
        <input required placeholder="Full name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={inp} />
        <input required type="email" placeholder="Email address" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={inp} />
        <div className="flex gap-2"><input placeholder="Coupon code" value={v.code} onChange={(e) => setV({ ...v, code: e.target.value.toUpperCase() })} className={inp} /><button type="button" onClick={check} className="px-5 rounded-xl bg-black/[.06] font-medium">Apply</button></div>
        {cp && <p className="text-sm text-[#16714a]">Code applied: −{money(cp.discount_cents, offer.currency)}</p>}
        <label className="flex gap-2.5 text-sm text-[#515154] items-start"><input type="checkbox" checked={v.marketing} onChange={(e) => setV({ ...v, marketing: e.target.checked })} className="mt-1" />Email me updates about this and future releases. Unsubscribe any time.</label>
        <Err e={err} /><button disabled={busy} className={btn}>{busy ? "Please wait…" : `Reserve now · ${money(total, offer.currency)}`}</button>
      </>}
    </form>
  );
}

export function OfferPage() {
  const { slug } = useParams();
  const [d, setD] = useState(null), [err, setErr] = useState(""), [res, setRes] = useState(null);
  useEffect(() => { post({ action: "offer_get", slug }).then(setD).catch((e) => setErr(e.message)); }, [slug]);
  if (err) return <Shell><p>{err}</p></Shell>;
  if (!d) return <Shell><p className="text-[#515154]">Loading…</p></Shell>;
  const { offer, state } = d;
  if (res) return <Shell><h1 className="text-2xl font-semibold">You are on the list</h1><p className="mt-3 text-[#515154]">Reservation {res.number}. We emailed the details.</p>{res.payment_url && <a href={res.payment_url} className={`${btn} mt-6 flex items-center justify-center`}>Complete payment</a>}</Shell>;
  return <Shell><Content c={{ headline: offer.headline || offer.name, sub: offer.description, countdown_to: offer.release_at && new Date(offer.release_at) > new Date() ? offer.release_at : null }} /><OrderForm offer={offer} state={state} visitor={visitorId()} onDone={setRes} /></Shell>;
}

export function FunnelPage() {
  const { slug, step: stepSlug } = useParams(); const nav = useNavigate(); const [sp] = useSearchParams();
  const preview = sp.get("preview") === "1";
  const [d, setD] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [v, setV] = useState({ name: "", email: "", consent: false, hp: "" });
  const visitor = visitorId();
  useEffect(() => {
    setD(null); setErr("");
    const utm = {}; ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach((k) => { if (sp.get(k)) utm[k] = sp.get(k); });
    post({ action: "funnel_get", slug, step: stepSlug, visitor, preview, utm: Object.keys(utm).length ? utm : undefined }).then(setD).catch((e) => setErr(e.message));
  }, [slug, stepSlug]);
  if (err) return <Shell><p>{err}</p></Shell>;
  if (!d) return <Shell><p className="text-[#515154]">Loading…</p></Shell>;
  const { funnel, step, variant, offer, state } = d; const c = step.content || {};
  const go = (s) => nav(`/f/${slug}/${s}${preview ? "?preview=1" : ""}`);
  const event = async (event, extra = {}) => { if (preview) return null; return post({ action: "funnel_event", funnel_id: funnel.id, step_id: step.id, visitor, variant, event, ...extra }); };
  const next = async (ev, extra) => { setBusy(true); setErr(""); try { const r = await event(ev, extra); if (r?.next) go(r.next); else if (preview) setErr("Preview: next step would open here."); } catch (x) { setErr(x.message); } setBusy(false); };
  const nextLanding = async () => { setBusy(true); try { const r = await post({ action: "funnel_event", funnel_id: funnel.id, step_id: step.id, visitor, variant, event: "accept" }).catch(() => ({})); if (r?.next) go(r.next); } finally { setBusy(false); } };
  return (
    <Shell>
      <Content c={c} />
      {step.kind === "landing" && <button disabled={busy} onClick={nextLanding} className={`${btn} mt-8`}>{c.cta || "Continue"}</button>}
      {step.kind === "optin" && (
        <form onSubmit={(e) => { e.preventDefault(); next("submit", { name: v.name, email: v.email, consent: v.consent, hp: v.hp }); }} className="mt-6 space-y-3">
          <input placeholder="First name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={inp} />
          <input required type="email" placeholder="Email address" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={inp} />
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={v.hp} onChange={(e) => setV({ ...v, hp: e.target.value })} style={{ position: "absolute", left: "-9999px", opacity: 0 }} name="website" />
          <label className="flex gap-2.5 text-sm text-[#515154] items-start"><input type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} className="mt-1" />I agree to receive emails. I can unsubscribe at any time.</label>
          <button disabled={busy} className={btn}>{c.cta || "Continue"}</button>
        </form>
      )}
      {step.kind === "checkout" && offer && <OrderForm offer={offer} state={state} funnel={funnel} step={step} variant={variant} visitor={visitor} coupon0={step.coupon_code} onDone={() => (preview ? setErr("Preview: order would be placed.") : next("accept"))} />}
      {(step.kind === "upsell" || step.kind === "downsell") && offer && (
        <div className="mt-6 space-y-3">
          <div className="rounded-2xl bg-[#f5f5f7] p-4 flex justify-between"><p className="font-medium">{offer.name}</p><p className="text-xl font-semibold">{money(state?.price_cents ?? offer.price_cents, offer.currency)}</p></div>
          <p className="text-xs text-[#515154]">Reserved with the details from your previous step.</p>
          <button disabled={busy} onClick={() => next("accept")} className={btn}>{c.cta || "Yes, add it"}</button>
          <button disabled={busy} onClick={() => next("decline")} className="w-full text-sm text-[#515154] underline">{c.decline_label || "No thanks"}</button>
        </div>
      )}
      <div className="mt-4"><Err e={err} /></div>
    </Shell>
  );
}
