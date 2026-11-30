"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { mainNavigation } from "@/constants/navigation";
import { siteConfig } from "@/config/site";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/auth-provider";
import { clearSession } from "@/services/auth";
import { useUiStore } from "@/store/ui-store";

export function MobileSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarMobileOpen, setSidebarMobileOpen } = useUiStore();
  const { demoMode } = useAuth();

  const handleLogout = async () => {
    if (demoMode) return;
    await clearSession();
    setSidebarMobileOpen(false);
    router.push("/login");
  };

  return (
    <Sheet open={sidebarMobileOpen} onOpenChange={setSidebarMobileOpen}>
      <SheetContent side="left" className="w-64 border-operis-outline-variant bg-operis-surface-container-low p-4">
        <SheetTitle className="sr-only">Navigation menu</SheetTitle>
        <div className="mb-4 flex items-center gap-3 px-2 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-operis-primary font-bold text-white">
            O
          </div>
          <div>
            <p className="font-bold text-operis-primary">{siteConfig.name}</p>
            <p className="text-label-sm text-slate-600">{siteConfig.subtitle}</p>
          </div>
        </div>
        <nav className="flex flex-col gap-0.5" aria-label="Mobile navigation">
          {mainNavigation.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-4 py-2.5 text-label-md",
                  isActive
                    ? "bg-operis-primary-container font-semibold text-white"
                    : "text-slate-600 hover:bg-operis-surface-container-high"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
        {demoMode ? null : (
        <div className="mt-6 space-y-2 border-t border-operis-outline-variant/30 pt-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-operis-error"
          >
            <LogOut className="h-5 w-5" />
            Log Out
          </button>
        </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
