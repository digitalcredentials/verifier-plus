import type { NextConfig } from "next";
import manifest from "./app/manifest";

// Files the credential handler mediator (https://authn.io) reads from another
// origin: the web app manifest at both paths it tries, the favicon it falls
// back to, and every icon the manifest lists. They are public static files, so
// any origin may read them. Nothing else gets the header.
const crossOriginPaths = [...new Set([
  '/manifest.json',
  '/manifest.webmanifest',
  '/favicon.ico',
  ...(manifest().icons ?? []).map(icon => icon.src),
])];

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return crossOriginPaths.map(source => ({
      source,
      headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
    }));
  },
  async rewrites() {
    // One manifest, at the path Next gives it and at the one the mediator tries first.
    return [{ source: '/manifest.json', destination: '/manifest.webmanifest' }];
  },
};

export default nextConfig;
