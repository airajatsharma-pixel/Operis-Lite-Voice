import { createClient } from "@/lib/supabase/client";
import { initialsFromName } from "@/lib/names";
import type { RegisteredUser, UserRole } from "@/types/auth";

export type AuthSession = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  initials: string;
};

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please try again.";
  }
  if (
    lower.includes("user already registered") ||
    lower.includes("already been registered") ||
    lower.includes("already exists")
  ) {
    return "An account with this email already exists. Please sign in.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email before signing in. Check your inbox.";
  }
  return message;
}

async function fetchProfile(userId: string): Promise<{
  fullName: string;
  role: UserRole;
} | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;

  return {
    fullName: data.full_name,
    role: data.role as UserRole,
  };
}

export async function getSession(): Promise<AuthSession | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return null;

  const profile = await fetchProfile(user.id);

  const fullName =
    profile?.fullName ??
    (user.user_metadata?.full_name as string | undefined) ??
    user.email.split("@")[0];

  const role =
    profile?.role ??
    (user.user_metadata?.role as UserRole | undefined) ??
    "OT Coordinator";

  return {
    id: user.id,
    email: user.email,
    fullName,
    role,
    initials: initialsFromName(fullName),
  };
}

export async function registerUser(
  input: Omit<RegisteredUser, "id" | "createdAt">
): Promise<
  | { success: true; user: RegisteredUser; needsEmailConfirmation?: boolean }
  | { success: false; error: string }
> {
  const supabase = createClient();
  const normalizedEmail = input.email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        role: input.role,
      },
    },
  });

  if (error) {
    return { success: false, error: mapAuthError(error.message) };
  }

  // With email confirmation enabled, Supabase may return no user/session on signup
  // (anti-enumeration) even though the account was created and a confirmation email was sent.
  if (!data.user) {
    return {
      success: true,
      user: {
        id: "",
        fullName: input.fullName.trim(),
        email: normalizedEmail,
        role: input.role,
        password: "",
        createdAt: new Date().toISOString(),
      },
      needsEmailConfirmation: true,
    };
  }

  const user: RegisteredUser = {
    id: data.user.id,
    fullName: input.fullName.trim(),
    email: normalizedEmail,
    role: input.role,
    password: "",
    createdAt: data.user.created_at,
  };

  if (!data.session) {
    return { success: true, user, needsEmailConfirmation: true };
  }

  return { success: true, user };
}

export async function signInUser(
  email: string,
  password: string
): Promise<
  { success: true; user: RegisteredUser } | { success: false; error: string }
> {
  const supabase = createClient();
  const normalizedEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) {
    return { success: false, error: mapAuthError(error.message) };
  }

  if (!data.user) {
    return { success: false, error: "Sign in failed. Please try again." };
  }

  const profile = await fetchProfile(data.user.id);
  const fullName =
    profile?.fullName ??
    (data.user.user_metadata?.full_name as string | undefined) ??
    normalizedEmail.split("@")[0];

  const user: RegisteredUser = {
    id: data.user.id,
    fullName,
    email: normalizedEmail,
    role:
      profile?.role ??
      (data.user.user_metadata?.role as UserRole | undefined) ??
      "OT Coordinator",
    password: "",
    createdAt: data.user.created_at,
  };

  return { success: true, user };
}

export async function clearSession() {
  const supabase = createClient();
  await supabase.auth.signOut();
}

export async function requestPasswordReset(
  email: string
): Promise<{ success: true } | { success: false; error: string }> {
  const supabase = createClient();
  const normalizedEmail = email.trim().toLowerCase();
  const redirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/login`
      : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo,
  });

  if (error) {
    return { success: false, error: mapAuthError(error.message) };
  }

  return { success: true };
}

export async function updatePassword(
  newPassword: string
): Promise<{ success: true } | { success: false; error: string }> {
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });

  if (error) {
    return { success: false, error: mapAuthError(error.message) };
  }

  return { success: true };
}
