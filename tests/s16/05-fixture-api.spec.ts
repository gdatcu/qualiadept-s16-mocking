import { test, expect } from '../fixtures/api';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
// taskApi și TODO_ID: pentru exercițiul 5.2
import {
  LISTA,
  MESAJE,
  TASKURI_SIMULATE,
  TODO_ID,
  taskApi,
} from '../api/date';

test.describe('5.2 lista simulată din fixture', () => {
  test.use({ taskuriInitiale: [TASKURI_SIMULATE, { scope: 'test' }] });

  test('afișează cele trei task-uri simulate', async ({ tracker }) => {
    await expect(tracker.rows).toHaveCount(3);
    await expect(
      tracker.taskRow('Task simulat: verificare login'),
    ).toBeVisible();
  });

  test('POST-ul pleacă cu prioritatea aleasă', async ({
    tracker,
    cereriPost,
  }) => {
    const nume = 'Task nou: verific fixture-ul api';
    await tracker.addTask(nume, 'high');

    await expect(tracker.taskRow(nume)).toContainText('Ridicată');
    await expect(tracker.rows).toHaveCount(4);
    expect(cereriPost).toHaveLength(1);
    expect(cereriPost[0]).toMatchObject({
      title: nume,
      completed: false,
      priority: 'high',
      userId: 1,
    });
  });
});

test.describe('5.2 serverul trimite o listă goală', () => {
  test.use({ taskuriInitiale: [] });

  test('lista goală nu afișează niciun rând', async ({ tracker }) => {
    await expect(tracker.rows).toHaveCount(0);
  });
});

test.describe('5.2 lista eșuează la încărcare', () => {
  // Fără ruta fixture-ului: ruta de eroare o pune testul
  test.use({ taskuriInitiale: undefined });

  test('un 500 la listă afișează mesajul de eroare', async ({
    page,
    incarcare,
  }) => {
    await page.route(LISTA, async (route) => {
      await route.fulfill({ status: 500 });
    });
    await incarcare.open();

    await expect(incarcare.loadError).toBeVisible();
    await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
    await expect(new TaskTrackerPage(page).rows).toHaveCount(0);
  });
});

test.describe('5.2 exercițiu: un singur task, apoi ștergere', () => {
  const titlu = 'Task din fixture: de șters';
  test.use({ taskuriInitiale: [taskApi(7, titlu)] });

  test('ștergerea simulată scoate rândul din listă', async ({
    tracker,
    page,
  }) => {
    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskRow(titlu)).toContainText('Medie');

    // DELETE pleacă abia la click: ruta pusă acum e la timp
    await page.route(TODO_ID, async (route) => {
      await route.fulfill({ status: 200, json: {} });
    });
    await tracker.deleteTask(titlu);

    await expect(tracker.rows).toHaveCount(0);
  });
});

test.describe('Exercițiul 4: completed de la server', () => {
  const titlu = 'Task simulat: deja finalizat la server';
  test.use({
    taskuriInitiale: [{ ...taskApi(9, titlu), completed: true }],
  });

  test('un task completed: true apare totuși nebifat', async ({
    tracker,
  }) => {
    const bifa = tracker.page.getByRole('checkbox', {
      name: `Finalizat: ${titlu}`,
    });

    await expect(tracker.rows).toHaveCount(1);
    await expect(bifa).not.toBeChecked();
  });
});
