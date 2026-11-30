import type { UserRole } from "@/types/auth";

export const USER_ROLES: UserRole[] = [
  "OT Coordinator",
  "Surgeon",
  "Anesthesiologist",
  "OT Nurse",
  "Hospital Admin",
];

export const AUTH_STORAGE_KEY = "operis-registered-users";
