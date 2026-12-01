import { Link } from "react-router-dom";
import { Download, KeyRound, CalendarClock, Armchair, ArrowUpRight } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useRows, money2, day } from "../../data";
import { PageTitle, Panel, Stat, Badge, Btn } from "../../ui";

const RELEASES = "https://github.com/michaelouru-sw/instracta-releases/releases/latest";

export default function SubscriberOverview() {
  const { org, profile } = useAuth();
  const subs = useRows("subscriptions", { filters: [["org_id", "eq", org?.id]], order: ["created_at", false], size: 1 });
  const keys = useRows("activation_keys", { filters: [["org_id", "eq", org?.id], ["status", "eq", "active"]], size: 1 });
  const inv = useRows("invoices", { filters: [["org_id", "eq", org?.id]], order: ["issued_at", false], size: 4 });
  const sub = subs.data?.rows?.[0];

  return (
    <>
      <PageTitle title={`Hello, ${(profile.full_name || "").split(" ")[0] || "there"}`} sub={org?.name} action={<a href={RELEASES} target="_blank" rel="noreferrer"><Btn><Download className="w-4 h-4" />Download Author</Btn></a>} />
      {!sub && !subs.isLoading ? (
        <Panel>
          <h2 className="text-xl font-semibold tracking-tight">No plan yet</h2>
          <p className="mt-2 text-[#6e6e73] max-w-xl">Choose a plan and your licence key will appear here as soon as it is issued.</p>
          <Link to="/author#pricing" className="inline-block mt-5"><Btn>See plans</Btn></Link>
        </Panel>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Stat tone="navy" label="Plan" icon={KeyRound} value={<span className="capitalize">{sub?.plan_id || "—"}</span>} sub={sub ? <Badge tone={sub.status}>{sub.status}</Badge> : null} />
          <Stat label="Device activations" icon={Armchair} value={sub?.seats ?? "—"} sub="Computers you can activate" />
          <Stat tone="teal" label="Renews" icon={CalendarClock} value={sub?.renews_at ? day(sub.renews_at) : "—"} sub={sub?.renews_at ? "Automatic" : "No renewal date"} />
          <Stat tone="tan" label="Active keys" icon={KeyRound} value={keys.data?.total ?? 0} sub={<Link to="/portal/keys" className="underline">View keys</Link>} />
        </div>
      )}
      <Panel className="mt-5" title="Recent invoices" action={<Link to="/portal/invoices" className="text-sm font-medium text-[#1A2B4A] inline-flex items-center gap-1">All <ArrowUpRight className="w-3.5 h-3.5" /></Link>}>
        <ul className="divide-y divide-black/[.06]">
          {(inv.data?.rows || []).map((i) => (
            <li key={i.id}><Link to={`/portal/invoices/${i.id}`} className="py-3 flex items-center justify-between hover:opacity-70">
              <span><span className="font-medium">{i.number}</span><span className="text-[13px] text-[#86868b] ml-3">{day(i.issued_at)}</span></span>
              <span className="flex items-center gap-4"><Badge>{i.status}</Badge><span className="tabular-nums w-24 text-right">{money2(i.total_cents, i.currency)}</span></span>
            </Link></li>
          ))}
          {!inv.isLoading && !(inv.data?.rows || []).length && <li className="py-1 text-[#6e6e73]">No invoices yet.</li>}
        </ul>
      </Panel>
    </>
  );
}
