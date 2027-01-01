import { test, expect, type Page } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import {
  LISTA,
  MESAJE,
  TASKURI_SIMULATE,
  TODOS,
  taskApi,
} from '../api/date';

// Lista simulată se încarcă cu succes, deci tracker.goto() e corect
async function deschideLista(page: Page) {
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  await expect(tracker.rows).toHaveCount(3);
  return tracker;
}

test.describe('3.3 adăugarea unui task eșuează', () => {
  test('POST anulat afișează alerta de salvare', async ({ page }) => {
    const tracker = await deschideLista(page);
    const titlu = 'Salvare: rețea căzută';
    // Ruta POST poate veni după goto: cererea pleacă abia la click
    await page.route(TODOS, async (route) => {
      await route.abort('internetdisconnected');
    });

    const alerta = page.waitForEvent('dialog');
    await tracker.addTask(titlu);
    const dialog = await alerta;
    expect(dialog.message()).toBe(MESAJE.eroareSalvare);
    await dialog.accept();

    await expect(tracker.saveButton).toHaveText('Salvează');
    await expect(tracker.taskRow(titlu)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(3);
    await expect(tracker.taskInput).toHaveValue(titlu);
  });

  test('POST cu 500 nu desenează nimic', async ({ page }) => {
    const tracker = await deschideLista(page);
    const titlu = 'Salvare: server cu 500';
    await page.route(TODOS, async (route) => {
      await route.fulfill({ status: 500, body: 'Internal Server Error' });
    });

    const raspunsP = page.waitForResponse(TODOS);
    await tracker.addTask(titlu);
    await raspunsP;

    // Comportamentul real (TT-62): niciun rând, niciun mesaj
    await expect(tracker.saveButton).toHaveText('Salvează');
    await expect(tracker.saveButton).toBeDisabled(); // TT-61
    await expect(tracker.taskInput).toHaveValue(titlu);
    await expect(tracker.taskRow(titlu)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(3);
  });

  test('TT-62: POST cu 500 ar trebui să afișeze un mesaj', async ({
    page,
  }) => {
    // TT-62 nereparat: știm că pică. Dacă începe să treacă, aflăm.
    test.fail();
    const tracker = await deschideLista(page);
    await page.route(TODOS, async (route) => {
      await route.fulfill({ status: 500, body: 'Internal Server Error' });
    });
    await tracker.addTask('Salvare: aștept un mesaj');

    // Clasa nu are un locator pentru mesaj: îl căutăm direct.
    // Timeout scurt: testul se termină înainte de pop-up (2–6 s)
    await expect(page.getByText(MESAJE.eroareSalvare)).toBeVisible({
      timeout: 1_000,
    });
  });

  test('POST cu 200 în loc de 201 nu desenează nimic', async ({ page }) => {
    const tracker = await deschideLista(page);
    const titlu = 'Salvare: răspuns 200';
    await page.route(TODOS, async (route) => {
      // Corp corect, status greșit: aplicația cere exact 201
      await route.fulfill({ status: 200, json: taskApi(201, titlu) });
    });

    const raspunsP = page.waitForResponse(TODOS);
    await tracker.addTask(titlu);
    await raspunsP;

    await expect(tracker.saveButton).toHaveText('Salvează');
    await expect(tracker.taskRow(titlu)).toHaveCount(0);
    await expect(tracker.taskInput).toHaveValue(titlu);
  });
});

test('POST cu 400 se comportă ca un 500', async ({ page }) => {
  const tracker = await deschideLista(page);
  const titlu = 'Salvare: cerere respinsă';
  await page.route(TODOS, async (route) => {
    await route.fulfill({ status: 400, json: { eroare: 'titlu invalid' } });
  });

  const raspunsP = page.waitForResponse(TODOS);
  await tracker.addTask(titlu);
  await raspunsP;

  await expect(tracker.saveButton).toHaveText('Salvează');
  await expect(tracker.taskRow(titlu)).toHaveCount(0);
  await expect(tracker.taskInput).toHaveValue(titlu);
  await expect(tracker.rows).toHaveCount(3);
});
