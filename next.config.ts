import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

import {
  readLocalPublishableKey,
  validateDemoBuildEnv,
  validateProductionBuildEnv,
} from "./src/lib/build/production-env";

initOpenNextCloudflareForDev();

// No site may frame ProgrACE, and browsers must not guess content types.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    if (process.env.PROGRACE_PRODUCTION_BUILD !== "1") {
      throw new Error("Production builds must use npm run build:production or npm run build:cloudflare:production. Local .env.local is not safe for deployment.");
    }
    if (process.env.PROGRACE_DEPLOYMENT_MODE === "demo") {
      validateDemoBuildEnv(process.env, {
        localPublishableKey: readLocalPublishableKey(),
      });
    } else {
      validateProductionBuildEnv(process.env, readLocalPublishableKey());
    }
  }
  return nextConfig;
}
