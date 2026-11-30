import { ShieldCheck } from "lucide-react";

/** Static compliance block — server-rendered for zero client JS. */
export function LoginComplianceFooter() {
  return (
    <footer className="mt-8 flex flex-col items-center gap-2 text-center">
      <div className="flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3 py-1.5 text-white shadow-sm backdrop-blur-sm">
        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
        <span className="text-label-sm">HIPAA Compliant. Secure 256-bit encryption.</span>
      </div>
      <p className="mt-2 max-w-[300px] text-center text-[11px] leading-4 text-white/80">
        Unauthorized access to this clinical system is prohibited and logged.
      </p>
    </footer>
  );
}
