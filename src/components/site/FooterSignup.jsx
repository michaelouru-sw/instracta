import { attribution } from "@/lib/attribution";
import { useState } from "react";

// One-field newsletter signup. Posts to the "evidence-updates" form in the portal (double opt-in).
export default function FooterSignup() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [st, setSt] = useState("idle");
  const [msg, setMsg] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setSt("sending");
    try {
      const r = await fetch("/api/mk-public", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "subscribe", form: "evidence-updates", email, consent, fields: {}, hp: "", attrib: attribution() }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) { setSt("done"); setMsg(d.message || "Thanks. Please check your inbox to confirm."); } else { setSt("error"); setMsg(d.error || "Something went wrong. Please try again."); }
    } catch { setSt("error"); setMsg("Something went wrong. Please try again."); }
  };
  if (st === "done") return <p className="text-[14px] text-[#1A2B4A] font-medium">{msg}</p>;
  return (
    <form onSubmit={submit} className="max-w-sm">
      <h4 className="text-[#1d1d1f] text-[13px] font-semibold mb-3">Evidence, once a month</h4>
      <div className="flex gap-2">
        <input required type="email" aria-label="Email address" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="flex-1 min-w-0 h-10 rounded-full bg-white px-4 text-[14px] border border-black/10" />
        <button disabled={st === "sending"} className="h-10 px-5 rounded-full bg-[#1A2B4A] text-white text-[14px] font-medium disabled:opacity-60">Subscribe</button>
      </div>
      <label className="mt-2 flex gap-2 items-start text-[12px] text-[#6e6e73]"><input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />I agree to receive emails from Instracta. I can unsubscribe at any time.</label>
      {st === "error" && <p role="alert" className="mt-2 text-[12px] text-red-600">{msg}</p>}
    </form>
  );
}
