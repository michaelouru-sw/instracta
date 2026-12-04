import { useEffect, useState } from "react";
import { Loader2, Search, ChevronLeft, ChevronRight, X } from "lucide-react";

export const cx = (...a) => a.filter(Boolean).join(" ");

export const Panel = ({ title, action, children, className, pad = true }) => (
  <section className={cx("rounded-[20px] sm:rounded-[24px] bg-white shadow-[0_1px_2px_rgba(0,0,0,.04),0_10px_30px_rgba(0,0,0,.04)]", className)}>
    {(title || action) && (
      <header className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-5">
        <h2 className="text-[15px] font-semibold text-[#1d1d1f]">{title}</h2>{action}
      </header>
    )}
    <div className={pad ? "p-4 sm:p-6" : ""}>{children}</div>
  </section>
);

export const PageTitle = ({ title, sub, action }) => (
  <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
    <div>
      <h1 className="text-[26px] sm:text-[32px] leading-tight font-semibold tracking-tight text-[#1d1d1f]">{title}</h1>
      {sub && <p className="mt-1 text-[14px] sm:text-[15px] text-[#6e6e73]">{sub}</p>}
    </div>
    {action}
  </div>
);

const TONES = {
  navy: "from-[#1A2B4A] to-[#2a4470] text-white",
  teal: "from-[#e4f4f8] to-[#cde9ef] text-[#1d1d1f]",
  tan: "from-[#faf0e4] to-[#f3dfc8] text-[#1d1d1f]",
  white: "from-white to-white text-[#1d1d1f]",
};
export const Stat = ({ label, value, sub, tone = "white", icon: Icon }) => (
  <div className={cx("rounded-[20px] sm:rounded-[24px] p-4 sm:p-6 bg-gradient-to-br shadow-[0_1px_2px_rgba(0,0,0,.04),0_10px_30px_rgba(0,0,0,.04)]", TONES[tone])}>
    <div className="flex items-center justify-between">
      <p className={cx("text-[13px] font-medium", tone === "navy" ? "text-white/70" : "text-[#6e6e73]")}>{label}</p>
      {Icon && <Icon className={cx("w-[18px] h-[18px]", tone === "navy" ? "text-[#D4A574]" : "text-[#1A2B4A]/60")} />}
    </div>
    <p className="mt-2 sm:mt-3 text-[28px] sm:text-[34px] leading-none font-semibold tracking-tight">{value}</p>
    {sub && <p className={cx("mt-2 text-[13px]", tone === "navy" ? "text-white/60" : "text-[#6e6e73]")}>{sub}</p>}
  </div>
);

const BADGE = {
  active: "bg-[#e4f5ec] text-[#16714a]", paid: "bg-[#e4f5ec] text-[#16714a]", published: "bg-[#e4f5ec] text-[#16714a]",
  sent: "bg-[#e5f0ff] text-[#1d5fc4]", trialing: "bg-[#e5f0ff] text-[#1d5fc4]",
  draft: "bg-[#f0f0f3] text-[#6e6e73]", archived: "bg-[#f0f0f3] text-[#6e6e73]",
  past_due: "bg-[#fff3e0] text-[#b4660a]", suspended: "bg-[#fff3e0] text-[#b4660a]",
  void: "bg-[#fdeaea] text-[#b42318]", revoked: "bg-[#fdeaea] text-[#b42318]", cancelled: "bg-[#fdeaea] text-[#b42318]", expired: "bg-[#fdeaea] text-[#b42318]",
  admin: "bg-[#1A2B4A] text-white", funder: "bg-[#e4f4f8] text-[#17657a]", subscriber: "bg-[#faf0e4] text-[#7a4d1f]",
};
export const Badge = ({ children, tone }) => (
  <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize", BADGE[tone || String(children)] || "bg-[#f0f0f3] text-[#6e6e73]")}>
    {String(children).replace("_", " ")}
  </span>
);

export const Btn = ({ children, variant = "primary", className, busy, ...p }) => (
  <button
    {...p}
    disabled={p.disabled || busy}
    className={cx(
      "inline-flex items-center justify-center gap-2 rounded-full px-5 h-10 text-sm font-medium transition-colors disabled:opacity-50",
      variant === "primary" && "bg-[#1A2B4A] text-white hover:bg-[#23385C]",
      variant === "ghost" && "bg-black/[.05] text-[#1d1d1f] hover:bg-black/[.09]",
      variant === "danger" && "bg-[#fdeaea] text-[#b42318] hover:bg-[#fbd9d9]",
      className
    )}
  >
    {busy && <Loader2 className="w-4 h-4 animate-spin" />}{children}
  </button>
);

export const inputCls = "w-full h-11 rounded-xl bg-[#f5f5f7] px-3.5 text-[16px] sm:text-[15px] outline-none ring-1 ring-inset ring-transparent focus:ring-2 focus:ring-[#1A2B4A] placeholder:text-[#a1a1a6]";
export const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="text-[13px] font-medium text-[#424245]">{label}</span>
    <span className="block mt-1.5">{children}</span>
    {hint && <span className="block mt-1 text-xs text-[#86868b]">{hint}</span>}
  </label>
);

export function Modal({ title, onClose, children, wide, huge }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/40 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cx("w-full bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl max-h-[92dvh] overflow-auto", huge ? "sm:max-w-6xl" : wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <header className="flex items-center justify-between px-5 sm:px-7 pt-5 sm:pt-6">
          <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-full bg-black/[.05] hover:bg-black/[.09] flex items-center justify-center"><X className="w-4 h-4" /></button>
        </header>
        <div className="p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-7">{children}</div>
      </div>
    </div>
  );
}

export const ErrorLine = ({ error }) => (error ? <p className="text-sm text-[#b42318]">{error.message || String(error)}</p> : null);

// Server-paginated table. `query` is the result of useRows().
export function DataTable({ columns, query, page, setPage, size = 20, onRow, empty = "Nothing here yet.", search, setSearch, toolbar }) {
  const { data, isLoading, isFetching, error } = query;
  const rows = data?.rows || [];
  const total = data?.total || 0;
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div>
      {(setSearch || toolbar) && (
        <div className="flex flex-wrap items-center gap-3 px-4 sm:px-6 pt-4 sm:pt-5 pb-3 sm:pb-4">
          {setSearch && (
            <div className="relative flex-1 min-w-0 sm:min-w-[200px] sm:max-w-xs">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a1a1a6]" />
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search" className={cx(inputCls, "pl-10")} />
            </div>
          )}
          <div className="flex-1 hidden sm:block" /><div className="min-w-0 max-w-full">{toolbar}</div>
        </div>
      )}
      {/* phone: each row becomes a card (first column is the title, the rest are label/value pairs) */}
      <ul className="md:hidden divide-y divide-black/[.05]">
        {rows.map((r, i) => {
          const cell = (c) => (c.render ? c.render(r) : r[c.key] ?? "—");
          const [head, ...rest] = columns;
          const data = rest.filter((c) => c.label), acts = rest.filter((c) => !c.label);
          return (
            <li key={r.id || r.user_id || i} onClick={onRow ? () => onRow(r) : undefined} className={cx("px-4 py-3.5", onRow && "cursor-pointer active:bg-[#f5f5f7]")}>
              <div className="text-[15px] font-medium min-w-0 break-words">{cell(head)}</div>
              {!!data.length && <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                {data.map((c) => <div key={c.key} className="min-w-0"><dt className="text-[11px] uppercase tracking-wide text-[#86868b]">{c.label}</dt><dd className="mt-0.5 break-words">{cell(c)}</dd></div>)}
              </dl>}
              {!!acts.length && <div className="mt-2.5 flex flex-wrap justify-end gap-2">{acts.map((c) => <span key={c.key}>{cell(c)}</span>)}</div>}
            </li>
          );
        })}
      </ul>
      <div className="overflow-x-auto">
        <table className="w-full text-[14px] hidden md:table">
          <thead>
            <tr className="text-left text-[12px] uppercase tracking-wide text-[#86868b]">
              {columns.map((c) => <th key={c.key} className={cx("px-6 py-3 font-medium whitespace-nowrap", c.right && "text-right")}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody className={cx(isFetching && !isLoading && "opacity-60 transition-opacity")}>
            {rows.map((r, i) => (
              <tr key={r.id || r.user_id || i} onClick={onRow ? () => onRow(r) : undefined} className={cx("border-t border-black/[.05]", onRow && "cursor-pointer hover:bg-[#f5f5f7]/70")}>
                {columns.map((c) => <td key={c.key} className={cx("px-6 py-3.5 align-middle", c.right && "text-right", c.cls)}>{c.render ? c.render(r) : r[c.key] ?? "—"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {isLoading && <p className="px-6 py-10 text-center text-[#a1a1a6] flex justify-center"><Loader2 className="w-5 h-5 animate-spin" /></p>}
        {!isLoading && error && <p className="px-6 py-8 text-center text-sm text-[#b42318]">{error.message}</p>}
        {!isLoading && !error && rows.length === 0 && <p className="px-6 py-10 text-center text-[#86868b]">{empty}</p>}
      </div>
      {total > size && (
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-t border-black/[.05] text-sm text-[#6e6e73]">
          <span>{page * size + 1}–{Math.min(total, (page + 1) * size)} of {total}</span>
          <div className="flex gap-2">
            <Btn variant="ghost" className="h-9 px-3" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft className="w-4 h-4" /></Btn>
            <span className="self-center">{page + 1} / {pages}</span>
            <Btn variant="ghost" className="h-9 px-3" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}><ChevronRight className="w-4 h-4" /></Btn>
          </div>
        </div>
      )}
    </div>
  );
}

// Debounced search + paging state for a list screen.
export function useList(initialSize = 20) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => { const t = setTimeout(() => setQ(search), 250); return () => clearTimeout(t); }, [search]);
  return { page, setPage, search, setSearch, q, size: initialSize };
}

export const copy = (t) => navigator.clipboard?.writeText(t);
