"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Menu, Search, Zap } from "lucide-react";
import { CLINICIAN_AVATAR_URL } from "@/constants/branding";
import { siteConfig } from "@/config/site";
import { useAuth } from "@/components/providers/auth-provider";
import { clearSession } from "@/services/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUiStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";

export function AppTopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const searchPlaceholder = "Search workflow or ask AI...";
  const { setSidebarMobileOpen } = useUiStore();
  const { session, demoMode } = useAuth();

  const displayName = session?.fullName ?? "Dr. Sarah Jenkins";

  const handleSignOut = async () => {
    if (demoMode) return;
    await clearSession();
    router.push("/login");
  };

  const voiceChrome = pathname === "/voice";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-16 w-full items-center justify-between px-4 md:px-margin-desktop",
        voiceChrome
          ? "border-b border-white/5 bg-[#020617]/80 text-white backdrop-blur"
          : "border-b border-operis-outline-variant bg-operis-background shadow-sm"
      )}
    >
      <div className="flex items-center gap-2 md:hidden">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarMobileOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <span
          className={cn(
            "text-headline-md font-bold",
            voiceChrome ? "text-white" : "text-operis-primary"
          )}
        >
          {siteConfig.name}
        </span>
      </div>

      {pathname === "/voice" ? (
        <div className="hidden flex-1 md:block" />
      ) : (
        <div className="relative hidden max-w-md flex-1 items-center md:flex">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <Input
            type="search"
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-full border-operis-outline-variant bg-operis-surface-container-low pl-10 text-body-sm focus-visible:ring-operis-primary"
            aria-label="Search workflow or ask AI"
          />
        </div>
      )}

      <div className="ml-auto flex items-center gap-2 md:gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full text-slate-600 hover:bg-operis-surface-container-high"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-operis-error ring-2 ring-white" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="rounded-full text-operis-primary hover:bg-operis-surface-container-high"
          aria-label="Quick actions"
        >
          <Zap className="h-5 w-5" />
        </Button>

        <div className="mx-1 hidden h-6 w-px bg-operis-outline-variant/30 md:block" />

        <button
          type="button"
          onClick={handleSignOut}
          disabled={demoMode}
          className="flex items-center gap-2.5 rounded-full px-2 py-1 transition-all hover:bg-operis-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-operis-primary disabled:cursor-default disabled:hover:bg-transparent"
          aria-label={demoMode ? "Hackathon demo session" : "Sign out"}
        >
          <span className="hidden text-label-md font-semibold text-slate-900 lg:block">
            {displayName}
          </span>
          <div className="relative h-8 w-8 overflow-hidden rounded-full border border-operis-outline-variant bg-operis-primary/10">
            <Image
              src={CLINICIAN_AVATAR_URL}
              alt=""
              fill
              className="object-cover"
              sizes="32px"
            />
          </div>
        </button>
      </div>
    </header>
  );
}
