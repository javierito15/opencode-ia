# AGENTS.md

## What this repo is

Bun + TypeScript starter for a **Weather CLI** console app. Only `index.ts` (a `console.log`) is implemented. `README.md` is written in Spanish and describes the intended product (interactive menu, default/saved cities, temperature units, final compiled binary) — treat it as the spec, not current behavior.

## Commands

- Install: `bun install`
- Run: `bun run index.ts`
- Typecheck: `bun run typecheck` → runs `bun check` (Bun's built-in checker, not `tsc`)
- Compile a binary (project goal): `bun build --compile ./index.ts --outfile weather`

There is no test, lint, or CI setup. Do not invent npm/node scripts; this is Bun-only (`bun.lock`, `@types/bun`).

## Conventions and gotchas

- `tsconfig.json` uses `moduleResolution: "bundler"` and `allowImportingTsExtensions`, so import local files with the `.ts` extension.
- TypeScript is strict with `noUncheckedIndexedAccess`: guard array/record lookups before indexing.
- Keep user-facing text and menu strings in Spanish to match the README.

## Weather data (Open-Meteo, no API key)

Two-step flow, matching the README examples:

1. Geocode the city:
   `https://geocoding-api.open-meteo.com/v1/search?name=<city>&count=1&language=es&format=json`
2. Fetch weather from the returned coordinates:
   `https://api.open-meteo.com/v1/forecast?latitude=<lat>&longitude=<lon>&current=temperature_2m`
