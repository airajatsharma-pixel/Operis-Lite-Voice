"use client";

import { useState } from "react";
import { Stethoscope } from "lucide-react";
import { siteConfig } from "@/config/site";
import { AuthModeToggle } from "@/components/forms/auth-mode-toggle";
import { RegisterForm } from "@/components/forms/register-form";
import { SignInForm } from "@/components/forms/sign-in-form";
import type { AuthMode } from "@/types/auth";

export function AuthCard() {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [signInEmail, setSignInEmail] = useState("");

  const handleRegistered = (email: string) => {
    setSignInEmail(email);
    setMode("sign-in");
  };

  return (
    <div className="login-auth-card overflow-hidden rounded-xl border border-operis-surface-container-high bg-white shadow-clinical">
      <div className="relative flex flex-col items-center overflow-hidden border-b border-operis-surface-container p-8 pb-6 text-center">
        <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-transparent via-operis-primary-container to-transparent opacity-70" />
        <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-lg border border-operis-surface-container bg-operis-surface-container-low text-operis-primary-container shadow-sm">
          <Stethoscope className="h-8 w-8 text-operis-primary-container" aria-hidden />
        </div>
        <h1 className="mb-1 text-headline-xl tracking-tight text-operis-primary">
          {siteConfig.name}
        </h1>
        <p className="text-body-md text-slate-600">{siteConfig.subtitle}</p>
      </div>

      <div className="p-8 pt-6" id="auth-panel" role="tabpanel">
        <AuthModeToggle mode={mode} onChange={setMode} />

        <div className="mt-6">
          {mode === "sign-in" ? (
            <SignInForm
              defaultEmail={signInEmail}
              onSwitchToRegister={() => setMode("register")}
            />
          ) : (
            <RegisterForm
              onRegistered={handleRegistered}
              onSwitchToSignIn={() => setMode("sign-in")}
            />
          )}
        </div>
      </div>

      <div className="border-t border-operis-surface-container bg-operis-surface-container-low px-8 py-4 text-center">
        <p className="text-label-sm text-slate-600">
          {mode === "register"
            ? "Create your Operis account to access the workspace."
            : "Enter your registered email and password to continue."}
        </p>
      </div>
    </div>
  );
}
