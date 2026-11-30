import type { AuthSession } from "@/services/auth";

/** Synthetic identity for the public voice demo. Not a real account or patient. */
export const DEMO_SESSION: AuthSession = {
  id: "hackathon-demo",
  email: "judge@operis-demo.local",
  fullName: "Hackathon Judge",
  role: "OT Coordinator",
  initials: "HJ",
};
