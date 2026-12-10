import { buildCandidateRoutes, evaluateRouteCandidate, type HazardZone } from '../engine/optimization';
import type { Coordinates, RouteCandidate } from '../types/domain';

export function hasGoogleMapsClientKey(): boolean {
  return Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim());
}

export function getGoogleMapsApiKey(): string {
  return import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ?? '';
}

function getFunctionsBaseUrl(): string {
  return import.meta.env.VITE_FUNCTIONS_BASE_URL?.trim() || '/api';
}

/**
 * Requests route candidates from the backend Google Routes API proxy when available,
 * and falls back cleanly to local hazard-aware candidate routes when offline/unconfigured.
 */
export async function computeRoutesWithFallback(
  origin: Coordinates,
  destination: Coordinates,
  hazardZones: HazardZone[],
  baseId: string
): Promise<RouteCandidate[]> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    let res: Response;
    try {
      res = await fetch(`${getFunctionsBaseUrl()}/routes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ origin, destination }),
        signal: controller.signal,
      });
    } finally {
      window.clearTimeout(timer);
    }

    if (!res.ok) {
      throw new Error(`Routes API proxy status ${res.status}`);
    }

    const payload = await res.json();
    if (!Array.isArray(payload?.routes) || payload.routes.length === 0) {
      throw new Error('No routes returned from Google Routes proxy');
    }

    const evaluated: RouteCandidate[] = payload.routes.map(
      (
        route: { label?: string; waypoints?: Coordinates[] },
        index: number
      ) =>
        evaluateRouteCandidate(
          `${baseId}-gmaps-${index}`,
          route.label || `Google Route Option ${index + 1}`,
          Array.isArray(route.waypoints) && route.waypoints.length >= 2
            ? route.waypoints
            : [origin, destination],
          hazardZones,
          destination,
          'GOOGLE_ROUTES_API'
        )
    );

    return evaluated.sort((a, b) => {
      if (a.hazardsIntersected.length !== b.hazardsIntersected.length) {
        return a.hazardsIntersected.length - b.hazardsIntersected.length;
      }
      return a.estimatedMinutes - b.estimatedMinutes;
    });
  } catch {
    return buildCandidateRoutes(origin, destination, hazardZones, baseId);
  }
}
