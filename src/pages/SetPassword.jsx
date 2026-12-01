import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import AuthShell, { authInput, authBtn } from "@/components/AuthShell";
import { useAuth } from "@/lib/AuthContext";

// Landing page for invitation and password-reset links.
export default function SetPassword() {
  const { user, loading, setPassword } = useAuth();
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (pw !== pw2) return setError("The two passwords do not match.");
    setError(""); setBusy(true);
    try { await setPassword(pw); navigate("/portal", { replace: true }); }
    catch (err) { setError(err.message || "Could not set the password."); }
    finally { setBusy(false); }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-[#a1a1a6]">Checking your link…</div>;
  if (!user) return <AuthShell title="This link has expired" sub="Ask for a new reset link from the sign-in page, or ask our team to resend your invitation."><span /></AuthShell>;
  return (
    <AuthShell title="Set your password" sub={`Signed in as ${user.email}.`}>
      <form onSubmit={submit} className="space-y-5">
        <label className="block text-sm font-medium">New password<input type="password" required minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={authInput} /></label>
        <label className="block text-sm font-medium">Repeat password<input type="password" required minLength={8} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} className={authInput} /></label>
        {error && <p className="text-sm text-[#dc2626]">{error}</p>}
        <button type="submit" disabled={busy} className={authBtn}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save and continue"}</button>
      </form>
    </AuthShell>
  );
}
