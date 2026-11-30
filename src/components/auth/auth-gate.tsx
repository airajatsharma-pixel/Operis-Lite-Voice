"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session, isLoading, refresh } = useAuth();
  const [status, setStatus] = useState<"checking" | "authed" | "denied">("checking");
  const [rechecked, setRechecked] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    if (session) {
      setStatus("authed");
      return;
    }

    if (!rechecked) {
      void refresh().then(() => {
        setRechecked(true);
      });
      return;
    }

    setStatus("denied");
    router.replace("/login");
  }, [session, isLoading, rechecked, refresh, router]);

  if (isLoading || status === "checking") {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status">
        <p className="text-sm text-muted-foreground">Loading workspace…</p>
      </div>
    );
  }

  if (status === "denied") {
    return null;
  }

  return <>{children}</>;
}
