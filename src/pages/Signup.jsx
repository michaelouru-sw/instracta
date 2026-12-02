import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import GoogleButton from "@/components/GoogleButton";
import AuthShell, { authInput, authBtn } from "@/components/AuthShell";
import { useAuth } from "@/lib/AuthContext";

// Public sign-up always creates a SUBSCRIBER account (enforced in the database, not here).
export default function Signup() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const d = await signUp(form);
      if (d.session) navigate("/portal", { replace: true });
      else setSent(true);
    } catch (err) {
      setError(err.message || "Could not create the account.");
    } finally { setBusy(false); }
  };

  if (sent) {
    return (
      <AuthShell title="Check your email" sub={`We sent a confirmation link to ${form.email}. Open it to finish creating your account.`}
        foot={<Link to="/login" className="text-[#1A2B4A] font-medium hover:underline">Back to sign in</Link>}><span /></AuthShell>
    );
  }
  return (
    <AuthShell title="Create an account" sub="For Instracta Author subscribers. Your licence keys and invoices live here."
      foot={<>Already have an account? <Link to="/login" className="text-[#1A2B4A] font-medium hover:underline">Sign in</Link></>}>
      <GoogleButton label="Sign up with Google" />
      <div className="my-6 flex items-center gap-3"><div className="h-px flex-1 bg-black/10" /><span className="text-xs uppercase tracking-wide text-[#515154]">or</span><div className="h-px flex-1 bg-black/10" /></div>
      <form onSubmit={submit} className="space-y-5">
        <label className="block text-sm font-medium">Full name<input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={authInput} /></label>
        <label className="block text-sm font-medium">Email<input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={authInput} /></label>
        <label className="block text-sm font-medium">Password<input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={authInput} /></label>
        {error && <p className="text-sm text-[#dc2626]">{error}</p>}
        <button type="submit" disabled={busy} className={authBtn}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create account"}</button>
      </form>
    </AuthShell>
  );
}
