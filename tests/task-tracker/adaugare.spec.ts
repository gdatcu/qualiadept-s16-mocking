import { test, expect } from '../fixtures/api';
import { MESAJE, TASKURI_SIMULATE, TODOS } from '../api/date';

// Lista pornește din cele 3 task-uri simulate; tracker a navigat deja
test.use({ taskuriInitiale: [TASKURI_SIMULATE, { scope: 'test' }] });

test.describe('Task Tracker – adăugare cu rețea controlată', () => {
  test('POST-ul trimite corpul corect și desenează rândul', async ({
    tracker,
    cereriPost,
  }) => {
    const nume = 'Adăugare: raport de performanță';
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

  test('POST fără rețea afișează alerta de salvare', async ({
    tracker,
    page,
  }) => {
    const nume = 'Adăugare: salvare fără rețea';
    await page.route(TODOS, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      await route.abort('internetdisconnected');
    });

    const alerta = page.waitForEvent('dialog');
    await tracker.addTask(nume);
    const dialog = await alerta;

    expect(dialog.message()).toBe(MESAJE.eroareSalvare);
    await dialog.accept();
    await expect(tracker.taskRow(nume)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(3);
  });

  test('POST cu 500 nu desenează nimic și nu anunță', async ({
    tracker,
    page,
  }) => {
    const nume = 'Adăugare: serverul răspunde 500';
    await page.route(TODOS, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 500, json: { eroare: 'simulată' } });
    });

    await tracker.addTask(nume, 'low');

    // Comportamentul REAL de azi: niciun rând, niciun mesaj (TT-62).
    // Butonul revine la „Salvează” abia după răspuns.
    await expect(tracker.saveButton).toHaveText('Salvează');
    await expect(tracker.taskRow(nume)).toHaveCount(0);
    await expect(tracker.rows).toHaveCount(3);
    await expect(tracker.taskInput).toHaveValue(nume);
    // TT-61: butonul rămâne dezactivat, deși câmpul are text
    await expect(tracker.saveButton).toBeDisabled();
  });
});
