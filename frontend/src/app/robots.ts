import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/internships", "/verify", "/about", "/contact"],
        disallow: [
          "/student/",
          "/admin/",
          "/api/",
          "/reset-password",
          "/verify-email",
        ],
      },
    ],
  };
}
