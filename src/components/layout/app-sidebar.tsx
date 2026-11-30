"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HelpCircle, LogOut } from "lucide-react";
import { mainNavigation } from "@/constants/navigation";
import { siteConfig } from "@/config/site";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/auth-provider";
import { clearSession } from "@/services/auth";

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { demoMode } = useAuth();
  const voiceChrome = pathname === "/voice";

  const handleLogout = async () => {
    if (demoMode) return;
    await clearSession();
    router.push("/login");
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-50 hidden h-full w-64 flex-col gap-2 border-r p-4 md:flex",
        voiceChrome
          ? "border-white/10 bg-[#071428]"
          : "border-operis-outline-variant bg-operis-surface-container-low"
      )}
      aria-label="Main navigation"
    >
      <div className="mb-4 flex items-center gap-3 px-4 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-operis-primary text-lg font-bold text-white">
          O
        </div>
        <div className="min-w-0">
          <h1
            className={cn(
              "mb-1 text-base font-bold leading-none tracking-tight",
              voiceChrome ? "text-white" : "text-operis-primary"
            )}
          >
            {siteConfig.name}
          </h1>
          <p className={cn("text-label-sm", voiceChrome ? "text-slate-400" : "text-slate-600")}>
            {siteConfig.subtitle}
          </p>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <nav className="space-y-1 pr-2">
          {mainNavigation.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-4 py-2.5 text-label-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-operis-primary",
                  isActive
                    ? voiceChrome
                      ? "bg-sky-500/20 font-bold text-sky-200 shadow-sm"
                      : "scale-[0.98] bg-operis-primary-container font-bold text-operis-on-primary-container shadow-sm"
                    : voiceChrome
                      ? "text-slate-300 hover:bg-white/5"
                      : "text-slate-600 hover:bg-operis-surface-container-high"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      <div className="mt-auto space-y-2 pt-4">
        <div
          className={cn(
            "space-y-1 border-t pt-4",
            voiceChrome ? "border-white/10" : "border-operis-outline-variant/30"
          )}
        >
          <Link
            href="#"
            className={cn(
              "flex items-center gap-3 rounded-lg px-4 py-2 transition-all",
              voiceChrome
                ? "text-slate-300 hover:bg-white/5"
                : "text-slate-600 hover:bg-operis-surface-container-high"
            )}
          >
            <HelpCircle className="h-5 w-5" aria-hidden />
            <span className="text-label-md">Help Center</span>
          </Link>
          {demoMode ? null : (
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-operis-error transition-all hover:bg-red-50"
          >
            <LogOut className="h-5 w-5" aria-hidden />
            <span className="text-label-md">Log Out</span>
          </button>
          )}
        </div>
      </div>
    </aside>
  );
}
