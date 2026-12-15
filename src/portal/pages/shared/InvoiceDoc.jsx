import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { money2, day } from "../../data";
import { Badge } from "../../ui";

// The invoice document itself. Used by the signed-in view and by the public Verify page.
export default function InvoiceDoc({ i, items, me, showStatus = false }) {
  const url = i.verify_token ? `${window.location.origin}/verify/${i.verify_token}` : null;
  const [qr, setQr] = useState(null);
  useEffect(() => { if (url) QRCode.toDataURL(url, { margin: 1, width: 240, errorCorrectionLevel: "M" }).then(setQr).catch(() => {}); }, [url]);
  return (
    <article className="bg-white rounded-[28px] shadow-[0_10px_40px_rgba(0,0,0,.06)] p-5 sm:p-12 max-w-3xl print:shadow-none print:p-0">
        <header className="flex flex-wrap justify-between gap-6">
          <div>
            <img src="/instracta-logo.png" alt="Instracta" className="h-8 w-auto" />
            <p className="mt-3 text-[13px] text-[#6e6e73] leading-relaxed whitespace-pre-line">{me?.legal_name || "Instracta eLearning Solutions"}{"\n"}{me?.address || "Eagle House, Ndemi Road, Kilimani\nNairobi, Kenya"}{me?.email ? "\n" + me.email : ""}{me?.phone ? "\n" + me.phone : ""}{me?.tax_pin ? "\nPIN " + me.tax_pin : ""}</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-semibold tracking-tight">{i.tax_rate > 0 ? "Tax invoice" : "Invoice"}</p>
            <p className="mt-1 text-[#6e6e73]">{i.number}</p>
            {showStatus && <div className="mt-2 no-print"><Badge>{i.status}</Badge></div>}
          </div>
        </header>
        <div className="mt-10 grid sm:grid-cols-2 gap-6 text-[14px]">
          <div><p className="text-[12px] uppercase tracking-wide text-[#86868b]">Billed to</p>
            {i.client ? <><p className="mt-1 font-medium">{i.client.name}</p>{i.client.contact_name && <p className="text-[#6e6e73]">Attn: {i.client.contact_name}</p>}<p className="text-[#6e6e73] whitespace-pre-line">{[i.client.address1, i.client.address2, [i.client.city, i.client.region, i.client.postal_code].filter(Boolean).join(" "), i.client.country].filter(Boolean).join("\n")}</p>{i.client.email && <p className="text-[#6e6e73]">{i.client.email}</p>}{i.client.tax_pin && <p className="text-[#6e6e73]">PIN {i.client.tax_pin}</p>}</>
              : <><p className="mt-1 font-medium">{i.org?.name}</p><p className="text-[#6e6e73]">{i.org?.contact_email}</p></>}</div>
          <div className="sm:text-right">{i.title && <p className="font-medium mb-1">{i.title}</p>}{i.reference && <p><span className="text-[#86868b]">Ref </span>{i.reference}</p>}<p><span className="text-[#86868b]">Issued </span>{day(i.issued_at)}</p><p><span className="text-[#86868b]">Due </span>{day(i.due_at)}</p>{i.paid_at && <p className="text-[#16714a]">Paid {day(i.paid_at)}</p>}</div>
        </div>
        <div className="overflow-x-auto"><table className="w-full mt-10 text-[14px]">
          <thead><tr className="text-left text-[12px] uppercase tracking-wide text-[#86868b] border-b border-black/10"><th className="py-3 font-medium">Description</th><th className="py-3 font-medium text-right">Qty</th><th className="py-3 font-medium text-right">Unit</th><th className="py-3 font-medium text-right">Amount</th></tr></thead>
          <tbody>{items.map((r) => (
            <tr key={r.id} className="border-b border-black/[.06]"><td className="py-3.5">{r.description}</td><td className="py-3.5 text-right tabular-nums">{Number(r.qty)}{r.unit ? " " + r.unit : ""}</td><td className="py-3.5 text-right tabular-nums">{money2(r.unit_cents, i.currency)}</td><td className="py-3.5 text-right tabular-nums">{money2(r.qty * r.unit_cents, i.currency)}</td></tr>))}</tbody>
        </table></div>
        <div className="mt-6 flex justify-end"><div className="w-full sm:w-72 space-y-1.5 text-[14px]">
          {(i.discount_cents > 0 || i.tax_cents > 0) && <div className="flex justify-between text-[#6e6e73]"><span>Subtotal</span><span className="tabular-nums">{money2(i.subtotal_cents, i.currency)}</span></div>}
          {i.discount_cents > 0 && <div className="flex justify-between text-[#6e6e73]"><span>Discount</span><span className="tabular-nums">−{money2(i.discount_cents, i.currency)}</span></div>}
          {i.tax_cents > 0 && <div className="flex justify-between text-[#6e6e73]"><span>{i.tax_label} {Number(i.tax_rate)}%</span><span className="tabular-nums">{money2(i.tax_cents, i.currency)}</span></div>}
          <div className="flex justify-between text-lg font-semibold border-t border-black/10 pt-2"><span>Total due</span><span className="tabular-nums">{money2(i.total_cents, i.currency)}</span></div></div></div>
        {i.notes && <p className="mt-10 text-[13px] text-[#6e6e73] whitespace-pre-line">{i.notes}</p>}
        {me?.footer && <p className="mt-6 text-[13px] text-[#86868b]">{me.footer}</p>}
        {url && <div className="mt-10 pt-6 border-t border-black/10 flex items-center gap-4">
          {qr && <img src={qr} alt="QR code to verify this invoice" className="w-24 h-24" />}
          <div className="text-[12px] text-[#6e6e73] leading-relaxed min-w-0"><p className="font-medium text-[#1d1d1f]">Verify this invoice</p><p>Scan the code, or open <a href={url} className="text-[#1A2B4A] underline">Verify</a>, to see the original invoice without signing in.</p><p className="break-all text-[#86868b]">{url}</p></div>
        </div>}
      </article>
  );
}
