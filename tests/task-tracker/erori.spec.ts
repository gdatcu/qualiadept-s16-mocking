import { test, expect } from '../fixtures/api';
import { LISTA, MESAJE } from '../api/date';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';

// Lista cade: ruta în test + incarcare.open(), FĂRĂ fixture-ul tracker
test.use({ taskuriInitiale: undefined });

test.describe('Task Tracker – lista nu se încarcă', () => {
  test('GET cu 500 afișează mesajul de eroare', async ({
    page,
    incarcare,
  }) => {
    await page.route(LISTA, async (route) => {
      await route.fulfill({ status: 500, body: 'Eroare simulată' });
    });
    const lista = new TaskTrackerPage(page);

    await incarcare.open();

    await expect(incarcare.status).toHaveText(MESAJE.eroareLista);
    await expect(incarcare.status).toHaveCSS(
      'background-color',
      'rgb(248, 215, 218)',
    );
    await expect(lista.rows).toHaveCount(0);
  });

  test('GET cu 503 arată același mesaj', async ({ page, incarcare }) => {
    await page.route(LISTA, async (route) => {
      await route.fulfill({
        status: 503,
        headers: { 'retry-after': '120' },
        body: 'Serviciu indisponibil',
      });
    });
    const lista = new TaskTrackerPage(page);

    await incarcare.open();

    await expect(incarcare.loadError).toBeVisible();
    await expect(lista.rows).toHaveCount(0);
  });

  test('rețea căzută la încărcarea listei', async ({ page, incarcare }) => {
    await page.route(LISTA, async (route) => {
      await route.abort('internetdisconnected');
    });
    const lista = new TaskTrackerPage(page);

    await incarcare.open();

    await expect(incarcare.loadError).toBeVisible();
    await expect(lista.rows).toHaveCount(0);
  });

  test('JSON invalid de la server e tratat ca eroare', async ({
    page,
    incarcare,
  }) => {
    await page.route(LISTA, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{"title": "neterminat',
      });
    });
    const lista = new TaskTrackerPage(page);

    await incarcare.open();

    await expect(incarcare.loadError).toBeVisible();
    await expect(lista.rows).toHaveCount(0);
  });
});
