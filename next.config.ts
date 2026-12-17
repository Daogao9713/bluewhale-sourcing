import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        {
          key: "Content-Security-Policy",
          value: "frame-ancestors 'self'; base-uri 'none'; object-src 'none'; form-action 'self'",
        },
      ],
    }];
  },

  allowedDevOrigins: [
    "192.168.3.153",
    "192.168.31.90",
  ],

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname:
          "lfmpnjkefyuczrjiwryq.supabase.co",
        pathname:
          "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;