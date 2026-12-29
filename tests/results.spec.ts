import { test, expect, type Page } from "@playwright/test";
import { getMinimalVCv2AsString } from "@/tests/fixtures/minimalVCv2";
import { TestId } from "@/lib/testIds";

// The page stays on this server, and /api/verify answers that every check passed,
// so the results don't depend on live registries.
test.beforeEach(async ({ context, baseURL }) => {
  await context.route('**/*', route => route.request().url().startsWith(baseURL!) ? route.continue() : route.abort());
  await context.route('**/api/verify', route => route.fulfill({ json: { result: {
    verified: true,
    results: [{
      verified: true,
      credential: route.request().postDataJSON(),
      log: [
        { id: 'valid_signature', valid: true },
        { id: 'expiration', valid: true },
        { id: 'registered_issuer', valid: true },
      ],
    }],
  } } }));
});

async function showResults(page: Page) {
  await page.goto('/');
  await page.getByTestId('vc-text-area').fill(getMinimalVCv2AsString());
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page.getByTestId(TestId.ResultLog)).toBeVisible();
}

test('the signature line says what a valid signature means', async ({ page }) => {
  await showResults(page);
  await expect(page.getByTestId(TestId.SigningLogMsg))
    .toHaveText("has a valid signature, so it hasn't been changed since it was signed");
});

test('the button that checks the credential again is in sentence case', async ({ page }) => {
  await showResults(page);
  // a regular expression, because case matters and the name may start with the icon's
  await expect(page.getByRole('button', { name: /Run verification$/ })).toBeVisible();
});

test('the results link to the FAQ answer about results, in a new tab, and stay open', async ({ page }) => {
  await showResults(page);
  const link = page.getByRole('link', { name: 'What do these results mean? (opens in new tab)', exact: true });
  await expect(link).toHaveAttribute('href', '/faq#results');
  await expect(link).toHaveAttribute('target', '_blank');

  const [faq] = await Promise.all([page.context().waitForEvent('page'), link.click()]);
  await expect(faq).toHaveURL(/\/faq#results$/);
  await expect(faq.getByRole('heading', { name: 'What do the results mean?' })).toBeInViewport();
  await expect(page.getByTestId(TestId.ResultLog)).toBeVisible();
});

for (const [label, response] of [
  ['a 504 timeout', { status: 504, json: { error: 'Verification timed out after 20 seconds' } }],
  ['a 500 server error', { status: 500, json: { error: 'Internal server error' } }],
  ['an empty results list', { status: 200, json: { result: { results: [] } } }],
] as const) {
  test(`shows the unknown error message and lets the visitor retry after ${label}`, async ({ context, page }) => {
    let calls = 0;
    await context.route('**/api/verify', route => {
      calls += 1;
      if (calls === 1) {
        return route.fulfill(response);
      }
      return route.fulfill({
        json: {
          result: {
            verified: true,
            results: [{
              verified: true,
              credential: route.request().postDataJSON(),
              log: [
                { id: 'valid_signature', valid: true },
                { id: 'expiration', valid: true },
                { id: 'registered_issuer', valid: true },
              ],
            }],
          },
        },
      });
    });

    await page.goto('/');
    await page.getByTestId('vc-text-area').fill(getMinimalVCv2AsString());
    await page.getByRole('button', { name: 'Verify' }).click();

    await expect(page.getByTestId(TestId.UnknownErrorMsg)).toBeVisible();
    await expect(page.getByText('Application error')).toHaveCount(0);

    const retryButton = page.getByRole('button', { name: /Run verification$/ });
    await expect(retryButton).toBeVisible();
    await retryButton.click();

    await expect(page.getByTestId(TestId.ResultLog)).toBeVisible();
    expect(calls).toBe(2);
  });
}
