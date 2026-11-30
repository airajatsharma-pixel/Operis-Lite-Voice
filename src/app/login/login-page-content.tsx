import { LoginBackground } from "@/components/auth/login-background";
import { LoginComplianceFooter } from "@/components/auth/login-compliance-footer";
import { LoginRedirectIfAuthed } from "@/components/auth/login-redirect-if-authed";
import { AuthCard } from "@/components/forms/auth-card";

/**
 * Server composition for login — keeps LCP image and compliance HTML out of the client bundle.
 */
export function LoginPageContent() {
  return (
    <div className="relative min-h-screen min-h-[100dvh]">
      <div className="fixed inset-0 z-0">
        <LoginBackground />
      </div>

      <div className="login-page-shell relative z-10 p-margin-mobile md:p-margin-desktop">
        <LoginRedirectIfAuthed />
        <main id="main-content" className="w-full max-w-md">
          <div className="login-enter">
            <AuthCard />
          </div>
          <div className="login-compliance">
            <LoginComplianceFooter />
          </div>
        </main>
      </div>
    </div>
  );
}
