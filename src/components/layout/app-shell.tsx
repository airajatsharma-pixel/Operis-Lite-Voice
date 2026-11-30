"use client";

import { usePathname } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopNav } from "@/components/layout/app-top-nav";
import { MobileSidebar } from "@/components/layout/mobile-sidebar";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const voiceChrome = pathname === "/voice";

  return (
    <div
      className={cn(
        "min-h-screen antialiased",
        voiceChrome ? "bg-[#020617] text-white" : "bg-operis-background text-slate-900 ambient-glow"
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-operis-primary-container focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <AppSidebar />
      <MobileSidebar />

      <div className="flex min-h-screen flex-col md:ml-64">
        <AppTopNav />
        <main
          id="main-content"
          className={cn(
            "flex-1 overflow-y-auto",
            voiceChrome ? "bg-[#020617]" : "bg-operis-background"
          )}
          tabIndex={-1}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
