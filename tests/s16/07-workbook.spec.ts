import { test, expect } from '../fixtures/api';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import {
  LISTA,
  TODO_ID,
  TASKURI_SIMULATE,
  MESAJE,
  taskApi,
  type TaskApi,
} from '../api/date';

test.describe('Ex 1 – lista simulată prin fixture', () => {
  test.use({ taskuriInitiale: [TASKURI_SIMULATE, { scope: 'test' }] });

  test('Ex 1 – trei task-uri simulate, niciunul real', async ({
    tracker,
  }) => {
    await expect(tracker.rows).toHaveCount(3);
    await expect(
      tracker.taskRow('Task simulat: verificare login'),
    ).toBeVisible();
    await expect(
      tracker.taskRow('Task simulat: test de regresie'),
    ).toBeVisible();
    await expect(tracker.taskRow('delectus aut autem')).toHaveCount(0);
  });
});

const TITLU_RO = 'Verificare câmpuri: ă â î ș ț în titlu';

test.describe('Ex 2 – un task cu diacritice', () => {
  test.use({ taskuriInitiale: [taskApi(42, TITLU_RO)] });

  test('Ex 2 – titlul cu diacritice apare exact', async ({
    tracker,
    page,
  }) => {
    await expect(tracker.rows).toHaveCount(1);
    await expect(tracker.taskTitle(TITLU_RO)).toHaveText(TITLU_RO);
    // TaskTrackerPage nu are locator pentru checkbox după nume
    await expect(
      page.getByRole('checkbox', { name: `Finalizat: ${TITLU_RO}` }),
    ).toBeVisible();
  });
});

test.describe('Ex 3 – lista cade cu 503', () => {
  test.use({ taskuriInitiale: undefined });

  test('Ex 3 – 503 la listă afișează mesajul de eroare', async ({
    page,
    incarcare,
  }) => {
    await page.route(LISTA, async (route) => {
      await route.fulfill({ status: 503, body: 'Serviciu indisponibil' });
    });
    await incarcare.open();

    await expect(incarcare.loadError).toBeVisible();
    await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
    // #f8d7da în formatul calculat de browser
    await expect(incarcare.status).toHaveCSS(
      'background-color',
      'rgb(248, 215, 218)',
    );

    const tracker = new TaskTrackerPage(page);
    await expect(tracker.rows).toHaveCount(0);
  });
});

test.describe('Ex 4 – spion pe POST', () => {
  test.use({ taskuriInitiale: [TASKURI_SIMULATE, { scope: 'test' }] });

  test('Ex 4 – două task-uri trimit două cereri POST', async ({
    tracker,
    cereriPost,
  }) => {
    const primul = 'Ex 4 – primul task spionat';
    const alDoilea = 'Ex 4 – al doilea task spionat';

    await tracker.addTask(primul, 'high');
    // Al doilea addTask abia după ce primul rând a apărut
    await expect(tracker.taskRow(primul)).toBeVisible();
    await tracker.addTask(alDoilea, 'low');
    await expect(tracker.taskRow(alDoilea)).toBeVisible();

    await expect.poll(() => cereriPost.length).toBe(2);
    expect(cereriPost[0]).toMatchObject({
      title: primul,
      priority: 'high',
      completed: false,
      userId: 1,
    });
    expect(cereriPost[1]).toMatchObject({
      title: alDoilea,
      priority: 'low',
    });
    await expect(tracker.rows).toHaveCount(5);
  });
});

test.describe('Ex 5 – răspunsul real, modificat', () => {
  test.use({ taskuriInitiale: undefined });

  test('Ex 5 – toate titlurile primesc prefixul [REAL]', async ({
    page,
  }) => {
    await page.route(LISTA, async (route) => {
      const raspuns = await route.fetch();
      const date = (await raspuns.json()) as TaskApi[];
      const marcate = date.map((task) => ({
        ...task,
        title: `[REAL] ${task.title}`,
      }));
      await route.fulfill({ response: raspuns, json: marcate });
    });

    const tracker = new TaskTrackerPage(page);
    await tracker.goto();

    const ultimul =
      '[REAL] laboriosam mollitia et enim quasi ' +
      'adipisci quia provident illum';

    await expect(tracker.rows).toHaveCount(5);
    await expect(tracker.rows.first()).toContainText(
      '[REAL] delectus aut autem',
    );
    await expect(tracker.rows.last()).toContainText(ultimul);
  });
});

test.describe('Ex 6 – ștergere eșuată', () => {
  test.use({ taskuriInitiale: [TASKURI_SIMULATE, { scope: 'test' }] });

  test('Ex 6 – rețea căzută la ștergere, rândul rămâne', async ({
    page,
    tracker,
  }) => {
    const titlu = 'Task simulat: raport de bug';
    await page.route(TODO_ID, async (route) => {
      await route.abort('internetdisconnected');
    });

    const alerta = page.waitForEvent('dialog');
    await tracker.deleteTask(titlu);
    const dialog = await alerta;
    expect(dialog.message()).toBe(MESAJE.eroareStergere);
    await dialog.accept();

    await expect(tracker.taskRow(titlu)).toBeVisible();
    await expect(tracker.rows).toHaveCount(3);
  });
});
