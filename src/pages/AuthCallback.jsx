import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";

// OAuth (Google) returns here; everyone then goes to the portal, which routes by role.
export default function AuthCallback() {
  const navigate = useNavigate();
  useEffect(() => {
    let done = false;
    const go = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (done) return;
      if (session?.user) { done = true; navigate("/portal", { replace: true }); }
    };
    const { data: l } = supabase.auth.onAuthStateChange(go);
    go();
    const t = setTimeout(() => { if (!done) navigate("/login", { replace: true }); }, 8000);
    return () => { done = true; clearTimeout(t); l.subscription.unsubscribe(); };
  }, [navigate]);
  return <div className="min-h-screen flex items-center justify-center text-[#b9b9be]">Signing you in…</div>;
}
