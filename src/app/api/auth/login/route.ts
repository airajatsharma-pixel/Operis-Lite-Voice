import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type LoginBody = {
  email?: string;
  password?: string;
};

export async function POST(request: Request) {
  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  const password = body.password;

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    const lower = error.message.toLowerCase();
    const message = lower.includes("invalid login credentials")
      ? "Incorrect email or password. Please try again."
      : lower.includes("email not confirmed")
        ? "Please confirm your email before signing in. Check your inbox."
        : error.message;

    return NextResponse.json({ error: message }, { status: 401 });
  }

  if (!data.user) {
    return NextResponse.json(
      { error: "Sign in failed. Please try again." },
      { status: 401 }
    );
  }

  return NextResponse.json({ ok: true, userId: data.user.id });
}
