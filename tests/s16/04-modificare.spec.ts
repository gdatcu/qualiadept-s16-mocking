import { test, expect, type Page } from '@playwright/test';
import { LISTA, taskApi, type TaskApi } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// Atenție: aceste teste depind de jsonplaceholder (date reale).
// Baza e răspunsul REAL; fiecare test schimbă un singur lucru în el.
async function modificaLista(
  page: Page,
  schimba: (taskuri: TaskApi[]) => TaskApi[],
) {
  await page.route(LISTA, async (route) => {
    const response = await route.fetch();
    const taskuri = (await response.json()) as TaskApi[];
    await route.fulfill({ response, json: schimba(taskuri) });
  });
}

test('primul titlu schimbat în răspunsul real', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titluNou = 'Titlu schimbat în răspuns';
  await modificaLista(page, (taskuri) => {
    taskuri[0].title = titluNou;
    return taskuri;
  });
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskTitle(titluNou)).toBeVisible();
  await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  await expect(tracker.taskTitle('fugiat veniam minus')).toBeVisible();
});

test('un al șaselea task adăugat la lista reală', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titluNou = 'Task adăugat în răspunsul real';
  await modificaLista(page, (taskuri) => {
    taskuri.push(taskApi(6, titluNou));
    return taskuri;
  });
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(6);
  await expect(tracker.rows.last()).toContainText(titluNou);
  await expect(tracker.taskTitle('delectus aut autem')).toBeVisible();
});

test('lista reală inversată începe cu laboriosam', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await modificaLista(page, (taskuri) => taskuri.reverse());
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.rows.first()).toContainText('laboriosam mollitia');
  await expect(tracker.rows.last()).toContainText('delectus aut autem');
});

test('lista reală filtrată la primele două', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await modificaLista(page, (taskuri) => taskuri.slice(0, 2));
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(2);
  await expect(tracker.taskTitle('quis ut nam facilis')).toBeVisible();
  await expect(tracker.taskRow('fugiat veniam minus')).toHaveCount(0);
});

test('doar ultimul task primește alt titlu', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titluNou = 'Ultimul task, modificat';
  await modificaLista(page, (taskuri) =>
    taskuri.map((t) => (t.id === 5 ? { ...t, title: titluNou } : t)),
  );
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskTitle(titluNou)).toBeVisible();
  await expect(tracker.taskRow('laboriosam mollitia')).toHaveCount(0);
  await expect(tracker.taskTitle('delectus aut autem')).toBeVisible();
});

test('task-urile finalizate primesc un prefix', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const cuPrefix = '[FINALIZAT] et porro tempora';
  await modificaLista(page, (taskuri) =>
    taskuri.map((t) =>
      t.completed ? { ...t, title: `[FINALIZAT] ${t.title}` } : t,
    ),
  );
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskRow('[FINALIZAT]')).toHaveCount(1);
  await expect(tracker.taskTitle(cuPrefix)).toBeVisible();
});

import { TODOS } from '../api/date';

test('răspunsul real la POST primește un sufix', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Salvare cu răspuns ajustat';
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const response = await route.fetch();
    const real = (await response.json()) as Record<string, unknown>;
    const json = { ...real, title: `${String(real.title)} (verificat)` };
    await route.fulfill({ response, json });
  });
  await tracker.goto();

  await tracker.addTask(titlu);

  await expect(tracker.taskTitle(`${titlu} (verificat)`)).toBeVisible();
  await expect(tracker.rows).toHaveCount(6);
});

test('fiecare modificare are propria asertare', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titluNou = 'Titlu de la AI, verificat';
  await modificaLista(page, (taskuri) => {
    taskuri[1].title = titluNou;
    return taskuri;
  });
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskTitle(titluNou)).toBeVisible();
  await expect(tracker.taskRow('quis ut nam facilis')).toHaveCount(0);
});
