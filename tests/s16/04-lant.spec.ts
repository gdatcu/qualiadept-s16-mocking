import { test, expect } from '@playwright/test';
import { LISTA, TODOS, TASKURI_SIMULATE } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

type Corp = Record<string, unknown>;

test('ultimul handler înregistrat rulează primul', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const ordine: string[] = [];
  await page.route(LISTA, async (route) => {
    ordine.push('A');
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
  await page.route(LISTA, async (route) => {
    ordine.push('B');
    await route.fallback();
  });
  await page.route(LISTA, async (route) => {
    ordine.push('C');
    await route.fallback();
  });
  await tracker.goto();

  expect(ordine).toEqual(['C', 'B', 'A']);
  await expect(tracker.rows).toHaveCount(3);
});

test('logger general plus server simulat pentru POST', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Task prin lanțul de rute';
  const metode: string[] = [];
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
  // Înregistrat PRIMUL, rulează ULTIMUL: decide răspunsul la POST
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = route.request().postDataJSON() as Corp;
    await route.fulfill({ status: 201, json: { ...corp, id: 201 } });
  });
  // Înregistrat ULTIMUL, rulează PRIMUL: notează metoda și pasează
  await page.route(TODOS, async (route) => {
    metode.push(route.request().method());
    await route.fallback();
  });
  await tracker.goto();

  await tracker.addTask(titlu);

  await expect(tracker.taskTitle(titlu)).toBeVisible();
  expect(metode).toContain('POST');
});

test('fallback cu postData modifică cererea', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const titlu = 'Titlu trecut prin lanț';
  const primite: string[] = [];
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
  // Rulează al doilea: serverul simulat vede corpul DEJA modificat
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = route.request().postDataJSON() as Corp;
    primite.push(String(corp.title));
    await route.fulfill({ status: 201, json: { ...corp, id: 201 } });
  });
  // Rulează primul: schimbă titlul și pasează mai departe
  await page.route(TODOS, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const corp = route.request().postDataJSON() as Corp;
    const corpNou = { ...corp, title: `[lanț] ${String(corp.title)}` };
    await route.fallback({ postData: JSON.stringify(corpNou) });
  });
  await tracker.goto();

  await tracker.addTask(titlu);

  await expect(tracker.taskTitle(`[lanț] ${titlu}`)).toBeVisible();
  expect(primite).toEqual([`[lanț] ${titlu}`]);
});

test('continue oprește lanțul de handler-e', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  let apeluriVechi = 0;
  // Handler vechi: ar simula lista
  await page.route(LISTA, async (route) => {
    apeluriVechi += 1;
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
  // Handler nou: continue trimite cererea direct în rețea
  await page.route(LISTA, async (route) => {
    await route.continue();
  });
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(5);
  await expect(tracker.taskTitle('delectus aut autem')).toBeVisible();
  expect(apeluriVechi).toBe(0);
});

test('un fulfill la începutul lanțului îl oprește', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  const ordine: string[] = [];
  await page.route(LISTA, async (route) => {
    ordine.push('A');
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
  await page.route(LISTA, async (route) => {
    ordine.push('B');
    await route.fallback();
  });
  await page.route(LISTA, async (route) => {
    ordine.push('C');
    await route.fallback();
  });
  await page.route(LISTA, async (route) => {
    ordine.push('D');
    await route.fulfill({ json: [] });
  });
  await tracker.goto();

  expect(ordine).toEqual(['D']);
  await expect(tracker.rows).toHaveCount(0);
});
