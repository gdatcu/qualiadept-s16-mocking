// tests/auth/fisiere.ts
// Unde salvăm sesiunile. Folderul playwright/.auth/ este în .gitignore.
export const USER_FILE = 'playwright/.auth/user.json';
export const GLOBAL_FILE = 'playwright/.auth/global.json';
export const SAUCE_STANDARD_FILE = 'playwright/.auth/saucedemo-standard.json';
export const SAUCE_PROBLEM_FILE = 'playwright/.auth/saucedemo-problem.json';

// Starea goală: niciun cookie, niciun localStorage (vizitator)
export const STARE_GOALA = { cookies: [], origins: [] };
