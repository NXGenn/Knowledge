import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { auth } from "./supabase";
import type { Profile, Session } from "./types";

type AuthState = {
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: { email: string; password: string; full_name: string; phone?: string }) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, "full_name" | "phone">>) => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const s = await auth.getSession();
      setSession(s);
      setLoading(false);
    })();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const s = await auth.signIn(email, password);
    setSession(s);
  }, []);

  const signUp = useCallback(
    async (input: { email: string; password: string; full_name: string; phone?: string }) => {
      const s = await auth.signUp(input);
      setSession(s);
    },
    []
  );

  const signOut = useCallback(async () => {
    await auth.signOut();
    setSession(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Pick<Profile, "full_name" | "phone">>) => {
      const s = await auth.updateProfile(patch);
      setSession(s);
    },
    []
  );

  const value = useMemo(
    () => ({ session, loading, signIn, signUp, signOut, updateProfile }),
    [session, loading, signIn, signUp, signOut, updateProfile]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
