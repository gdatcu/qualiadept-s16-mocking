# Cheatsheet Playwright – comenzi de rulare

*QualiAdept QA Automation Bootcamp · actualizat pentru S16 (API Mocking) · Playwright 1.66*

> **🧭 Cum folosești foaia**
>
> Toate comenzile se rulează din folderul proiectului (`qualiadept-s16-mocking` sau proiectul tău). Ce e între `< >` înlocuiești cu valoarea ta. Lista completă a opțiunilor o vezi oricând cu `npx playwright test --help` sau în [documentația oficială](https://playwright.dev/docs/test-cli).

## 1. Prima dată pe un calculator nou

**Instalare (o singură dată pe proiect)**

```bash
node -v                              # Node.js 22 sau mai nou
npm install                          # dependențele din package.json
npx playwright install               # browserele: Chromium, Firefox, WebKit
npx playwright install chromium      # doar Chromium (mai rapid)
npx playwright --version             # ce versiune de Playwright ai
```

## 2. Scripturile din repo-ul sesiunii

| Comandă | Ce rulează |
|---|---|
| `npm test` | Toate proiectele implicite: Task Tracker × 3 browsere, `s16-exemple`, `setup` → `s16-sesiune` → `teardown`, `demo-mocking`, `playground` |
| `npm run test:tracker` | Doar Suita A (Task Tracker), pe Chromium, Firefox și WebKit; nu cere login |
| `npm run test:exemple` | Exemplele din material (`tests/s16`) |
| `npm run test:sesiune` | Mocking peste sesiunea salvată (proiectul `setup` rulează automat înainte) |
| `npm run test:demo` / `test:playground` | Doar suita pe site-ul public respectiv |
| `npm run test:tema` | Starter-ul temei (proiectul `tema`, exclus din `npm test`) |
| `npm run test:ui` | Modul UI (interfață grafică, cu reluare la salvare) |
| `npm run report` | Deschide ultimul raport HTML |
| `npm run check:hygiene` | Igiena S15 + Mock Hygiene Policy: `await` pe rute, fără `'**/*'` |
| `npm run typecheck` | Verifică tipurile (`tsc --noEmit`); Playwright rulează testele și cu erori de tip |

Opțiunile de mai jos merg și cu scripturile, dacă le pui după `--`: `npm test -- --headed` sau `npm run test:tracker -- -g "adaugă"`.

## 3. CE rulez: selecția testelor

Toate comenzile încep cu `npx playwright test`; în tabel e doar ce adaugi după.

| npx playwright test … | Efect |
|---|---|
| *(nimic)* | Toate testele, toate proiectele |
| `tests/s16/` | Un folder |
| `02-lista` | Fișierele al căror nume conține textul |
| `tests/s16/02-lista.spec.ts:15` | Doar testul de la linia 15 |
| `-g "Salvează"` | Testele al căror titlu conține textul (regex) |
| `-g "@smoke"` | Testele cu tag-ul `@smoke` |
| `-G "@lent"` | Toate, **în afară de** cele care se potrivesc |
| `--project=task-tracker-chromium` | Un singur proiect (browser / device) |
| `--project="task-tracker-*"` | Mai multe proiecte, cu wildcard |
| `--last-failed` | Doar testele picate la rularea anterioară |
| `--only-changed` | Doar fișierele modificate și necomise (Git) |
| `--list` | Listează testele, fără să le ruleze (verifică la rulare dacă apar și proiectele din `dependencies`) |
| `--no-deps` | Rulează proiectul ales fără proiectele de care depinde (fără `setup`; verifică cu `npx playwright test --help`) |

## 4. CUM rulez: vizibil, depanare, repetare

| Comandă | Efect |
|---|---|
| `--headed` | Vezi browserul (implicit rulează ascuns) |
| `--ui` | Modul UI: alegi testele, vezi pașii și DOM-ul la fiecare pas |
| `--debug` | Playwright Inspector, pas cu pas (implică `--headed`, 1 worker, fără timeout) |
| `--workers=1` | Fără paralelizare: un test după altul |
| `-x` | Se oprește la primul test picat |
| `--repeat-each=10` | Rulează fiecare test de 10 ori (vânătoare de teste instabile) |
| `--retries=2` | Reia de cel mult 2 ori testele picate |
| `--fail-on-flaky-tests` | Pică rularea dacă un test trece doar la reluare |
| `--timeout=60000` | Timeout de 60 s pe test, doar pentru această rulare |
| `--reporter=line` | Alt raport în consolă: `list`, `line`, `dot`, `html`… |
| `--trace=on` | Forțează trace-ul pentru toate testele, fără să atingi config-ul |

**Combinații folosite des**

```bash
npx playwright test --project=task-tracker-chromium --headed -x
npx playwright test tests/s16/02-lista.spec.ts --project=s16-exemple --debug
npx playwright test -g "șterge" --repeat-each=5 --workers=1
npx playwright test --last-failed --trace=on
```

## 5. DUPĂ rulare: raport și trace

**Rapoarte și dovezi**

```bash
npx playwright show-report                          # raportul HTML (playwright-report/)
npx playwright show-trace test-results/<folder>/trace.zip
npx playwright show-trace                           # deschide viewer-ul și încarci fișierul
```

Capturile, video-urile și trace-urile testelor picate sunt în `test-results/<numele-testului>/`. Un trace se poate deschide și pe [trace.playwright.dev](https://trace.playwright.dev), direct în browser.

## 6. Screenshot, video și trace: activare rapidă

| Opțiune (în `use`) | Valori | Recomandat |
|---|---|---|
| `screenshot` | `'off'`, `'on'`, `'only-on-failure'` | `'only-on-failure'` |
| `video` | `'off'`, `'on'`, `'retain-on-failure'`, `'on-first-retry'` | `'retain-on-failure'` |
| `trace` | `'off'`, `'on'`, `'on-first-retry'`, `'retain-on-failure'`… | `'on-first-retry'` |

Pentru screenshot și video nu există opțiune în linia de comandă. Trucul: le legi o singură dată de o variabilă de mediu, apoi le pornești când vrei, fără să mai modifici config-ul.

**playwright.config.ts (fragment use)**

```ts
use: {
  screenshot: process.env.SCREENSHOT === 'on' ? 'on' : 'only-on-failure',
  video: process.env.VIDEO === 'on' ? 'on' : 'retain-on-failure',
  trace: 'on-first-retry',
},
```

**Pornești video și capturi pentru o rulare**

```bash
# PowerShell (Windows)
$env:VIDEO="on"; $env:SCREENSHOT="on"
npx playwright test --project=task-tracker-chromium
Remove-Item Env:VIDEO, Env:SCREENSHOT
# bash (macOS / Linux / Git Bash)
VIDEO=on SCREENSHOT=on npx playwright test --project=task-tracker-chromium
```

Doar pentru un fișier de test, scrii la începutul lui: `test.use({ video: 'on', screenshot: 'on' });`

## 7. Doar pe un anumit browser sau device

Un **proiect** din config = un browser sau un dispozitiv emulat. Adaugi proiectul o dată, apoi îl alegi cu `--project`.

**playwright.config.ts (fragment projects)**

```ts
projects: [
  { name: 'task-tracker-chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'Mobile Chrome', use: { ...devices['Pixel 7'] } },
  { name: 'Mobile Safari', use: { ...devices['iPhone 15'] } },   // folosește WebKit
],
```

**Rulare pe device**

```bash
# ghilimele, pentru că numele are spațiu
npx playwright test --project="Mobile Safari"
# toate proiectele care încep cu Mobile, cu browserul vizibil
npx playwright test --project="Mobile*" --headed
# lista device-urilor disponibile
node -e "console.log(Object.keys(require('@playwright/test').devices))"
# înregistrezi un test direct pe un telefon emulat
npx playwright codegen --device="iPhone 15" https://tasktracker.qualiadept.eu
```

Pentru un singur fișier schimbi doar ce te interesează, de exemplu `test.use({ viewport: { width: 375, height: 667 }, locale: 'ro-RO' });`. Pentru un telefon complet (user agent, touch, WebKit) folosește un proiect.

## 8. Mediul țintă și variabilele de mediu

| Variabilă | PowerShell | bash |
|---|---|---|
| `BASE_URL` (aplicația locală) | `$env:BASE_URL="http://localhost:3000"` | `BASE_URL=http://localhost:3000` |
| `CI` (simulezi serverul de CI) | `$env:CI="true"` | `CI=true` |
| `PWDEBUG` (Inspector) | `$env:PWDEBUG="1"` | `PWDEBUG=1` |

În bash pui variabila chiar înaintea comenzii (`BASE_URL=http://localhost:3000 npx playwright test`) și e valabilă doar pentru ea. În PowerShell o setezi separat și rămâne activă până închizi terminalul; o ștergi cu `Remove-Item Env:BASE_URL`.

## 9. Rețeaua: HAR și observare

**Înregistrezi trafic într-un HAR din linia de comandă**

```bash
npx playwright open --save-har=tests/data/hars/nou.har \
  --save-har-glob="**/todos*" https://tasktracker.qualiadept.eu
```

În PowerShell scrii comanda pe un singur rând (fără `\`). Fișierul se scrie când închizi browserul. Pentru o rulare cu trace (rețeaua apare în tab-ul Network al trace-ului): `npx playwright test --project=s16-exemple --trace=on`.

## 10. Problemă → comandă

| Situație | Ce rulezi |
|---|---|
| „Executable doesn't exist” | `npx playwright install` |
| `TypeError: Cannot read properties of undefined` la `new …Page(page)` | Capcana 1.65 (`useDefineForClassFields`): locatorii se creează în constructor; verifici cu `npm run typecheck` |
| `check:hygiene` iese cu cod 1 | Mută locatorul în clasa de pagină, setup-ul în fixture și importă `test`, `expect` din fixture-uri |
| `ENOENT … playwright/.auth/user.json` | Proiectul `setup` nu a rulat: nu folosi `--no-deps`; în UI mode activează `setup` din filtre și rulează-l o dată |
| Testul autentificat ajunge pe `login.html?next=cont.html` | Sesiunea lipsește, a expirat (8 h) sau cookie-ul și localStorage au tokenuri diferite: rulează din nou `setup` |
| Testul de login nu vede formularul | Pornește deja autentificat: `login.html` te trimite în cont; pune `test.use({ storageState: { cookies: [], origins: [] } })` |
| Am urcat din greșeală `playwright/.auth/` în Git | Șterge-l din repo (`git rm -r --cached playwright/.auth`), adaugă-l în `.gitignore`, schimbă parola contului |
| `globalSetup` nu vede `page` | E normal: nu are fixture-uri; lansezi singur `chromium.launch()` și dai `baseURL` explicit |
| Ruta nu prinde nimic, vezi datele reale | Ai pus ruta după `goto()` sau tiparul nu potrivește URL-ul întreg: `'**/todos?_limit=5'`, nu `'**/todos'` |
| Pagina nu se mai încarcă deloc | Tiparul prinde tot (`'**/*'`): îl restrângi la adresa API-ului |
| Testul așteaptă 30 s la `tracker.goto()` | Lista eșuează sau e ținută „în aer”: deschizi pagina cu `incarcare.open()` |
| Alerta nu se vede în test | Pornești `page.waitForEvent('dialog')` ÎNAINTE de click |
| `routeFromHAR` anulează o cerere | Cererea nu e în HAR: pui `url` precis sau `notFound: 'fallback'` |
| Testele TT-64 pică pe adresa publică | v1.4 nu e încă publicată: rulezi pe copia locală, cu `BASE_URL=http://localhost:3000` |
| Vreau să văd ce face testul | `--headed` sau `--ui` |
| Un test pică și nu înțeleg de ce | `--debug`, apoi `show-report` → trace-ul testului |
| Pică doar uneori | `--repeat-each=10 --workers=1` |
| Am reparat, vreau să reiau doar ce a picat | `--last-failed` |
| Rularea durează prea mult | `--project=<un singur proiect>` sau un singur fișier |
| `net::ERR_CONNECTION_REFUSED` pe localhost | Aplicația locală nu rulează sau `BASE_URL` a rămas setat |
| „test.only is not allowed” | Ai `CI` setat și un `test.only` uitat în cod |
