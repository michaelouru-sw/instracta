import { useState } from "react";
import { Trash2, Plus, UserPlus, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRows, useRefresh, adminApi, save, remove } from "../../../data";
import { Modal, Btn, ErrorLine, cx } from "../../../ui";

const inp = "h-10 rounded-xl bg-[#f5f5f7] px-3 text-[14px] outline-none focus:ring-2 focus:ring-[#1A2B4A] min-w-0";
const LEVELS = [["owner", "Owner: read, reply, delete"], ["agent", "Agent: read and reply"], ["viewer", "Viewer: read only"]];

function Box({ b, members, onDone }) {
  const [name, setName] = useState(b.name);
  const [pe, setPe] = useState(""), [pn, setPn] = useState(""), [pa, setPa] = useState("agent");
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null), [note, setNote] = useState("");
  const run = async (fn) => { setBusy(true); setErr(null); setNote(""); try { await fn(); await onDone(); } catch (e) { setErr(e); } setBusy(false); };
  return (
    <div className="rounded-2xl ring-1 ring-black/[.08] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1"><p className="font-semibold text-[15px] truncate">{b.address}</p><p className="text-[12px] text-[#6e6e73]">{b.kind === "personal" ? "Personal mailbox" : "Shared mailbox"}{!b.active && " · switched off"}</p></div>
        <input className={cx(inp, "w-44")} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name !== b.name && run(() => save("mk_mailboxes", { name }, b.id))} placeholder="Display name" />
        <button className={cx("h-9 px-4 rounded-full text-[13px] font-medium", b.active ? "bg-[#e7f6ec] text-[#14783d]" : "bg-black/[.06] text-[#6e6e73]")} onClick={() => run(() => save("mk_mailboxes", { active: !b.active }, b.id))}>{b.active ? "Receiving" : "Off"}</button>
        <button title="Delete mailbox" className="w-9 h-9 rounded-full hover:bg-black/[.06] flex items-center justify-center text-[#b42318]" onClick={() => confirm(`Delete ${b.address}? Its mail stays but only administrators can see it.`) && run(() => remove("mk_mailboxes", b.id))}><Trash2 className="w-4 h-4" /></button>
      </div>
      <div className="mt-3 space-y-1.5">
        {members.map((m) => (
          <div key={m.user_id} className="flex items-center gap-2 text-[14px]">
            <span className="flex-1 min-w-0 truncate">{m.profile?.full_name || m.profile?.email}<span className="text-[#6e6e73]"> · {m.profile?.email}</span></span>
            <select className={cx(inp, "h-9 text-[13px]")} value={m.access} onChange={(e) => run(async () => { const { error } = await supabase.from("mk_mailbox_members").update({ access: e.target.value }).match({ mailbox_id: b.id, user_id: m.user_id }); if (error) throw error; })}>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <button className="w-8 h-8 rounded-full hover:bg-black/[.06] flex items-center justify-center" title="Remove access" onClick={() => run(async () => { const { error } = await supabase.from("mk_mailbox_members").delete().match({ mailbox_id: b.id, user_id: m.user_id }); if (error) throw error; })}><X className="w-4 h-4" /></button>
          </div>
        ))}
        {!members.length && <p className="text-[13px] text-[#6e6e73]">Only administrators can open this mailbox.</p>}
      </div>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await adminApi("mk-admin", { action: "mailbox_add_person", mailbox_id: b.id, email: pe, full_name: pn, access: pa }); setPe(""); setPn(""); setNote(r.invited ? "Invitation sent. They set a password from the email." : "Access added."); }); }}>
        <input className={cx(inp, "flex-1 min-w-[160px]")} placeholder="Person's email" value={pe} onChange={(e) => setPe(e.target.value)} required />
        <input className={cx(inp, "w-36")} placeholder="Name (new people)" value={pn} onChange={(e) => setPn(e.target.value)} />
        <select className={inp} value={pa} onChange={(e) => setPa(e.target.value)}>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <Btn busy={busy} className="!h-10"><UserPlus className="w-4 h-4" />Add person</Btn>
      </form>
      {note && <p className="mt-2 text-[13px] text-[#14783d]">{note}</p>}
      <div className="mt-2"><ErrorLine error={err} /></div>
    </div>
  );
}

export default function Mailboxes({ onClose }) {
  const refresh = useRefresh();
  const [tab, setTab] = useState("boxes");
  const boxes = useRows("mk_mailboxes", { order: ["address", true], page: 0, size: 100 }).data?.rows || [];
  const mem = useRows("mk_mailbox_members", { select: "*, profile:profiles(full_name, email)", order: ["created_at", true], page: 0, size: 500 }).data?.rows || [];
  const blocked = useRows("mk_blocked_senders", { order: ["created_at", false], page: 0, size: 200 }).data?.rows || [];
  const drop = useRows("mk_dropped", { order: ["created_at", false], page: 0, size: 60 }).data?.rows || [];
  const [local, setLocal] = useState(""), [nm, setNm] = useState(""), [kind, setKind] = useState("shared");
  const [bl, setBl] = useState("");
  const [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  const act = async (fn) => { setBusy(true); setErr(null); try { await fn(); await refresh(); } catch (e) { setErr(e); } setBusy(false); };
  const add = (e) => { e.preventDefault(); const l = local.trim().toLowerCase().replace(/@.*$/, ""); if (!/^[a-z0-9][a-z0-9._-]*$/.test(l)) return setErr(new Error("Use letters, numbers, dots, dashes or underscores")); act(async () => { await save("mk_mailboxes", { address: `${l}@instracta.com`, name: nm || l, kind }); setLocal(""); setNm(""); }); };
  const block = (e) => { e.preventDefault(); const p = bl.trim().toLowerCase().replace(/^@/, ""); if (!p) return; act(async () => { const { error } = await supabase.from("mk_blocked_senders").upsert({ pattern: p }); if (error) throw error; setBl(""); }); };
  return (
    <Modal title="Mailboxes and access" onClose={onClose} huge>
      <div className="flex gap-2 mb-5">{[["boxes", "Mailboxes"], ["blocked", `Blocked senders${blocked.length ? ` (${blocked.length})` : ""}`], ["dropped", "Refused mail"]].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cx("h-9 px-4 rounded-full text-sm font-medium", tab === k ? "bg-[#1A2B4A] text-white" : "bg-black/[.05] hover:bg-black/[.09]")}>{l}</button>)}</div>
      <ErrorLine error={err} />
      {tab === "boxes" && (
        <div className="space-y-4">
          <p className="text-[14px] text-[#6e6e73]">Only addresses listed here receive mail. Anything sent to another address @instracta.com is refused. A personal mailbox has one person; a shared one (support, sales) has several.</p>
          {boxes.map((b) => <Box key={b.id} b={b} members={mem.filter((m) => m.mailbox_id === b.id)} onDone={refresh} />)}
          <form onSubmit={add} className="rounded-2xl bg-[#f5f5f7] p-4 flex flex-wrap items-center gap-2">
            <div className="flex items-center"><input className={cx(inp, "w-36 rounded-r-none")} placeholder="jane" value={local} onChange={(e) => setLocal(e.target.value)} required /><span className="h-10 px-3 flex items-center bg-white rounded-r-xl text-[14px] text-[#6e6e73]">@instracta.com</span></div>
            <input className={cx(inp, "w-44 bg-white")} placeholder="Display name" value={nm} onChange={(e) => setNm(e.target.value)} />
            <select className={cx(inp, "bg-white")} value={kind} onChange={(e) => setKind(e.target.value)}><option value="shared">Shared</option><option value="personal">Personal</option></select>
            <Btn busy={busy}><Plus className="w-4 h-4" />Create mailbox</Btn>
          </form>
        </div>
      )}
      {tab === "blocked" && (
        <div className="space-y-3">
          <p className="text-[14px] text-[#6e6e73]">Mail from these senders is refused. Enter an address (spam@example.com) or a whole domain (example.com).</p>
          <form onSubmit={block} className="flex gap-2"><input className={cx(inp, "flex-1")} placeholder="address or domain" value={bl} onChange={(e) => setBl(e.target.value)} /><Btn busy={busy}>Block</Btn></form>
          {blocked.map((x) => <div key={x.pattern} className="flex items-center justify-between rounded-xl bg-[#f5f5f7] px-4 h-11 text-[14px]">{x.pattern}<button onClick={() => act(async () => { await supabase.from("mk_blocked_senders").delete().eq("pattern", x.pattern); })} className="text-[13px] underline">Unblock</button></div>)}
          {!blocked.length && <p className="text-[14px] text-[#6e6e73]">No blocked senders.</p>}
        </div>
      )}
      {tab === "dropped" && (
        <div>
          <p className="text-[14px] text-[#6e6e73] mb-3">Messages refused in the last 30 days: unknown mailbox or blocked sender. Nothing here was delivered to anyone.</p>
          <div className="divide-y divide-black/[.06] text-[14px]">
            {drop.map((d) => <div key={d.id} className="py-2.5 flex flex-wrap gap-x-4"><span className="font-medium min-w-[180px]">{d.from_email}</span><span className="text-[#6e6e73] flex-1 min-w-0 truncate">to {d.to_email} · {d.subject || "(no subject)"}</span><span className="text-[#6e6e73]">{d.reason} · {new Date(d.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div>)}
            {!drop.length && <p className="py-4 text-[#6e6e73]">Nothing refused yet.</p>}
          </div>
        </div>
      )}
    </Modal>
  );
}
