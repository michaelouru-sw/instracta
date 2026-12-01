import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

// All metric rows for one organisation (a few hundred at most: one row per metric per period).
export function useMetrics(orgId) {
  return useQuery({
    queryKey: ["rows", "metrics-of", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      const [defs, vals] = await Promise.all([
        supabase.from("metric_defs").select("*").order("sort"),
        supabase.from("impact_metrics").select("id, period, metric, value, note").eq("org_id", orgId).order("period").limit(2000),
      ]);
      if (defs.error) throw defs.error;
      if (vals.error) throw vals.error;
      const series = {};
      for (const v of vals.data) (series[v.metric] ||= []).push({ id: v.id, period: v.period, value: Number(v.value), note: v.note });
      const periods = [...new Set(vals.data.map((v) => v.period))].sort();
      return { defs: defs.data, series, periods };
    },
  });
}

export const latest = (s) => (s?.length ? s[s.length - 1] : null);
export const previous = (s) => (s?.length > 1 ? s[s.length - 2] : null);
