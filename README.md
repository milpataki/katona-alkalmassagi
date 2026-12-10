# Katonai fizikai alkalmasság

A Preact + Bootstrap app for preparing for the Hungarian Defence Forces physical fitness assessment. It is based on HVKF instruction 2/2024 (XII. 30.), as amended by HVKF instruction 1/2025 (VII. 3.).

The app works as a wizard and asks one question at a time:

1. Assessment type
2. Sex
3. Birth date
4. Test date
5. Results, one exercise group per step

It scores the results with the official tables and shows every saved test as a stacked bar chart. Saved tests can be edited or deleted. Clicking an exercise of the latest test opens its score table for your sex and age group. The menu holds profile editing and the language switch (Hungarian / English). The light / dark theme button sits in the top bar, next to the menu; the theme follows the system until one is chosen.

Logging in is optional. Without an account, data stays in this browser. With an account, data is saved to Supabase and is available in every browser. The first login uses a one-time link sent by email; after that the app offers to save a passkey, and later logins can use either the passkey or an email link.

## Scripts

| Command              | What it does                                                               |
| -------------------- | -------------------------------------------------------------------------- |
| `npm run dev`        | Starts the dev server at http://localhost:5173/ (the score API runs inside it at `/api`) |
| `npm run build`      | Builds the app for production into `dist/`                                 |
| `npm start`          | Production server: the score API at `/api` and `dist/` (`PORT`, default 3000) |
| `npm test`           | Runs the unit tests (Vitest)                                               |
| `npm run test:e2e`   | Runs the end-to-end tests (Playwright, Chromium)                           |
| `npm run test:e2e:ui`| Opens the Playwright UI to run and debug the end-to-end tests              |
| `npm run typecheck`  | Runs `tsc --noEmit`                                                        |
| `npm run data:parse` | Regenerates `server/data/*.csv` from `input/2_2024_HVKF_utasitas2.njt.htm` |

### End-to-end tests

The tests in `e2e/` run the app in Chromium. Before the first run, install the browser with `npx playwright install chromium`.

- Playwright starts its own dev server at http://localhost:5174, so it can run next to `npm run dev`.
- The Supabase variables are set empty for that server, so the tests cover the local-only app (no login) even when `.env.local` is set.
- The browser clock is fixed at 2026-06-15, with a Hungarian locale and a light color scheme. Ages and scores therefore don't depend on the real date.
- The score API runs inside that dev server. Offline cases are tested by blocking `/api` requests.
- Expected scores come from the real tables in `server/data`. If those tables are regenerated, the expected values in `e2e/helpers.ts` (`REFERENCE`) may need updating.
- After a failed run, `npx playwright show-report` opens the HTML report.

## Data pipeline

`scripts/parse-score-tables.ts` reads the consolidated 2/2024 HVKF page saved from njt.hu (`input/2_2024_HVKF_utasitas2.njt.htm`). Another input file can be passed as the first argument.

> **Saving the page:** njt.hu loads annexes lazily as you scroll. Scroll to the end before saving, otherwise the later tables are saved as empty placeholders. `input/2_2024_HVKF_utasitas.njt.htm` is such an incomplete copy.

- It finds every table of Annex 2 by the heading above it, such as "1.1. Ütemezett fekvőtámasz…". Tables in other annexes are ignored.
- It expands `colspan`/`rowspan` cells, merges minute/second column pairs into seconds, and reads decimal-comma values.
- It writes one CSV per exercise to `server/data/`, merging the men's and women's tables:
    - `pushUp`, `kneePushUp`, `pullUp`
    - `sitUp`, `scapulaRaise`, `plank`
    - `run3200`, `run2000`, `walk1600`, `swim400`
    - `bikeErgometer`

The score API reads these CSVs at startup; they are not sent to the browser.

```
sex,ageMin,ageMax,points,value
any,0,24,100,60
```

- `sex` is `any`, `male` or `female`.
- `value` is repetitions, seconds (plank), total seconds (run, walk and swim times) or watt/kg (ergometer).
- An empty cell in the official table produces no row: that score cannot be reached in that column.

To add a table, add its heading to `TABLE_SPECS` in the script and a `dataFile` entry in `src/domain/exercises.ts`.

## Account and sync (Supabase)

Login and sync are on only when `VITE_PUBLIC_SUPABASE_URL` and `VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set (see `.env.example`). Without them the Log in button is hidden and the app works offline as before.

- **Email login:** `signInWithOtp` (PKCE). The link returns to the app's base URL.
- **Passkeys:** supabase-js native passkeys. After an email login the app offers to save one if the account has none; "Not now" is remembered per account in this browser. The menu also has "Add a passkey".
- **Data:** tables `profiles` and `test_sessions` (`supabase/migrations/`), with row-level security so each user reads and writes only their own rows.
- **Sync:** localStorage is always the cache. At login, the account's profile wins; tests from both sides are combined, and tests only in this browser are uploaded. While logged in, each change is also written to the account. Logging out clears the data from this browser.

### Local development

Requires Docker.

```sh
npx supabase start       # API :54321, Studio :54323, Mailpit (email inbox) :54324
```

Copy `.env.example` to `.env.local` and fill in the API URL and publishable key printed by `supabase start`, then restart `npm run dev`. Login emails arrive in Mailpit at http://127.0.0.1:54324. Passkeys work at http://localhost:5173 (not at 127.0.0.1, because the passkey relying party is `localhost`).

### Hosted project

1. Create a project at supabase.com, then `npx supabase link --project-ref <ref>` and `npx supabase db push`.
2. In `supabase/config.jsonc`, set `auth.site_url`, `additional_redirect_urls` and the `webauthn` `rp_id` / `rp_origins` to the production domain.
3. Copy `supabase/.env.example` to `supabase/.env`, fill in the SMTP settings, set `auth.email.smtp.enabled` to `true`, and run `npx supabase config push`.
4. Build the app with the project's URL and publishable key in the environment.

Supabase passkeys are a beta feature.

## Score API (Express)

The score tables and all scoring rules live on the server (`server/`); the browser bundle contains neither.

| Endpoint | Returns |
| --- | --- |
| `GET /api/trainings` | Rules of every training (group minimums, required total, rating thresholds) and which exercises can be chosen per group, sex and age |
| `GET /api/tables/:exerciseId?sex=&age=` | One column of a score table, as result ranges per score |
| `POST /api/evaluate` `{ profile, sessions }` | Points per exercise, total, verdict and rating for each session |

- **Development:** `npm run dev` serves the API at `/api` from the Vite server (`vite.config.ts`); no second process is needed.
- **Production:** `npm run build && npm start` runs `server/index.ts`, which serves the API and `dist/` on one port. To host the app elsewhere, build it with `VITE_API_URL` set to the API's URL and start the server with `API_CORS_ORIGIN` set to the app's origin.
- **Offline:** the last answer of each call is kept in localStorage (`katona-alkalmassagi:api:*`). Without the server the app shows the cached rules, tables and scores with a notice. A test added or changed offline is scored once the server is reachable again. The very first visit needs the server.

## Architecture

```
src/
  domain/      shared with the server: types (incl. the API contract), exercise catalogue, training ids, age, validation
  auth/        Supabase auth context: email link, passkeys
  data/        infrastructure: score API client + offline cache, versioned localStorage, Supabase client, remote repository, sync merge
  state/       app state (reducer + context), training rules provider, evaluation hook (via the API)
  i18n/        typed dictionaries (hu is the source; en must match its keys) + provider
  theme/       light / dark theme (Bootstrap data-bs-theme)
  components/  UI by purpose: layout/, auth/, wizard/, results/, tables/, common/
server/
  app.ts       Express score API (createApi)
  index.ts     production server: API + dist/
  domain/      training rules, scoring, evaluation, CSV loading (+ tests)
  data/        score table CSVs (generated by npm run data:parse)
```

## Rules encoded

| Assessment                             | Exercises                                                                                                                              | Pass rule                                                                                            |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| F1 – Applicant                         | 2000 m run, push-up (men) or knee push-up (women), lapockaemelés                                                                       | endurance ≥ 60, the other two ≥ 30 each                                                              |
| F1 – Officer basic training            | same as F1                                                                                                                             | total ≥ 220 (2. § (6))                                                                               |
| F2 – Professional / contract personnel | endurance by age (≤ 44: 3200 m; 45–49: 2000 m; 50+: 2000 m run, 1600 m march or 400 m swim), one upper-body and one trunk-leg exercise | 60 / 30 / 30 minimums and total ≥ 220 ("Megfelelő"); "jó" from 280, "kiváló" from 330 (6. melléklet) |
| Reserve assessment                     | same as F2                                                                                                                             | no minimum points: results are scored, the verdict is "no minimum" instead of pass/fail              |

Age is the age reached in the calendar year of the test ("tárgyévben betöltött"). A result between two table values scores the lower value it reaches.

## Not covered

- **Bicycle ergometer.** It replaces the endurance exercise in bad weather (Annex 1, 4.1). Its table is parsed into `bikeErgometer.csv`, but the app doesn't offer it yet: that needs a watt/kg input.
- **Health-related options.** The easier endurance options for long-term health impairment (6. § (6)) and the 50 % point transfer (6. § (7)–(8)).
- **Other requirements.** The body-build requirement (HTAK) and the F3 / HEGY requirement.
