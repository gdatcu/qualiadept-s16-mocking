import { test, expect, type Page } from '@playwright/test';
import { LISTA, TODOS, TODO_ID, TASKURI_SIMULATE } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// Corpul trimis de Task Tracker la Salvează
type CorpPost = {
  title: string;
  completed: boolean;
  priority: string;
  userId: number;
};

// Lista simulată: testele nu depind de serverul real
async function listaSimulata(page: Page) {
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
}

test('POST spionat: corpul trimis și rândul nou', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Verificare export raport';
  let cerere: CorpPost | undefined;
  await listaSimulata(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = route.request().postDataJSON() as CorpPost;
    cerere = corp;
    await route.fulfill({ status: 201, json: { ...corp, id: 201 } });
  });
  await tracker.goto();

  await tracker.addTask(titlu, 'high');

  await expect(tracker.rows).toHaveCount(4);
  await expect(tracker.taskRow(titlu)).toContainText('Ridicată');
  expect(cerere).toMatchObject({
    title: titlu,
    priority: 'high',
    completed: false,
    userId: 1,
  });
});

test('serverul decide titlul afișat în listă', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Raport nou de la QA';
  const titluServer = titlu.toUpperCase();
  await listaSimulata(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = route.request().postDataJSON() as CorpPost;
    // „Serverul” normalizează titlul: îl întoarce cu majuscule
    await route.fulfill({
      status: 201,
      json: { ...corp, title: corp.title.toUpperCase(), id: 201 },
    });
  });
  await tracker.goto();

  await tracker.addTask(titlu);

  // exact: true = text întreg, sensibil la majuscule
  await expect(page.getByText(titluServer, { exact: true })).toBeVisible();
  await expect(page.getByText(titlu, { exact: true })).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(4);
});

test('DELETE spionat: id-ul din URL, rândul dispare', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const deSters = 'Task simulat: raport de bug';
  let urlSters = '';
  await listaSimulata(page);
  await page.route(TODO_ID, async (route) => {
    if (route.request().method() !== 'DELETE') {
      await route.fallback();
      return;
    }
    urlSters = route.request().url();
    await route.fulfill({ status: 200, json: {} });
  });
  await tracker.goto();

  await tracker.deleteTask(deSters);

  await expect(tracker.taskRow(deSters)).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(2);
  expect(urlSters).toMatch(/\/todos\/2$/);
});

test('răspuns fără priority: UI ia valoarea aleasă', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Task cu prioritate scăzută';
  let cerere: CorpPost | undefined;
  await listaSimulata(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = route.request().postDataJSON() as CorpPost;
    cerere = corp;
    // Răspunsul NU conține priority
    await route.fulfill({
      status: 201,
      json: { id: 201, title: corp.title },
    });
  });
  await tracker.goto();

  await tracker.addTask(titlu, 'low');

  await expect(tracker.taskRow(titlu)).toContainText('Scăzută');
  await expect(tracker.taskRow(titlu)).toHaveAttribute(
    'data-priority',
    'low',
  );
  await expect(tracker.prioritySelect).toHaveValue('medium');
  expect(cerere).toMatchObject({ title: titlu, priority: 'low' });
});

test('expect.poll așteaptă cererea în spion', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Cerere numărată de spion';
  const cereri: CorpPost[] = [];
  await listaSimulata(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = route.request().postDataJSON() as CorpPost;
    cereri.push(corp);
    await route.fulfill({ status: 201, json: { ...corp, id: 201 } });
  });
  await tracker.goto();

  await tracker.addTask(titlu);

  // Spionul se umple asincron: poll reîncearcă până trece
  await expect.poll(() => cereri.length).toBe(1);
  expect(cereri[0]).toMatchObject({ title: titlu, priority: 'medium' });
  await expect(tracker.taskRow(titlu)).toHaveCount(1);
});

test('waitForRequest prinde POST-ul plecat', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Cerere prinsă din eveniment';
  await listaSimulata(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = route.request().postDataJSON() as CorpPost;
    await route.fulfill({ status: 201, json: { ...corp, id: 201 } });
  });
  await tracker.goto();

  // Pornești așteptarea ÎNAINTE de click, fără await
  const cererePost = page.waitForRequest(
    (r) => r.method() === 'POST' && r.url().endsWith('/todos'),
  );
  await tracker.addTask(titlu, 'low');
  const cerere = await cererePost;

  expect(cerere.postDataJSON()).toMatchObject({
    title: titlu,
    priority: 'low',
  });
  await expect(tracker.taskRow(titlu)).toContainText('Scăzută');
});

test('două salvări, două cereri, în ordine', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const primul = 'Prima salvare spionată';
  const alDoilea = 'A doua salvare spionată';
  const cereri: CorpPost[] = [];
  await listaSimulata(page);
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = route.request().postDataJSON() as CorpPost;
    cereri.push(corp);
    await route.fulfill({ status: 201, json: { ...corp, id: 201 } });
  });
  await tracker.goto();

  await tracker.addTask(primul);
  // Între două addTask: așteptăm rândul primului (lecția din S14)
  await expect(tracker.taskRow(primul)).toBeVisible();
  await tracker.addTask(alDoilea);
  await expect(tracker.taskRow(alDoilea)).toBeVisible();

  await expect
    .poll(() => cereri.map((c) => c.title))
    .toEqual([primul, alDoilea]);
  await expect(tracker.rows).toHaveCount(5);
});

test('două ștergeri spionate, id-urile în ordine', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const primul = TASKURI_SIMULATE[0].title;
  const alTreilea = TASKURI_SIMULATE[2].title;
  const iduri: string[] = [];
  await listaSimulata(page);
  await page.route(TODO_ID, async (route) => {
    if (route.request().method() !== 'DELETE') {
      await route.fallback();
      return;
    }
    const url = route.request().url();
    iduri.push(url.split('/').pop() ?? '');
    await route.fulfill({ status: 200, json: {} });
  });
  await tracker.goto();

  await tracker.deleteTask(primul);
  await expect(tracker.taskRow(primul)).toHaveCount(0);
  await tracker.deleteTask(alTreilea);
  await expect(tracker.taskRow(alTreilea)).toHaveCount(0);

  await expect.poll(() => iduri).toEqual(['1', '3']);
  await expect(tracker.rows).toHaveCount(1);
  await expect(tracker.taskTitle(TASKURI_SIMULATE[1].title)).toBeVisible();
});
