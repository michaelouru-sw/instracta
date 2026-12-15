import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

// ---- Generic server-side list: pagination, search and filters happen in Postgres, so a table with
// ---- a million rows costs the same as one with ten. Every list screen goes through this.
export async function listRows(table, { select = "*", filters = [], search = "", searchCols = [], order = ["created_at", false], page = 0, size = 20 } = {}) {
  let q = supabase.from(table).select(select, { count: "exact" });
  for (const [col, op, val] of filters) q = q[op](col, val);
  // every word must match somewhere (any column), so "acme nairobi" finds Acme Ltd in Nairobi
  const words = search.replace(/[,()*%\\]/g, " ").split(/\s+/).filter(Boolean);
  if (searchCols.length) for (const w of words) q = q.or(searchCols.map((c) => `${c}.ilike.%${w}%`).join(","));
  if (order) q = q.order(order[0], { ascending: order[1] });
  q = q.range(page * size, page * size + size - 1);
  const { data, error, count } = await q;
  if (error) throw error;
  return { rows: data || [], total: count ?? 0 };
}

export const useRows = (table, opts = {}) =>
  useQuery({ queryKey: ["rows", table, opts], queryFn: () => listRows(table, opts), placeholderData: keepPreviousData });

export const useOne = (table, id, select = "*") =>
  useQuery({
    queryKey: ["one", table, id, select],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select(select).eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const useRpc = (fn, args) =>
  useQuery({ queryKey: ["rpc", fn, args], queryFn: async () => { const { data, error } = await supabase.rpc(fn, args); if (error) throw error; return data; } });

// Refresh every list/detail/stat after a change.
export const useRefresh = () => {
  const qc = useQueryClient();
  return () => Promise.all(["rows", "one", "rpc"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
};

export async function save(table, values, id) {
  const q = id ? supabase.from(table).update(values).eq("id", id) : supabase.from(table).insert(values);
  const { data, error } = await q.select().maybeSingle();
  if (error) throw error;
  return data;
}
export async function remove(table, id) {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw error;
}

// Calls a server function in /api (needs the service key, so it cannot run in the browser).
export async function adminApi(name, body) {
  const { data: { session } } = await supabase.auth.getSession();
  const r = await fetch(`/api/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
  return j;
}

// ---- formatting
export const money = (cents, cur = "USD") =>
  new Intl.NumberFormat("en", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format((cents || 0) / 100);
export const money2 = (cents, cur = "USD") =>
  new Intl.NumberFormat("en", { style: "currency", currency: cur }).format((cents || 0) / 100);
export const num = (n) => new Intl.NumberFormat("en").format(Number(n) || 0);
export const day = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const month = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "—");
