import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { num, month } from "../../data";
import { useMetrics } from "../../metrics";
import { PageTitle, Panel, cx } from "../../ui";
import { Trend } from "./Overview";

export default function Impact() {
  const { org } = useAuth();
  const m = useMetrics(org?.id);
  const [pick, setPick] = useState("learners_reached");
  const defs = (m.data?.defs || []).filter((d) => m.data.series[d.key]);
  const cur = defs.find((d) => d.key === pick) || defs[0];
  const s = cur ? m.data.series[cur.key] : [];

  return (
    <>
      <PageTitle title="Impact and reach" sub="Figures reported by Instracta for your programmes, period by period." />
      {!defs.length && !m.isLoading && <Panel><p className="text-[#6e6e73]">No figures have been published yet.</p></Panel>}
      {cur && (
        <>
          <div className="flex flex-wrap gap-2 mb-5">
            {defs.map((d) => (
              <button key={d.key} onClick={() => setPick(d.key)} className={cx("h-9 px-4 rounded-full text-sm font-medium", d.key === cur.key ? "bg-[#1A2B4A] text-white" : "bg-white text-[#424245] hover:bg-black/[.05]")}>{d.label}</button>
            ))}
          </div>
          <Panel title={cur.label}>
            {s.length > 1 ? <Trend label={cur.label} data={s.map((r) => ({ label: month(r.period), value: r.value }))} /> : <p className="text-[#6e6e73] mb-2">One reporting period so far.</p>}
          </Panel>
          <Panel title="All figures" className="mt-5" pad={false}>
            <div className="overflow-x-auto"><table className="w-full text-[14px]">
              <thead><tr className="text-left text-[12px] uppercase tracking-wide text-[#86868b]"><th className="px-6 py-3 font-medium">Period</th>{defs.map((d) => <th key={d.key} className="px-6 py-3 font-medium text-right whitespace-nowrap">{d.label}</th>)}</tr></thead>
              <tbody>{[...m.data.periods].reverse().map((p) => (
                <tr key={p} className="border-t border-black/[.05]"><td className="px-6 py-3.5 font-medium whitespace-nowrap">{month(p)}</td>
                  {defs.map((d) => { const v = m.data.series[d.key].find((x) => x.period === p); return <td key={d.key} className="px-6 py-3.5 text-right tabular-nums">{v ? `${num(v.value)}${d.unit || ""}` : "—"}</td>; })}
                </tr>))}</tbody>
            </table></div>
          </Panel>
        </>
      )}
    </>
  );
}
