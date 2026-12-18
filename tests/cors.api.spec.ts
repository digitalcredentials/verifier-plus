import { test, expect, type APIRequestContext } from "@playwright/test";

/**
 * The credential handler mediator (https://authn.io) reads the web app manifest
 * and its icons from its own origin, so those answer with
 * `Access-Control-Allow-Origin: *`. Nothing else does.
 */

const ORIGIN = 'https://authn.io';
const MANIFEST_PATHS = ['/manifest.json', '/manifest.webmanifest'];

async function getManifest(request: APIRequestContext, path: string) {
  const reply = await request.get(path, { headers: { Origin: ORIGIN } });
  expect(reply.status(), path).toBe(200);
  // The mediator accepts only these two content types.
  expect(reply.headers()['content-type'], path).toMatch(/^application\/(manifest\+)?json\b/);
  return reply.json();
}

test('both manifest paths serve the same manifest, with a name and square icons', async ({ request }) => {
  const [json, webmanifest] = await Promise.all(MANIFEST_PATHS.map(path => getManifest(request, path)));
  expect(webmanifest).toEqual(json);
  expect(json.name).toBe('VerifierPlus');
  expect(json.short_name).toBe('VerifierPlus');
  expect(json.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
  for (const icon of json.icons) {
    const [width, height] = icon.sizes.split('x');
    expect(width, icon.src).toBe(height);
  }
});

test('the manifest, the favicon and every manifest icon allow any origin', async ({ request }) => {
  const { icons } = await getManifest(request, '/manifest.json');
  const paths = [...MANIFEST_PATHS, '/favicon.ico', ...icons.map((icon: { src: string }) => icon.src)];
  for (const path of new Set(paths)) {
    const reply = await request.get(path, { headers: { Origin: ORIGIN } });
    expect(reply.status(), path).toBe(200);
    expect(reply.headers()['access-control-allow-origin'], path).toBe('*');
  }
});

test('a page links the manifest and does not allow other origins', async ({ request }) => {
  const reply = await request.get('/', { headers: { Origin: ORIGIN } });
  expect(reply.status()).toBe(200);
  expect(reply.headers()['access-control-allow-origin']).toBeUndefined();
  expect(await reply.text()).toContain('<link rel="manifest" href="/manifest.webmanifest"');
});
