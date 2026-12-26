import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // Google runs the page's code, which may re-request the question list.
      allow: ["/", "/api/questions"],
      disallow: ["/api/", "/admin", "/analytics", "/bookmarks", "/dashboard", "/revisions", "/settings"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
