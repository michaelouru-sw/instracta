import { Link } from "react-router-dom";
import { Users, School, Globe2, GraduationCap, BookOpen, CheckCircle2, ArrowUpRight } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useAuth } from "@/lib/AuthContext";
import { useRows, num, month, day } from "../../data";
import { useMetrics, latest, previous } from "../../metrics";
import { PageTitle, Panel, Stat, Badge } from "../../ui";

const ICON = { learners_reached: Users, institutions: School, countries: Globe2, educators_trained: GraduationCap, courses_delivered: BookOpen, completion_rate: CheckCircle2 };
const TONE = ["navy", "teal", "tan", "white", "white", "white"];

export const Trend = ({ data, label }) => (
  <div className="h-64">
    <ResponsiveContainer>
      <AreaChart data={data} margin={{ left: -10, right: 8, top: 8 }}>
        <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5AB3C6" stopOpacity=".45" /><stop offset="100%" stopColor="#5AB3C6" stopOpacity="0" /></linearGradient></defs>
        <CartesianGrid vertical={false} stroke="#00000010" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#86868b" }} />
        <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#86868b" }} tickFormatter={num} width={56} />
        <Tooltip formatter={(v) => [num(v), label]} contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 8px 30px rgba(0,0,0,.12)" }} />
        <Area type="monotone" dataKey="value" stroke="#1A2B4A" strokeWidth={2.5} fill="url(#g)" />
      </AreaChart>
    </ResponsiveContainer>
  </div>
);

export default function FunderOverview() {
  const { org, profile } = useAuth();
  const m = useMetrics(org?.id);
  const reports = useRows("funder_reports", { filters: [["org_id", "eq", org?.id], ["published", "eq", true]], order: ["published_at", false], size: 4 });
  const defs = m.data?.defs || [];
  const reach = m.data?.series?.learners_reached || [];
  const cards = defs.filter((d) => latest(m.data?.series?.[d.key])).slice(0, 6);

  return (
    <>
      <PageTitle title={`Welcome, ${(profile.full_name || "").split(" ")[0] || "there"}`} sub={`${org?.name || "Your organisation"}: what your support has made possible.`} />
      {m.isLoading ? null : cards.length === 0 ? (
        <Panel><p className="text-[#6e6e73]">Your first impact figures will appear here once our team publishes them.</p></Panel>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {cards.map((d, i) => {
            const l = latest(m.data.series[d.key]), p = previous(m.data.series[d.key]);
            const delta = p ? l.value - p.value : null;
            return <Stat key={d.key} tone={TONE[i]} icon={ICON[d.key]} label={d.label}
              value={`${num(l.value)}${d.unit || ""}`} sub={delta ? `${delta > 0 ? "+" : ""}${num(delta)}${d.unit || ""} since ${month(p.period)}` : `As of ${month(l.period)}`} />;
          })}
        </div>
      )}
      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-5 mt-5">
        <Panel title="Learners reached over time">
          {reach.length > 1 ? <Trend label="Learners" data={reach.map((r) => ({ label: month(r.period), value: r.value }))} /> : <p className="text-[#6e6e73]">The trend appears once there are two reporting periods.</p>}
        </Panel>
        <Panel title="Latest reports" action={<Link to="/portal/reports" className="text-sm text-[#1A2B4A] font-medium inline-flex items-center gap-1">All <ArrowUpRight className="w-3.5 h-3.5" /></Link>}>
          <ul className="divide-y divide-black/[.06]">
            {(reports.data?.rows || []).map((r) => (
              <li key={r.id} className="py-3 first:pt-0">
                <p className="text-[15px] font-medium">{r.title}</p>
                <p className="text-[13px] text-[#86868b] mt-0.5 flex items-center gap-2"><Badge tone="draft">{r.kind}</Badge>{r.period_label || day(r.published_at)}</p>
              </li>
            ))}
            {!reports.isLoading && !(reports.data?.rows || []).length && <li className="text-[#6e6e73]">No reports published yet.</li>}
          </ul>
        </Panel>
      </div>
    </>
  );
}
