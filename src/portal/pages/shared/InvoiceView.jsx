import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useOne, useRows, useRefresh, save, money2, day } from "../../data";
import { Btn, Badge } from "../../ui";

// Used by admins and subscribers alike; the database decides which invoices each can open.
export default function InvoiceView() {
  const { id } = useParams();
  const inv = useOne("invoices", id, "*, org:organisations(name, contact_email, country)");
  const items = useRows("invoice_items", { filters: [["invoice_id", "eq", id]], order: ["description", true], size: 200 });
  const { isAdmin } = useAuth();
  const refresh = useRefresh();
  const i = inv.data;
  const set = async (status) => { await save("invoices", { status, paid_at: status === "paid" ? new Date().toISOString() : null }, i.id); refresh(); };
  if (inv.isLoading) return null;
  if (!i) return <p className="text-[#6e6e73]">Invoice not found.</p>;
  return (
    <>
      <style>{`@media print { aside, .no-print { display:none !important } main { padding:0 !important; max-width:none !important } body { background:#fff !important } }`}</style>
      <div className="no-print flex items-center justify-between mb-6">
        <Link to=".." relative="path" onClick={(e) => { e.preventDefault(); history.back(); }} className="inline-flex items-center gap-2 text-sm text-[#6e6e73] hover:text-black"><ArrowLeft className="w-4 h-4" />Back</Link>
        <div className="flex flex-wrap gap-2">
          {isAdmin && i.status === "draft" && <Btn variant="ghost" onClick={() => set("sent")}>Mark sent</Btn>}
          {isAdmin && ["draft", "sent"].includes(i.status) && <Btn variant="ghost" onClick={() => set("paid")}>Mark paid</Btn>}
          {isAdmin && i.status !== "void" && i.status !== "paid" && <Btn variant="danger" onClick={() => window.confirm("Void this invoice?") && set("void")}>Void</Btn>}
          <Btn onClick={() => window.print()}><Printer className="w-4 h-4" />Print or save PDF</Btn>
        </div>
      </div>
      <article className="bg-white rounded-[28px] shadow-[0_10px_40px_rgba(0,0,0,.06)] p-5 sm:p-12 max-w-3xl print:shadow-none print:p-0">
        <header className="flex flex-wrap justify-between gap-6">
          <div>
            <img src="/instracta-logo.png" alt="Instracta" className="h-8 w-auto" />
            <p className="mt-3 text-[13px] text-[#6e6e73] leading-relaxed">Instracta eLearning Solutions<br />Eagle House, Ndemi Road, Kilimani<br />Nairobi, Kenya</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-semibold tracking-tight">Invoice</p>
            <p className="mt-1 text-[#6e6e73]">{i.number}</p>
            <div className="mt-2 no-print"><Badge>{i.status}</Badge></div>
          </div>
        </header>
        <div className="mt-10 grid sm:grid-cols-2 gap-6 text-[14px]">
          <div><p className="text-[12px] uppercase tracking-wide text-[#86868b]">Billed to</p><p className="mt-1 font-medium">{i.org?.name}</p><p className="text-[#6e6e73]">{i.org?.contact_email}</p></div>
          <div className="sm:text-right"><p><span className="text-[#86868b]">Issued </span>{day(i.issued_at)}</p><p><span className="text-[#86868b]">Due </span>{day(i.due_at)}</p>{i.paid_at && <p className="text-[#16714a]">Paid {day(i.paid_at)}</p>}</div>
        </div>
        <div className="overflow-x-auto"><table className="w-full mt-10 text-[14px]">
          <thead><tr className="text-left text-[12px] uppercase tracking-wide text-[#86868b] border-b border-black/10"><th className="py-3 font-medium">Description</th><th className="py-3 font-medium text-right">Qty</th><th className="py-3 font-medium text-right">Unit</th><th className="py-3 font-medium text-right">Amount</th></tr></thead>
          <tbody>{(items.data?.rows || []).map((r) => (
            <tr key={r.id} className="border-b border-black/[.06]"><td className="py-3.5">{r.description}</td><td className="py-3.5 text-right tabular-nums">{Number(r.qty)}</td><td className="py-3.5 text-right tabular-nums">{money2(r.unit_cents, i.currency)}</td><td className="py-3.5 text-right tabular-nums">{money2(r.qty * r.unit_cents, i.currency)}</td></tr>))}</tbody>
        </table></div>
        <div className="mt-6 flex justify-end"><div className="w-full sm:w-64 flex justify-between text-lg font-semibold"><span>Total</span><span className="tabular-nums">{money2(i.total_cents, i.currency)}</span></div></div>
        {i.notes && <p className="mt-10 text-[13px] text-[#6e6e73] whitespace-pre-line">{i.notes}</p>}
      </article>
    </>
  );
}
