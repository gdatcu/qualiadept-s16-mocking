import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LISTA, TASKURI_SIMULATE, taskApi } from '../api/date';

// Fiecare test își pune ruta ÎNAINTE de tracker.goto().
// taskApi: folosit din 2.3.

test.describe('2.1 lista simulată', () => {
  test('lista afișează cele trei task-uri simulate', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(3);
    const primul = TASKURI_SIMULATE[0].title;
    await expect(tracker.taskRow(primul)).toBeVisible();
  });
});

test('handler-ul rutei rulează o dată, pentru GET', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const metode: string[] = [];
  await page.route(LISTA, async (route) => {
    metode.push(route.request().method());
    await route.fulfill({ json: TASKURI_SIMULATE });
  });

  await tracker.goto();

  expect(metode).toEqual(['GET']);
  await expect(tracker.rows).toHaveCount(3);
});

test.describe('2.3 câte task-uri trimite serverul', () => {
  test('lista cu un singur task simulat', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const unic = taskApi(7, 'Singurul task de azi');
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: [unic] });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskRow(unic.title)).toBeVisible();
  });

  test('lista cu 20 de task-uri generate', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const douazeci = Array.from({ length: 20 }, (_, i) =>
      taskApi(i + 1, `Task generat ${i + 1}`),
    );
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: douazeci });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(20);
    await expect(tracker.taskRow('Task generat 20')).toBeVisible();
  });

  test('lista trimisă cu body și contentType', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const doua = TASKURI_SIMULATE.slice(0, 2);
    await page.route(LISTA, async (route) => {
      await route.fulfill({
        body: JSON.stringify(doua),
        contentType: 'application/json',
      });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(2);
    await expect(tracker.taskRow(doua[1].title)).toBeVisible();
  });
});

test('răspunsul simulat are status 200 și două task-uri', async ({
  page,
}) => {
  const tracker = new TaskTrackerPage(page);
  const doua = [taskApi(11, 'Primul din două'), taskApi(12, 'Al doilea')];
  await page.route(LISTA, async (route) => {
    await route.fulfill({
      status: 200,
      headers: { 'x-sursa': 'mock' },
      json: doua,
    });
  });

  // Pornești așteptarea ÎNAINTE de navigare, fără await
  const raspunsLista = page.waitForResponse(LISTA);
  await tracker.goto();
  const raspuns = await raspunsLista;

  expect(raspuns.status()).toBe(200);
  const corp = await raspuns.json();
  expect(corp).toHaveLength(2);
  await expect(tracker.rows).toHaveCount(2);
});

test.describe('2.4 lista goală (TT-63)', () => {
  test('lista goală: zero rânduri și spinner ascuns', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: [] });
    });

    await tracker.goto();

    // Comportamentul real de azi
    await expect(tracker.spinner).toBeHidden();
    await expect(tracker.rows).toHaveCount(0);
  });

  test('lista goală afișează un mesaj pentru utilizator', async ({
    page,
  }) => {
    // TT-63: lista goală nu afișează niciun mesaj. Scoate test.fail()
    // după ce bug-ul e reparat.
    test.fail();
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: [] });
    });

    await tracker.goto();

    // Comportamentul dorit; azi nu există. Timeout scurt: mesajul ar
    // apărea imediat, iar testul se termină înainte de pop-up (2–6 s)
    await expect(page.getByText('Nu ai niciun task')).toBeVisible({
      timeout: 1_000,
    });
  });
});

test('după lista goală poți adăuga primul task', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const primul = 'Primul task după lista goală';
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: [] });
  });

  await tracker.goto();
  await expect(tracker.rows).toHaveCount(0);
  await tracker.addTask(primul);

  await expect(tracker.taskRow(primul)).toBeVisible();
  await expect(tracker.rows).toHaveCount(1);
});
