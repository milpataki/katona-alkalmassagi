# Katonai fizikai alkalmasság

A Preact + Bootstrap app for preparing for the Hungarian Defence Forces physical fitness assessment. It is based on HVKF instruction 2/2024 (XII. 30.), as amended by HVKF instruction 1/2025 (VII. 3.).

The app works as a wizard and asks one question at a time:

1. Assessment type
2. Sex
3. Birth date
4. Test date
5. Results, one exercise group per step

It scores the results with the official tables and shows every saved test as a stacked bar chart. Saved tests can be edited or deleted. The menu holds the score tables for your sex and age group, profile editing, the language switch (Hungarian / English) and the light / dark theme, which follows the system until one is chosen.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server at http://localhost:5173/ |
| `npm run build` | Builds for production into `dist/` |
| `npm test` | Runs the unit tests (Vitest) |
| `npm run typecheck` | Runs `tsc --noEmit` |
| `npm run data:parse` | Regenerates `public/data/*.csv` from `input/2_2024_HVKF_utasitas2.njt.htm` |

## Data pipeline

`scripts/parse-score-tables.ts` reads the consolidated 2/2024 HVKF page saved from njt.hu (`input/2_2024_HVKF_utasitas2.njt.htm`). Another input file can be passed as the first argument.

> **Saving the page:** njt.hu loads annexes lazily as you scroll. Scroll to the end before saving, otherwise the later tables are saved as empty placeholders. `input/2_2024_HVKF_utasitas.njt.htm` is such an incomplete copy.

- It finds every table of Annex 2 by the heading above it, such as "1.1. Ütemezett fekvőtámasz…". Tables in other annexes are ignored.
- It expands `colspan`/`rowspan` cells, merges minute/second column pairs into seconds, and reads decimal-comma values.
- It writes one CSV per exercise to `public/data/`, merging the men's and women's tables:
  - `pushUp`, `kneePushUp`, `pullUp`
  - `sitUp`, `scapulaRaise`, `plank`
  - `run3200`, `run2000`, `walk1600`, `swim400`
  - `bikeErgometer`

The app fetches these CSVs at startup.

```
sex,ageMin,ageMax,points,value
any,0,24,100,60
```

- `sex` is `any`, `male` or `female`.
- `value` is repetitions, seconds (plank), total seconds (run, walk and swim times) or watt/kg (ergometer).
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
| F2 – Professional / contract personnel | endurance by age (≤ 44: 3200 m; 45–49: 2000 m; 50+: 2000 m run, 1600 m march or 400 m swim), one upper-body and one trunk-leg exercise | 60 / 30 / 30 minimums and total ≥ 220 ("Megfelelő"); "jó" from 280, "kiváló" from 330 (6. melléklet) |
| Reserve assessment | same as F2 | no minimum points: results are scored, the verdict is "no minimum" instead of pass/fail |

Age is the age reached in the calendar year of the test ("tárgyévben betöltött"). A result between two table values scores the lower value it reaches.

## Not covered

- **Bicycle ergometer.** It replaces the endurance exercise in bad weather (Annex 1, 4.1). Its table is parsed into `bikeErgometer.csv`, but the app doesn't offer it yet: that needs a watt/kg input.
- **Health-related options.** The easier endurance options for long-term health impairment (6. § (6)) and the 50 % point transfer (6. § (7)–(8)).
- **Other requirements.** The body-build requirement (HTAK) and the F3 / HEGY requirement.
