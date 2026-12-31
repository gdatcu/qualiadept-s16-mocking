import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { ListLoad } from '../pages/ListLoad';
import { LISTA, MESAJE } from '../api/date';

test.describe('3.2 rețeaua cade la încărcarea listei', () => {
  test('abort fără cod afișează mesajul de eroare', async ({ page }) => {
    const incarcare = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      // Fără cod: Playwright folosește 'failed'
      await route.abort();
    });
    await incarcare.open();

    await expect(incarcare.loadError).toBeVisible();
    await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
    await expect(tracker.rows).toHaveCount(0);
  });

  const coduri = ['internetdisconnected', 'timedout', 'connectionrefused'];
  for (const cod of coduri) {
    test(`abort cu codul ${cod} dă același mesaj`, async ({ page }) => {
      const incarcare = new ListLoad(page);
      const esuate: string[] = [];
      page.on('requestfailed', (cerere) => {
        if (!cerere.url().includes('todos?_limit=5')) return;
        // Textul diferă între browsere: îl afișăm, nu îl verificăm
        console.log(`[${cod}] ${cerere.failure()?.errorText}`);
        esuate.push(cerere.url());
      });
      await page.route(LISTA, async (route) => {
        await route.abort(cod);
      });
      await incarcare.open();

      await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
      // Evenimentul ajunge în test asincron: îl așteptăm cu poll
      await expect.poll(() => esuate.length).toBe(1);
    });
  }
});

test('la 500 browserul primește totuși un răspuns', async ({ page }) => {
  const incarcare = new ListLoad(page);
  await page.route(LISTA, async (route) => {
    await route.fulfill({ status: 500, body: 'Internal Server Error' });
  });
  // Pornești așteptarea ÎNAINTE de navigare, fără await
  const raspunsP = page.waitForResponse(LISTA);
  await incarcare.open();

  const raspuns = await raspunsP;
  expect(raspuns.status()).toBe(500);
  expect(raspuns.ok()).toBe(false);
  await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
});
