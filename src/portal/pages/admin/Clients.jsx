import { useState } from "react";
import { Plus, FilePlus2 } from "lucide-react";
import { useRows, useRefresh } from "../../data";
import { PageTitle, Panel, DataTable, useList, Btn } from "../../ui";
import { ClientModal, NewInvoiceModal } from "./modals";

const addr = (c) => [c.address1, c.city, c.country].filter(Boolean).join(", ");
export default function Clients() {
  const refresh = useRefresh();
  const l = useList(20);
  const [edit, setEdit] = useState(null);         // client row, or {} for new
  const [inv, setInv] = useState(null);
  const query = useRows("clients", { search: l.q, searchCols: ["name", "email", "contact_name", "city"], order: ["name", true], page: l.page, size: l.size });
  return (
    <>
      <PageTitle title="Clients" sub="People and companies you bill. Add them once, then invoice them for consultancy, products or anything else." action={<Btn onClick={() => setEdit({})}><Plus className="w-4 h-4" />New client</Btn>} />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No clients yet. Add your first client." onRow={(r) => setEdit(r)}
          columns={[
            { key: "name", label: "Client", render: (r) => <span><span className="font-medium">{r.name}</span>{r.contact_name && <span className="block text-[13px] text-[#6e6e73]">{r.contact_name}</span>}</span> },
            { key: "email", label: "Email", render: (r) => r.email || "—" },
            { key: "address", label: "Billing address", render: (r) => <span className="text-[#6e6e73]">{addr(r) || "—"}</span> },
            { key: "currency", label: "Currency", render: (r) => r.currency },
            { key: "act", label: "", right: true, render: (r) => <button type="button" onClick={(e) => { e.stopPropagation(); setInv(r); }} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1A2B4A] hover:underline"><FilePlus2 className="w-4 h-4" />Invoice</button> },
          ]} />
      </Panel>
      {edit && <ClientModal client={edit.id ? edit : null} onClose={() => setEdit(null)} onDone={() => { refresh(); setEdit(null); }} />}
      {inv && <NewInvoiceModal client={inv} onClose={() => setInv(null)} onDone={refresh} />}
    </>
  );
}
