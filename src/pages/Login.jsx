import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import GoogleButton from "@/components/GoogleButton";
import AuthShell, { authInput, authBtn } from "@/components/AuthShell";
import { useAuth } from "@/lib/AuthContext";

// The single sign-in for admins, funders and subscribers. Where they land is decided by their role.
export default function Login() {
  const { signIn, sendReset } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || "/portal";
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setNote(""); setBusy(true);
    try {
      if (mode === "reset") {
        await sendReset(form.email);
        setNote("If that email has an account, a reset link is on its way.");
      } else {
        await signIn(form);
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally { setBusy(false); }
  };

  return (
    <AuthShell
      title={mode === "reset" ? "Reset your password" : "Sign in"}
      sub={mode === "reset" ? "We will email you a link to set a new one." : "Funders, subscribers and the Instracta team."}
      foot={<>New here? <Link to="/signup" className="text-[#1A2B4A] font-medium hover:underline">Create a subscriber account</Link>. Funders are invited by our team.</>}
    >
      {mode === "login" && (
        <>
          <GoogleButton label="Continue with Google" />
          <div className="my-6 flex items-center gap-3"><div className="h-px flex-1 bg-black/10" /><span className="text-xs uppercase tracking-wide text-[#a1a1a6]">or</span><div className="h-px flex-1 bg-black/10" /></div>
        </>
      )}
      <form onSubmit={submit} className="space-y-5">
        <label className="block text-sm font-medium text-[#1d1d1f]">Email
          <input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={authInput} />
        </label>
        {mode === "login" && (
          <label className="block text-sm font-medium text-[#1d1d1f]">
            <span className="flex justify-between">Password<button type="button" onClick={() => { setMode("reset"); setError(""); }} className="text-[#6e6e73] font-normal hover:underline">Forgot?</button></span>
            <input type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={authInput} />
          </label>
        )}
        {error && <p className="text-sm text-[#dc2626]">{error}</p>}
        {note && <p className="text-sm text-[#16714a]">{note}</p>}
        <button type="submit" disabled={busy} className={authBtn}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : mode === "reset" ? "Send reset link" : "Sign in"}
        </button>
        {mode === "reset" && <button type="button" onClick={() => setMode("login")} className="w-full text-sm text-[#6e6e73] hover:underline">Back to sign in</button>}
      </form>
    </AuthShell>
  );
}
