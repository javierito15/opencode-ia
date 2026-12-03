# AGENTS.md

## What this repo is

Bun + TypeScript **Weather CLI** console app. `index.ts` starts the menu loop; `src/cli.ts` holds the menu logic, `src/colors.ts` the ANSI color helpers, `src/open-meteo.ts` the API calls, `src/storage.ts` persistence, `src/types.ts` shared types. `README.md` (Spanish) is the product spec and defines the exact menu layout; keep user-facing text in Spanish.

## Commands

- Install: `bun install`
- Run: `bun run index.ts`
- Typecheck: `bun run typecheck` → runs `bun check` (Bun's built-in checker, not `tsc`)
- Compile a binary: `bun build --compile ./index.ts --outfile dist/weather` (`dist` is gitignored; Windows adds `.exe`)

There is no test, lint, or CI setup. Do not invent npm/node scripts; this is Bun-only (`bun.lock`, `@types/bun`).

## Conventions and gotchas

- `tsconfig.json` uses `moduleResolution: "bundler"` and `allowImportingTsExtensions`, so import local files with the `.ts` extension.
- TypeScript is strict with `noUncheckedIndexedAccess`: guard array/record lookups before indexing.
- Keep user-facing text and menu strings in Spanish to match the README.
- Terminal colors live in `src/colors.ts` (cyan for the menu border/title, yellow for temperatures, green for success, red for errors). They auto-disable when stdout is not a TTY, `NO_COLOR` is set, or `TERM=dumb`; `FORCE_COLOR=1` overrides for testing. Never write raw ANSI codes elsewhere.
- State (cities, default city, °C/°F) lives in `~/.weather-cli.json`, created on first change; don't store it next to the source or binary.

## Weather data (Open-Meteo, no API key)

Two-step flow, matching the README examples:

1. Geocode the city:
   `https://geocoding-api.open-meteo.com/v1/search?name=<city>&count=1&language=es&format=json`
2. Fetch weather from the returned coordinates:
   `https://api.open-meteo.com/v1/forecast?latitude=<lat>&longitude=<lon>&current=temperature_2m`
