// tests/auth/cont-demo.ts
// Contul demo al Task Tracker v1.3 (afișat chiar pe pagina de login).
// Într-un proiect real valorile vin DOAR din variabile de mediu / secrets.
export const CONT_DEMO = {
  email: process.env.TT_USER ?? 'qa@qualiadept.eu',
  password: process.env.TT_PASS ?? 'Playwright2026!',
};
