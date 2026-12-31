import { test, expect } from '@playwright/test';

// Suita B: demo-ul oficial din ghidul „Mock APIs” al Playwright.
// Site public: dacă se schimbă, testele pot pica fără vina ta.

// Același tipar ca în documentație: orice gazdă, apoi /api/v1/fruits
const FRUCTE = '*/**/api/v1/fruits';

type Fruct = { name: string; id: number };

test('demo: lista simulată afișează Strawberry', async ({ page }) => {
  await page.route(FRUCTE, async (route) => {
    const json: Fruct[] = [{ name: 'Strawberry', id: 21 }];
    await route.fulfill({ json });
  });

  await page.goto('/api-mocking');

  await expect(page.getByText('Strawberry')).toBeVisible();
});

test('demo: Loquat se adaugă peste răspunsul real', async ({ page }) => {
  await page.route(FRUCTE, async (route) => {
    const raspuns = await route.fetch();
    const json: Fruct[] = await raspuns.json();
    json.push({ name: 'Loquat', id: 100 });
    await route.fulfill({ response: raspuns, json });
  });

  await page.goto('/api-mocking');

  await expect(page.getByText('Loquat', { exact: true })).toBeVisible();
});

test('demo: lista goală nu afișează Strawberry', async ({ page }) => {
  await page.route(FRUCTE, async (route) => {
    await route.fulfill({ json: [] });
  });

  const cerere = page.waitForRequest(FRUCTE);
  await page.goto('/api-mocking');
  await cerere;

  await expect(page.getByText('Strawberry')).toBeHidden();
});
