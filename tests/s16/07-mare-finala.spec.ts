import { type Route } from '@playwright/test';
import { test, expect } from '../fixtures/api';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import {
  LISTA,
  TODOS,
  TODO_ID,
  TASKURI_SIMULATE,
  MESAJE,
} from '../api/date';

type Cerere = 'lista' | 'salvare' | 'stergere';
type Defect = '500' | '503' | 'retea';
type Caz = { cerere: Cerere; defect: Defect; asteptat: string };

// Matricea: 3 cereri × 3 defecte = 9 teste. Comportamentul de AZI.
const CAZURI: Caz[] = [
  { cerere: 'lista', defect: '500', asteptat: 'mesaj și 0 rânduri' },
  { cerere: 'lista', defect: '503', asteptat: 'mesaj și 0 rânduri' },
  { cerere: 'lista', defect: 'retea', asteptat: 'mesaj și 0 rânduri' },
  { cerere: 'salvare', defect: '500', asteptat: 'nimic afișat (TT-62)' },
  { cerere: 'salvare', defect: '503', asteptat: 'nimic afișat (TT-62)' },
  { cerere: 'salvare', defect: 'retea', asteptat: 'alertă de salvare' },
  { cerere: 'stergere', defect: '500', asteptat: 'alertă, rândul rămâne' },
  { cerere: 'stergere', defect: '503', asteptat: 'alertă, rândul rămâne' },
  { cerere: 'stergere', defect: 'retea', asteptat: 'alertă, rândul rămâne' },
];

const cazuriPentru = (cerere: Cerere) =>
  CAZURI.filter((caz) => caz.cerere === cerere);

const titluTest = (caz: Caz) =>
  `${caz.cerere} · ${caz.defect} → ${caz.asteptat}`;

// Un singur loc care știe cum „cade” serverul
async function cuDefect(route: Route, defect: Defect) {
  if (defect === 'retea') {
    await route.abort('internetdisconnected');
    return;
  }
  await route.fulfill({
    status: Number(defect),
    body: `Eroare simulată ${defect}`,
  });
}

// Rândul pe care încercăm să-l ștergem
const DE_STERS = 'Task simulat: raport de bug';

test.describe('Matrice – lista (GET)', () => {
  test.use({ taskuriInitiale: undefined });

  for (const caz of cazuriPentru('lista')) {
    test(titluTest(caz), async ({ page, incarcare }) => {
      await page.route(LISTA, async (route) => {
        await cuDefect(route, caz.defect);
      });
      await incarcare.open();

      await expect(incarcare.loadError).toBeVisible();
      const tracker = new TaskTrackerPage(page);
      await expect(tracker.rows).toHaveCount(0);
    });
  }
});

test.describe('Matrice – salvare (POST)', () => {
  test.use({ taskuriInitiale: [TASKURI_SIMULATE, { scope: 'test' }] });

  for (const caz of cazuriPentru('salvare')) {
    test(titluTest(caz), async ({ page, tracker }) => {
      const titlu = `Matrice salvare ${caz.defect}`;
      let cereri = 0;
      await page.route(TODOS, async (route) => {
        if (route.request().method() !== 'POST') {
          await route.fallback();
          return;
        }
        cereri += 1;
        await cuDefect(route, caz.defect);
      });

      if (caz.defect === 'retea') {
        const alerta = page.waitForEvent('dialog');
        await tracker.addTask(titlu, 'high');
        const dialog = await alerta;
        expect(dialog.message()).toBe(MESAJE.eroareSalvare);
        await dialog.accept();
      } else {
        await tracker.addTask(titlu, 'high');
        await expect.poll(() => cereri).toBe(1);
        // TT-62: niciun mesaj; așteptăm finally (textul revine)
        await expect(tracker.saveButton).toHaveText('Salvează');
        await expect(tracker.taskInput).toHaveValue(titlu);
      }

      await expect(tracker.taskRow(titlu)).toHaveCount(0);
      await expect(tracker.rows).toHaveCount(3);
    });
  }
});

test.describe('Matrice – ștergere (DELETE)', () => {
  test.use({ taskuriInitiale: [TASKURI_SIMULATE, { scope: 'test' }] });

  for (const caz of cazuriPentru('stergere')) {
    test(titluTest(caz), async ({ page, tracker }) => {
      await page.route(TODO_ID, async (route) => {
        await cuDefect(route, caz.defect);
      });

      const alerta = page.waitForEvent('dialog');
      await tracker.deleteTask(DE_STERS);
      const dialog = await alerta;
      expect(dialog.message()).toBe(MESAJE.eroareStergere);
      await dialog.accept();

      await expect(tracker.taskRow(DE_STERS)).toBeVisible();
      await expect(tracker.rows).toHaveCount(3);
    });
  }
});
