import { test, expect } from '@playwright/test';

// Suita C: UI Testing Playground, pagina /ajax. DEPINDE DE SITE:
// adresa cererii (/ajaxdata) și textele le confirmăm la rulare, în CI.
// Dacă adresa diferă, o vezi cu page.on('request') și schimbi AJAX.

const AJAX = '**/ajaxdata';
const BUTON = 'Button Triggering AJAX Request';
const TEXT_SIMULAT = 'Date simulate de QualiAdept';

test('ajax: răspunsul simulat apare imediat', async ({ page }) => {
  await page.route(AJAX, async (route) => {
    await route.fulfill({ contentType: 'text/plain', body: TEXT_SIMULAT });
  });
  await page.goto('/ajax');

  await page.getByRole('button', { name: BUTON }).click();

  // Timeout implicit 5 s: serverul real ar avea nevoie de ~15 s
  await expect(page.getByText(TEXT_SIMULAT)).toBeVisible();
});

test('ajax: cererea anulată nu afișează nimic', async ({ page }) => {
  await page.route(AJAX, async (route) => {
    await route.abort();
  });
  await page.goto('/ajax');

  // Pornești așteptarea ÎNAINTE de click, ca să nu pierzi evenimentul
  const esec = page.waitForEvent('requestfailed', (cerere) =>
    cerere.url().endsWith('/ajaxdata'),
  );
  await page.getByRole('button', { name: BUTON }).click();
  const cerere = await esec;

  expect(cerere.failure()).not.toBeNull();
  await expect(page.getByText(TEXT_SIMULAT)).toBeHidden();
});
