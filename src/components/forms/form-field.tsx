import { cn } from "@/lib/utils";

interface FormFieldProps {
  label?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
}

export function FormField({ label, error, children, className, htmlFor }: FormFieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {label ? (
        <label htmlFor={htmlFor} className="block text-label-md text-slate-900">
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-label-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
