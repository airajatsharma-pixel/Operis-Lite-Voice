import type { MetadataRoute } from "next";
import { seoConfig } from "@/config/seo";
import { siteConfig } from "@/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: "/login",
    display: "standalone",
    background_color: "#faf8ff",
    theme_color: seoConfig.themeColor,
    orientation: "portrait-primary",
    lang: "en",
    categories: ["medical", "productivity"],
  };
}
