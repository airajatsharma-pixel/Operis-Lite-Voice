import { redirect } from "next/navigation";
import { isOperisDemoMode } from "@/lib/demo/mode";

export default function HomePage() {
  redirect(isOperisDemoMode() ? "/voice" : "/login");
}
