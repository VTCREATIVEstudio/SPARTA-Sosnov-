import type { NextConfig } from "next";

import {
  isPublicSupabaseApiKey,
  isSafeSupabaseApiOrigin,
} from "./lib/supabase/environment-validation.mts";

const configuredPublicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (configuredPublicKey && !isPublicSupabaseApiKey(configuredPublicKey)) {
  throw new Error("Neplatný veřejný Supabase klíč. Build zastaven před vytvořením bundlu.");
}
const configuredApiOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (
  configuredApiOrigin &&
  !isSafeSupabaseApiOrigin(configuredApiOrigin, process.env.VERCEL_ENV !== "production")
) {
  throw new Error("Neplatný Supabase API origin. Zkontrolujte konfiguraci prostředí.");
}

function getPublicStorageRemotePatterns() {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!value) {
    return [];
  }

  try {
    const publicStoragePattern = new URL("/storage/v1/object/public/club-public/**", value);

    if (!["http:", "https:"].includes(publicStoragePattern.protocol)) {
      return [];
    }

    return [publicStoragePattern];
  } catch {
    return [];
  }
}

const publicStorageRemotePatterns = getPublicStorageRemotePatterns();
const allowLoopbackImagesInDevelopment =
  process.env.NODE_ENV === "development" &&
  publicStorageRemotePatterns.some((pattern) =>
    ["127.0.0.1", "localhost", "::1"].includes(pattern.hostname),
  );

const nextConfig: NextConfig = {
  redirects() {
    return [{ source: "/klub/kontakt", destination: "/kontakt", permanent: true }];
  },
  images: {
    dangerouslyAllowLocalIP: allowLoopbackImagesInDevelopment,
    remotePatterns: publicStorageRemotePatterns,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...(process.env.VERCEL_ENV === "preview"
            ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
            : []),
          ...(process.env.VERCEL_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
            : []),
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=()",
          },
        ],
      },
      {
        source: "/admin/homepage/preview",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
