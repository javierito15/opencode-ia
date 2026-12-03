import type { City, Unit } from "./types.ts";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

type GeocodingResponse = {
  results?: Array<{
    name: string;
    country?: string;
    admin1?: string;
    latitude: number;
    longitude: number;
  }>;
};

type ForecastResponse = {
  current?: {
    temperature_2m?: number;
    time?: string;
  };
  current_units?: {
    temperature_2m?: string;
  };
};

export type Weather = {
  temperature: number;
  unitLabel: string;
  time?: string;
};

export async function searchCity(query: string): Promise<City | null> {
  const url = new URL(GEOCODING_URL);
  url.search = new URLSearchParams({
    name: query,
    count: "1",
    language: "es",
    format: "json",
  }).toString();

  const data = await fetchJson<GeocodingResponse>(url);
  const result = data.results?.[0];
  if (!result) return null;

  return {
    id: `${result.latitude},${result.longitude}`,
    name: result.name,
    country: result.country ?? result.admin1 ?? "",
    latitude: result.latitude,
    longitude: result.longitude,
  };
}

export async function getWeather(city: City, unit: Unit): Promise<Weather> {
  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: "temperature_2m",
    temperature_unit: unit === "F" ? "fahrenheit" : "celsius",
    timezone: "auto",
  }).toString();

  const data = await fetchJson<ForecastResponse>(url);
  const temperature = data.current?.temperature_2m;
  if (typeof temperature !== "number") {
    throw new Error("La API no devolvió la temperatura");
  }

  return {
    temperature,
    unitLabel: data.current_units?.temperature_2m ?? (unit === "F" ? "°F" : "°C"),
    time: data.current?.time,
  };
}

async function fetchJson<T>(url: URL): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("No se pudo conectar con Open-Meteo. Revisa tu conexión.");
  }

  if (!response.ok) {
    throw new Error(`Open-Meteo respondió ${response.status} ${response.statusText}`);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error("Open-Meteo devolvió una respuesta inválida.");
  }
}
