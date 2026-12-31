import { test, expect, type Page } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LISTA, MESAJE, TASKURI_SIMULATE, TODO_ID } from '../api/date';

// Primul task simulat are id 1, deci butonul delete-btn-1
const PRIMUL = 'Task simulat: verificare login';

async function deschideLista(page: Page) {
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  await expect(tracker.rows).toHaveCount(3);
  return tracker;
}

test.describe('3.4 ștergerea unui task eșuează', () => {
  test('DELETE cu 500 lasă rândul la locul lui', async ({ page }) => {
    const tracker = await deschideLista(page);
    await page.route(TODO_ID, async (route) => {
      await route.fulfill({ status: 500, body: 'Internal Server Error' });
    });

    const alerta = page.waitForEvent('dialog');
    await tracker.deleteTask(PRIMUL);
    const dialog = await alerta;
    expect(dialog.message()).toBe(MESAJE.eroareStergere);
    await dialog.accept();

    // Clasa nu are butonul unui rând anume: îl luăm după data-testid
    const sterge = page.getByTestId('delete-btn-1');
    await expect(sterge).toHaveText('Șterge');
    await expect(sterge).toBeEnabled();
    await expect(tracker.taskRow(PRIMUL)).toHaveCSS('opacity', '1');
    await expect(tracker.rows).toHaveCount(3);
  });

  test('DELETE anulat afișează aceeași alertă', async ({ page }) => {
    const tracker = await deschideLista(page);
    await page.route(TODO_ID, async (route) => {
      await route.abort('connectionreset');
    });

    const alerta = page.waitForEvent('dialog');
    await tracker.deleteTask(PRIMUL);
    const dialog = await alerta;
    expect(dialog.message()).toBe(MESAJE.eroareStergere);
    await dialog.accept();

    const sterge = page.getByTestId('delete-btn-1');
    await expect(sterge).toHaveText('Șterge');
    await expect(sterge).toBeEnabled();
    await expect(tracker.taskRow(PRIMUL)).toBeVisible();
    await expect(tracker.taskRow(PRIMUL)).toHaveCSS('opacity', '1');
    await expect(tracker.rows).toHaveCount(3);
  });
});

test('DELETE cu 404 păstrează rândul și alertează', async ({ page }) => {
  const tracker = await deschideLista(page);
  await page.route(TODO_ID, async (route) => {
    await route.fulfill({ status: 404, json: {} });
  });

  const alerta = page.waitForEvent('dialog');
  await tracker.deleteTask(PRIMUL);
  const dialog = await alerta;
  expect(dialog.message()).toBe(MESAJE.eroareStergere);
  await dialog.accept();

  await expect(page.getByTestId('delete-btn-1')).toBeEnabled();
  await expect(tracker.taskRow(PRIMUL)).toHaveCSS('opacity', '1');
  await expect(tracker.rows).toHaveCount(3);
});

test('a doua încercare de ștergere reușește', async ({ page }) => {
  const tracker = await deschideLista(page);
  await page.route(TODO_ID, async (route) => {
    await route.fulfill({ status: 200, json: {} });
  });
  // Rulează prima (ordine inversă), o singură dată
  await page.route(
    TODO_ID,
    async (route) => {
      await route.abort('timedout');
    },
    { times: 1 },
  );

  const alerta = page.waitForEvent('dialog');
  await tracker.deleteTask(PRIMUL);
  const dialog = await alerta;
  expect(dialog.message()).toBe(MESAJE.eroareStergere);
  await dialog.accept();
  // Butonul trebuie să fie din nou activ înainte de al doilea click
  await expect(page.getByTestId('delete-btn-1')).toBeEnabled();

  await tracker.deleteTask(PRIMUL);
  await expect(tracker.taskRow(PRIMUL)).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(2);
});
