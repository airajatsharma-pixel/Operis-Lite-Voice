export type UserRole =
  | "OT Coordinator"
  | "Surgeon"
  | "Anesthesiologist"
  | "OT Nurse"
  | "Hospital Admin";

export interface RegisteredUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  /** Mock only — replace with hashed server-side credentials in production. */
  password: string;
  createdAt: string;
}

export type AuthMode = "sign-in" | "register";
