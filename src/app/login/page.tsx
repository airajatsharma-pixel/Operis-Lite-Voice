import { createPageMetadata } from "@/lib/seo/create-page-metadata";
import { LoginPageContent } from "@/app/login/login-page-content";

export const metadata = createPageMetadata({
  title: "Secure Login",
  description:
    "Register or sign in to Operis — secure access to OT workflow intelligence for hospital operating theatre teams.",
  path: "/login",
});

export default function LoginPage() {
  return <LoginPageContent />;
}
