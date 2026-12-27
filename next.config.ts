import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "blog-assets-asong.tos-cn-beijing.volces.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "p1-juejin.byteimg.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "p3-juejin.byteimg.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "p6-juejin.byteimg.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "p9-juejin.byteimg.com",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
