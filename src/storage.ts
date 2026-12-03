import { homedir } from "node:os";
import { join } from "node:path";
import type { AppState, City } from "./types.ts";

export const CONFIG_PATH = join(homedir(), ".weather-cli.json");

function emptyState(): AppState {
  return { cities: [], defaultCityId: null, unit: "C" };
}

function isCity(value: unknown): value is City {
  if (typeof value !== "object" || value === null) return false;
  const city = value as Record<string, unknown>;
  return (
    typeof city.id === "string" &&
    typeof city.name === "string" &&
    typeof city.country === "string" &&
    typeof city.latitude === "number" &&
    typeof city.longitude === "number"
  );
}

export async function loadState(): Promise<AppState> {
  const file = Bun.file(CONFIG_PATH);
  if (!(await file.exists())) return emptyState();

  let raw: unknown;
  try {
    raw = await file.json();
  } catch {
    throw new Error(`No se pudo leer ${CONFIG_PATH}`);
  }

  if (typeof raw !== "object" || raw === null) return emptyState();
  const data = raw as Record<string, unknown>;
  const cities = Array.isArray(data.cities) ? data.cities.filter(isCity) : [];
  const defaultCityId = typeof data.defaultCityId === "string" ? data.defaultCityId : null;

  return {
    cities,
    defaultCityId: cities.some((city) => city.id === defaultCityId) ? defaultCityId : null,
    unit: data.unit === "F" ? "F" : "C",
  };
}

export async function saveState(state: AppState): Promise<void> {
  await Bun.write(CONFIG_PATH, `${JSON.stringify(state, null, 2)}\n`);
}
