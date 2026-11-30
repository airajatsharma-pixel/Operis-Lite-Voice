"use client";

import { cn } from "@/lib/utils";
import type { AuthMode } from "@/types/auth";

interface AuthModeToggleProps {
  mode: AuthMode;
  onChange: (mode: AuthMode) => void;
}

export function AuthModeToggle({ mode, onChange }: AuthModeToggleProps) {
  return (
    <div
      className="flex rounded-lg bg-operis-surface-container-low p-1"
      role="tablist"
      aria-label="Authentication mode"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === "sign-in"}
        aria-controls="auth-panel"
        id="tab-sign-in"
        onClick={() => onChange("sign-in")}
        className={cn(
          "flex-1 rounded-md py-2 text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-operis-primary",
          mode === "sign-in"
            ? "bg-operis-surface-container-lowest text-operis-primary shadow-sm"
            : "text-operis-on-surface-variant hover:text-operis-on-surface"
        )}
      >
        Sign In
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === "register"}
        aria-controls="auth-panel"
        id="tab-register"
        onClick={() => onChange("register")}
        className={cn(
          "flex-1 rounded-md py-2 text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-operis-primary",
          mode === "register"
            ? "bg-operis-surface-container-lowest text-operis-primary shadow-sm"
            : "text-operis-on-surface-variant hover:text-operis-on-surface"
        )}
      >
        Register
      </button>
    </div>
  );
}
