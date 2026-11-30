import { siteConfig } from "@/config/site";

/** Public site URL — set `NEXT_PUBLIC_SITE_URL` in production. */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

export const seoConfig = {
  siteUrl,
  siteName: siteConfig.name,
  defaultDescription: siteConfig.description,
  /** Internal clinical app — discourage public indexing by default. */
  defaultRobots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
  locale: "en_US",
  themeColor: "#0052cc",
} as const;
