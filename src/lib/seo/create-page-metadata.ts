import type { Metadata } from "next";
import { seoConfig } from "@/config/seo";

export interface PageMetadataOptions {
  /** Page title (template adds site name in root layout). */
  title: string;
  description?: string;
  /** Pathname e.g. `/login` — used for canonical URL. */
  path: string;
  /** Override default no-index for public marketing pages. */
  allowIndexing?: boolean;
  /** Open Graph image path (absolute or relative to siteUrl). */
  ogImage?: string;
}

/**
 * Standard metadata factory — use on every `page.tsx` for consistent SEO & social tags.
 *
 * @example
 * export const metadata = createPageMetadata({
 *   title: "Secure Login",
 *   description: "Sign in to Operis",
 *   path: "/login",
 * });
 */
export function createPageMetadata({
  title,
  description = seoConfig.defaultDescription,
  path,
  allowIndexing = false,
  ogImage = "/og-default.svg",
}: PageMetadataOptions): Metadata {
  const canonical = `${seoConfig.siteUrl}${path}`;
  const imageUrl = ogImage.startsWith("http") ? ogImage : `${seoConfig.siteUrl}${ogImage}`;

  const robots = allowIndexing
    ? { index: true, follow: true }
    : seoConfig.defaultRobots;

  return {
    title,
    description,
    alternates: { canonical },
    robots,
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: seoConfig.siteName,
      locale: seoConfig.locale,
      type: "website",
      images: [{ url: imageUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}
