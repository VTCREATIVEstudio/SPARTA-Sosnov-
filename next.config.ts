import type { NextConfig } from "next";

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
  distDir: process.env.SPARTA_T024_NEXT_DIST_DIR ?? ".next",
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
    ];
  },
};

export default nextConfig;
