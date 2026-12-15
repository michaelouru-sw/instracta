import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import InvoiceDoc from "@/portal/pages/shared/InvoiceDoc";

// Public: opened from the Verify link or QR code on an invoice. No sign-in.
export default function VerifyInvoice() {
  const { token } = useParams();
  useEffect(() => { const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex"; document.head.appendChild(m); document.title = "Verify invoice | Instracta"; return () => m.remove(); }, []);
  const q = useQuery({ queryKey: ["verify", token], retry: false, queryFn: async () => { const { data, error } = await supabase.rpc("verify_invoice", { t: token }); if (error) throw error; return data; } });
  const d = q.data;
  const st = d?.invoice?.status;
  const banner = !d ? null : st === "void" ? ["Void", "This invoice has been cancelled and is not payable.", "bg-red-50 text-red-700"]
    : st === "draft" ? ["Draft", "This invoice has not been issued yet.", "bg-amber-50 text-amber-800"]
    : st === "paid" ? ["Verified, paid", "This is a genuine Instracta invoice and it has been paid.", "bg-emerald-50 text-emerald-800"]
    : ["Verified", "This is a genuine Instracta invoice issued by Instracta eLearning Solutions.", "bg-emerald-50 text-emerald-800"];
  return (
    <div className="min-h-screen bg-[#f5f5f7] px-4 py-8 sm:py-12 print:bg-white print:p-0">
      <style>{`@page { size: A4; margin: 0 } @media print { article { padding: 20mm 18mm !important; box-shadow: none !important; border-radius: 0 !important; max-width: none !important } .no-print { display: none !important } }`}</style>
      <div className="max-w-3xl mx-auto">
        {q.isLoading && <p className="text-center text-[#6e6e73]">Checking invoice…</p>}
        {!q.isLoading && !d && <div className="rounded-3xl bg-white p-8 text-center shadow-sm"><p className="text-xl font-semibold">Invoice not found</p><p className="mt-2 text-[#6e6e73]">This link or code does not match any Instracta invoice. Check that you scanned the whole code, or contact the sender.</p></div>}
        {d && <>
          <div className={`no-print rounded-2xl px-5 py-3.5 mb-5 ${banner[2]}`}><p className="font-semibold">{banner[0]}</p><p className="text-sm">{banner[1]}</p></div>
          <InvoiceDoc i={{ ...d.invoice, client: d.client, org: d.org }} items={d.items} me={d.seller} />
          <div className="no-print mt-5 text-center"><button onClick={() => window.print()} className="text-sm text-[#1A2B4A] underline">Print or save PDF</button></div>
        </>}
      </div>
    </div>
  );
}
