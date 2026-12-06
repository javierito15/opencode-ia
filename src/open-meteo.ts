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
  daily?: {
    time?: string[];
    temperature_2m_max?: Array<number | null>;
    temperature_2m_min?: Array<number | null>;
    weather_code?: Array<number | null>;
    precipitation_probability_max?: Array<number | null>;
  };
  daily_units?: {
    temperature_2m_max?: string;
    temperature_2m_min?: string;
  };
};

export type Weather = {
  temperature: number;
  unitLabel: string;
  time?: string;
};

export type DailyForecast = {
  date: string;
  max: number;
  min: number;
  weatherCode: number;
  precipitationProbability?: number;
};

export type Forecast = {
  days: DailyForecast[];
  unitLabel: string;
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

export async function getForecast(city: City, unit: Unit, days = 7): Promise<Forecast> {
  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    daily: "temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max",
    forecast_days: String(days),
    temperature_unit: unit === "F" ? "fahrenheit" : "celsius",
    timezone: "auto",
  }).toString();

  const data = await fetchJson<ForecastResponse>(url);
  const times = data.daily?.time ?? [];
  const maxima = data.daily?.temperature_2m_max ?? [];
  const minima = data.daily?.temperature_2m_min ?? [];
  const codes = data.daily?.weather_code ?? [];
  const precipitations = data.daily?.precipitation_probability_max ?? [];

  const forecastDays: DailyForecast[] = [];
  for (let index = 0; index < times.length; index += 1) {
    const date = times[index];
    const max = maxima[index];
    const min = minima[index];
    const weatherCode = codes[index];
    if (
      typeof date !== "string" ||
      typeof max !== "number" ||
      typeof min !== "number" ||
      typeof weatherCode !== "number"
    ) {
      continue;
    }

    const precipitation = precipitations[index];
    forecastDays.push({
      date,
      max,
      min,
      weatherCode,
      ...(typeof precipitation === "number" ? { precipitationProbability: precipitation } : {}),
    });
  }

  if (forecastDays.length === 0) {
    throw new Error("La API no devolvió el pronóstico");
  }

  return {
    days: forecastDays,
    unitLabel: data.daily_units?.temperature_2m_max ?? (unit === "F" ? "°F" : "°C"),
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
