import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Play } from "lucide-react";
import { useRows, useRefresh, save, adminApi, num } from "../../data";
import { PageTitle, Panel, Btn, Field, inputCls, ErrorLine } from "../../ui";
import { useAction } from "./shared";

export default function MkSettings() {
  const refresh = useRefresh();
  const q = useRows("mk_settings", { order: null, size: 1 });
  const [s, setS] = useState(null);
  const a = useAction(), t = useAction();
  const [tick, setTick] = useState(null);
  const [note, setNote] = useState("");
  useEffect(() => { if (q.data?.rows?.[0] && !s) setS(q.data.rows[0]); }, [q.data]);
  if (!s) return <PageTitle title="Email settings" sub="Loading…" />;
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  const br = s.brand || {};
  return (
    <>
      <PageTitle title="Email settings" sub="Who emails come from, and the legal footer every email carries." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Sender">
          <div className="space-y-4">
            <Field label="From name"><input value={s.from_name} onChange={set("from_name")} className={inputCls} /></Field>
            <Field label="From email" hint="Must be an address on a domain you have verified with Resend."><input value={s.from_email} onChange={set("from_email")} className={inputCls} /></Field>
            <Field label="Reply-to"><input value={s.reply_to || ""} onChange={set("reply_to")} className={inputCls} /></Field>
            <Field label="Postal address in footer" hint="Required by anti-spam laws (CAN-SPAM, GDPR)."><input value={s.address} onChange={set("address")} className={inputCls} /></Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Field label="Brand colour"><input type="color" value={br.color || "#1A2B4A"} onChange={(e) => setS({ ...s, brand: { ...br, color: e.target.value } })} className="h-11 w-full rounded-xl" /></Field><Field label="Accent colour"><input type="color" value={br.accent || "#D4A574"} onChange={(e) => setS({ ...s, brand: { ...br, accent: e.target.value } })} className="h-11 w-full rounded-xl" /></Field></div>
            <Field label="Logo URL"><input value={br.logo || ""} onChange={(e) => setS({ ...s, brand: { ...br, logo: e.target.value } })} className={inputCls} /></Field>
            <Field label="Daily send limit" hint="Protects your reputation while a new domain warms up. Start at 200 to 500 and raise it weekly."><input type="number" min="1" value={s.daily_limit} onChange={(e) => setS({ ...s, daily_limit: Number(e.target.value) })} className={inputCls} /></Field>
            <ErrorLine error={a.err} />
            <Btn busy={a.busy} onClick={() => a.run(async () => { await save("mk_settings", { from_name: s.from_name, from_email: s.from_email, reply_to: s.reply_to || null, address: s.address, brand: s.brand, daily_limit: s.daily_limit, updated_at: new Date().toISOString() }, undefined).catch(async () => {}); const { supabase } = await import("@/lib/supabase"); const { error } = await supabase.from("mk_settings").update({ from_name: s.from_name, from_email: s.from_email, reply_to: s.reply_to || null, address: s.address, brand: s.brand, daily_limit: s.daily_limit, updated_at: new Date().toISOString() }).eq("id", 1); if (error) throw error; refresh(); setNote("Saved"); setTimeout(() => setNote(""), 2000); })}>{note || "Save settings"}</Btn>
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title="Setup checklist">
            <ol className="space-y-3 text-[14px] text-[#424245] list-decimal pl-5">
              <li>Create a free account at resend.com and add your sending domain.</li>
              <li>Add the DNS records Resend shows (SPF, DKIM) and add a DMARC record such as <code className="bg-[#f5f5f7] px-1.5 rounded">v=DMARC1; p=none; rua=mailto:you@yourdomain</code>. Gmail and Yahoo require all three for bulk email.</li>
              <li>In Vercel add <code className="bg-[#f5f5f7] px-1.5 rounded">RESEND_API_KEY</code>, <code className="bg-[#f5f5f7] px-1.5 rounded">CRON_SECRET</code> (any long random text) and redeploy.</li>
              <li>In Resend add a webhook to <code className="bg-[#f5f5f7] px-1.5 rounded">/api/mk-hook</code> for bounced and complained events, then put its signing secret in Vercel as <code className="bg-[#f5f5f7] px-1.5 rounded">RESEND_WEBHOOK_SECRET</code>.</li>
              <li>Schedule the sender (once, see MARKETING_SETUP.md) so campaigns and automations run every minute.</li>
            </ol>
          </Panel>
          <Panel title="Send queue">
            <p className="text-sm text-[#6e6e73]">Normally runs every minute on its own. Use this to run it right now.</p>
            <ErrorLine error={t.err} />
            <Btn className="mt-4" variant="ghost" busy={t.busy} onClick={() => t.run(async () => { setTick(await adminApi("mk-admin", { action: "tick" })); refresh(); })}><Play className="w-4 h-4" />Process queue now</Btn>
            {tick && <p className="mt-4 text-sm flex items-start gap-2">{tick.note ? <AlertCircle className="w-4 h-4 mt-0.5 text-[#b4660a]" /> : <CheckCircle2 className="w-4 h-4 mt-0.5 text-[#16714a]" />}<span>{tick.note || `Sent ${num(tick.sent)} emails, advanced ${num(tick.runs)} automation steps${tick.failed ? `, ${tick.failed} failed` : ""}.`}</span></p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
