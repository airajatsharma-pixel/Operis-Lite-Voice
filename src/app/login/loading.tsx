import { Skeleton } from "@/components/ui/skeleton";

export default function LoginLoading() {
  return (
    <div
      className="flex min-h-screen min-h-[100dvh] items-center justify-center bg-operis-background p-margin-mobile"
      role="status"
      aria-label="Loading login"
    >
      <div className="w-full max-w-md space-y-4 rounded-xl border bg-white p-8 shadow-clinical">
        <Skeleton className="mx-auto h-16 w-16 rounded-lg" />
        <Skeleton className="mx-auto h-8 w-32" />
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
    </div>
  );
}
