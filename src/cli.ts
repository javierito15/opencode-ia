import { cyan, cyanBold, dim, green, red, yellow } from "./colors.ts";
import { getForecast, getWeather, searchCity } from "./open-meteo.ts";
import { loadState, saveState } from "./storage.ts";
import type { AppState, City } from "./types.ts";
import { describeWeatherCode } from "./weather-codes.ts";

const LINE = "═".repeat(40);
const DAY_FORMATTER = new Intl.DateTimeFormat("es-ES", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
});

function unitSymbol(state: AppState): string {
  return state.unit === "C" ? "°C" : "°F";
}

function formatCity(city: City): string {
  return city.country ? `${city.name}, ${city.country}` : city.name;
}

function formatDay(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? date : DAY_FORMATTER.format(parsed);
}

function renderMenu(state: AppState): void {
  console.log(cyan(LINE));
  console.log(cyanBold("         WEATHER CLI"));
  console.log(cyan(LINE));
  console.log("  1. Clima de ciudad default");
  console.log(`  2. Clima de todas las ciudades (${state.cities.length})`);
  console.log("  3. Buscar y agregar ciudad");
  console.log("  4. Eliminar ciudad");
  console.log("  5. Establecer ciudad default");
  console.log("  6. Pronóstico 7 días (ciudad default)");
  console.log("  7. Pronóstico 7 días (elegir ciudad)");
  console.log(`  8. Ajustes (${unitSymbol(state)})`);
  console.log("  9. Salir");
  console.log(cyan(LINE));
}

function ask(message: string): string {
  return prompt(message)?.trim() ?? "";
}

function chooseCity(state: AppState, message: string): City | null {
  if (state.cities.length === 0) {
    console.log("  No hay ciudades guardadas. Usa la opción 3 para agregar una.");
    return null;
  }

  console.log(`  ${message}`);
  state.cities.forEach((city, index) => {
    const mark = city.id === state.defaultCityId ? green(" (default)") : "";
    console.log(`  ${index + 1}. ${formatCity(city)}${mark}`);
  });

  const input = ask("  Elige una ciudad: ");
  const selected = state.cities[Number(input) - 1];
  if (!selected || !/^\d+$/.test(input)) {
    console.log(red("  Selección no válida."));
    return null;
  }
  return selected;
}

async function printWeather(city: City, state: AppState): Promise<void> {
  const weather = await getWeather(city, state.unit);
  const time = weather.time ? dim(` (${weather.time})`) : "";
  const value = yellow(`${weather.temperature.toFixed(1)} ${weather.unitLabel}`);
  console.log(`  ${formatCity(city)}: ${value}${time}`);
}

async function showDefault(state: AppState): Promise<void> {
  const city = state.cities.find((item) => item.id === state.defaultCityId);
  if (!city) {
    console.log("  Aún no hay ciudad default. Agrega una con la opción 3 y elígela con la 5.");
    return;
  }
  await printWeather(city, state);
}

async function showAll(state: AppState): Promise<void> {
  if (state.cities.length === 0) {
    console.log("  No hay ciudades guardadas. Usa la opción 3 para agregar una.");
    return;
  }
  for (const city of state.cities) {
    await printWeather(city, state);
  }
}

async function printForecast(city: City, state: AppState): Promise<void> {
  const forecast = await getForecast(city, state.unit);
  console.log(`  ${cyan(formatCity(city))} ${dim("— próximos 7 días")}`);

  for (const day of forecast.days) {
    const temps = yellow(
      `${day.max.toFixed(1)} ${forecast.unitLabel} / ${day.min.toFixed(1)} ${forecast.unitLabel}`,
    );
    const rain =
      day.precipitationProbability !== undefined
        ? dim(` · ${day.precipitationProbability}% lluvia`)
        : "";
    console.log(
      `  ${dim(formatDay(day.date))} · ${temps} · ${describeWeatherCode(day.weatherCode)}${rain}`,
    );
  }
}

async function showDefaultForecast(state: AppState): Promise<void> {
  const city = state.cities.find((item) => item.id === state.defaultCityId);
  if (!city) {
    console.log("  Aún no hay ciudad default. Agrega una con la opción 3 y elígela con la 5.");
    return;
  }
  await printForecast(city, state);
}

async function showCityForecast(state: AppState): Promise<void> {
  const city = chooseCity(state, "Pronóstico de 7 días:");
  if (!city) return;
  await printForecast(city, state);
}

async function addCity(state: AppState): Promise<void> {
  const name = ask("  Nombre de la ciudad: ");
  if (!name) {
    console.log(red("  Debes ingresar un nombre."));
    return;
  }

  const city = await searchCity(name);
  if (!city) {
    console.log(red(`  No encontré "${name}".`));
    return;
  }

  if (state.cities.some((item) => item.id === city.id)) {
    console.log(red(`  ${formatCity(city)} ya está guardada.`));
    return;
  }

  state.cities.push(city);
  const isFirst = state.cities.length === 1;
  if (isFirst) state.defaultCityId = city.id;
  await saveState(state);
  console.log(green(`  Agregada ${formatCity(city)}${isFirst ? " como ciudad default" : ""}.`));
}

async function removeCity(state: AppState): Promise<void> {
  const city = chooseCity(state, "Eliminar ciudad:");
  if (!city) return;

  state.cities = state.cities.filter((item) => item.id !== city.id);
  if (state.defaultCityId === city.id) {
    state.defaultCityId = state.cities[0]?.id ?? null;
  }
  await saveState(state);
  console.log(green(`  Eliminada ${formatCity(city)}.`));
}

async function setDefault(state: AppState): Promise<void> {
  const city = chooseCity(state, "Establecer ciudad default:");
  if (!city) return;

  state.defaultCityId = city.id;
  await saveState(state);
  console.log(green(`  ${formatCity(city)} es ahora la ciudad default.`));
}

async function toggleUnit(state: AppState): Promise<void> {
  state.unit = state.unit === "C" ? "F" : "C";
  await saveState(state);
  console.log(green(`  Unidad cambiada a ${unitSymbol(state)}.`));
}

export async function run(): Promise<void> {
  const state = await loadState();
  console.log("Weather CLI — datos de Open-Meteo\n");

  while (true) {
    renderMenu(state);
    const input = prompt("  Selecciona una opción: ");
    if (input === null) {
      console.log(green("\n  ¡Hasta luego!"));
      return;
    }

    const option = input.trim();
    try {
      switch (option) {
        case "1":
          await showDefault(state);
          break;
        case "2":
          await showAll(state);
          break;
        case "3":
          await addCity(state);
          break;
        case "4":
          await removeCity(state);
          break;
        case "5":
          await setDefault(state);
          break;
        case "6":
          await showDefaultForecast(state);
          break;
        case "7":
          await showCityForecast(state);
          break;
        case "8":
          await toggleUnit(state);
          break;
        case "9":
          console.log(green("  ¡Hasta luego!"));
          return;
        default:
          console.log(red("  Opción no válida. Elige 1, 2, 3, 4, 5, 6, 7, 8 o 9."));
      }
    } catch (error) {
      console.log(red(`  Error: ${error instanceof Error ? error.message : String(error)}`));
    }
    console.log("");
  }
}
