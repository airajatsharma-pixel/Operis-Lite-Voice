"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DEMO_SESSION } from "@/lib/demo/session";
import { createClient } from "@/lib/supabase/client";
import { getSession, type AuthSession } from "@/services/auth";

type AuthContextValue = {
  session: AuthSession | null;
  isLoading: boolean;
  demoMode: boolean;
  refresh: () => Promise<AuthSession | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  demoMode,
  children,
}: {
  demoMode: boolean;
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<AuthSession | null>(demoMode ? DEMO_SESSION : null);
  const [isLoading, setIsLoading] = useState(!demoMode);

  const refresh = useCallback(async () => {
    if (demoMode) {
      setSession(DEMO_SESSION);
      return DEMO_SESSION;
    }
    const next = await getSession();
    setSession(next);
    return next;
  }, [demoMode]);

  useEffect(() => {
    if (demoMode) return;

    let mounted = true;

    void (async () => {
      const next = await getSession();
      if (mounted) {
        setSession(next);
        setIsLoading(false);
      }
    })();

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refresh().then(() => {
        if (mounted) setIsLoading(false);
      });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [demoMode, refresh]);

  const value = useMemo(
    () => ({ session, isLoading, demoMode, refresh }),
    [session, isLoading, demoMode, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
