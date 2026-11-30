import { cn } from "@/lib/utils";

export function AuthInputWrapper({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded border border-operis-outline-variant bg-white focus-within:outline focus-within:outline-2 focus-within:outline-operis-primary focus-within:outline-offset-[-2px]",
        className
      )}
    >
      {children}
    </div>
  );
}
