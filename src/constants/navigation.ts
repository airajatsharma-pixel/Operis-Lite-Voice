import { Mic } from "lucide-react";
import type { NavItem } from "@/types/nav";

export const mainNavigation: NavItem[] = [
  { label: "Voice Assistant", href: "/voice", icon: Mic },
];

export const routeMeta: Record<string, { title: string; description?: string }> = {
  "/voice": {
    title: "Voice Assistant",
    description: "Voice-first Operis for the operating room — talk to get work done",
  },
};
