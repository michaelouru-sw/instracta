import { Link } from "react-router-dom";
import { Users, Mail, MousePointerClick, Ticket, Rocket, Workflow, Send, AlertTriangle } from "lucide-react";
import { useRpc, num, money } from "../../data";
import { PageTitle, Panel, Stat, Btn } from "../../ui";
import { pct } from "./shared";

export default function Overview() {
  const { data: s, isLoading, error } = useRpc("mk_stats");
  if (error) return <><PageTitle title="Marketing" /><Panel><p className="text-sm text-[#b42318]">{error.message}. Run supabase/migrations/0005_marketing.sql if you have not yet.</p></Panel></>;
  if (isLoading || !s) return <PageTitle title="Marketing" sub="Loading…" />;
  const max = Math.max(1, ...s.growth.map((g) => g.n));
  return (
    <>
      <PageTitle title="Marketing" sub="Audience, email, offers and funnels in one place." action={<Link to="/portal/marketing/campaigns"><Btn><Send className="w-4 h-4" />New campaign</Btn></Link>} />
      {s.queued > 0 && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl bg-[#fff3e0] text-[#8a5200] px-5 py-4 text-sm"><AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
          <p>{num(s.queued)} emails are waiting to send. If this number is not going down, check <Link to="/portal/marketing/settings" className="underline font-medium">Email settings</Link>.</p></div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="navy" icon={Users} label="Subscribers" value={num(s.subscribed)} sub={`${num(s.contacts)} contacts · ${num(s.new_30d)} new in 30 days`} />
        <Stat tone="teal" icon={Mail} label="Emails sent (30 days)" value={num(s.sent_30d)} sub={`${pct(s.opened_30d, s.sent_30d)} opened`} />
        <Stat tone="tan" icon={MousePointerClick} label="Click rate (30 days)" value={pct(s.clicked_30d, s.sent_30d)} sub={`${num(s.clicked_30d)} people clicked`} />
        <Stat icon={Workflow} label="Automations" value={num(s.active_flows)} sub={`${num(s.running_flows)} people in a flow now`} />
        <Stat icon={Ticket} label="Coupon redemptions (30 days)" value={num(s.redemptions_30d)} sub={`${money(s.discount_30d)} discounted`} />
        <Stat icon={Rocket} label="Pre-orders" value={num(s.preorders)} sub={`${money(s.preorder_cents)} paid · ${money(s.reserved_cents)} reserved`} />
        <Stat label="Waiting to confirm" value={num(s.pending)} sub="Double opt-in not yet confirmed" />
        <Stat label="Unsubscribed or bounced" value={num(s.unsubscribed)} sub="Never emailed again" />
      </div>
      <Panel title="New contacts per week" className="mt-8">
        {s.growth.length === 0 ? <p className="text-[#86868b] text-sm">No contacts yet. Import a list or publish a form to start.</p> : (
          <div className="flex items-end gap-2 h-40">
            {s.growth.map((g) => (
              <div key={g.d} className="flex-1 flex flex-col items-center justify-end gap-1.5 min-w-0">
                <span className="text-[11px] text-[#6e6e73] tabular-nums">{g.n}</span>
                <div className="w-full rounded-t-lg bg-[#1A2B4A]" style={{ height: `${Math.max(4, (g.n / max) * 100)}px` }} />
                <span className="text-[10px] text-[#a1a1a6] truncate w-full text-center">{g.d.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}
