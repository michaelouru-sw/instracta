import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { supabase } from "@/lib/supabase";
import { PageTitle, Panel, Field, inputCls, Btn, Badge } from "../../ui";
import { ROLES } from "../../registry";
import { PwaBar } from "../../pwa";

export default function Settings() {
  const { user, profile, org, role, refresh, sendReset } = useAuth();
  const [name, setName] = useState(profile?.full_name || "");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const saveName = async (e) => {
    e.preventDefault(); setBusy(true); setMsg("");
    const { error } = await supabase.from("profiles").update({ full_name: name }).eq("id", user.id);
    setBusy(false);
    if (error) return setMsg(error.message);
    await refresh(); setMsg("Saved.");
  };
  const reset = async () => { await sendReset(user.email); setMsg("A password link has been emailed to you."); };

  return (
    <>
      <PageTitle title="Settings" sub="Your account details." />
      <div className="grid lg:grid-cols-2 gap-5 max-w-4xl">
        <Panel title="App and alerts">
          <p className="text-[13px] text-[#6e6e73] mb-3">Install Instracta on your home screen and switch on alerts to get a count on the app icon for new mail and support replies.</p>
          <PwaBar boxes={[]} />
        </Panel>
        <Panel title="Profile">
          <form onSubmit={saveName} className="space-y-4">
            <Field label="Full name"><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
            <Field label="Email"><input value={user.email} disabled className={`${inputCls} opacity-60`} /></Field>
            <div className="flex items-center gap-3"><span className="text-[13px] text-[#6e6e73]">Role</span><Badge tone={role}>{ROLES[role]?.label || role}</Badge></div>
            {org && <p className="text-[13px] text-[#6e6e73]">Organisation: <span className="text-[#1d1d1f] font-medium">{org.name}</span></p>}
            <div className="flex items-center gap-3"><Btn type="submit" busy={busy}>Save</Btn>{msg && <span className="text-sm text-[#6e6e73]">{msg}</span>}</div>
          </form>
        </Panel>
        <Panel title="Password">
          <p className="text-[15px] text-[#6e6e73]">We will email you a secure link to choose a new password.</p>
          <Btn variant="ghost" className="mt-5" onClick={reset}>Email me a reset link</Btn>
        </Panel>
      </div>
    </>
  );
}
