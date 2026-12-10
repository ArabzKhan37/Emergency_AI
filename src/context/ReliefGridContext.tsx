import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { runMultiAgentWorkflow } from '../agents/orchestrator';
import {
  DEFAULT_SETTINGS,
  INITIAL_AGENT_LOGS,
  INITIAL_DELIVERY_PLANS,
  INITIAL_EMERGENCIES,
  INITIAL_INVENTORY,
  INITIAL_RELIEF_CENTERS,
  INITIAL_REQUESTS,
  INITIAL_SUPPLIERS,
  INITIAL_VEHICLES,
  INITIAL_WEATHER,
} from '../data/demoData';
import { validateStockQuantityUpdate } from '../engine/optimization';
import { initializeFirebaseServices, syncSnapshotToFirestore, type FirebaseStatus } from '../services/firebase';
import { fetchWeatherObservation } from '../services/weatherService';
import type {
  AgentLog,
  DeliveryPlan,
  DeliveryStatus,
  Emergency,
  EmergencyStatus,
  EmergencyType,
  InventoryItem,
  ReliefCenter,
  ReliefRequest,
  ResourceCategory,
  SeverityLevel,
  Supplier,
  SystemSettings,
  Vehicle,
  VehicleAvailability,
  WeatherObservation,
} from '../types/domain';

export interface ActionFeedback {
  ok: boolean;
  message: string;
}

export interface CreateEmergencyInput {
  title: string;
  type: EmergencyType;
  locationName: string;
  lat: number;
  lng: number;
  severity: SeverityLevel;
  affectedPopulation: number;
  description: string;
  hazardRadiusKm?: number;
}

export interface CreateRequestInput {
  emergencyId: string;
  targetLocationName: string;
  lat: number;
  lng: number;
  category: ResourceCategory;
  quantityRequested: number;
  unit: string;
  affectedPeople: number;
  severity: SeverityLevel;
  urgencyHours: number;
  notes: string;
}

export interface CreateSupplierInput {
  name: string;
  region: string;
  lat: number;
  lng: number;
  contactPhone: string;
  operationalStatus: Supplier['operationalStatus'];
  categoriesSupplied: ResourceCategory[];
}

export interface CreateInventoryInput {
  supplierId: string;
  category: ResourceCategory;
  itemName: string;
  unit: string;
  quantityAvailable: number;
  reorderThreshold: number;
}

export interface CreateVehicleInput {
  vehicleCode: string;
  driverName: string;
  vehicleType: Vehicle['vehicleType'];
  capacityUnits: number;
  currentLocationName: string;
  lat: number;
  lng: number;
}

interface ReliefGridContextValue {
  emergencies: Emergency[];
  reliefCenters: ReliefCenter[];
  suppliers: Supplier[];
  inventory: InventoryItem[];
  vehicles: Vehicle[];
  requests: ReliefRequest[];
  deliveries: DeliveryPlan[];
  agentLogs: AgentLog[];
  weather: WeatherObservation;
  settings: SystemSettings;
  firebaseStatus: FirebaseStatus;
  isOrchestrating: boolean;
  isFetchingWeather: boolean;
  lastActionNote: string | null;

  createEmergency: (input: CreateEmergencyInput) => ActionFeedback;
  updateEmergencyStatus: (id: string, status: EmergencyStatus) => ActionFeedback;
  createReliefRequest: (input: CreateRequestInput) => ActionFeedback;
  registerSupplier: (input: CreateSupplierInput) => ActionFeedback;
  addInventoryItem: (input: CreateInventoryInput) => ActionFeedback;
  updateInventoryQuantity: (itemId: string, newQuantity: number) => ActionFeedback;
  registerVehicle: (input: CreateVehicleInput) => ActionFeedback;
  updateVehicleAvailability: (vehicleId: string, availability: VehicleAvailability) => ActionFeedback;
  enableLiveGpsForVehicle: (vehicleId: string) => Promise<ActionFeedback>;
  triggerMultiAgentWorkflow: () => Promise<ActionFeedback>;
  approveDeliveryPlan: (planId: string, operatorName?: string) => ActionFeedback;
  updateDeliveryStatus: (planId: string, nextStatus: DeliveryStatus) => ActionFeedback;
  refreshWeather: (locationName?: string, lat?: number, lng?: number) => Promise<void>;
  updateSettings: (partial: Partial<SystemSettings>) => void;
  resetDemoScenario: () => void;
}

const ReliefGridContext = createContext<ReliefGridContextValue | null>(null);

export const ReliefGridProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [emergencies, setEmergencies] = useState<Emergency[]>(INITIAL_EMERGENCIES);
  const [reliefCenters] = useState<ReliefCenter[]>(INITIAL_RELIEF_CENTERS);
  const [suppliers, setSuppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [requests, setRequests] = useState<ReliefRequest[]>(INITIAL_REQUESTS);
  const [deliveries, setDeliveries] = useState<DeliveryPlan[]>(INITIAL_DELIVERY_PLANS);
  const [agentLogs, setAgentLogs] = useState<AgentLog[]>(INITIAL_AGENT_LOGS);
  const [weather, setWeather] = useState<WeatherObservation>(INITIAL_WEATHER);
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [isOrchestrating, setIsOrchestrating] = useState(false);
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);
  const [lastActionNote, setLastActionNote] = useState<string | null>(null);
  const [firebaseStatus, setFirebaseStatus] = useState<FirebaseStatus>({
    configured: false,
    connected: false,
    mode: 'LOCAL_DEMO_MODE',
    userId: null,
    note: 'Initializing backend status...',
  });

  useEffect(() => {
    void initializeFirebaseServices().then(setFirebaseStatus);
  }, []);

  // Simulated vehicle movement along active In Transit delivery routes
  useEffect(() => {
    if (!settings.simulatedVehicleMovement) return;

    const timer = window.setInterval(() => {
      setVehicles((prevVehicles) =>
        prevVehicles.map((veh) => {
          if (veh.locationSource === 'LIVE_GPS' || !veh.assignedDeliveryId) return veh;
          const activePlan = deliveries.find(
            (d) => d.id === veh.assignedDeliveryId && d.status === 'In Transit'
          );
          if (!activePlan || activePlan.selectedRoute.waypoints.length < 2) return veh;

          const dest =
            activePlan.selectedRoute.waypoints[activePlan.selectedRoute.waypoints.length - 1];
          const stepLat = (dest.lat - veh.coordinates.lat) * 0.08;
          const stepLng = (dest.lng - veh.coordinates.lng) * 0.08;

          if (Math.abs(stepLat) < 0.0002 && Math.abs(stepLng) < 0.0002) {
            return veh;
          }

          return {
            ...veh,
            coordinates: {
              lat: Number((veh.coordinates.lat + stepLat).toFixed(5)),
              lng: Number((veh.coordinates.lng + stepLng).toFixed(5)),
            },
          };
        })
      );
    }, 4500);

    return () => window.clearInterval(timer);
  }, [settings.simulatedVehicleMovement, deliveries]);

  const appendLog = useCallback((entry: Omit<AgentLog, 'id' | 'timestamp'>) => {
    setAgentLogs((prev) => [
      {
        ...entry,
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  }, []);

  const createEmergency = useCallback(
    (input: CreateEmergencyInput): ActionFeedback => {
      if (!input.title.trim() || !input.locationName.trim()) {
        return { ok: false, message: 'Emergency title and location name are required.' };
      }
      if (!Number.isFinite(input.affectedPopulation) || input.affectedPopulation < 0) {
        return { ok: false, message: 'Affected population must be zero or positive.' };
      }
      if (!Number.isFinite(input.lat) || !Number.isFinite(input.lng)) {
        return { ok: false, message: 'Valid latitude and longitude coordinates are required.' };
      }

      const now = new Date().toISOString();
      const newEmergency: Emergency = {
        id: `emg-${Date.now().toString(36)}`,
        title: input.title.trim(),
        type: input.type,
        locationName: input.locationName.trim(),
        coordinates: { lat: input.lat, lng: input.lng },
        severity: input.severity,
        affectedPopulation: Math.round(input.affectedPopulation),
        description: input.description.trim() || `${input.type} incident reported at ${input.locationName.trim()}.`,
        status: 'Active',
        hazardRadiusKm: input.hazardRadiusKm ?? 2.5,
        affectedLocations: [
          {
            id: `loc-${Date.now().toString(36)}`,
            name: input.locationName.trim(),
            coordinates: { lat: input.lat, lng: input.lng },
            hazardRadiusKm: input.hazardRadiusKm ?? 2.5,
            populationAffected: Math.round(input.affectedPopulation),
            accessNotes: 'Operator-reported zone; route verification advised.',
          },
        ],
        createdAt: now,
        updatedAt: now,
        isSimulated: settings.demoMode,
      };

      setEmergencies((prev) => [newEmergency, ...prev]);
      appendLog({
        agentId: 'disaster-monitoring',
        agentName: 'Disaster Monitoring Agent',
        workflowStep: 1,
        action: 'EMERGENCY_LOGGED',
        summary: `New ${newEmergency.severity} ${newEmergency.type} emergency logged: ${newEmergency.title} (${newEmergency.affectedPopulation.toLocaleString()} affected).`,
        severity: newEmergency.severity === 'Critical' ? 'critical' : 'warning',
        relatedEntityId: newEmergency.id,
        isSimulated: settings.demoMode,
      });
      void syncSnapshotToFirestore('emergencies', newEmergency.id, newEmergency);
      return { ok: true, message: `Emergency "${newEmergency.title}" created.` };
    },
    [appendLog, settings.demoMode]
  );

  const updateEmergencyStatus = useCallback(
    (id: string, status: EmergencyStatus): ActionFeedback => {
      const target = emergencies.find((e) => e.id === id);
      if (!target) return { ok: false, message: 'Emergency not found.' };

      setEmergencies((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status, updatedAt: new Date().toISOString() } : e))
      );
      appendLog({
        agentId: 'disaster-monitoring',
        agentName: 'Disaster Monitoring Agent',
        workflowStep: 2,
        action: 'EMERGENCY_STATUS_UPDATED',
        summary: `Emergency "${target.title}" status updated from ${target.status} to ${status}.`,
        severity: status === 'Resolved' ? 'info' : 'warning',
        relatedEntityId: id,
        isSimulated: settings.demoMode,
      });
      return { ok: true, message: `Updated emergency status to ${status}.` };
    },
    [emergencies, appendLog, settings.demoMode]
  );

  const createReliefRequest = useCallback(
    (input: CreateRequestInput): ActionFeedback => {
      if (!input.targetLocationName.trim()) {
        return { ok: false, message: 'Target location name is required.' };
      }
      if (!Number.isFinite(input.quantityRequested) || input.quantityRequested <= 0) {
        return { ok: false, message: 'Requested quantity must be greater than zero.' };
      }
      if (!Number.isFinite(input.affectedPeople) || input.affectedPeople <= 0) {
        return { ok: false, message: 'Affected population must be greater than zero.' };
      }

      const newReq: ReliefRequest = {
        id: `req-${Date.now().toString(36)}`,
        emergencyId: input.emergencyId,
        targetLocationId: `loc-${Date.now().toString(36)}`,
        targetLocationName: input.targetLocationName.trim(),
        targetCoordinates: { lat: input.lat, lng: input.lng },
        category: input.category,
        quantityRequested: Math.round(input.quantityRequested),
        unit: input.unit.trim() || 'units',
        affectedPeople: Math.round(input.affectedPeople),
        severity: input.severity,
        urgencyHours: Math.max(1, Math.round(input.urgencyHours)),
        status: 'Open',
        createdAt: new Date().toISOString(),
        notes: input.notes.trim(),
        isSimulated: settings.demoMode,
      };

      setRequests((prev) => [newReq, ...prev]);
      appendLog({
        agentId: 'command-coordination',
        agentName: 'Command & Coordination Agent',
        workflowStep: 3,
        action: 'RELIEF_REQUEST_RECEIVED',
        summary: `Queued ${newReq.severity} request for ${newReq.quantityRequested} ${newReq.unit} of ${newReq.category} at ${newReq.targetLocationName}.`,
        severity: 'info',
        relatedEntityId: newReq.id,
        isSimulated: settings.demoMode,
      });
      return { ok: true, message: `Relief request ${newReq.id} created and queued.` };
    },
    [appendLog, settings.demoMode]
  );

  const registerSupplier = useCallback(
    (input: CreateSupplierInput): ActionFeedback => {
      if (!input.name.trim() || !input.region.trim()) {
        return { ok: false, message: 'Supplier name and region are required.' };
      }
      if (input.categoriesSupplied.length === 0) {
        return { ok: false, message: 'Select at least one supplied resource category.' };
      }

      const sup: Supplier = {
        id: `sup-${Date.now().toString(36)}`,
        name: input.name.trim(),
        region: input.region.trim(),
        coordinates: { lat: input.lat, lng: input.lng },
        contactPhone: input.contactPhone.trim() || 'Not provided',
        operationalStatus: input.operationalStatus,
        categoriesSupplied: input.categoriesSupplied,
        isSimulated: settings.demoMode,
      };
      setSuppliers((prev) => [sup, ...prev]);
      appendLog({
        agentId: 'supply-discovery',
        agentName: 'Supply Discovery Agent',
        workflowStep: 4,
        action: 'SUPPLIER_REGISTERED',
        summary: `Registered supplier "${sup.name}" (${sup.region}) covering ${sup.categoriesSupplied.join(', ')}.`,
        severity: 'info',
        relatedEntityId: sup.id,
        isSimulated: settings.demoMode,
      });
      return { ok: true, message: `Supplier "${sup.name}" registered.` };
    },
    [appendLog, settings.demoMode]
  );

  const addInventoryItem = useCallback(
    (input: CreateInventoryInput): ActionFeedback => {
      if (!input.itemName.trim()) {
        return { ok: false, message: 'Supply item name is required.' };
      }
      if (!Number.isFinite(input.quantityAvailable) || input.quantityAvailable < 0) {
        return { ok: false, message: 'Quantity cannot be negative.' };
      }
      const supplier = suppliers.find((s) => s.id === input.supplierId);
      if (!supplier) {
        return { ok: false, message: 'Selected supplier does not exist.' };
      }

      const item: InventoryItem = {
        id: `inv-${Date.now().toString(36)}`,
        supplierId: input.supplierId,
        category: input.category,
        itemName: input.itemName.trim(),
        unit: input.unit.trim() || 'units',
        quantityAvailable: Math.round(input.quantityAvailable),
        reservedQuantity: 0,
        reorderThreshold: Math.max(0, Math.round(input.reorderThreshold)),
        updatedAt: new Date().toISOString(),
        isSimulated: settings.demoMode,
      };
      setInventory((prev) => [item, ...prev]);
      return { ok: true, message: `Added ${item.quantityAvailable} ${item.unit} of ${item.itemName}.` };
    },
    [suppliers, settings.demoMode]
  );

  const updateInventoryQuantity = useCallback(
    (itemId: string, newQuantity: number): ActionFeedback => {
      const target = inventory.find((i) => i.id === itemId);
      if (!target) return { ok: false, message: 'Inventory item not found.' };

      const check = validateStockQuantityUpdate(newQuantity, target.reservedQuantity);
      if (!check.valid) {
        return { ok: false, message: check.reason ?? 'Invalid quantity.' };
      }

      setInventory((prev) =>
        prev.map((i) =>
          i.id === itemId
            ? { ...i, quantityAvailable: Math.round(newQuantity), updatedAt: new Date().toISOString() }
            : i
        )
      );
      return { ok: true, message: `Updated ${target.itemName} stock to ${Math.round(newQuantity)} ${target.unit}.` };
    },
    [inventory]
  );

  const registerVehicle = useCallback(
    (input: CreateVehicleInput): ActionFeedback => {
      if (!input.vehicleCode.trim() || !input.driverName.trim()) {
        return { ok: false, message: 'Vehicle ID code and driver name are required.' };
      }
      if (!Number.isFinite(input.capacityUnits) || input.capacityUnits <= 0) {
        return { ok: false, message: 'Vehicle capacity must be greater than zero.' };
      }
      if (vehicles.some((v) => v.vehicleCode.toLowerCase() === input.vehicleCode.trim().toLowerCase())) {
        return { ok: false, message: `Vehicle ID ${input.vehicleCode.trim()} already exists.` };
      }

      const newVeh: Vehicle = {
        id: `veh-${Date.now().toString(36)}`,
        vehicleCode: input.vehicleCode.trim().toUpperCase(),
        driverName: input.driverName.trim(),
        vehicleType: input.vehicleType,
        capacityUnits: Math.round(input.capacityUnits),
        currentLocationName: input.currentLocationName.trim() || 'Staging Hub',
        coordinates: { lat: input.lat, lng: input.lng },
        availability: 'Available',
        assignedDeliveryId: null,
        locationSource: 'SIMULATED',
        isSimulated: settings.demoMode,
      };
      setVehicles((prev) => [newVeh, ...prev]);
      return { ok: true, message: `Vehicle ${newVeh.vehicleCode} added to fleet.` };
    },
    [vehicles, settings.demoMode]
  );

  const updateVehicleAvailability = useCallback(
    (vehicleId: string, availability: VehicleAvailability): ActionFeedback => {
      const target = vehicles.find((v) => v.id === vehicleId);
      if (!target) return { ok: false, message: 'Vehicle not found.' };
      if (target.assignedDeliveryId && availability === 'Available') {
        return {
          ok: false,
          message: `Cannot mark ${target.vehicleCode} Available while assigned to delivery ${target.assignedDeliveryId}.`,
        };
      }
      setVehicles((prev) =>
        prev.map((v) => (v.id === vehicleId ? { ...v, availability } : v))
      );
      return { ok: true, message: `${target.vehicleCode} availability set to ${availability}.` };
    },
    [vehicles]
  );

  const enableLiveGpsForVehicle = useCallback(async (vehicleId: string): Promise<ActionFeedback> => {
    if (!navigator.geolocation) {
      return { ok: false, message: 'Browser Geolocation API is unavailable on this device.' };
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setVehicles((prev) =>
            prev.map((v) =>
              v.id === vehicleId
                ? {
                    ...v,
                    coordinates: {
                      lat: Number(pos.coords.latitude.toFixed(5)),
                      lng: Number(pos.coords.longitude.toFixed(5)),
                    },
                    currentLocationName: 'Live Browser GPS Fix',
                    locationSource: 'LIVE_GPS',
                    isSimulated: false,
                  }
                : v
            )
          );
          resolve({ ok: true, message: 'Updated vehicle location from live device GPS.' });
        },
        (err) => {
          resolve({
            ok: false,
            message: `Location permission denied or unavailable (${err.message}). Keeping simulated coordinates.`,
          });
        },
        { timeout: 6000 }
      );
    });
  }, []);

  const triggerMultiAgentWorkflow = useCallback(async (): Promise<ActionFeedback> => {
    setIsOrchestrating(true);
    try {
      const result = await runMultiAgentWorkflow({
        emergencies,
        requests,
        suppliers,
        inventory,
        vehicles,
        existingPlans: deliveries,
        weather,
        settings,
      });

      setInventory(result.updatedInventory);
      setVehicles(result.updatedVehicles);
      setRequests(result.updatedRequests);
      if (result.newPlans.length > 0) {
        setDeliveries((prev) => [...result.newPlans, ...prev]);
      }
      setAgentLogs((prev) => [...result.logs.reverse(), ...prev]);
      setLastActionNote(result.summary);
      return { ok: true, message: result.summary };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Multi-agent orchestration failed.';
      return { ok: false, message: msg };
    } finally {
      setIsOrchestrating(false);
    }
  }, [emergencies, requests, suppliers, inventory, vehicles, deliveries, weather, settings]);

  const approveDeliveryPlan = useCallback(
    (planId: string, operatorName = 'Authorized Operator'): ActionFeedback => {
      const plan = deliveries.find((d) => d.id === planId);
      if (!plan) return { ok: false, message: 'Delivery plan not found.' };
      if (plan.status !== 'Pending') {
        return { ok: false, message: `Plan ${planId} is already ${plan.status}.` };
      }

      const now = new Date().toISOString();
      setDeliveries((prev) =>
        prev.map((d) =>
          d.id === planId
            ? {
                ...d,
                status: 'Approved',
                approvalRequired: false,
                approvedBy: operatorName,
                approvedAt: now,
                updatedAt: now,
              }
            : d
        )
      );

      appendLog({
        agentId: 'command-coordination',
        agentName: 'Command & Coordination Agent',
        workflowStep: 9,
        action: 'OPERATOR_APPROVED_PLAN',
        summary: `Operator (${operatorName}) approved delivery plan ${planId}. Cleared for fleet dispatch.`,
        severity: 'decision',
        relatedEntityId: planId,
        isSimulated: settings.demoMode,
      });

      return { ok: true, message: `Delivery plan ${planId} approved for dispatch.` };
    },
    [deliveries, appendLog, settings.demoMode]
  );

  const updateDeliveryStatus = useCallback(
    (planId: string, nextStatus: DeliveryStatus): ActionFeedback => {
      const plan = deliveries.find((d) => d.id === planId);
      if (!plan) return { ok: false, message: 'Delivery plan not found.' };

      if (plan.status === 'Pending' && (nextStatus === 'Assigned' || nextStatus === 'In Transit' || nextStatus === 'Delivered')) {
        return {
          ok: false,
          message: 'Operator approval is required (Step 9) before dispatching a Pending plan.',
        };
      }
      if (plan.status === 'Delivered' || plan.status === 'Cancelled') {
        return { ok: false, message: `Cannot transition a ${plan.status} delivery.` };
      }

      const now = new Date().toISOString();
      setDeliveries((prev) =>
        prev.map((d) => (d.id === planId ? { ...d, status: nextStatus, updatedAt: now } : d))
      );

      if (nextStatus === 'In Transit') {
        setRequests((prev) =>
          prev.map((r) => (r.id === plan.requestId ? { ...r, status: 'Dispatched' } : r))
        );
      }

      if (nextStatus === 'Delivered') {
        setInventory((prev) =>
          prev.map((item) =>
            item.id === plan.inventoryItemId
              ? {
                  ...item,
                  quantityAvailable: Math.max(0, item.quantityAvailable - plan.quantityAllocated),
                  reservedQuantity: Math.max(0, item.reservedQuantity - plan.quantityAllocated),
                  updatedAt: now,
                }
              : item
          )
        );
        setVehicles((prev) =>
          prev.map((v) =>
            v.id === plan.vehicleId
              ? { ...v, availability: 'Available', assignedDeliveryId: null }
              : v
          )
        );
        setRequests((prev) =>
          prev.map((r) => (r.id === plan.requestId ? { ...r, status: 'Fulfilled' } : r))
        );
      }

      if (nextStatus === 'Cancelled') {
        setInventory((prev) =>
          prev.map((item) =>
            item.id === plan.inventoryItemId
              ? {
                  ...item,
                  reservedQuantity: Math.max(0, item.reservedQuantity - plan.quantityAllocated),
                  updatedAt: now,
                }
              : item
          )
        );
        setVehicles((prev) =>
          prev.map((v) =>
            v.id === plan.vehicleId
              ? { ...v, availability: 'Available', assignedDeliveryId: null }
              : v
          )
        );
        setRequests((prev) =>
          prev.map((r) => (r.id === plan.requestId ? { ...r, status: 'Open' } : r))
        );
      }

      appendLog({
        agentId: 'fleet-coordination',
        agentName: 'Fleet Coordination Agent',
        workflowStep: 10,
        action: `DELIVERY_${nextStatus.toUpperCase().replace(/\s+/g, '_')}`,
        summary: `Delivery ${planId} status changed from ${plan.status} to ${nextStatus}.`,
        severity: nextStatus === 'Delayed' ? 'warning' : 'info',
        relatedEntityId: planId,
        isSimulated: settings.demoMode,
      });

      return { ok: true, message: `Delivery ${planId} updated to ${nextStatus}.` };
    },
    [deliveries, appendLog, settings.demoMode]
  );

  const refreshWeather = useCallback(
    async (locationName?: string, lat?: number, lng?: number) => {
      setIsFetchingWeather(true);
      const targetEmergency = emergencies.find((e) => e.status !== 'Resolved') ?? emergencies[0];
      const name = locationName ?? targetEmergency?.locationName ?? 'Coastal Basin Sector';
      const coords =
        lat !== undefined && lng !== undefined
          ? { lat, lng }
          : targetEmergency?.coordinates ?? { lat: 13.0674, lng: 80.2376 };

      const obs = await fetchWeatherObservation(name, coords, settings);
      setWeather(obs);
      setIsFetchingWeather(false);

      if (obs.thresholdAlerts.length > 0) {
        appendLog({
          agentId: 'disaster-monitoring',
          agentName: 'Disaster Monitoring Agent',
          workflowStep: 2,
          action: 'WEATHER_FEED_UPDATED',
          summary: `Weather check (${obs.source}) for ${obs.locationName}: ${obs.condition}, ${obs.rainfallMm}mm rain, ${obs.windSpeedKmh}km/h wind. Alerts: ${obs.thresholdAlerts.join(' ')}`,
          severity: 'warning',
          isSimulated: obs.source === 'DEMO_FALLBACK',
        });
      }
    },
    [emergencies, settings, appendLog]
  );

  const updateSettings = useCallback((partial: Partial<SystemSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetDemoScenario = useCallback(() => {
    setEmergencies(INITIAL_EMERGENCIES);
    setSuppliers(INITIAL_SUPPLIERS);
    setInventory(INITIAL_INVENTORY);
    setVehicles(INITIAL_VEHICLES);
    setRequests(INITIAL_REQUESTS);
    setDeliveries(INITIAL_DELIVERY_PLANS);
    setAgentLogs(INITIAL_AGENT_LOGS);
    setWeather(INITIAL_WEATHER);
    setSettings(DEFAULT_SETTINGS);
    setLastActionNote('Demo flood scenario restored to baseline.');
  }, []);

  const value = useMemo<ReliefGridContextValue>(
    () => ({
      emergencies,
      reliefCenters,
      suppliers,
      inventory,
      vehicles,
      requests,
      deliveries,
      agentLogs,
      weather,
      settings,
      firebaseStatus,
      isOrchestrating,
      isFetchingWeather,
      lastActionNote,
      createEmergency,
      updateEmergencyStatus,
      createReliefRequest,
      registerSupplier,
      addInventoryItem,
      updateInventoryQuantity,
      registerVehicle,
      updateVehicleAvailability,
      enableLiveGpsForVehicle,
      triggerMultiAgentWorkflow,
      approveDeliveryPlan,
      updateDeliveryStatus,
      refreshWeather,
      updateSettings,
      resetDemoScenario,
    }),
    [
      emergencies,
      reliefCenters,
      suppliers,
      inventory,
      vehicles,
      requests,
      deliveries,
      agentLogs,
      weather,
      settings,
      firebaseStatus,
      isOrchestrating,
      isFetchingWeather,
      lastActionNote,
      createEmergency,
      updateEmergencyStatus,
      createReliefRequest,
      registerSupplier,
      addInventoryItem,
      updateInventoryQuantity,
      registerVehicle,
      updateVehicleAvailability,
      enableLiveGpsForVehicle,
      triggerMultiAgentWorkflow,
      approveDeliveryPlan,
      updateDeliveryStatus,
      refreshWeather,
      updateSettings,
      resetDemoScenario,
    ]
  );

  return <ReliefGridContext.Provider value={value}>{children}</ReliefGridContext.Provider>;
};

export function useReliefGrid(): ReliefGridContextValue {
  const ctx = useContext(ReliefGridContext);
  if (!ctx) {
    throw new Error('useReliefGrid must be used within a ReliefGridProvider');
  }
  return ctx;
}
