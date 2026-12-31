import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LISTA, MESAJE, TODOS, taskApi } from '../api/date';

// Căi relative la folderul din care rulezi (rădăcina repo-ului)
const HAR_LISTA = 'tests/data/hars/todos-lista.har';
const HAR_NOU = 'tests/data/hars/todos-inregistrat.har';

test('lista de task-uri vine din fișierul HAR', async ({ page }) => {
  // Doar GET-ul listei întreabă HAR-ul; restul merge în rețea
  await page.routeFromHAR(HAR_LISTA, { url: LISTA });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskRow('delectus aut autem')).toBeVisible();
});

test('înregistrează lista reală într-un HAR nou', async ({ page }) => {
  test.skip(!process.env.HAR_UPDATE, 'rulează doar cu HAR_UPDATE=1');

  // update: true = înregistrează; fișierul se scrie la context.close()
  await page.routeFromHAR(HAR_NOU, {
    url: LISTA,
    update: true,
    updateContent: 'embed',
  });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
});

test('fără url, fallback trimite restul cererilor în rețea', async ({
  page,
}) => {
  // Fără url, TOATE cererile întreabă întâi HAR-ul
  await page.routeFromHAR(HAR_LISTA, { notFound: 'fallback' });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskRow('et porro tempora')).toBeVisible();
});

test('POST-ul lipsă din HAR este anulat implicit', async ({ page }) => {
  // '**/todos**' prinde și lista, și POST-ul; HAR-ul are doar lista
  await page.routeFromHAR(HAR_LISTA, { url: '**/todos**' });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  await expect(tracker.rows).toHaveCount(5);

  const alerta = page.waitForEvent('dialog');
  await tracker.addTask('Capcană: POST care nu e în HAR');
  const dialog = await alerta;

  expect(dialog.message()).toBe(MESAJE.eroareSalvare);
  await dialog.accept();
  await expect(tracker.rows).toHaveCount(5);
});

test('lista din HAR și POST-ul simulat lucrează împreună', async ({
  page,
}) => {
  await page.routeFromHAR(HAR_LISTA, { url: LISTA });
  await page.route(TODOS, async (route) => {
    const corp = route.request().postDataJSON() as { title: string };
    await route.fulfill({ status: 201, json: taskApi(201, corp.title) });
  });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  const nume = 'Task nou: salvat peste lista din HAR';
  await tracker.addTask(nume, 'low');

  await expect(tracker.taskRow(nume)).toContainText('Scăzută');
  await expect(tracker.rows).toHaveCount(6);
});
