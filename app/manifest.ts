import type { MetadataRoute } from 'next';

/**
 * The web app manifest. Next serves it at /manifest.webmanifest and links it
 * from every page; next.config.ts also serves it at /manifest.json.
 *
 * The credential handler mediator (https://authn.io) fetches both paths from
 * its own origin to show this site's name and icon when a page asks a wallet
 * for a credential. It reads `name` (or `short_name`) and the square `icons`,
 * so next.config.ts sends `Access-Control-Allow-Origin: *` on both paths and
 * on every icon listed here.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'VerifierPlus',
    short_name: 'VerifierPlus',
    icons: [
      { src: '/favicon.ico', sizes: '32x32' },
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
