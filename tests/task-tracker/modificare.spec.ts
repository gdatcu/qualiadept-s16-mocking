import { test, expect } from '../fixtures/api';
import { LISTA, taskApi, type TaskApi } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// Lista REALĂ, modificată de rută: route.fetch → modifici → fulfill.
// Ruta stă în test, deci testele cer page și deschid singure pagina.
// Fără zstd: Firefox îl cere, iar route.fetch nu-l decomprimă.
const TITLU_NOU = 'Titlu schimbat de rută';
const AL_SASELEA = 'Task adăugat de rută';

test.describe('Task Tracker – răspunsul real, modificat', () => {
  test('primul task primește un titlu nou', async ({ page }) => {
    await page.route(LISTA, async (route) => {
      const raspuns = await route.fetch({
        headers: { ...route.request().headers(), 'accept-encoding': 'gzip' },
      });
      const taskuri = (await raspuns.json()) as TaskApi[];
      const modificate = taskuri.map((task) =>
        task.id === 1 ? { ...task, title: TITLU_NOU } : task,
      );
      await route.fulfill({ response: raspuns, json: modificate });
    });
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.taskRow(TITLU_NOU)).toBeVisible();
    await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  });

  test('ruta adaugă un al șaselea task', async ({ page }) => {
    await page.route(LISTA, async (route) => {
      const raspuns = await route.fetch({
        headers: { ...route.request().headers(), 'accept-encoding': 'gzip' },
      });
      const taskuri = (await raspuns.json()) as TaskApi[];
      const extinse = [...taskuri, taskApi(6, AL_SASELEA)];
      await route.fulfill({ response: raspuns, json: extinse });
    });
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await expect(tracker.rows).toHaveCount(6);
    await expect(tracker.taskRow(AL_SASELEA)).toContainText('Medie');
    await expect(tracker.taskRow('et porro tempora')).toBeVisible();
  });

  test('lista vine în ordine inversă', async ({ page }) => {
    await page.route(LISTA, async (route) => {
      const raspuns = await route.fetch({
        headers: { ...route.request().headers(), 'accept-encoding': 'gzip' },
      });
      const taskuri = (await raspuns.json()) as TaskApi[];
      await route.fulfill({ response: raspuns, json: taskuri.reverse() });
    });
    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.rows).toContainText([
      'laboriosam mollitia et enim quasi adipisci quia provident illum',
      'et porro tempora',
      'fugiat veniam minus',
      'quis ut nam facilis et officia qui',
      'delectus aut autem',
    ]);
  });
});
