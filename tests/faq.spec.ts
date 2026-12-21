import { test, expect, type Page } from "@playwright/test";

const DEMO = 'See a demo of how a website requests a credential from a wallet.';

// The page stays on this server: requests to other hosts are aborted.
test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => route.request().url().startsWith(baseURL!) ? route.continue() : route.abort());
});

// Opens the FAQ with exchanges on or off, whatever the server's setting, and
// waits until the page has read that answer. `delay` holds the answer back.
async function openFaq(page: Page, baseURL: string, exchanges: boolean, { hash = '', delay = 0 } = {}) {
  await page.route('**/api/config', async route => {
    await new Promise(resolve => setTimeout(resolve, delay));
    await route.fulfill({ json: exchanges ? { exchanges: true, exchangeServerUrl: baseURL } : { exchanges: false } });
  });
  await Promise.all([page.waitForResponse('**/api/config'), page.goto('/faq' + hash)]);
  // The answer arriving isn't enough: the page still has to act on it. With
  // exchanges off nothing appears, so wait until the page has gone quiet.
  await page.waitForLoadState('networkidle');
}

test('the FAQ has its questions in order, each with the id other pages link to', async ({ page, baseURL }) => {
  await openFaq(page, baseURL!, false);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frequently asked questions');
  const questions = page.locator('main h2');
  await expect(questions).toHaveText([
    'What can I do with VerifierPlus?',
    'Does it cost anything? Do I need an account?',
    'Does VerifierPlus keep my credential?',
    'What does VerifierPlus check?',
    'What do the results mean?',
    'Someone sent me a link to a credential. How does that work?',
    'Which credentials can VerifierPlus check?',
    'Why trust us?',
    'Who do I contact with questions?',
  ]);
  // "trust" and "supported" are older ids that other sites may link to
  expect(await questions.evaluateAll(hs => hs.map(h => h.id)))
    .toEqual(['what', 'cost', 'keep', 'checks', 'results', 'links', 'supported', 'trust', 'contact']);
});

test('the FAQ names Digital Credentials Commons and its support address, not MIT', async ({ page, baseURL }) => {
  await openFaq(page, baseURL!, false);
  const main = page.getByRole('main');
  await expect(main).not.toContainText(/Consortium|MIT|mit\.edu/);
  await expect(main.getByRole('link', { name: 'support@dccommons.org' })).toHaveAttribute('href', 'mailto:support@dccommons.org');
  await expect(main.getByRole('link', { name: 'its code (opens in new tab)' }))
    .toHaveAttribute('href', 'https://github.com/digitalcredentials/verifier-plus');
});

test('links to other sites open in a new tab and say so; links to answers stay on the page', async ({ page, baseURL }) => {
  await openFaq(page, baseURL!, false);
  const external = page.getByRole('main').locator('a[href^="http"]');
  expect(await external.count()).toBeGreaterThan(10);
  for (const link of await external.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link).toHaveAccessibleName(/ \(opens in new tab\)$/);
  }

  await page.getByRole('link', { name: 'what the results mean' }).click();
  await expect(page).toHaveURL(/\/faq#results$/);
  await expect(page.getByRole('heading', { name: 'What do the results mean?' })).toBeInViewport();
});

test('with exchanges on, "What can I do" includes the demo of a website requesting a credential', async ({ page, baseURL }) => {
  await openFaq(page, baseURL!, true);
  await expect(page.getByText(DEMO)).toBeVisible();
});

test('with exchanges off, "What can I do" leaves out the demo', async ({ page, baseURL }) => {
  await openFaq(page, baseURL!, false);
  await expect(page.getByText('Check a credential.')).toBeVisible();
  await expect(page.getByText(DEMO)).toHaveCount(0);
});

// The browser keeps the reader's place when the demo is added above the
// answer; this test catches a change to the page that would stop it doing so.
test('/faq#results opens at that answer, even when the demo appears above it afterwards', async ({ page, baseURL }) => {
  await openFaq(page, baseURL!, true, { hash: '#results', delay: 500 });
  await expect(page.getByText(DEMO)).toBeVisible();
  const top = await page.locator('#results').evaluate(h => h.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(top).toBeLessThan(40);
});
