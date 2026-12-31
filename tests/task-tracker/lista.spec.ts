import { test, expect } from '../fixtures/api';
import {
  LISTA,
  TASKURI_SIMULATE,
  taskApi,
  type TaskApi,
} from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

const TITLU_DIACRITICE = 'Verifică încărcarea: ș, ț, ă, î, â';

test.describe('Lista – date simulate de server', () => {
  test.use({ taskuriInitiale: [TASKURI_SIMULATE, { scope: 'test' }] });

  test('afișează cele trei task-uri simulate', async ({ tracker }) => {
    await expect(tracker.rows).toHaveCount(3);
    for (const task of TASKURI_SIMULATE) {
      await expect(tracker.taskRow(task.title)).toContainText('Medie');
    }
    await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  });
});

test.describe('Lista – serverul trimite o listă goală', () => {
  test.use({ taskuriInitiale: [] });

  // Comportamentul real de azi: niciun mesaj „nu ai task-uri” (TT-63)
  test('lista goală ascunde spinner-ul, fără rânduri', async ({
    tracker,
    incarcare,
  }) => {
    await expect(incarcare.status).toBeHidden();
    await expect(tracker.rows).toHaveCount(0);
  });
});

// Fără test.use: lista vine de la server. Ruta stă în test,
// deci testul cere page, nu tracker (tracker ar naviga înaintea rutei).
test('lista reală, tăiată la primele două task-uri', async ({ page }) => {
  await page.route(LISTA, async (route) => {
    // Firefox cere și zstd, pe care route.fetch nu-l decomprimă
    const raspuns = await route.fetch({
      headers: { ...route.request().headers(), 'accept-encoding': 'gzip' },
    });
    const taskuri = (await raspuns.json()) as TaskApi[];
    await route.fulfill({ response: raspuns, json: taskuri.slice(0, 2) });
  });
  const tracker = new TaskTrackerPage(page);
  await tracker.goto();

  await expect(tracker.rows).toHaveCount(2);
  await expect(tracker.taskRow('delectus aut autem')).toBeVisible();
  await expect(tracker.taskRow('fugiat veniam minus')).toHaveCount(0);
});

test.describe('Lista – titlu cu diacritice', () => {
  test.use({ taskuriInitiale: [taskApi(7, TITLU_DIACRITICE)] });

  test('titlul cu diacritice ajunge întreg în pagină', async ({
    tracker,
    page,
  }) => {
    const bifa = page.getByRole('checkbox', {
      name: `Finalizat: ${TITLU_DIACRITICE}`,
    });

    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskTitle(TITLU_DIACRITICE)).toHaveText(
      TITLU_DIACRITICE,
    );
    await expect(bifa).not.toBeChecked();
  });
});
