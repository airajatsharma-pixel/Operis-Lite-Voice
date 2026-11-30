"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { AuthInputWrapper } from "@/components/forms/auth-input-wrapper";
import { FormField } from "@/components/forms/form-field";
import { loginSchema, type LoginFormValues } from "@/lib/validations/login";
import { ForgotPasswordDialog } from "@/components/forms/forgot-password-dialog";
import { useAuth } from "@/components/providers/auth-provider";
import { cn } from "@/lib/utils";

interface SignInFormProps {
  defaultEmail?: string;
  onSwitchToRegister: () => void;
}

export function SignInForm({ defaultEmail = "", onSwitchToRegister }: SignInFormProps) {
  const { refresh } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: defaultEmail,
      password: "",
    },
  });

  useEffect(() => {
    reset({ email: defaultEmail, password: "" });
  }, [defaultEmail, reset]);

  const emailValue = watch("email");

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email,
          password: values.password,
        }),
      });

      const payload = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !payload.ok) {
        setFormError(payload.error ?? "Sign in failed. Please try again.");
        return;
      }

      await refresh();
      window.location.assign("/voice");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-labelledby="tab-sign-in"
    >
      {formError ? (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-body-sm text-red-800"
          role="alert"
        >
          {formError}
        </p>
      ) : null}

      <FormField label="Email" htmlFor="email" error={errors.email?.message}>
        <AuthInputWrapper>
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3 text-slate-500 transition-colors group-focus-within:text-operis-primary">
            <Mail className="h-5 w-5" aria-hidden />
          </div>
          <input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            placeholder="clinician@hospital.edu"
            className="relative z-0 block h-12 w-full border-none bg-white py-2 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
        </AuthInputWrapper>
      </FormField>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="password" className="block text-label-md text-slate-900">
            Password
          </label>
          <button
            type="button"
            onClick={() => setForgotPasswordOpen(true)}
            className="text-label-sm text-operis-primary transition-colors hover:text-operis-primary-fixed-variant hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-operis-primary focus-visible:ring-offset-2"
          >
            Forgot password?
          </button>
        </div>
        <FormField error={errors.password?.message}>
          <AuthInputWrapper>
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3 text-slate-500 transition-colors group-focus-within:text-operis-primary">
              <Lock className="h-5 w-5" aria-hidden />
            </div>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="relative z-0 block h-12 w-full border-none bg-white py-2 pl-10 pr-10 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 z-10 flex items-center pr-3 text-slate-500 transition-colors hover:text-slate-900 focus:outline-none"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" aria-hidden />
              ) : (
                <Eye className="h-5 w-5" aria-hidden />
              )}
            </button>
          </AuthInputWrapper>
        </FormField>
        <p className="mt-2 text-body-sm text-slate-500">
          Sign in with the email and password for your Operis account.
        </p>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="group relative mt-2 flex h-12 w-full items-center justify-center overflow-hidden rounded-lg bg-operis-primary-container text-operis-on-primary shadow-sm transition-colors hover:bg-operis-primary-fixed-variant disabled:cursor-not-allowed disabled:opacity-80"
      >
        <span className="text-label-md transition-transform duration-200 group-hover:-translate-y-px">
          {isSubmitting ? "Signing in…" : "Secure Sign In"}
        </span>
        {isSubmitting ? (
          <Loader2 className="absolute right-4 h-5 w-5 animate-spin" aria-hidden />
        ) : null}
      </button>

      <p className="text-center text-body-sm text-slate-600">
        First time here?{" "}
        <button
          type="button"
          onClick={onSwitchToRegister}
          className={cn(
            "font-medium text-operis-primary underline-offset-2 hover:text-operis-primary-fixed-variant hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-operis-primary"
          )}
        >
          Create an account
        </button>
      </p>

      <ForgotPasswordDialog
        open={forgotPasswordOpen}
        onOpenChange={setForgotPasswordOpen}
        defaultEmail={emailValue || defaultEmail}
      />
    </form>
  );
}
