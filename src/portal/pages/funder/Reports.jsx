import { Download } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useRows, day } from "../../data";
import { PageTitle, Panel, DataTable, useList, Badge } from "../../ui";

export default function Reports() {
  const { org } = useAuth();
  const l = useList(15);
  const query = useRows("funder_reports", { filters: [["org_id", "eq", org?.id], ["published", "eq", true]], search: l.q, searchCols: ["title", "period_label"], order: ["published_at", false], page: l.page, size: l.size });
  return (
    <>
      <PageTitle title="Reports" sub="Every report we have published for you." />
      <Panel pad={false}>
        <DataTable query={query} page={l.page} setPage={l.setPage} size={l.size} search={l.search} setSearch={l.setSearch} empty="No reports yet."
          columns={[
            { key: "title", label: "Report", render: (r) => <div><p className="font-medium">{r.title}</p>{r.summary && <p className="text-[13px] text-[#86868b] mt-0.5 max-w-lg line-clamp-2">{r.summary}</p>}</div> },
            { key: "kind", label: "Type", render: (r) => <Badge tone="draft">{r.kind}</Badge> },
            { key: "period_label", label: "Period" },
            { key: "published_at", label: "Published", render: (r) => day(r.published_at) },
            { key: "file", label: "", right: true, render: (r) => r.file_url ? <a href={r.file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[#1A2B4A] font-medium hover:underline"><Download className="w-4 h-4" />Open</a> : null },
          ]} />
      </Panel>
    </>
  );
}
