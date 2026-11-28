import type { NextConfig } from "next";

// Enforced in production (with violation reporting); report-only in development.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
let supabaseOrigins = "https://*.supabase.co wss://*.supabase.co";
if (supabase)
  try {
    const origin = new URL(supabase).origin;
    supabaseOrigins = `${origin} ${origin.replace(/^https/, "wss")}`;
  } catch {
    // Fall back to the wildcard when the configured URL is malformed.
  }
const isProd = process.env.NODE_ENV === "production";
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isProd ? ["frame-ancestors 'none'"] : []),
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' https://www.youtube.com https://s.ytimg.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob: data: https:",
  `connect-src 'self' ${supabaseOrigins} https://generativelanguage.googleapis.com https://aiplatform.googleapis.com`,
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "report-uri /api/csp-report",
  "report-to csp",
].join("; ");

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ["*.e2b.app"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          ...(isProd
            ? [
                { key: "X-Frame-Options", value: "DENY" },
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
          {
            key: "Permissions-Policy",
            value: "geolocation=(), payment=(), usb=(), microphone=(self)",
          },
          {
            key: isProd
              ? "Content-Security-Policy"
              : "Content-Security-Policy-Report-Only",
            value: csp,
          },
          { key: "Reporting-Endpoints", value: 'csp="/api/csp-report"' },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};
export default config;
