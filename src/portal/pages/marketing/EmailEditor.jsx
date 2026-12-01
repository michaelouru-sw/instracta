import { useMemo } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus } from "lucide-react";
import { renderEmail, BLOCK_TYPES } from "@/lib/mkEmail";
import { useRows } from "../../data";
import { inputCls, Btn, cx } from "../../ui";
import { Select } from "./shared";

const TA = "w-full rounded-xl bg-[#f5f5f7] px-3.5 py-3 text-[15px] outline-none focus:ring-2 focus:ring-[#1A2B4A] placeholder:text-[#a1a1a6]";
const SAMPLE = { first_name: "Alex", last_name: "Sample", email: "alex@example.com", unsubscribe_url: "#" };

export function EmailPreview({ content, brand, address, height = 560 }) {
  const html = useMemo(() => renderEmail(content, SAMPLE, { brand, address: address || "Instracta eLearning Solutions, Nairobi, Kenya" }).html, [JSON.stringify(content), JSON.stringify(brand)]);
  return <iframe title="Preview" srcDoc={html} sandbox="" className="w-full rounded-2xl bg-[#f5f5f7] ring-1 ring-black/[.06]" style={{ height }} />;
}

function BlockFields({ b, set }) {
  const row = "space-y-2";
  switch (b.type) {
    case "heading": return <div className={row}><input value={b.text} onChange={(e) => set({ text: e.target.value })} className={inputCls} placeholder="Headline" /><Select value={b.size || "l"} onChange={(v) => set({ size: v })} options={[["l", "Large"], ["m", "Medium"], ["s", "Small"]]} className="!w-32 !h-9" /></div>;
    case "text": return <textarea value={b.text} onChange={(e) => set({ text: e.target.value })} rows={5} className={TA} placeholder="Your message. Blank line = new paragraph. {{first_name|there}} personalises." />;
    case "button": return <div className="grid sm:grid-cols-2 gap-2"><input value={b.label} onChange={(e) => set({ label: e.target.value })} className={inputCls} placeholder="Button text" /><input value={b.url} onChange={(e) => set({ url: e.target.value })} className={inputCls} placeholder="https://…" /></div>;
    case "image": return <div className="grid sm:grid-cols-3 gap-2"><input value={b.src} onChange={(e) => set({ src: e.target.value })} className={inputCls} placeholder="Image URL (https://…)" /><input value={b.alt} onChange={(e) => set({ alt: e.target.value })} className={inputCls} placeholder="Description" /><input value={b.url} onChange={(e) => set({ url: e.target.value })} className={inputCls} placeholder="Link (optional)" /></div>;
    case "coupon": return <div className="grid sm:grid-cols-2 gap-2"><input value={b.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} className={inputCls} placeholder="CODE" /><input value={b.note} onChange={(e) => set({ note: e.target.value })} className={inputCls} placeholder="Short note" /></div>;
    default: return <p className="text-sm text-[#86868b]">No settings.</p>;
  }
}

// value: {mode, blocks, html, preheader}; brand/address only affect the preview.
export default function EmailEditor({ value, onChange, brand, address }) {
  const v = { mode: "blocks", blocks: [], html: "", preheader: "", ...value };
  const tpl = useRows("mk_templates", { order: ["name", true], size: 100 });
  const blocks = v.blocks || [];
  const setBlocks = (b) => onChange({ ...v, blocks: b });
  const move = (i, d) => { const n = [...blocks]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setBlocks(n); };
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="space-y-4 min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 p-1 rounded-full bg-black/[.05]">{[["blocks", "Blocks"], ["html", "HTML"]].map(([k, l]) => <button key={k} type="button" onClick={() => onChange({ ...v, mode: k })} className={cx("h-8 px-3.5 rounded-full text-[13px] font-medium", v.mode === k ? "bg-white shadow-sm" : "text-[#6e6e73]")}>{l}</button>)}</div>
          <Select value="" onChange={(id) => { const t = (tpl.data?.rows || []).find((x) => x.id === id); if (t && confirm("Replace the current content with this template?")) onChange({ ...v, mode: t.mode, blocks: t.blocks, html: t.html, preheader: t.preheader || v.preheader }); }} options={(tpl.data?.rows || []).map((t) => [t.id, t.name])} placeholder="Start from template…" className="!w-52 !h-9" />
        </div>
        <input value={v.preheader || ""} onChange={(e) => onChange({ ...v, preheader: e.target.value })} className={inputCls} placeholder="Preview text shown after the subject in the inbox (optional)" />
        {v.mode === "html" ? (
          <textarea value={v.html || ""} onChange={(e) => onChange({ ...v, html: e.target.value })} rows={20} spellCheck={false} className={`${TA} font-mono text-[13px]`} placeholder="Paste your HTML. {{first_name|there}} merge tags work. An unsubscribe footer is always added." />
        ) : (
          <>
            {blocks.map((b, i) => (
              <div key={i} className="rounded-2xl ring-1 ring-black/[.07] p-4 bg-white">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#86868b]">{BLOCK_TYPES.find((t) => t.type === b.type)?.label}</span>
                  <span className="flex gap-1">
                    <button type="button" aria-label="Up" onClick={() => move(i, -1)} className="p-1.5 rounded-lg hover:bg-black/[.05]"><ArrowUp className="w-4 h-4" /></button>
                    <button type="button" aria-label="Down" onClick={() => move(i, 1)} className="p-1.5 rounded-lg hover:bg-black/[.05]"><ArrowDown className="w-4 h-4" /></button>
                    <button type="button" aria-label="Remove" onClick={() => setBlocks(blocks.filter((_, j) => j !== i))} className="p-1.5 rounded-lg hover:bg-[#fdeaea] text-[#b42318]"><Trash2 className="w-4 h-4" /></button>
                  </span>
                </div>
                <BlockFields b={b} set={(p) => setBlocks(blocks.map((x, j) => (j === i ? { ...x, ...p } : x)))} />
              </div>
            ))}
            <div className="flex flex-wrap gap-2">{BLOCK_TYPES.map((t) => <Btn key={t.type} type="button" variant="ghost" className="!h-9 !px-4" onClick={() => setBlocks([...blocks, { type: t.type, ...t.def }])}><Plus className="w-3.5 h-3.5" />{t.label}</Btn>)}</div>
          </>
        )}
        <p className="text-xs text-[#86868b]">Merge tags: {"{{first_name|there}}"}, {"{{last_name}}"}, {"{{email}}"}, {"{{company}}"}. An unsubscribe link and your postal address are added automatically.</p>
      </div>
      <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-[#86868b] mb-2">Preview</p><EmailPreview content={v} brand={brand} address={address} /></div>
    </div>
  );
}
