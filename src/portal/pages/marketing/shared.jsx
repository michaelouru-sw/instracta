import { useState } from "react";
import { useRows } from "../../data";
import { cx, inputCls } from "../../ui";

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="inline-flex gap-1 p-1 rounded-full bg-black/[.05] mb-6 max-w-full overflow-x-auto">
    {tabs.map(([k, l]) => (
      <button key={k} onClick={() => onChange(k)} className={cx("h-9 px-4 rounded-full text-[13px] font-medium whitespace-nowrap", value === k ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{l}</button>
    ))}
  </div>
);

export const Toggle = ({ checked, onChange, label }) => (
  <label className="inline-flex items-center gap-3 cursor-pointer select-none">
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cx("w-11 h-6 rounded-full transition-colors relative", checked ? "bg-[#1A2B4A]" : "bg-black/[.15]")}>
      <span className={cx("absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
    {label && <span className="text-[14px] text-[#424245]">{label}</span>}
  </label>
);

export const Select = ({ value, onChange, options, className, placeholder }) => (
  <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, className)}>
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
  </select>
);

const asOpts = (q) => (q.data?.rows || []).map((r) => [r.id, r.name]);
export const useLists = () => useRows("mk_lists", { order: ["name", true], size: 200 });
export const useTags = () => useRows("mk_tags", { order: ["name", true], size: 500 });
export const useSegments = () => useRows("mk_segments", { order: ["name", true], size: 200 });
export const useTemplates = () => useRows("mk_templates", { order: ["name", true], size: 200 });
export const useOffers = () => useRows("mk_offers", { order: ["created_at", false], size: 200 });
export const useOpts = (hook) => { const q = hook(); return asOpts(q); };

// Parses CSV text into objects keyed by normalised header. Handles quotes and commas in values.
export function parseCsv(text) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some((c) => c.trim())) rows.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.some((c) => c.trim())) rows.push(row);
  if (!rows.length) return [];
  const map = { "e-mail": "email", "email address": "email", firstname: "first_name", "first name": "first_name", given_name: "first_name", lastname: "last_name", "last name": "last_name", surname: "last_name", mobile: "phone", organisation: "company", organization: "company" };
  const head = rows[0].map((h) => { const k = h.trim().toLowerCase(); return map[k] || k.replace(/\s+/g, "_"); });
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
}

export function downloadCsv(name, rows) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const esc = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

export const slugify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
export const pct = (a, b) => (b ? `${Math.round((a / b) * 1000) / 10}%` : "—");
export const SITE = typeof window !== "undefined" ? window.location.origin : "";

// Tiny wrapper that runs an async action with busy/error state.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const run = async (fn) => { setBusy(true); setErr(null); try { return await fn(); } catch (e) { setErr(e); return undefined; } finally { setBusy(false); } };
  return { busy, err, run, setErr };
}
