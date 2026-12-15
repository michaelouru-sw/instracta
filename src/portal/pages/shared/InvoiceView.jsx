import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Pencil, Printer } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useOne, useRows, useRefresh, save } from "../../data";
import { Btn } from "../../ui";
import InvoiceDoc from "./InvoiceDoc";
import { NewInvoiceModal } from "../admin/modals";

// Used by admins and subscribers alike; the database decides which invoices each can open.
export default function InvoiceView() {
  const { id } = useParams();
  const inv = useOne("invoices", id, "*, org:organisations(name, contact_email, country), client:clients(*)");
  const cfgq = useRows("billing_settings", { size: 1, order: ["id", true] });
  const me = cfgq.data?.rows?.[0];
  const items = useRows("invoice_items", { filters: [["invoice_id", "eq", id]], order: ["description", true], size: 200 });
  const { isAdmin } = useAuth();
  const refresh = useRefresh();
  const [editing, setEditing] = useState(false);
  const i = inv.data;
  const set = async (status) => { await save("invoices", { status, paid_at: status === "paid" ? new Date().toISOString() : null }, i.id); refresh(); };
  if (inv.isLoading) return null;
  if (!i) return <p className="text-[#6e6e73]">Invoice not found.</p>;
  return (
    <>
      <style>{`@page { size: A4; margin: 0 } @media print { article { padding: 20mm 18mm !important; box-shadow: none !important; border-radius: 0 !important; max-width: none !important } aside, .no-print { display:none !important } main { padding:0 !important; max-width:none !important } body { background:#fff !important } }`}</style>
      <div className="no-print flex items-center justify-between mb-6">
        <Link to=".." relative="path" onClick={(e) => { e.preventDefault(); history.back(); }} className="inline-flex items-center gap-2 text-sm text-[#6e6e73] hover:text-black"><ArrowLeft className="w-4 h-4" />Back</Link>
        <div className="flex flex-wrap gap-2">
          {isAdmin && i.status === "draft" && <Btn variant="ghost" onClick={() => setEditing(true)}><Pencil className="w-4 h-4" />Edit</Btn>}
          {isAdmin && i.status === "draft" && <Btn variant="ghost" onClick={() => set("sent")}>Mark sent</Btn>}
          {isAdmin && ["draft", "sent"].includes(i.status) && <Btn variant="ghost" onClick={() => set("paid")}>Mark paid</Btn>}
          {isAdmin && i.status !== "void" && i.status !== "paid" && <Btn variant="danger" onClick={() => window.confirm("Void this invoice?") && set("void")}>Void</Btn>}
          <Btn onClick={() => window.print()}><Printer className="w-4 h-4" />Print or save PDF</Btn>
        </div>
      </div>
      {editing && <NewInvoiceModal invoiceId={i.id} onClose={() => setEditing(false)} onDone={refresh} />}
      <InvoiceDoc i={i} items={items.data?.rows || []} me={me} showStatus />
    </>
  );
}
