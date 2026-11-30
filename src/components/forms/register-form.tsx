"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, Loader2, Lock, Mail, User, UserCircle } from "lucide-react";
import { USER_ROLES } from "@/constants/auth";
import { AuthInputWrapper } from "@/components/forms/auth-input-wrapper";
import { FormField } from "@/components/forms/form-field";
import { registerSchema, type RegisterFormValues } from "@/lib/validations/register";
import { registerUser } from "@/services/auth";
import type { UserRole } from "@/types/auth";
import { cn } from "@/lib/utils";

interface RegisterFormProps {
  onRegistered?: (email: string) => void;
  onSwitchToSignIn: () => void;
}

export function RegisterForm({ onRegistered, onSwitchToSignIn }: RegisterFormProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      role: "OT Coordinator",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    setFormNotice(null);
    setIsSubmitting(true);

    try {
      const result = await registerUser({
        fullName: values.fullName,
        email: values.email,
        role: values.role as UserRole,
        password: values.password,
      });

      if (!result.success) {
        setFormError(result.error);
        return;
      }

      if (result.needsEmailConfirmation) {
        setFormNotice(
          "Account created for " +
            result.user.email +
            ". Check your inbox for a confirmation link, then sign in."
        );
        onRegistered?.(result.user.email);
        onSwitchToSignIn();
        return;
      }

      onRegistered?.(result.user.email);
      router.push("/voice");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-labelledby="tab-register"
    >
      {formNotice ? (
        <p
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-body-sm text-emerald-800"
          role="status"
        >
          {formNotice}
        </p>
      ) : null}

      {formError ? (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-body-sm text-red-800"
          role="alert"
        >
          {formError}
        </p>
      ) : null}

      <FormField label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
        <AuthInputWrapper>
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500 group-focus-within:text-operis-primary">
            <User className="h-5 w-5" aria-hidden />
          </div>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Dr. Sarah Chen"
            className="relative z-0 block h-12 w-full border-none bg-white py-2 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
            aria-invalid={!!errors.fullName}
            {...register("fullName")}
          />
        </AuthInputWrapper>
      </FormField>

      <FormField label="Work email" htmlFor="register-email" error={errors.email?.message}>
        <AuthInputWrapper>
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3 text-slate-500 group-focus-within:text-operis-primary">
            <Mail className="h-5 w-5" aria-hidden />
          </div>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="clinician@hospital.edu"
            className="relative z-0 block h-12 w-full border-none bg-white py-2 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
        </AuthInputWrapper>
      </FormField>

      <FormField label="Role" htmlFor="role" error={errors.role?.message}>
        <AuthInputWrapper>
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500 group-focus-within:text-operis-primary">
            <UserCircle className="h-5 w-5" aria-hidden />
          </div>
          <select
            id="role"
            className="relative z-0 block h-12 w-full cursor-pointer appearance-none border-none bg-white py-2 pl-10 pr-8 text-base text-slate-900 focus:outline-none focus:ring-0"
            aria-invalid={!!errors.role}
            {...register("role")}
          >
            {USER_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </AuthInputWrapper>
      </FormField>

      <FormField label="Password" htmlFor="register-password" error={errors.password?.message}>
        <AuthInputWrapper>
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500 group-focus-within:text-operis-primary">
            <Lock className="h-5 w-5" aria-hidden />
          </div>
          <input
            id="register-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className="relative z-0 block h-12 w-full border-none bg-white py-2 pl-10 pr-10 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 z-10 flex items-center pr-3 text-slate-500 hover:text-slate-900 focus:outline-none"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </AuthInputWrapper>
      </FormField>

      <FormField
        label="Confirm password"
        htmlFor="confirmPassword"
        error={errors.confirmPassword?.message}
      >
        <AuthInputWrapper>
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500 group-focus-within:text-operis-primary">
            <Lock className="h-5 w-5" aria-hidden />
          </div>
          <input
            id="confirmPassword"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            placeholder="••••••••"
            className="relative z-0 block h-12 w-full border-none bg-white py-2 pl-10 pr-10 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 z-10 flex items-center pr-3 text-slate-500 hover:text-slate-900 focus:outline-none"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
          >
            {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </AuthInputWrapper>
      </FormField>

      <button
        type="submit"
        disabled={isSubmitting}
        className="group relative mt-1 flex h-12 w-full items-center justify-center rounded-lg bg-operis-primary-container text-operis-on-primary shadow-sm transition-colors hover:bg-operis-primary-fixed-variant disabled:cursor-not-allowed disabled:opacity-80"
      >
        <span className="text-label-md transition-transform duration-200 group-hover:-translate-y-px">
          Create Account
        </span>
        {isSubmitting ? (
          <Loader2 className="absolute right-4 h-5 w-5 animate-spin" aria-hidden />
        ) : null}
      </button>

      <p className="text-center text-body-sm text-slate-600">
        Already registered?{" "}
        <button
          type="button"
          onClick={onSwitchToSignIn}
          className={cn(
            "font-medium text-operis-primary underline-offset-2 hover:text-operis-primary-fixed-variant hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-operis-primary"
          )}
        >
          Sign in
        </button>
      </p>
    </form>
  );
}
