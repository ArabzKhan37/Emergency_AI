export type EmergencyType =
  | 'Flood'
  | 'Earthquake'
  | 'Cyclone'
  | 'Landslide'
  | 'Fire'
  | 'Supply disruption'
  | 'Other';

export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type EmergencyStatus = 'Active' | 'Monitoring' | 'Contained' | 'Resolved';

export type ResourceCategory =
  | 'Drinking Water'
  | 'Food Packets'
  | 'Medicines'
  | 'First-Aid Kits'
  | 'Blankets'
  | 'Emergency Equipment';

export type DeliveryStatus =
  | 'Pending'
  | 'Approved'
  | 'Assigned'
  | 'In Transit'
  | 'Delivered'
  | 'Delayed'
  | 'Cancelled';

export type VehicleAvailability = 'Available' | 'Assigned' | 'In Maintenance' | 'Offline';

export type AgentId =
  | 'disaster-monitoring'
  | 'supply-discovery'
  | 'route-optimization'
  | 'fleet-coordination'
  | 'command-coordination';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface AffectedLocation {
  id: string;
  name: string;
  coordinates: Coordinates;
  hazardRadiusKm: number;
  populationAffected: number;
  accessNotes: string;
}

export interface Emergency {
  id: string;
  title: string;
  type: EmergencyType;
  locationName: string;
  coordinates: Coordinates;
  severity: SeverityLevel;
  affectedPopulation: number;
  description: string;
  status: EmergencyStatus;
  hazardRadiusKm: number;
  affectedLocations: AffectedLocation[];
  createdAt: string;
  updatedAt: string;
  isSimulated: boolean;
}

export interface ReliefCenter {
  id: string;
  name: string;
  coordinates: Coordinates;
  capacityPeople: number;
  currentOccupancy: number;
  emergencyId: string;
  isSimulated: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  region: string;
  coordinates: Coordinates;
  contactPhone: string;
  operationalStatus: 'Operational' | 'Limited' | 'Closed';
  categoriesSupplied: ResourceCategory[];
  isSimulated: boolean;
}

export interface InventoryItem {
  id: string;
  supplierId: string;
  category: ResourceCategory;
  itemName: string;
  unit: string;
  quantityAvailable: number;
  reservedQuantity: number;
  reorderThreshold: number;
  updatedAt: string;
  isSimulated: boolean;
}

export interface Vehicle {
  id: string;
  vehicleCode: string;
  driverName: string;
  vehicleType: '4x4 Relief Truck' | 'Heavy Cargo Van' | 'Refrigerated Medical Van' | 'Water Tanker' | 'Utility Pickup';
  capacityUnits: number;
  currentLocationName: string;
  coordinates: Coordinates;
  availability: VehicleAvailability;
  assignedDeliveryId: string | null;
  locationSource: 'SIMULATED' | 'LIVE_GPS';
  isSimulated: boolean;
}

export interface ReliefRequest {
  id: string;
  emergencyId: string;
  targetLocationId: string;
  targetLocationName: string;
  targetCoordinates: Coordinates;
  category: ResourceCategory;
  quantityRequested: number;
  unit: string;
  affectedPeople: number;
  severity: SeverityLevel;
  urgencyHours: number;
  status: 'Open' | 'Planned' | 'Dispatched' | 'Fulfilled' | 'Cancelled';
  createdAt: string;
  notes: string;
  isSimulated: boolean;
}

export interface RouteCandidate {
  id: string;
  label: string;
  waypoints: Coordinates[];
  distanceKm: number;
  estimatedMinutes: number;
  hazardsIntersected: string[];
  riskScore: number; // 0 (low observed hazard intersection) to 100 (high)
  source: 'GOOGLE_ROUTES_API' | 'SIMULATED_FALLBACK';
  uncertaintyNote: string;
}

export interface PriorityBreakdown {
  totalScore: number; // 0-100
  severityScore: number;
  populationScore: number;
  resourceCriticalityScore: number;
  urgencyScore: number;
  explanation: string;
}

export interface DeliveryPlan {
  id: string;
  requestId: string;
  emergencyId: string;
  supplierId: string;
  inventoryItemId: string;
  vehicleId: string;
  quantityAllocated: number;
  priority: PriorityBreakdown;
  selectedRoute: RouteCandidate;
  alternativeRoutes: RouteCandidate[];
  status: DeliveryStatus;
  approvalRequired: boolean;
  approvedBy: string | null;
  approvedAt: string | null;
  estimatedArrival: string;
  createdAt: string;
  updatedAt: string;
  selectionRationale: {
    supplierReason: string;
    vehicleReason: string;
    routeReason: string;
  };
  isSimulated: boolean;
}

export interface AgentLog {
  id: string;
  timestamp: string;
  agentId: AgentId;
  agentName: string;
  workflowStep: number;
  action: string;
  summary: string;
  severity: 'info' | 'warning' | 'critical' | 'decision';
  relatedEntityId?: string;
  isSimulated: boolean;
}

export interface WeatherObservation {
  locationName: string;
  coordinates: Coordinates;
  temperatureC: number;
  rainfallMm: number;
  windSpeedKmh: number;
  condition: string;
  forecastSummary: string;
  observedAt: string;
  source: 'OPEN_METEO_LIVE' | 'DEMO_FALLBACK';
  thresholdAlerts: string[];
  aiRiskAssessment: string;
}

export interface SystemSettings {
  demoMode: boolean;
  simulatedVehicleMovement: boolean;
  liveGpsEnabled: boolean;
  rainfallAlertThresholdMm: number;
  windAlertThresholdKmh: number;
  highContrastBadges: boolean;
  autoRefreshWeather: boolean;
}

export interface AnalyticsSnapshot {
  date: string;
  requestsReceived: number;
  deliveriesCompleted: number;
  unitsDistributed: number;
}
