# Katonai fizikai alkalmasság

A Preact + Bootstrap app for preparing for the Hungarian Defence Forces physical fitness assessment. It is based on HVKF instruction 2/2024 (XII. 30.), as amended by HVKF instruction 1/2025 (VII. 3.).

The app works as a wizard and asks one question at a time:

1. Assessment type
2. Sex
3. Birth date
4. Test date
5. Results, one exercise group per step

It scores the results with the official tables and shows every saved test as a stacked bar chart. Saved tests can be edited or deleted, and the score tables for your sex and age group are one click away. The app is in Hungarian and English, with light, dark and system themes.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server at http://localhost:5173/ |
| `npm run build` | Builds for production into `dist/` |
| `npm test` | Runs the unit tests (Vitest) |
| `npm run typecheck` | Runs `tsc --noEmit` |
| `npm run data:parse` | Regenerates `public/data/*.csv` from `input/HVKF_utasitas.njt.htm` |

## Data pipeline

`scripts/parse-score-tables.ts` reads the regulation page saved from njt.hu.

- It finds each score table by the heading above it, such as "1.1. Ütemezett fekvőtámasz…".
- It expands `colspan`/`rowspan` cells.
- It writes one CSV per exercise to `public/data/`.

The app fetches these CSVs at startup.

```
sex,ageMin,ageMax,points,value
any,0,24,100,60
```

- `sex` is `any`, `male` or `female`.
- `value` is repetitions, seconds (plank) or total seconds (run times).
- An empty cell in the official table produces no row: that score cannot be reached in that column.

To add a table, add its heading to `TABLE_SPECS` in the script and a `dataFile` entry in `src/domain/exercises.ts`.

## Architecture

```
src/
  domain/      pure business logic, no UI: exercises, training rules, age, scoring, evaluation (+ tests)
  data/        infrastructure: CSV parsing, score table loading, versioned localStorage
  state/       app state (reducer + context), score table provider, evaluation hook
  i18n/        typed dictionaries (hu is the source; en must match its keys) + provider
  theme/       light / dark / system theme (Bootstrap data-bs-theme)
  components/  UI by purpose: layout/, wizard/, results/, tables/, common/
```

## Rules encoded

| Assessment | Exercises | Pass rule |
|---|---|---|
| F1 – Applicant | 2000 m run, push-up (men) or knee push-up (women), lapockaemelés | endurance ≥ 60, the other two ≥ 30 each |
| F1 – Officer basic training | same as F1 | total ≥ 220 (2. § (6)) |
| F2 – Professional / contract personnel | endurance by age (≤ 44: 3200 m; 45–49: 2000 m; 50+: 2000 m run, 1600 m march or 400 m swim), one upper-body and one trunk-leg exercise | 60 / 30 / 30 minimums and total ≥ "Megfelelő"; "jó" from 280, "kiváló" from 330 |

Age is the age reached in the calendar year of the test ("tárgyévben betöltött"). A result between two table values scores the lower value it reaches.

## Known data gaps

- **No score tables for some exercises.** The 2000 m run, the 1600 m march and the 400 m swim have no tables in the source. The app saves these results but marks them "no score table", and the evaluation shows "cannot be fully scored". This affects every F1 test, because F1 always uses the 2000 m run.
- **Assumed F2 threshold.** Annex 6, the F2 "Megfelelő" total, was not available. `MEGFELELO_TOTAL_THRESHOLD` in `src/domain/trainings.ts` assumes 220.
- **Not covered.** The body-build requirement (HTAK), the F3 / HEGY requirement, and the health-related 50 % point transfer (6. § (7)–(8)).
