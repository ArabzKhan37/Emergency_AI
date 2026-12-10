import type {
  Coordinates,
  DeliveryPlan,
  Emergency,
  InventoryItem,
  PriorityBreakdown,
  ReliefRequest,
  ResourceCategory,
  RouteCandidate,
  SeverityLevel,
  Supplier,
  Vehicle,
} from '../types/domain';

const EARTH_RADIUS_KM = 6371;

const SEVERITY_WEIGHTS: Record<SeverityLevel, number> = {
  Critical: 35,
  High: 25,
  Medium: 15,
  Low: 7,
};

const RESOURCE_CRITICALITY_WEIGHTS: Record<ResourceCategory, number> = {
  'Drinking Water': 25,
  Medicines: 23,
  'First-Aid Kits': 20,
  'Food Packets': 18,
  'Emergency Equipment': 14,
  Blankets: 10,
};

export function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Computes approximate minimum distance (km) from point P to segment AB using local equirectangular projection.
 */
export function pointToSegmentDistanceKm(p: Coordinates, a: Coordinates, b: Coordinates): number {
  const cosLat = Math.cos(toRadians((a.lat + b.lat + p.lat) / 3));
  const kmPerDegLat = 111.32;
  const kmPerDegLng = 111.32 * cosLat;

  const ax = a.lng * kmPerDegLng;
  const ay = a.lat * kmPerDegLat;
  const bx = b.lng * kmPerDegLng;
  const by = b.lat * kmPerDegLat;
  const px = p.lng * kmPerDegLng;
  const py = p.lat * kmPerDegLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    return Math.hypot(px - ax, py - ay);
  }

  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;

  return Math.hypot(px - projX, py - projY);
}

export function calculatePriorityScore(request: ReliefRequest): PriorityBreakdown {
  const severityScore = SEVERITY_WEIGHTS[request.severity];
  const populationScore = Math.round(Math.min(25, (Math.max(0, request.affectedPeople) / 8000) * 25));
  const resourceCriticalityScore = RESOURCE_CRITICALITY_WEIGHTS[request.category];

  let urgencyScore = 3;
  if (request.urgencyHours <= 3) urgencyScore = 15;
  else if (request.urgencyHours <= 6) urgencyScore = 11;
  else if (request.urgencyHours <= 12) urgencyScore = 7;

  const totalScore = Math.min(100, severityScore + populationScore + resourceCriticalityScore + urgencyScore);

  const explanation = `${request.severity} severity (${severityScore}/35) + ${request.affectedPeople.toLocaleString()} affected people (${populationScore}/25) + ${request.category} criticality (${resourceCriticalityScore}/25) + ${request.urgencyHours}h urgency window (${urgencyScore}/15).`;

  return {
    totalScore,
    severityScore,
    populationScore,
    resourceCriticalityScore,
    urgencyScore,
    explanation,
  };
}

export function getEffectiveAvailableStock(item: InventoryItem): number {
  return Math.max(0, item.quantityAvailable - item.reservedQuantity);
}

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateStockQuantityUpdate(quantityAvailable: number, reservedQuantity: number): ValidationResult {
  if (!Number.isFinite(quantityAvailable) || quantityAvailable < 0) {
    return { valid: false, reason: 'Stock quantity cannot be negative or invalid.' };
  }
  if (quantityAvailable < reservedQuantity) {
    return {
      valid: false,
      reason: `Stock (${quantityAvailable}) cannot drop below currently reserved quantity (${reservedQuantity}).`,
    };
  }
  return { valid: true };
}

export function validateInventoryAllocation(
  item: InventoryItem | undefined,
  supplier: Supplier | undefined,
  quantityRequested: number
): ValidationResult {
  if (!item || !supplier) {
    return { valid: false, reason: 'Supplier or inventory item does not exist.' };
  }
  if (supplier.operationalStatus === 'Closed') {
    return { valid: false, reason: `Supplier ${supplier.name} is currently Closed.` };
  }
  if (!Number.isFinite(quantityRequested) || quantityRequested <= 0) {
    return { valid: false, reason: 'Requested allocation quantity must be greater than zero.' };
  }
  const effectiveAvailable = getEffectiveAvailableStock(item);
  if (effectiveAvailable <= 0) {
    return { valid: false, reason: `No unreserved stock available for ${item.itemName}.` };
  }
  if (effectiveAvailable < quantityRequested) {
    return {
      valid: false,
      reason: `Insufficient unreserved stock (${effectiveAvailable} ${item.unit} available vs ${quantityRequested} requested).`,
    };
  }
  return { valid: true };
}

export function validateVehicleAssignment(
  vehicle: Vehicle | undefined,
  quantityToCarry: number
): ValidationResult {
  if (!vehicle) {
    return { valid: false, reason: 'Vehicle not found.' };
  }
  if (vehicle.availability !== 'Available') {
    return { valid: false, reason: `Vehicle ${vehicle.vehicleCode} is ${vehicle.availability}, not Available.` };
  }
  if (vehicle.assignedDeliveryId !== null) {
    return {
      valid: false,
      reason: `Vehicle ${vehicle.vehicleCode} already has active assignment ${vehicle.assignedDeliveryId}.`,
    };
  }
  if (vehicle.capacityUnits < quantityToCarry) {
    return {
      valid: false,
      reason: `Vehicle ${vehicle.vehicleCode} capacity (${vehicle.capacityUnits}) is less than load (${quantityToCarry}).`,
    };
  }
  return { valid: true };
}

export function preventDuplicateDeliveryAssignment(
  requestId: string,
  existingPlans: DeliveryPlan[]
): ValidationResult {
  const duplicate = existingPlans.find(
    (plan) => plan.requestId === requestId && plan.status !== 'Cancelled'
  );
  if (duplicate) {
    return {
      valid: false,
      reason: `Duplicate assignment prevented: request ${requestId} already has delivery plan ${duplicate.id} (${duplicate.status}).`,
    };
  }
  return { valid: true };
}

export interface SupplierSelectionResult {
  supplier: Supplier;
  inventoryItem: InventoryItem;
  distanceKm: number;
  effectiveAvailable: number;
  reason: string;
}

export function selectOptimalSupplier(
  request: ReliefRequest,
  suppliers: Supplier[],
  inventory: InventoryItem[]
): SupplierSelectionResult | null {
  const candidates: SupplierSelectionResult[] = [];

  for (const item of inventory) {
    if (item.category !== request.category) continue;
    const supplier = suppliers.find((s) => s.id === item.supplierId);
    if (!supplier) continue;

    const validation = validateInventoryAllocation(item, supplier, request.quantityRequested);
    if (!validation.valid) continue;

    const distanceKm = haversineDistanceKm(supplier.coordinates, request.targetCoordinates);
    const effectiveAvailable = getEffectiveAvailableStock(item);

    candidates.push({
      supplier,
      inventoryItem: item,
      distanceKm: Number(distanceKm.toFixed(2)),
      effectiveAvailable,
      reason: '',
    });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const statusWeight = (s: Supplier) => (s.operationalStatus === 'Operational' ? 0 : 1);
    const statusDiff = statusWeight(a.supplier) - statusWeight(b.supplier);
    if (statusDiff !== 0) return statusDiff;
    return a.distanceKm - b.distanceKm;
  });

  const best = candidates[0];
  best.reason = `Selected ${best.supplier.name} (${best.supplier.operationalStatus}, ${best.distanceKm} km from destination) with ${best.effectiveAvailable} ${best.inventoryItem.unit} unreserved ${best.inventoryItem.itemName}.`;
  return best;
}

export interface VehicleSelectionResult {
  vehicle: Vehicle;
  distanceToSupplierKm: number;
  reason: string;
}

export function selectOptimalVehicle(
  request: ReliefRequest,
  supplier: Supplier,
  vehicles: Vehicle[]
): VehicleSelectionResult | null {
  const eligible: VehicleSelectionResult[] = [];

  for (const vehicle of vehicles) {
    const validation = validateVehicleAssignment(vehicle, request.quantityRequested);
    if (!validation.valid) continue;

    const distanceToSupplierKm = haversineDistanceKm(vehicle.coordinates, supplier.coordinates);
    eligible.push({
      vehicle,
      distanceToSupplierKm: Number(distanceToSupplierKm.toFixed(2)),
      reason: '',
    });
  }

  if (eligible.length === 0) return null;

  // Prefer specialized vehicle match when applicable, then closest distance, then tightest capacity fit
  eligible.sort((a, b) => {
    const typeBonus = (v: Vehicle) => {
      if (request.category === 'Medicines' && v.vehicleType === 'Refrigerated Medical Van') return -5;
      if (request.category === 'Drinking Water' && v.vehicleType === 'Water Tanker') return -3;
      return 0;
    };
    const scoreA = a.distanceToSupplierKm + typeBonus(a.vehicle);
    const scoreB = b.distanceToSupplierKm + typeBonus(b.vehicle);
    if (Math.abs(scoreA - scoreB) > 0.25) return scoreA - scoreB;
    return a.vehicle.capacityUnits - b.vehicle.capacityUnits;
  });

  const best = eligible[0];
  best.reason = `Assigned ${best.vehicle.vehicleCode} (${best.vehicle.vehicleType}, capacity ${best.vehicle.capacityUnits}, ${best.distanceToSupplierKm} km from supplier, driver ${best.vehicle.driverName}).`;
  return best;
}

export interface HazardZone {
  name: string;
  coordinates: Coordinates;
  radiusKm: number;
}

export function extractHazardZones(emergencies: Emergency[]): HazardZone[] {
  const zones: HazardZone[] = [];
  for (const emg of emergencies) {
    if (emg.status === 'Resolved') continue;
    if (emg.affectedLocations.length > 0) {
      for (const loc of emg.affectedLocations) {
        zones.push({
          name: loc.name,
          coordinates: loc.coordinates,
          radiusKm: loc.hazardRadiusKm,
        });
      }
    } else {
      zones.push({
        name: emg.locationName,
        coordinates: emg.coordinates,
        radiusKm: emg.hazardRadiusKm,
      });
    }
  }
  return zones;
}

export function computePolylineDistanceKm(waypoints: Coordinates[]): number {
  let total = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    total += haversineDistanceKm(waypoints[i], waypoints[i + 1]);
  }
  return Number((total * 1.18).toFixed(2)); // 1.18 road-network factor over straight chord
}

export function evaluateRouteCandidate(
  id: string,
  label: string,
  waypoints: Coordinates[],
  hazardZones: HazardZone[],
  destination: Coordinates,
  source: RouteCandidate['source'] = 'SIMULATED_FALLBACK'
): RouteCandidate {
  const hazardsIntersected: string[] = [];

  for (const zone of hazardZones) {
    // Allow final approach into destination if destination itself lies inside a zone,
    // while flagging transit intersections across other hazard zones.
    const destInZone = haversineDistanceKm(destination, zone.coordinates) <= zone.radiusKm * 0.6;
    if (destInZone) continue;

    for (let i = 0; i < waypoints.length - 1; i++) {
      const dist = pointToSegmentDistanceKm(zone.coordinates, waypoints[i], waypoints[i + 1]);
      if (dist <= zone.radiusKm) {
        if (!hazardsIntersected.includes(zone.name)) {
          hazardsIntersected.push(zone.name);
        }
      }
    }
  }

  const distanceKm = computePolylineDistanceKm(waypoints);
  const speedKmh = hazardsIntersected.length > 0 ? 18 : 34;
  const estimatedMinutes = Math.max(8, Math.round((distanceKm / speedKmh) * 60));
  const riskScore = Math.min(95, 10 + hazardsIntersected.length * 36 + Math.round(distanceKm * 0.4));

  return {
    id,
    label,
    waypoints,
    distanceKm,
    estimatedMinutes,
    hazardsIntersected,
    riskScore,
    source,
    uncertaintyNote:
      hazardsIntersected.length > 0
        ? `Advisory: Intersects modeled hazard zone(s): ${hazardsIntersected.join(', ')}. Route safety is NOT guaranteed; avoid if bypass available.`
        : 'Advisory: Avoids currently modeled hazard zones based on available data. Dynamic field conditions are uncertain and cannot guarantee route safety.',
  };
}

export function buildCandidateRoutes(
  origin: Coordinates,
  destination: Coordinates,
  hazardZones: HazardZone[],
  baseId: string
): RouteCandidate[] {
  const midLat = (origin.lat + destination.lat) / 2;
  const midLng = (origin.lng + destination.lng) / 2;
  const dLat = destination.lat - origin.lat;
  const dLng = destination.lng - origin.lng;

  // Perpendicular offset ~0.032 deg (~3.5 km) to create North/West and South/East bypass arcs
  const perpLat = -dLng;
  const perpLng = dLat;
  const norm = Math.hypot(perpLat, perpLng) || 1;
  const offset = 0.034;

  const bypassA: Coordinates = {
    lat: Number((midLat + (perpLat / norm) * offset).toFixed(5)),
    lng: Number((midLng + (perpLng / norm) * offset).toFixed(5)),
  };
  const bypassB: Coordinates = {
    lat: Number((midLat - (perpLat / norm) * offset).toFixed(5)),
    lng: Number((midLng - (perpLng / norm) * offset).toFixed(5)),
  };

  const direct = evaluateRouteCandidate(
    `${baseId}-direct`,
    'Direct Corridor',
    [origin, destination],
    hazardZones,
    destination
  );
  const detourA = evaluateRouteCandidate(
    `${baseId}-bypass-a`,
    'Outer Bypass Corridor A',
    [origin, bypassA, destination],
    hazardZones,
    destination
  );
  const detourB = evaluateRouteCandidate(
    `${baseId}-bypass-b`,
    'Outer Bypass Corridor B',
    [origin, bypassB, destination],
    hazardZones,
    destination
  );

  return [direct, detourA, detourB].sort((a, b) => {
    if (a.hazardsIntersected.length !== b.hazardsIntersected.length) {
      return a.hazardsIntersected.length - b.hazardsIntersected.length;
    }
    if (Math.abs(a.riskScore - b.riskScore) > 5) {
      return a.riskScore - b.riskScore;
    }
    return a.estimatedMinutes - b.estimatedMinutes;
  });
}
