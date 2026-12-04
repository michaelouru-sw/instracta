// Small live interface vignettes for bento tiles. They animate once when their tile scrolls into view
// (the Reveal around every Tile adds the `in` class); CSS only, so they work in the prerendered pages too.
const cx = (...a) => a.filter(Boolean).join(" ");
const Wrap = ({ children, className = "" }) => <div className={cx("mt-auto pt-6", className)}>{children}</div>;

export function MiniSwatches({ colors = ["#1A2B4A", "#5AB3C6", "#D4A574", "#7B61D9"], label = "Brand colour" }) {
  return (
    <Wrap>
      <div className="flex gap-2.5 mb-3">{colors.map((c, i) => <i key={c} className="mini-pop w-10 h-10 rounded-full ring-1 ring-black/10" style={{ background: c, "--i": i }} />)}</div>
      <div className="flex items-center gap-3 bg-black/[.05] rounded-full pl-4 pr-1.5 py-1.5 text-xs font-semibold text-[#515154]">{label}<span className="ml-auto rounded-full px-3 py-1 text-white mini-recolor">Apply</span></div>
    </Wrap>
  );
}

export function MiniChecklist({ items, done = 2, dark }) {
  return (
    <Wrap className="space-y-2 text-sm font-semibold">
      {items.map((x, i) => {
        const ok = i < done;
        return <div key={x} className={cx("mini-pop rounded-xl px-3.5 py-2.5 flex items-center gap-2.5", ok ? (dark ? "bg-[#1e3a2c] text-[#8be0b2]" : "bg-[#e4f5ec] text-[#16714a]") : dark ? "bg-white/10" : "bg-[#f5f5f7]")} style={{ "--i": i }}>
          <i className={cx("w-4 h-4 rounded-full border-2 grid place-items-center text-[9px] leading-none", ok ? "bg-[#2fa66b] border-[#2fa66b] text-white" : dark ? "border-white/30" : "border-[#c9c9ce]")}>{ok ? "✓" : ""}</i>{x}
        </div>;
      })}
    </Wrap>
  );
}

export function MiniSteps({ steps, active = 1, dark }) {
  return (
    <Wrap>
      <div className="flex items-center">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center flex-1 last:flex-none">
            <span className={cx("mini-pop grid place-items-center w-7 h-7 rounded-full text-[11px] font-semibold shrink-0", i < active ? "bg-[#D4A574] text-black" : i === active ? "ring-2 ring-[#D4A574] " + (dark ? "text-white" : "text-[#1A2B4A]") : dark ? "ring-1 ring-white/25 text-white/50" : "ring-1 ring-black/15 text-[#86868b]")} style={{ "--i": i }}>{i < active ? "✓" : i + 1}</span>
            {i < steps.length - 1 && <span className={cx("h-0.5 flex-1 mx-1.5 rounded", dark ? "bg-white/15" : "bg-black/10")}><span className="mini-grow block h-full rounded bg-[#D4A574]" style={{ "--w": i < active ? "100%" : "0%", "--i": i }} /></span>}
          </div>
        ))}
      </div>
      <div className={cx("mt-3 flex justify-between text-[11px] font-medium", dark ? "text-white/60" : "text-[#6e6e73]")}>{steps.map((s) => <span key={s}>{s}</span>)}</div>
    </Wrap>
  );
}

export function MiniBars({ rows, dark }) {
  return (
    <Wrap className="space-y-2.5">
      {rows.map(([n, v, c = "#5AB3C6"], i) => (
        <div key={n} className={cx("flex items-center gap-3 text-xs font-semibold", dark ? "text-white/70" : "text-[#515154]")}>
          <span className="w-16 shrink-0">{n}</span>
          <span className={cx("relative flex-1 h-2.5 rounded-full overflow-hidden", dark ? "bg-white/12" : "bg-[#ececf0]")}><span className="mini-grow absolute inset-y-0 left-0 rounded-full" style={{ "--w": v + "%", "--i": i, background: c }} /></span>
          <span className="w-9 text-right tabular-nums">{v}%</span>
        </div>
      ))}
    </Wrap>
  );
}

export function MiniAtRisk({ dark }) {
  const rows = [["Student A", "Low activity", 1], ["Student B", "On track", 0], ["Student C", "Missed 2 quizzes", 1]];
  return (
    <Wrap className="space-y-2 text-sm">
      {rows.map(([n, s, r], i) => (
        <div key={n} className={cx("mini-pop rounded-xl px-3.5 py-2.5 flex items-center gap-3", dark ? "bg-white/10" : "bg-white/70")} style={{ "--i": i }}>
          <span className={cx("w-2.5 h-2.5 rounded-full", r ? "bg-[#f0a43c] mini-flag" : "bg-[#2fa66b]")} />
          <span className="font-semibold">{n}</span><span className={cx("ml-auto text-xs", dark ? "text-white/60" : "text-[#6e6e73]")}>{s}</span>
        </div>
      ))}
    </Wrap>
  );
}

export function MiniBubbles({ dark }) {
  return (
    <Wrap className="space-y-2">
      <div className={cx("mini-pop max-w-[85%] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-[13px] leading-snug", dark ? "bg-white/12" : "bg-black/[.06]")} style={{ "--i": 0 }}>Hi Amina, you are 2 lessons behind. Ready to pick up where you left off?</div>
      <div className="mini-pop ml-auto w-fit rounded-2xl rounded-br-md px-3.5 py-2 text-[13px] font-semibold bg-[#1A2B4A] text-white" style={{ "--i": 2 }}>Continue</div>
    </Wrap>
  );
}

export function MiniToolbar() {
  return (
    <Wrap>
      <div className="flex gap-2 flex-wrap">
        {["A−", "A+", "Contrast", "Spacing", "Dyslexia font"].map((t, i) => <span key={t} className={cx("mini-pop px-3.5 py-2 rounded-full text-xs font-semibold", i === 2 ? "bg-[#D4A574] text-black" : "bg-white text-[#1d1d1f] ring-1 ring-black/10")} style={{ "--i": i }}>{t}</span>)}
      </div>
    </Wrap>
  );
}

export function MiniChips({ items, dark }) {
  return <Wrap className="flex flex-wrap gap-2">{items.map((t, i) => <span key={t} className={cx("mini-pop px-3.5 py-2 rounded-full text-xs font-semibold", dark ? "bg-white/12 ring-1 ring-white/15" : "bg-white/80 ring-1 ring-black/[.06]")} style={{ "--i": i }}>{t}</span>)}</Wrap>;
}

export function MiniSpark({ dark, label = "Trend" }) {
  const d = "M4 52 L30 46 L56 48 L82 36 L108 38 L134 24 L160 26 L186 12";
  return (
    <Wrap>
      <div className={cx("text-xs font-semibold mb-2", dark ? "text-white/60" : "text-[#6e6e73]")}>{label}</div>
      <svg viewBox="0 0 190 60" className="w-full h-16 overflow-visible">
        <path d={d} fill="none" stroke="#5AB3C6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" className="mini-draw" />
        <circle cx="186" cy="12" r="4.5" fill="#D4A574" className="mini-pop" style={{ "--i": 8 }} />
      </svg>
    </Wrap>
  );
}

export function MiniStages({ stages, active = 2, dark }) {
  return (
    <Wrap className="space-y-1.5">
      {stages.map((s, i) => (
        <div key={s} className={cx("mini-pop flex items-center gap-3 rounded-xl px-3.5 py-2 text-[13px] font-semibold", i === active ? (dark ? "bg-white/15 ring-1 ring-[#D4A574]/60" : "bg-white ring-1 ring-[#D4A574]") : dark ? "bg-white/[.06]" : "bg-white/60")} style={{ "--i": i }}>
          <span className={cx("w-2 h-2 rounded-full", i < active ? "bg-[#2fa66b]" : i === active ? "bg-[#D4A574] mini-flag" : dark ? "bg-white/25" : "bg-black/15")} />{s}
          {i === active && <span className="ml-auto text-[11px] text-[#b07a3a]">In progress</span>}
        </div>
      ))}
    </Wrap>
  );
}

export function MiniRecord({ dark }) {
  return <Wrap><div className={cx("rounded-2xl px-4 py-3 flex items-center gap-3 text-sm font-semibold", dark ? "bg-white/10" : "bg-white/70")}><span className="relative w-3.5 h-3.5 rounded-full bg-[#ff3b30] mini-flag" />Draft report ready for review</div></Wrap>;
}
