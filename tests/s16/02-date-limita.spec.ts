import { test, expect } from '@playwright/test';
import { TaskTrackerPage } from '../pages/TaskTrackerPage';
import { LISTA, taskApi } from '../api/date';

const LUNG = 'Titlu foarte lung '.padEnd(300, 'x');
const DIACRITICE = 'Verifică țară, șosea, înălțime: ĂÎÂȘȚ';

test.describe('2.5 date-limită trimise de server', () => {
  test('titlul de 300 de caractere apare întreg', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: [taskApi(1, LUNG)] });
    });

    await tracker.goto();

    expect(LUNG).toHaveLength(300);
    await expect(tracker.taskTitle(LUNG)).toHaveText(LUNG);
  });

  test('titlul cu diacritice apare neschimbat', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: [taskApi(2, DIACRITICE)] });
    });

    await tracker.goto();

    await expect(tracker.taskTitle(DIACRITICE)).toHaveText(DIACRITICE);
  });

  test('task-ul finalizat la server apare nebifat', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const titlu = 'Finalizat deja pe server';
    await page.route(LISTA, async (route) => {
      await route.fulfill({
        json: [{ ...taskApi(3, titlu), completed: true }],
      });
    });

    await tracker.goto();

    // GET ignoră completed: rândul pornește nebifat
    const bifa = page.getByRole('checkbox', { name: `Finalizat: ${titlu}` });
    await expect(bifa).not.toBeChecked();
    await expect(tracker.taskTitle(titlu)).not.toContainClass('completed');
  });

  test('prioritatea de la server e ignorată la GET', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    const titlu = 'Urgent după server';
    await page.route(LISTA, async (route) => {
      await route.fulfill({
        json: [{ ...taskApi(4, titlu), priority: 'high' }],
      });
    });

    await tracker.goto();

    await expect(tracker.taskRow(titlu)).toContainText('Medie');
    await expect(tracker.taskRow(titlu)).not.toContainText('Ridicată');
  });
});

// TT-64 (reparat în v1.4): teste de regresie. Trec doar pe v1.4.
test.describe('2.5 regresie TT-64: titlul e text, nu HTML', () => {
  test('titlul cu etichete HTML apare exact ca text', async ({ page }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: [taskApi(5, '<b>Important</b>')] });
    });

    await tracker.goto();

    await expect(tracker.rows).toHaveCount(1);
    const titlu = page.getByText('<b>Important</b>', { exact: true });
    await expect(titlu).toBeVisible();
  });

  test('checkbox-ul cu ghilimele în titlu are numele întreg', async ({
    page,
  }) => {
    const tracker = new TaskTrackerPage(page);
    await page.route(LISTA, async (route) => {
      await route.fulfill({ json: [taskApi(6, 'Spune "da"')] });
    });

    await tracker.goto();

    const bifa = page.getByRole('checkbox', {
      name: 'Finalizat: Spune "da"',
    });
    await expect(bifa).toBeVisible();
    await expect(tracker.rows).toHaveCount(1);
  });
});

test('titlul cu & apostrof și <task> rămâne text', async ({ page }) => {
  // TT-64 (reparat în v1.4): test de regresie
  const tracker = new TaskTrackerPage(page);
  const titlu = "Ion & Maria's <task>";
  await page.route(LISTA, async (route) => {
    await route.fulfill({ json: [taskApi(8, titlu)] });
  });

  await tracker.goto();

  await expect(page.getByText(titlu, { exact: true })).toBeVisible();
  const bifa = page.getByRole('checkbox', { name: `Finalizat: ${titlu}` });
  await expect(bifa).toBeVisible();
});
