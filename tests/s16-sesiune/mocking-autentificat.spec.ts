import { test, expect } from '@playwright/test';
import { AccountPage } from '../pages/AccountPage';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
// ListLoad: pentru exercițiul 5.3
import { ListLoad } from '../pages/ListLoad';
import { CONT_DEMO } from '../auth/cont-demo';
import { LISTA, TASKURI_SIMULATE } from '../api/date';

test('sesiunea S15 și lista simulată în același test', async ({
  page,
}) => {
  // 1. Sesiunea: cont.html se deschide direct, fără login
  const cont = new AccountPage(page);
  await cont.goto();
  await expect(cont.email).toHaveText(CONT_DEMO.email);

  // 2. Rețeaua: ruta stă înaintea navigării care cere lista
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });

  // 3. Pagina principală are pop-up-ul Chaos: handler-ul vine înainte
  const tracker = new TaskTrackerPage(page);
  await page.addLocatorHandler(tracker.promoDismiss, async (buton) => {
    await buton.click();
  });

  await cont.backLink.click();

  await expect(page).toHaveURL(/index\.html$/);
  await expect(tracker.rows).toHaveCount(3);
});

test('lista căzută nu strică sesiunea contului', async ({ page }) => {
  const cont = new AccountPage(page);
  await cont.goto();

  await page.route(LISTA, async (route) => {
    await route.fulfill({ status: 500 });
  });
  const incarcare = new ListLoad(page);
  await page.addLocatorHandler(incarcare.promoDismiss, async (buton) => {
    await buton.click();
  });

  await cont.backLink.click();
  await expect(incarcare.loadError).toBeVisible();

  await cont.goto();
  await expect(cont.email).toHaveText(CONT_DEMO.email);
});
