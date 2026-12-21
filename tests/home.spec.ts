import { test, expect, type Page } from "@playwright/test";

const HINTS = {
  paste: "For example, a share link from a wallet app, or the credential's JSON.",
  file: 'For a credential saved as a file: a JSON file, or a PNG badge image with the credential inside',
  scan: 'For a credential shown as a QR code, on paper or a screen. Uses your camera.',
};
const DEMO_HEADING = 'See how a website requests a credential';
const DEMO_SENTENCE = 'You can also see how a website requests a credential from a wallet.';
const REQUEST_BUTTON = 'Request a credential from the Learner Credential Wallet mobile app';

// The page stays on this server: requests to other hosts, such as the credential
// handler polyfill's, are aborted.
test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => route.request().url().startsWith(baseURL!) ? route.continue() : route.abort());
});

// Opens the home page with exchanges on or off, whatever the server's setting,
// and waits until the page has read that answer.
async function openHome(page: Page, baseURL: string, exchanges: boolean) {
  await page.route('**/api/config', route => route.fulfill({
    json: exchanges ? { exchanges: true, exchangeServerUrl: baseURL } : { exchanges: false },
  }));
  await Promise.all([page.waitForResponse('**/api/config'), page.goto('/')]);
}

test('the home page says what VerifierPlus checks, and each way to check has a hint tied to it', async ({ page, baseURL }) => {
  await openHome(page, baseURL!, false);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('VerifierPlus');
  await expect(page.getByText('Check a verifiable digital credential, such as a badge, certificate or degree. Works with W3C Verifiable Credentials and Open Badges 3.0.')).toBeVisible();

  const intro = page.getByText("VerifierPlus doesn't keep a copy of the credentials you check.");
  await expect(intro).toContainText("It's free, and you don't need an account.");
  // The DCC link opens in a new tab, so the credential being checked stays open, and says so to screen readers.
  const dcc = intro.getByRole('link', { name: 'Digital Credentials Commons (opens in new tab)', exact: true });
  await expect(dcc).toHaveAttribute('href', 'https://dccommons.org');
  await expect(dcc).toHaveAttribute('target', '_blank');
  await expect(intro.getByRole('link', { name: 'FAQ' })).toHaveAttribute('href', '/faq');

  await expect(page.getByRole('heading', { level: 2, name: 'Check a credential' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Paste a credential or a link to one' })).toHaveAccessibleDescription(HINTS.paste);
  await expect(page.getByLabel('Drag and drop a file here or browse')).toHaveAccessibleDescription(HINTS.file);
  await expect(page.getByRole('button', { name: 'Scan QR code', exact: true })).toHaveAccessibleDescription(HINTS.scan);

  // the request to a web wallet doesn't work, so its button is hidden
  await expect(page.getByRole('button', { name: /CHAPI/ })).toHaveCount(0);
});

test('with exchanges on, a second section offers the request from the mobile app', async ({ page, baseURL }) => {
  await openHome(page, baseURL!, true);
  await expect(page.getByText(DEMO_SENTENCE)).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: DEMO_HEADING })).toBeVisible();

  // the ways to check a credential come first, the mobile app section last
  const top = async (name: string) => (await page.getByRole('heading', { level: 2, name }).boundingBox())!.y;
  const scan = (await page.getByRole('button', { name: 'Scan QR code', exact: true }).boundingBox())!.y;
  expect(await top('Check a credential')).toBeLessThan(scan);
  expect(scan).toBeLessThan(await top(DEMO_HEADING));

  const request = page.getByRole('button', { name: REQUEST_BUTTON });
  await expect(request).toHaveAttribute('aria-expanded', 'false');
  await request.click();
  await expect(request).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText("Scan this code with your phone's camera.")).toBeVisible();
  await expect(page.getByRole('img', { name: 'QR code that opens the Learner Credential Wallet app' })).toBeVisible();
});

test('with exchanges off, the home page leaves out the mobile app section and its sentence', async ({ page, baseURL }) => {
  await openHome(page, baseURL!, false);
  await expect(page.getByRole('heading', { level: 2, name: 'Check a credential' })).toBeVisible();
  await expect(page.getByRole('heading', { name: DEMO_HEADING })).toHaveCount(0);
  await expect(page.getByText(DEMO_SENTENCE)).toHaveCount(0);
  await expect(page.getByRole('button', { name: REQUEST_BUTTON })).toHaveCount(0);
});

test('a click anywhere in the file drop zone opens the file picker', async ({ page, baseURL }) => {
  await openHome(page, baseURL!, false);
  // the bottom-right corner, away from the "browse" text
  const dropZone = page.locator('input[type=file]').locator('..');
  await dropZone.scrollIntoViewIfNeeded();
  const zone = (await dropZone.boundingBox())!;
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.mouse.click(zone.x + zone.width - 4, zone.y + zone.height - 4),
  ]);
  expect(chooser).toBeTruthy();
});

test('Scan QR code opens a dialog headed "Scan a QR code"', async ({ page, baseURL }) => {
  await openHome(page, baseURL!, false);
  // with no camera the scanner shows an alert, which Playwright dismisses
  await page.getByRole('button', { name: 'Scan QR code', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Scan a QR code' })).toBeVisible();
});
