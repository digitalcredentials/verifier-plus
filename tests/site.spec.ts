import { test, expect } from "@playwright/test";

test('an address the site does not have shows Page not found, with the header and footer', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await page.getByRole('link', { name: 'VerifierPlus home page' }).click();
  await expect(page).toHaveURL('/');
});

for (const [path, title] of [
  ['/', 'VerifierPlus'],
  ['/faq', 'VerifierPlus FAQ'],
  ['/terms', 'VerifierPlus Terms and Conditions of Use'],
  ['/privacy', 'VerifierPlus Privacy Policy'],
  ['/no-such-page', 'VerifierPlus'],
]) {
  test(`${path} has the tab title "${title}"`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
  });
}

test('pages carry the search description, link preview and icons', async ({ page }) => {
  const description = 'Check a verifiable digital credential, such as a badge, certificate or degree. Free, with no account needed. From Digital Credentials Commons.';
  await page.goto('/');
  const head = page.locator('head');
  await expect(head.locator('meta[name="description"]')).toHaveAttribute('content', description);
  await expect(head.locator('meta[property="og:title"]')).toHaveAttribute('content', 'VerifierPlus');
  await expect(head.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'VerifierPlus');
  await expect(head.locator('meta[property="og:description"]')).toHaveAttribute('content', description);
  await expect(head.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://verifierplus.org/android-chrome-512x512.png');
  for (const href of ['/favicon.ico', '/dcc-favicon.svg', '/apple-touch-icon.png', '/android-chrome-512x512.png']) {
    expect((await page.request.get(href)).status(), href).toBe(200);
  }
  await expect(head.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/apple-touch-icon.png');
  await expect(head.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/dcc-favicon.svg');
});
