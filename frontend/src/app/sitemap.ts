import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, priority: 1.0 },
    { url: `${base}/internships`, lastModified: now, priority: 0.9 },
    { url: `${base}/verify`, lastModified: now, priority: 0.8 },
    { url: `${base}/about`, lastModified: now, priority: 0.6 },
    { url: `${base}/contact`, lastModified: now, priority: 0.6 },
    { url: `${base}/terms`, lastModified: now, priority: 0.4 },
    { url: `${base}/privacy-policy`, lastModified: now, priority: 0.4 },
    { url: `${base}/refund-policy`, lastModified: now, priority: 0.4 },
  ];
}
