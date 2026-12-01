import { useState } from "react";
import { Copy, Check, Download } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useRows, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge, copy, Btn } from "../../ui";

export const KeyCell = ({ k }) => {
  const [done, setDone] = useState(false);
  return (
    <span className="inline-flex items-center gap-2">
      <code className="font-mono text-[13px] bg-[#f5f5f7] rounded-lg px-2.5 py-1.5">{k}</code>
      <button onClick={() => { copy(k); setDone(true); setTimeout(() => setDone(false), 1500); }} aria-label="Copy key" className="w-8 h-8 rounded-full hover:bg-black/[.06] flex items-center justify-center">
        {done ? <Check className="w-4 h-4 text-[#16714a]" /> : <Copy className="w-4 h-4 text-[#6e6e73]" />}
      </button>
    </span>
  );
};

export default function Keys() {
  const { org } = useAuth();
  const l = useList(15);
  const query = useRows("activation_keys", { filters: [["org_id", "eq", org?.id]], order: ["created_at", false], page: l.page, size: l.size });
  return (
    <>
      <PageTitle title="Licence keys" sub="Paste a key into Instracta Author (Help, Activate) to unlock it on a computer."
        action={<a href="https://github.com/michaelouru-sw/instracta-releases/releases/latest" target="_blank" rel="noreferrer"><Btn variant="ghost"><Download className="w-4 h-4" />Download Author</Btn></a>} />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} empty="No keys have been issued to you yet."
          columns={[
            { key: "key", label: "Key", render: (r) => <KeyCell k={r.key} /> },
            { key: "plan_id", label: "Plan", render: (r) => <span className="capitalize">{r.plan_id}</span> },
            { key: "seats", label: "Devices" },
            { key: "status", label: "Status", render: (r) => <Badge>{r.status}</Badge> },
            { key: "expires_at", label: "Valid until", render: (r) => day(r.expires_at) },
          ]} />
      </Panel>
    </>
  );
}
