import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LISTA, TODOS, TASKURI_SIMULATE } from '../api/date';

test.describe('2.2 trei feluri de tipare pentru listă', () => {
  test('glob-ul LISTA prinde lista inițială', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);
  });

  test('expresia regulată prinde lista inițială', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(/\/todos\?_limit=5$/, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);
  });

  test('predicatul pe URL prinde lista inițială', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const eLista = (url: URL) =>
      url.pathname === '/todos' && url.searchParams.get('_limit') === '5';
    await page.route(eLista, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });

    await tracker.goto();
    await expect(tracker.rows).toHaveCount(3);
  });
});

test.describe('2.2 capcana tiparului TODOS', () => {
  test('tiparul TODOS nu prinde cererea listei', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    // Pare „tot ce ține de todos”, dar glob-ul cere URL-ul întreg
    await page.route(TODOS, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });

    await tracker.goto();

    // Lista a venit de la serverul real: cele 5 task-uri
    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.taskRow('delectus aut autem')).toBeVisible();
  });
});

test('tiparul fără ** nu prinde cererea listei', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  // Nu începe cu *: se rezolvă față de baseURL (tasktracker...)
  await page.route('todos?_limit=5', async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });

  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskRow('fugiat veniam minus')).toBeVisible();
});

test('URL-ul real al listei, citit din page.on', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const urluri: string[] = [];
  page.on('request', (cerere) => {
    if (cerere.url().includes('/todos')) {
      urluri.push(cerere.url());
    }
  });

  await tracker.goto();

  expect(urluri).toEqual([
    'https://jsonplaceholder.typicode.com/todos?_limit=5',
  ]);
});

test('review: ruta corectă dă exact trei rânduri', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });

  await tracker.goto();

  await expect(tracker.rows).toHaveCount(3);
  const ultimul = TASKURI_SIMULATE[2].title;
  await expect(tracker.taskRow(ultimul)).toBeVisible();
});
