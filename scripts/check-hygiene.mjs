// Verificarea de igienă S16: regulile din S15 + Mock Hygiene Policy (MHP).
// Rulare: npm run check:hygiene (fără browser, fără rețea).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const RADACINA = process.cwd();
const TESTE = join(RADACINA, 'tests');
const TEMA = join(TESTE, 'tema');
// Din bucăți, ca scriptul să nu conțină parola demo întreagă (ca în S15)
const PAROLA_DEMO = ['Playwright', '2026!'].join('');

// MHP 1: apelurile care înregistrează rute
const RUTE = [
  'page.route(',
  'context.route(',
  'page.routeFromHAR(',
  'context.routeFromHAR(',
];

// MHP 2: acțiunile pe o rută interceptată
const ACTIUNI = [
  'route.fulfill(',
  'route.continue(',
  'route.abort(',
  'route.fallback(',
  'route.fetch(',
];

// MHP 3: tipare care prind tot (pagina, CSS, scripturi)
const PRINDE_TOT = /route\(\s*(['"`]\*\*\/\*['"`]|\/\.\*\/)/;

// Regulile din S15, pe linie
const INTERZISE = [
  ['waitForTimeout', 'pauză fixă: așteaptă o stare'],
  ['page.pause', 'page.pause() uitat în test'],
  ['.only(', '.only() oprește restul suitei'],
  ['expect(await', 'expect(await …) nu reîncearcă'],
];
const GOTO_ABSOLUT = /goto\(\s*['"`]http/;

// Toate fișierele .ts din tests/, fără tests/tema/
function fisiereTs(dir) {
  const rezultat = [];
  for (const nume of readdirSync(dir)) {
    const cale = join(dir, nume);
    if (statSync(cale).isDirectory()) {
      if (cale !== TEMA) rezultat.push(...fisiereTs(cale));
    } else if (nume.endsWith('.ts')) {
      rezultat.push(cale);
    }
  }
  return rezultat;
}

const probleme = [];
const raporteaza = (fisier, nr, mesaj) => {
  probleme.push(`${fisier}:${nr} – ${mesaj}`);
};

function verificaLinia(fisier, linie, nr, ePagina) {
  const curata = linie.trim();
  if (curata.startsWith('//') || curata.startsWith('*')) return;

  if (RUTE.some((ruta) => linie.includes(ruta))) {
    if (!/^(await|return)\s/.test(curata)) {
      raporteaza(fisier, nr, 'MHP 1: rută fără await');
    }
  }

  for (const actiune of ACTIUNI) {
    const poz = linie.indexOf(actiune);
    if (poz === -1) continue;
    const inainte = linie.slice(0, poz);
    const areAwait = /\b(await|return)\s/.test(inainte);
    if (!areAwait && !/=>\s*$/.test(inainte)) {
      raporteaza(fisier, nr, `MHP 2: ${actiune}) fără await`);
    }
  }

  if (PRINDE_TOT.test(linie)) {
    raporteaza(fisier, nr, 'MHP 3: tipar care prinde tot');
  }

  for (const [tipar, mesaj] of INTERZISE) {
    if (linie.includes(tipar)) raporteaza(fisier, nr, mesaj);
  }
  if (linie.includes('force: true') && !linie.includes('rmSync(')) {
    raporteaza(fisier, nr, 'force: true ascunde problema reală');
  }
  if (GOTO_ABSOLUT.test(linie)) {
    raporteaza(fisier, nr, 'goto cu URL absolut: folosește baseURL');
  }
  if (linie.includes(PAROLA_DEMO) && fisier !== 'tests/auth/cont-demo.ts') {
    raporteaza(fisier, nr, 'parola demo în afara cont-demo.ts');
  }
  if (ePagina && /\b(expect|test)\(/.test(linie)) {
    raporteaza(fisier, nr, 'clasa de pagină conține expect( sau test(');
  }
}

// Reguli pe tot fișierul
function verificaFisierul(fisier, continut) {
  if (/^tests\/task-tracker\/.*\.spec\.ts$/.test(fisier)) {
    if (!continut.includes("from '../fixtures/api'")) {
      raporteaza(fisier, 1, "Suita A importă test din '../fixtures/api'");
    }
    if (continut.includes("from '@playwright/test'")) {
      raporteaza(fisier, 1, "Suita A nu importă din '@playwright/test'");
    }
    if (continut.includes('.login(') || continut.includes('TrackerLogin')) {
      raporteaza(fisier, 1, 'Suita A nu se loghează (pagina e publică)');
    }
  }
  const eSetup = /^tests\/auth\/.*\.setup\.ts$/.test(fisier);
  if (eSetup && !continut.includes('storageState({ path')) {
    raporteaza(fisier, 1, 'setup-ul nu salvează storageState({ path })');
  }
}

const fisiere = fisiereTs(TESTE);
for (const cale of fisiere) {
  const fisier = relative(RADACINA, cale).split(sep).join('/');
  const continut = readFileSync(cale, 'utf8');
  const ePagina = fisier.startsWith('tests/pages/');
  continut.split(/\r?\n/).forEach((linie, i) => {
    verificaLinia(fisier, linie, i + 1, ePagina);
  });
  verificaFisierul(fisier, continut);
}

const gitignore = join(RADACINA, '.gitignore');
const ignorate = existsSync(gitignore) ? readFileSync(gitignore, 'utf8') : '';
if (!ignorate.includes('playwright/.auth')) {
  raporteaza('.gitignore', 1, 'lipsește playwright/.auth (sesiunea S15)');
}

if (probleme.length > 0) {
  console.error(`✗ Igienă: probleme găsite – ${probleme.length}`);
  for (const problema of probleme) console.error(`  ${problema}`);
  console.error(`  (${fisiere.length} fișiere verificate)`);
  process.exit(1);
}
console.log(`✓ Igienă OK: ${fisiere.length} fișiere verificate`);
