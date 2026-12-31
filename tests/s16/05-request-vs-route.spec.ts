import { test, expect } from '@playwright/test';
import { TASKURI_SIMULATE } from '../api/date';

// URL absolut: request merge direct la API, fără pagină
const SERVER = 'https://jsonplaceholder.typicode.com/todos?_limit=5';
const CHEI = ['completed', 'id', 'title', 'userId'];

test('serverul real are cheile din TaskApi', async ({ request }) => {
  const raspuns = await request.get(SERVER);
  expect(raspuns.status()).toBe(200);

  const taskuri = (await raspuns.json()) as Record<string, unknown>[];
  expect(taskuri).toHaveLength(5);
  for (const task of taskuri) {
    expect(Object.keys(task).sort()).toEqual(CHEI);
  }
});

test('mock-urile din date.ts au aceleași chei', async () => {
  for (const task of TASKURI_SIMULATE) {
    expect(Object.keys(task).sort()).toEqual(CHEI);
  }
});

test('tipurile de la server se potrivesc cu TaskApi', async ({
  request,
}) => {
  const raspuns = await request.get(SERVER);
  const taskuri = (await raspuns.json()) as Record<string, unknown>[];

  expect(taskuri).toHaveLength(5);
  for (const task of taskuri) {
    expect(typeof task.userId).toBe('number');
    expect(typeof task.id).toBe('number');
    expect(typeof task.title).toBe('string');
    expect(typeof task.completed).toBe('boolean');
  }
});
