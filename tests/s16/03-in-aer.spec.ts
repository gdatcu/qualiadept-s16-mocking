import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { ListLoad } from '../pages/ListLoad';
import {
  LISTA,
  MESAJE,
  TASKURI_SIMULATE,
  TODOS,
  TODO_ID,
  taskApi,
} from '../api/date';

// MESAJE: folosit în exercițiul 3.5
const PRIMUL = 'Task simulat: verificare login';

// O „poartă”: o promisiune pe care testul o deschide când vrea el
function poartaNoua() {
  let elibereaza: () => void = () => {};
  const poarta = new Promise<void>((r) => {
    elibereaza = r;
  });
  return { poarta, elibereaza };
}

test.describe('3.5 cereri ținute în aer de test', () => {
  test('spinner-ul stă vizibil cât lista e în aer', async ({ page }) => {
    const { poarta, elibereaza } = poartaNoua();
    const incarcare = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await poarta;
      await route.fulfill({ json: TASKURI_SIMULATE });
    });
    // Lista e în aer: spinner-ul nu dispare, deci open(), nu goto()
    await incarcare.open();

    await expect(incarcare.status).toBeVisible();
    await expect(incarcare.status).toHaveText(
      'Se încarcă datele de la server...',
    );
    await expect(tracker.rows).toHaveCount(0);

    elibereaza();
    await expect(incarcare.status).toBeHidden();
    await expect(tracker.rows).toHaveCount(3);
  });

  test('Salvează devine „Se salvează...” cât așteaptă', async ({
    page,
  }) => {
    const { poarta, elibereaza } = poartaNoua();
    const tracker = new TaskTrackerPage(page);
    const titlu = 'În aer: salvare lentă';
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });
    await page.route(TODOS, async (route) => {
      await poarta;
      await route.fulfill({ status: 201, json: taskApi(201, titlu) });
    });
    // Lista vine imediat: aici goto() e corect
    await tracker.goto();
    await tracker.addTask(titlu);

    // În aer, butonul se numește „Se salvează...”, iar saveButton
    // (numele exact „Salvează”) nu-l mai găsește: îl luăm după data-testid
    const salveaza = page.getByTestId('submit-task-btn');
    await expect(salveaza).toHaveText('Se salvează...');
    await expect(salveaza).toBeDisabled();
    await expect(tracker.taskRow(titlu)).toHaveCount(0);

    elibereaza();
    await expect(tracker.taskRow(titlu)).toBeVisible();
    await expect(tracker.rows).toHaveCount(4);
    await expect(tracker.taskInput).toHaveValue('');
  });

  test('rândul se estompează cât ștergerea e în aer', async ({ page }) => {
    const { poarta, elibereaza } = poartaNoua();
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: TASKURI_SIMULATE });
    });
    await page.route(TODO_ID, async (route) => {
      await poarta;
      await route.fulfill({ status: 200, json: {} });
    });
    await tracker.goto();
    await tracker.deleteTask(PRIMUL);

    const rand = tracker.taskRow(PRIMUL);
    const sterge = page.getByTestId('delete-btn-1');
    await expect(sterge).toHaveText('Se șterge...');
    await expect(sterge).toBeDisabled();
    await expect(rand).toHaveCSS('opacity', '0.6');

    elibereaza();
    await expect(rand).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(2);
  });
});

test('lista ținută în aer se termină cu eroare', async ({ page }) => {
  const { poarta, elibereaza } = poartaNoua();
  const incarcare = new ListLoad(page);
  await page.route(LISTA, async (route) => {
    await poarta;
    await route.fulfill({ status: 500, body: 'Internal Server Error' });
  });
  await incarcare.open();

  await expect(incarcare.status).toHaveText(
    'Se încarcă datele de la server...',
  );
  await expect(incarcare.loadError).toHaveCount(0);

  elibereaza();
  await expect(incarcare.loadError).toBeVisible();
  await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
});
