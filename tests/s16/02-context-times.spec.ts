import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LISTA, TASKURI_SIMULATE, taskApi } from '../api/date';

test.describe('2.6 ruta pe context și pe pagină', () => {
  test('context.route simulează lista paginii', async ({
    context,
    page,
  }) => {
    const tracker = new TaskTrackerPage(page);
    await context.route(LISTA, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(3);
  });

  test('ruta paginii are prioritate față de context', async ({
    context,
    page,
  }) => {
    const tracker = new TaskTrackerPage(page);
    const dinPagina = taskApi(9, 'Răspuns din ruta paginii');
    await context.route(LISTA, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: [dinPagina] });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskRow(dinPagina.title)).toBeVisible();
  });
});

test.describe('2.6 cât timp trăiește o rută', () => {
  test('times: 1 simulează doar prima încărcare', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(
      LISTA,
      async (route) => {
        await route.fulfill({ json: TASKURI_SIMULATE });
      },
      { times: 1 },
    );

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);

    // A doua încărcare merge la serverul real
    await page.reload();
    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.taskRow('delectus aut autem')).toBeVisible();
  });

  test('după unroute lista vine de la server', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);

    await page.unroute(LISTA);
    await page.reload();
    await expect(tracker.rows).toHaveCount(5);
  });
});

test('page.route nu se aplică altei pagini', async ({ context, page }) => {
  const prima = new TaskTrackerPage(page);
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
  await prima.goto();
  await expect(prima.rows).toHaveCount(3);

  // Același context, pagină nouă: ruta primei pagini nu ajunge aici
  const paginaNoua = await context.newPage();
  const aDoua = new TaskTrackerPage(paginaNoua);
  await aDoua.goto();
  await expect(aDoua.rows).toHaveCount(5);
});

test('times: 2 simulează primele două încărcări', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await page.route(
    LISTA,
    async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    },
    { times: 2 },
  );

  await tracker.goto();
  await expect(tracker.rows).toHaveCount(3);

  await page.reload();
  await expect(tracker.rows).toHaveCount(3);
  await expect(tracker.taskRow(TASKURI_SIMULATE[0].title)).toBeVisible();

  // A treia încărcare: ruta s-a consumat, vin datele reale
  await page.reload();
  await expect(tracker.rows).toHaveCount(5);
});
