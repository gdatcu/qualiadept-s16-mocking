import { test as setup, expect } from '@playwright/test';
import { TrackerLoginPage } from '../pages/TrackerLoginPage';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from './cont-demo';
import { USER_FILE } from './fisiere';

setup('autentificare în Task Tracker și salvarea sesiunii', async ({
  page,
}) => {
  const login = new TrackerLoginPage(page);
  const cont = new AccountPage(page);

  await login.goto();
  await login.login(CONT_DEMO.email, CONT_DEMO.password);

  // Login-ul durează ~1,2 s: salvăm abia după ce am ajuns în cont
  await expect(page).toHaveURL(/cont\.html$/);
  await expect(cont.email).toHaveText(CONT_DEMO.email);

  await page.context().storageState({ path: USER_FILE });
});
