import Image from "next/image";
import { LOGIN_BACKGROUND_IMAGE } from "@/constants/login";

/**
 * Server-rendered LCP image — priority + responsive sizes for Core Web Vitals.
 * `bg-fixed` omitted on purpose (hurts mobile scroll performance).
 */
export function LoginBackground() {
  return (
    <>
      <div className="relative h-full w-full">
        <Image
          src={LOGIN_BACKGROUND_IMAGE}
          alt=""
          fill
          priority
          fetchPriority="high"
          quality={75}
          sizes="100vw"
          className="object-cover object-center"
          aria-hidden
        />
      </div>
      <div className="fixed inset-0 z-[1] bg-black/40" aria-hidden />
      <div
        className="pointer-events-none fixed inset-0 z-[1] bg-operis-background/30"
        style={{
          backgroundImage: [
            "radial-gradient(circle at top right, rgba(0, 82, 204, 0.05), transparent 40%)",
            "radial-gradient(circle at bottom left, rgba(0, 82, 204, 0.03), transparent 30%)",
          ].join(", "),
        }}
        aria-hidden
      />
    </>
  );
}
