import { test, expect } from '../fixtures/api';
import { MESAJE, TASKURI_SIMULATE, TODO_ID } from '../api/date';

// Lista pornește din cele 3 task-uri simulate; DELETE merge la /todos/<id>
test.use({ taskuriInitiale: [TASKURI_SIMULATE, { scope: 'test' }] });

const TITLU = 'Task simulat: raport de bug';

test.describe('Task Tracker – ștergere cu server simulat', () => {
  test('DELETE 200 simulat scoate rândul din listă', async ({
    tracker,
    page,
  }) => {
    await page.route(TODO_ID, async (route) => {
      if (route.request().method() !== 'DELETE') {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 200, json: {} });
    });

    await tracker.deleteTask(TITLU);

    await expect(tracker.taskRow(TITLU)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(2);
  });

  test('DELETE cu 500 afișează alerta și păstrează rândul', async ({
    tracker,
    page,
  }) => {
    await page.route(TODO_ID, async (route) => {
      if (route.request().method() !== 'DELETE') {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 500, body: 'Eroare simulată' });
    });

    const alerta = page.waitForEvent('dialog');
    await tracker.deleteTask(TITLU);
    const dialog = await alerta;

    expect(dialog.message()).toBe(MESAJE.eroareStergere);
    await dialog.accept();
    await expect(tracker.taskRow(TITLU)).toBeVisible();
    await expect(tracker.taskRow(TITLU)).toHaveCSS('opacity', '1');
    await expect(tracker.rows).toHaveCount(3);
  });
});
