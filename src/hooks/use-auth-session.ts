"use client";

import { useAuth } from "@/components/providers/auth-provider";

export function useAuthSession() {
  const { session } = useAuth();
  return session;
}
