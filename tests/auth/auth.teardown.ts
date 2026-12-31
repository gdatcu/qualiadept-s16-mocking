import fs from 'node:fs';
import { test as teardown } from '@playwright/test';
import { USER_FILE } from './fisiere';

teardown('șterg sesiunea salvată după toate testele', async () => {
  fs.rmSync(USER_FILE, { force: true });
});
