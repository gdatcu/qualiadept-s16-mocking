import { test, expect, type Page } from '@playwright/test';
import { LISTA, TODOS, TASKURI_SIMULATE } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// Atenție: POST-ul pleacă la jsonplaceholder (rețea reală).
// Lista e simulată, ca să nu depindem de două ori de server.
type CorpPost = {
  title: string;
  completed: boolean;
  priority: string;
  userId: number;
};

async function listaSimulata(page: Page) {
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
}

test('continue cu titlul schimbat ajunge la server', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Salvare prin rețeaua reală';
  const titluTrimis = `[QA] ${titlu}`;
  await listaSimulata(page);
  await page.route(TODOS, async (route) => {
    const cerere = route.request();
    if (cerere.method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = cerere.postDataJSON() as CorpPost;
    const corpNou = { ...corp, title: `[QA] ${corp.title}` };
    await route.continue({ postData: JSON.stringify(corpNou) });
  });
  await tracker.goto();

  await tracker.addTask(titlu);

  // jsonplaceholder întoarce corpul primit: UI arată titlul NOU
  await expect(tracker.taskTitle(titluTrimis)).toBeVisible();
  await expect(page.getByText(titlu, { exact: true })).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(4);
});

test('continue cu header nou păstrează salvarea', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Salvare cu header de test';
  await listaSimulata(page);
  await page.route(TODOS, async (route) => {
    const cerere = route.request();
    if (cerere.method() !== 'POST') {
      await route.fallback();
      return;
    }
    await route.continue({
      headers: { ...cerere.headers(), 'x-test': 's16' },
    });
  });
  await tracker.goto();

  await tracker.addTask(titlu);

  await expect(tracker.taskTitle(titlu)).toBeVisible();
  await expect(tracker.rows).toHaveCount(4);
});

test('continue cu prioritatea schimbată în cerere', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Prioritate schimbată pe drum';
  await listaSimulata(page);
  await page.route(TODOS, async (route) => {
    const cerere = route.request();
    if (cerere.method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = cerere.postDataJSON() as CorpPost;
    const corpNou = { ...corp, priority: 'high' };
    await route.continue({ postData: JSON.stringify(corpNou) });
  });
  await tracker.goto();

  await tracker.addTask(titlu, 'low');

  await expect(tracker.taskRow(titlu)).toContainText('Ridicată');
  await expect(tracker.taskRow(titlu)).toHaveAttribute(
    'data-priority',
    'high',
  );
});
