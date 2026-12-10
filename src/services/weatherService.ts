import { INITIAL_WEATHER } from '../data/demoData';
import type { Coordinates, SystemSettings, WeatherObservation } from '../types/domain';

function mapWmoWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Fog / Mist';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Moderate to Heavy Rain';
  if (code <= 77) return 'Snow / Sleet';
  if (code <= 82) return 'Heavy Rain Showers';
  if (code <= 99) return 'Thunderstorm & Squalls';
  return 'Variable Conditions';
}

function buildRiskAssessment(
  rainfallMm: number,
  windSpeedKmh: number,
  settings: SystemSettings
): { alerts: string[]; assessment: string } {
  const alerts: string[] = [];
  if (rainfallMm >= settings.rainfallAlertThresholdMm) {
    alerts.push(`Observed rainfall (${rainfallMm} mm) exceeds threshold (${settings.rainfallAlertThresholdMm} mm).`);
  }
  if (windSpeedKmh >= settings.windAlertThresholdKmh) {
    alerts.push(`Observed wind speed (${windSpeedKmh} km/h) exceeds threshold (${settings.windAlertThresholdKmh} km/h).`);
  }

  let assessment = 'AI Risk Assessment (Advisory): Weather within nominal operational thresholds.';
  if (alerts.length === 2) {
    assessment =
      'AI Risk Assessment (Advisory): Severe rainfall and high wind thresholds exceeded. Expect elevated flood persistence and potential corridor delays.';
  } else if (alerts.length === 1) {
    assessment =
      'AI Risk Assessment (Advisory): Single severe weather threshold exceeded. Monitor low-lying access roads and verify route passability before dispatch.';
  }

  return { alerts, assessment };
}

export async function fetchWeatherObservation(
  locationName: string,
  coordinates: Coordinates,
  settings: SystemSettings
): Promise<WeatherObservation> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coordinates.lat}&longitude=${coordinates.lng}&current=temperature_2m,precipitation,wind_speed_10m,weather_code&hourly=precipitation_probability&forecast_days=1`;

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    let response: Response;
    try {
      response = await fetch(url, { signal: controller.signal });
    } finally {
      window.clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }

    const data = await response.json();
    const current = data?.current;
    if (!current) {
      throw new Error('Missing current weather payload');
    }

    const temperatureC = Number(current.temperature_2m ?? 26);
    const rainfallMm = Number(current.precipitation ?? 0);
    const windSpeedKmh = Number(current.wind_speed_10m ?? 12);
    const condition = mapWmoWeatherCode(Number(current.weather_code ?? 0));
    const maxPrecipProb = Array.isArray(data?.hourly?.precipitation_probability)
      ? Math.max(...data.hourly.precipitation_probability.slice(0, 6).map(Number))
      : null;

    const { alerts, assessment } = buildRiskAssessment(rainfallMm, windSpeedKmh, settings);

    return {
      locationName,
      coordinates,
      temperatureC,
      rainfallMm,
      windSpeedKmh,
      condition,
      forecastSummary:
        maxPrecipProb !== null
          ? `Open-Meteo 6h peak precipitation probability: ${maxPrecipProb}%.`
          : 'Open-Meteo live telemetry active.',
      observedAt: new Date().toISOString(),
      source: 'OPEN_METEO_LIVE',
      thresholdAlerts: alerts,
      aiRiskAssessment: assessment,
    };
  } catch {
    const { alerts, assessment } = buildRiskAssessment(
      INITIAL_WEATHER.rainfallMm,
      INITIAL_WEATHER.windSpeedKmh,
      settings
    );
    return {
      ...INITIAL_WEATHER,
      locationName: `${locationName} (Demo Fallback)`,
      coordinates,
      observedAt: new Date().toISOString(),
      source: 'DEMO_FALLBACK',
      thresholdAlerts: alerts,
      aiRiskAssessment: assessment,
    };
  }
}
