import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase";

const AuthContext = createContext(null);

// One account system for everyone. The user's ROLE (admin | funder | subscriber) lives on their
// profile row and is enforced by database policies; the UI only reads it to choose what to show.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(supabaseConfigured);

  const load = useCallback(async (u) => {
    if (!u) { setProfile(null); setOrgs([]); return; }
    const [{ data: p }, { data: m }] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email, role, status").eq("id", u.id).maybeSingle(),
      supabase.from("org_members").select("org:organisations(id, name, type)").eq("user_id", u.id),
    ]);
    if (p?.status === "suspended") {
      await supabase.auth.signOut();
      setUser(null); setProfile(null); setOrgs([]);
      return;
    }
    setProfile(p);
    setOrgs((m || []).map((r) => r.org).filter(Boolean));
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) { setLoading(false); return; }
    let live = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!live) return;
      setUser(session?.user ?? null);
      await load(session?.user);
      if (live) setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      // Defer: calling Supabase inside this callback can deadlock the client.
      setTimeout(() => load(session?.user), 0);
    });
    return () => { live = false; listener.subscription.unsubscribe(); };
  }, [load]);

  const need = () => { if (!supabaseConfigured) throw new Error("Accounts are not configured on this site yet."); };

  const signUp = async ({ email, password, fullName }) => {
    need();
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    if (error) throw error;
    return data;
  };
  const signIn = async ({ email, password }) => {
    need();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };
  const signOut = async () => { if (supabaseConfigured) await supabase.auth.signOut(); };
  const signInWithGoogle = async () => {
    need();
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback` } });
    if (error) throw error;
  };
  const sendReset = async (email) => {
    need();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/set-password` });
    if (error) throw error;
  };
  const setPassword = async (password) => {
    need();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  };

  const role = profile?.role || null;
  return (
    <AuthContext.Provider value={{
      user, profile, orgs, org: orgs[0] || null, role, isAdmin: role === "admin",
      loading, signUp, signIn, signOut, signInWithGoogle, sendReset, setPassword, refresh: () => load(user), supabaseConfigured,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
