"use client";

import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, Mail, X } from "lucide-react";
import { AuthInputWrapper } from "@/components/forms/auth-input-wrapper";
import { FormField } from "@/components/forms/form-field";
import {
  forgotPasswordEmailSchema,
  type ForgotPasswordEmailValues,
} from "@/lib/validations/forgot-password";
import { requestPasswordReset } from "@/services/auth";
import { cn } from "@/lib/utils";

type Step = "request" | "success";

interface ForgotPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEmail?: string;
}

export function ForgotPasswordDialog({
  open,
  onOpenChange,
  defaultEmail = "",
}: ForgotPasswordDialogProps) {
  const [step, setStep] = useState<Step>("request");
  const [sentEmail, setSentEmail] = useState(defaultEmail);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailForm = useForm<ForgotPasswordEmailValues>({
    resolver: zodResolver(forgotPasswordEmailSchema),
    defaultValues: { email: defaultEmail },
  });

  useEffect(() => {
    if (!open) return;
    setStep("request");
    setSentEmail(defaultEmail);
    setFormError(null);
    emailForm.reset({ email: defaultEmail });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when dialog opens
  }, [open, defaultEmail]);

  const handleRequestReset = async (values: ForgotPasswordEmailValues) => {
    setFormError(null);
    setIsSubmitting(true);

    try {
      const result = await requestPasswordReset(values.email);

      if (!result.success) {
        setFormError(result.error);
        return;
      }

      setSentEmail(values.email.trim().toLowerCase());
      setStep("success");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2",
            "rounded-xl border border-operis-surface-container-high bg-white p-6 shadow-clinical",
            "focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          )}
          aria-describedby="forgot-password-description"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-headline-lg text-operis-primary">
                {step === "success" ? "Check your email" : "Forgot password"}
              </Dialog.Title>
              <Dialog.Description
                id="forgot-password-description"
                className="mt-1 text-body-sm text-slate-600"
              >
                {step === "request" &&
                  "Enter your work email and we will send a password reset link."}
                {step === "success" &&
                  "If an account exists for that address, a reset link is on its way."}
              </Dialog.Description>
            </div>
            <Dialog.Close
              type="button"
              className="rounded-md p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-operis-primary"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>

          {formError ? (
            <p
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-body-sm text-red-800"
              role="alert"
            >
              {formError}
            </p>
          ) : null}

          {step === "request" ? (
            <form
              className="flex flex-col gap-4"
              onSubmit={emailForm.handleSubmit(handleRequestReset)}
              noValidate
            >
              <FormField
                label="Work email"
                htmlFor="forgot-email"
                error={emailForm.formState.errors.email?.message}
              >
                <AuthInputWrapper>
                  <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3 text-slate-500 group-focus-within:text-operis-primary">
                    <Mail className="h-5 w-5" aria-hidden />
                  </div>
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    placeholder="clinician@hospital.edu"
                    className="relative z-0 block h-12 w-full border-none bg-white py-2 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
                    {...emailForm.register("email")}
                  />
                </AuthInputWrapper>
              </FormField>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-11 w-full items-center justify-center rounded-lg bg-operis-primary-container text-operis-on-primary text-label-md transition-colors hover:bg-operis-primary-fixed-variant disabled:opacity-80"
              >
                {isSubmitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                ) : (
                  "Send reset link"
                )}
              </button>
            </form>
          ) : null}

          {step === "success" ? (
            <div className="flex flex-col gap-4">
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-body-sm text-emerald-800">
                We sent instructions to <strong>{sentEmail}</strong>. Open the link in
                that email to set a new password, then return here to sign in.
              </p>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-11 w-full rounded-lg bg-operis-primary-container text-operis-on-primary text-label-md transition-colors hover:bg-operis-primary-fixed-variant"
              >
                Back to sign in
              </button>
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
