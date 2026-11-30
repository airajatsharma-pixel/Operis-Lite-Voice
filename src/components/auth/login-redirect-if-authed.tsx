"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";

/** Sends users who already have a session away from /login. */
export function LoginRedirectIfAuthed() {
  const router = useRouter();
  const { session, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading || !session) return;
    router.replace("/voice");
  }, [session, isLoading, router]);

  return null;
}
