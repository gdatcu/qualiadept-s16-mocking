# QualiAdept QA Automation Bootcamp – Sesiunea 16: API Mocking

English version: https://github.com/gdatcu/qualiadept-s16-mocking-en

Repository-ul Sesiunii 16 (Modulul 7 – Interceptare Rețea & Advanced Testing): testele **controlează rețeaua**.
Cu `page.route` și `route.fulfill` hotărăști ce „trimite serverul”: o listă simulată, o listă goală, o eroare 500,
o rețea căzută (`route.abort`). Cu `route.fetch` modifici răspunsul real, cu un handler-spion verifici ce pleacă spre
server, iar cu un fișier HAR redai rețeaua fără server. Lanțul de fixture-uri: `tracker.ts` (S14) → `api.ts`
(`taskuriInitiale`, `incarcare`, `cereriPost`).

Aplicația testată: **Task Tracker v1.4** la <https://tasktracker.qualiadept.eu>. Față de v1.3, `app.js` trece titlul,
prioritatea și id-ul prin `escapeazaHtml()` (reparația bug-ului TT-64, găsit cu mocking). Copia locală identică este în
`task-tracker/` (`BASE_URL=http://localhost:3000`), plus `serve.json`. Până la publicarea v1.4, testele TT-64 trec doar
pe copia locală. Datele vin de la jsonplaceholder: POST și DELETE răspund, dar nu salvează nimic.

> 🧪 Bug-uri documentate (nereparate, testate cu `test.fail()`): **TT-62** – un POST cu alt status decât 201 nu afișează
> nimic; **TT-63** – o listă goală (`[]`) nu afișează niciun mesaj.

## Pornire rapidă

```bash
git clone https://github.com/gdatcu/qualiadept-s16-mocking.git
cd qualiadept-s16-mocking
npm install
npx playwright install
npm run check:hygiene
npm run typecheck
npm run test:tracker
```

Cerințe: Node.js 22, 24 sau 26, `@playwright/test` 1.66 și TypeScript 7.1 (din `package.json`).
Comenzile de rulare la îndemână: [CHEATSHEET.md](CHEATSHEET.md).

## Ce conține

| Folder / fișier | Conținut |
|---|---|
| `tests/api/date.ts` | Tiparele `LISTA`, `TODOS`, `TODO_ID`, tipul `TaskApi`, `TASKURI_SIMULATE`, `MESAJE`, `taskApi()` |
| `tests/pages/` | Clasele din S13 și S15, neschimbate, plus `ListLoad` (starea încărcării listei: spinner / eroare) |
| `tests/fixtures/` | `tracker.ts` (din S14, neschimbat) și `api.ts` (lista simulată, `incarcare`, spionul `cereriPost`) |
| `tests/data/hars/` | `todos-lista.har` – lista reală, redată fără server (`routeFromHAR`) |
| `tests/auth/` | Fișierele de autentificare din S15, neschimbate (proiectele `setup` și `teardown`) |
| `tests/s16/` | Exemplele și rezolvările din capitolele 1–5 și 7 ale materialului |
| `tests/s16-sesiune/` | Mocking peste sesiunea salvată în S15 (`storageState`) |
| `tests/task-tracker/` | Suita A – Task Tracker cu rețeaua controlată, pe Chromium, Firefox și WebKit |
| `tests/demo-mocking/` | Suita B – demo-ul oficial Playwright „api-mocking” |
| `tests/playground/` | Suita C – UI Testing Playground, pagina AJAX |
| `tests/tema/` | Starter-ul temei (Modulul 16 pe certify.qualiadept.eu) – **fără soluție** |
| `scripts/check-hygiene.mjs` | Igiena S15 + Mock Hygiene Policy (rute cu `await`, fără tipare care prind tot) |
| `task-tracker/` | Copia locală a aplicației (v1.4) |

## Proiecte și scripturi

| Comandă | Ce face |
|---|---|
| `npm test` | Proiectele implicite: `task-tracker-*`, `s16-exemple`, `setup` → `s16-sesiune` → `teardown`, `demo-mocking`, `playground` |
| `npm run test:tracker` | Doar Suita A (`task-tracker-*`); pagina principală nu cere login, deci fără `setup` |
| `npm run test:exemple` | Exemplele din material (`s16-exemple`) |
| `npm run test:sesiune` | Mocking peste sesiunea S15 (`s16-sesiune`, cu `setup` și `teardown`) |
| `npm run test:demo` | Doar Suita B (demo.playwright.dev) |
| `npm run test:playground` | Doar Suita C (UI Testing Playground) |
| `npm run test:tema` | Starter-ul temei (proiectul `tema`, exclus din `npm test`) |
| `npm run check:hygiene` | Igiena S15 + Mock Hygiene Policy pe `tests/` |
| `npm run typecheck` | Verificarea tipurilor (`tsc --noEmit`; `tests/tema` este exclus, starter-ul e incomplet) |
| `npm run report` | Raportul HTML |

Copia locală: `BASE_URL=http://localhost:3000 npm run test:tracker` (în PowerShell setezi întâi `$env:BASE_URL`); config-ul
pornește singur `npx serve task-tracker -l 3000`.

## Tema M16

Starter-ul este în `tests/tema/task-tracker-mocking.spec.ts`, identic cu Workspace-ul platformei. Fiecare test își pune
rutele **înainte** de `page.goto('/')`. Regulile se verifică pe tot textul fișierului, inclusiv pe comentarii: șterge
TODO-urile înainte de Submit.

Site-urile publice (demo.playwright.dev, UI Testing Playground) se pot schimba fără anunț; testele pe ele nu intră în
CI-ul echipei.
