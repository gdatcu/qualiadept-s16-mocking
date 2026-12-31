import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { ListLoad } from '../pages/ListLoad';
import { LISTA, MESAJE, TASKURI_SIMULATE } from '../api/date';

// Lista eșuează: deschidem cu incarcare.open(), nu cu tracker.goto().
// TASKURI_SIMULATE: folosit în Exercițiul 1 din 3.10.
test.describe('3.1 serverul răspunde cu eroare la listă', () => {
  test('lista cu status 500 afișează mesajul de eroare', async ({
    page,
  }) => {
    const incarcare = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ status: 500, body: 'Internal Server Error' });
    });
    await incarcare.open();

    await expect(incarcare.loadError).toBeVisible();
    await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
    await expect(tracker.rows).toHaveCount(0);
  });

  // Același scenariu, alte coduri: un test pentru fiecare
  for (const cod of [503, 404]) {
    test(`lista cu status ${cod} afișează același mesaj`, async ({
      page,
    }) => {
      const incarcare = new ListLoad(page);
      const tracker = new TaskTrackerPage(page);
      await page.route(LISTA, async (route) => {
        await route.fulfill({ status: cod, body: `Eroare ${cod}` });
      });
      await incarcare.open();

      await expect(incarcare.loadError).toBeVisible();
      await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
      await expect(tracker.rows).toHaveCount(0);
    });
  }

  test('JSON invalid cu status 200 dă tot eroare', async ({ page }) => {
    const incarcare = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      // Status bun, corp stricat: response.json() aruncă
      await route.fulfill({ status: 200, body: 'nu e json' });
    });
    await incarcare.open();

    await expect(incarcare.loadError).toBeVisible();
    await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
    await expect(tracker.rows).toHaveCount(0);
  });

  test('un obiect în loc de tablou ascunde mesajul', async ({ page }) => {
    const incarcare = new ListLoad(page);
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      // JSON valid, formă greșită: data.forEach nu există pe un obiect
      await route.fulfill({ json: { mesaj: 'x' } });
    });
    await incarcare.open();

    // Spinner-ul e ascuns înainte de forEach: textul e scris, nu se vede
    await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
    await expect(incarcare.status).toBeHidden();
    await expect(tracker.rows).toHaveCount(0);
  });
});

test('lista cu status 429 are mesajul pe roșu', async ({ page }) => {
  const incarcare = new ListLoad(page);
  await page.route(LISTA, async (route) => {
    await route.fulfill({ status: 429, body: 'Too Many Requests' });
  });
  await incarcare.open();

  await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
  // #f8d7da și #721c24, în forma calculată de browser
  await expect(incarcare.status).toHaveCSS(
    'background-color',
    'rgb(248, 215, 218)',
  );
  await expect(incarcare.status).toHaveCSS('color', 'rgb(114, 28, 36)');
});

test('eroarea trece după reîncărcarea paginii', async ({ page }) => {
  const incarcare = new ListLoad(page);
  const tracker = new TaskTrackerPage(page);
  // Pusă prima, rulează ultima: serverul care și-a revenit
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: TASKURI_SIMULATE });
  });
  // Pusă ultima, rulează prima, o singură dată
  await page.route(
    LISTA,
    async (route) => {
      await route.fulfill({ status: 503, body: 'Service Unavailable' });
    },
    { times: 1 },
  );

  await incarcare.open();
  await expect(incarcare.loadError).toBeVisible();

  await page.reload();
  await expect(incarcare.status).toBeHidden();
  await expect(tracker.rows).toHaveCount(3);
});

test('lista cu status 502 e verificată complet', async ({ page }) => {
  const incarcare = new ListLoad(page);
  const tracker = new TaskTrackerPage(page);
  await page.route(LISTA, async (route) => {
    await route.fulfill({ status: 502, body: 'Bad Gateway' });
  });
  await incarcare.open();

  // Ce vede utilizatorul: mesajul exact, pe elementul spinner-ului
  await expect(incarcare.loadError).toBeVisible();
  await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
  await expect(incarcare.status).not.toHaveText(
    'Se încarcă datele de la server...',
  );
  // Ce nu mai există: niciun rând, nici real, nici vechi
  await expect(tracker.rows).toHaveCount(0);
});
