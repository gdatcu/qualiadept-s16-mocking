import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import {
  LISTA,
  TODOS,
  TODO_ID,
  TASKURI_SIMULATE,
  type TaskApi,
} from '../api/date';

// Capitolul 1: observăm rețeaua reală, FĂRĂ mocking
const URL_LISTA = 'https://jsonplaceholder.typicode.com/todos?_limit=5';

test.describe('Rețeaua Task Tracker, fără mocking', () => {
  test('lista pleacă la jsonplaceholder ca GET', async ({ page }) => {
    const cereri: string[] = [];
    const raspunsuri: string[] = [];

    // Ascultătorii se pun ÎNAINTE de navigare
    page.on('request', (cerere) => {
      cereri.push(`${cerere.method()} ${cerere.url()}`);
    });
    page.on('response', (raspuns) => {
      raspunsuri.push(`${raspuns.status()} ${raspuns.url()}`);
    });

    const tracker = new TaskTrackerPage(page);
    await tracker.goto();
    await expect(tracker.rows).toHaveCount(5);

    const lista = cereri.filter((c) => c.includes('todos?_limit=5'));
    expect(lista).toEqual([`GET ${URL_LISTA}`]);
    expect(raspunsuri).toContain(`200 ${URL_LISTA}`);
  });

  test('waitForResponse prinde lista de 5 task-uri', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);

    // Pornești așteptarea ÎNAINTE de navigare, fără await
    const raspunsP = page.waitForResponse(LISTA);
    await tracker.goto();
    const raspuns = await raspunsP;

    expect(raspuns.status()).toBe(200);
    const taskuri = (await raspuns.json()) as TaskApi[];
    expect(taskuri).toHaveLength(5);
    expect(taskuri[0].title).toBe('delectus aut autem');
  });
});

test('DELETE pleacă spre /todos/1 la Șterge', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  // Așteptarea pornește ÎNAINTE de click
  const cerereP = page.waitForRequest(TODO_ID);
  await tracker.deleteTask('delectus aut autem');
  const cerere = await cerereP;

  expect(cerere.method()).toBe('DELETE');
  expect(cerere.url()).toMatch(/\/todos\/1$/);
  await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  await expect(tracker.rows).toHaveCount(4);
});

test('POST trimite corpul complet la server', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  const nume = 'Rețea: task trimis la server';

  // Spion: cererea pleacă real, noi doar o citim
  const cerereP = page.waitForRequest(TODOS);
  await tracker.addTask(nume, 'high');
  const cerere = await cerereP;

  expect(cerere.method()).toBe('POST');
  expect(cerere.postDataJSON()).toEqual({
    title: nume,
    completed: false,
    priority: 'high',
    userId: 1,
  });
  await expect(tracker.taskRow(nume)).toContainText('Ridicată');
});

test('POST cu prioritate scăzută ajunge la server', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  const nume = 'Rețea: task cu prioritate scăzută';

  const cerereP = page.waitForRequest(TODOS);
  await tracker.addTask(nume, 'low');
  const cerere = await cerereP;

  expect(cerere.postDataJSON()).toMatchObject({
    title: nume,
    priority: 'low',
  });
  await expect(tracker.taskRow(nume)).toContainText('Scăzută');
});

test('forma reală are aceleași chei ca mock-ul', async ({ request }) => {
  const raspuns = await request.get(URL_LISTA);
  expect(raspuns.ok()).toBe(true);

  const reale = (await raspuns.json()) as TaskApi[];
  expect(reale).toHaveLength(5);

  const cheiReale = Object.keys(reale[0]).sort();
  const cheiMock = Object.keys(TASKURI_SIMULATE[0]).sort();
  expect(cheiReale).toEqual(cheiMock);
});

test('fiecare task real are tipurile din TaskApi', async ({ request }) => {
  const raspuns = await request.get(URL_LISTA);
  const reale = (await raspuns.json()) as TaskApi[];
  expect(reale).toHaveLength(5);

  for (const task of reale) {
    expect(typeof task.userId).toBe('number');
    expect(typeof task.id).toBe('number');
    expect(typeof task.title).toBe('string');
    expect(typeof task.completed).toBe('boolean');
  }
});

test('cererile pleacă în ordinea GET, POST, DELETE', async ({ page }) => {
  const metode: string[] = [];
  page.on('request', (cerere) => {
    const api = cerere.url().startsWith('https://jsonplaceholder');
    if (api && cerere.method() !== 'OPTIONS') {
      metode.push(cerere.method());
    }
  });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  const nume = 'Rețea: task pentru ordinea cererilor';
  await tracker.addTask(nume);
  await expect(tracker.taskRow(nume)).toBeVisible();

  await tracker.deleteTask('et porro tempora');
  await expect(tracker.taskRow('et porro tempora')).toHaveCount(0);

  expect(metode).toEqual(['GET', 'POST', 'DELETE']);
});

test('răspunsul POST vine cu 201 și titlul trimis', async ({ page }) => {
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  const nume = 'Rețea: răspunsul serverului la POST';

  const raspunsP = page.waitForResponse(
    (raspuns) =>
      raspuns.url().endsWith('/todos') &&
      raspuns.request().method() === 'POST',
  );
  await tracker.addTask(nume);
  const raspuns = await raspunsP;

  expect(raspuns.status()).toBe(201);
  const corp = (await raspuns.json()) as TaskApi;
  expect(corp.title).toBe(nume);
  expect(typeof corp.id).toBe('number');
  await expect(tracker.taskRow(nume)).toBeVisible();
});

test('nicio cerere spre API nu eșuează la încărcare', async ({ page }) => {
  const esuate: string[] = [];
  page.on('requestfailed', (cerere) => {
    esuate.push(cerere.url());
  });

  const tracker = new TaskTrackerPage(page);
  await tracker.goto();
  await expect(tracker.rows).toHaveCount(5);

  const api = esuate.filter((url) => url.includes('jsonplaceholder'));
  expect(api).toEqual([]);
});
