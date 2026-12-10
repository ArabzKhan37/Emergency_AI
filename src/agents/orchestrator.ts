import {
  buildCandidateRoutes,
  calculatePriorityScore,
  extractHazardZones,
  getEffectiveAvailableStock,
  preventDuplicateDeliveryAssignment,
  selectOptimalSupplier,
  selectOptimalVehicle,
} from '../engine/optimization';
import type {
  AgentLog,
  DeliveryPlan,
  Emergency,
  InventoryItem,
  ReliefRequest,
  RouteCandidate,
  Supplier,
  SystemSettings,
  Vehicle,
  WeatherObservation,
} from '../types/domain';
import { computeRoutesWithFallback } from '../services/mapsService';

export interface OrchestrationInput {
  emergencies: Emergency[];
  requests: ReliefRequest[];
  suppliers: Supplier[];
  inventory: InventoryItem[];
  vehicles: Vehicle[];
  existingPlans: DeliveryPlan[];
  weather: WeatherObservation;
  settings: SystemSettings;
}

export interface OrchestrationResult {
  newPlans: DeliveryPlan[];
  updatedInventory: InventoryItem[];
  updatedVehicles: Vehicle[];
  updatedRequests: ReliefRequest[];
  logs: AgentLog[];
  summary: string;
}

function createLog(
  agentId: AgentLog['agentId'],
  agentName: string,
  workflowStep: number,
  action: string,
  summary: string,
  severity: AgentLog['severity'],
  relatedEntityId?: string
): AgentLog {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    agentId,
    agentName,
    workflowStep,
    action,
    summary,
    severity,
    relatedEntityId,
    isSimulated: true,
  };
}

/**
 * Executes the shared 10-step collaborative multi-agent workflow across all 5 specialized agents.
 * Produces transparent AgentLogs and operator-pending DeliveryPlans without bypassing human approval.
 */
export async function runMultiAgentWorkflow(input: OrchestrationInput): Promise<OrchestrationResult> {
  const logs: AgentLog[] = [];
  const workingInventory = input.inventory.map((i) => ({ ...i }));
  const workingVehicles = input.vehicles.map((v) => ({ ...v }));
  const workingRequests = input.requests.map((r) => ({ ...r }));
  const allPlans = [...input.existingPlans];
  const newPlans: DeliveryPlan[] = [];

  // Mark workflow outputs as simulated whenever any operational input is demo data.
  // This prevents live weather from making seeded suppliers, stock, or vehicles look real.
  const workflowIsSimulated =
    input.weather.source === 'DEMO_FALLBACK' ||
    input.emergencies.some((item) => item.isSimulated) ||
    input.requests.some((item) => item.isSimulated) ||
    input.suppliers.some((item) => item.isSimulated) ||
    input.inventory.some((item) => item.isSimulated) ||
    input.vehicles.some((item) => item.isSimulated);

  const finalize = (result: OrchestrationResult): OrchestrationResult => {
    const usesFallbackRoute = result.newPlans.some(
      (plan) => plan.selectedRoute.source === 'SIMULATED_FALLBACK'
    );
    result.logs.forEach((entry) => {
      entry.isSimulated = workflowIsSimulated || usesFallbackRoute;
    });
    result.newPlans.forEach((plan) => {
      plan.isSimulated = workflowIsSimulated || plan.selectedRoute.source === 'SIMULATED_FALLBACK';
    });
    return result;
  };

  const activeEmergencies = input.emergencies.filter((e) => e.status !== 'Resolved');

  // STEP 1 & 2: Disaster Monitoring Agent analyzes emergencies & weather
  if (activeEmergencies.length === 0) {
    logs.push(
      createLog(
        'disaster-monitoring',
        'Disaster Monitoring Agent',
        2,
        'NO_ACTIVE_EMERGENCIES',
        'No active or monitoring emergencies detected. Standing by on weather and hazard feeds.',
        'info'
      )
    );
    return finalize({
      newPlans,
      updatedInventory: workingInventory,
      updatedVehicles: workingVehicles,
      updatedRequests: workingRequests,
      logs,
      summary: 'No active emergencies require coordination.',
    });
  }

  const hazardZones = extractHazardZones(activeEmergencies);
  const weatherAlerts: string[] = [];
  if (input.weather.rainfallMm >= input.settings.rainfallAlertThresholdMm) {
    weatherAlerts.push(`Rainfall ${input.weather.rainfallMm}mm >= ${input.settings.rainfallAlertThresholdMm}mm`);
  }
  if (input.weather.windSpeedKmh >= input.settings.windAlertThresholdKmh) {
    weatherAlerts.push(`Wind ${input.weather.windSpeedKmh}km/h >= ${input.settings.windAlertThresholdKmh}km/h`);
  }

  logs.push(
    createLog(
      'disaster-monitoring',
      'Disaster Monitoring Agent',
      2,
      'SITUATION_ASSESSMENT',
      `Assessed ${activeEmergencies.length} active emergency event(s) covering ${hazardZones.length} hazard zone(s). Weather status (${input.weather.source}): ${input.weather.condition}${weatherAlerts.length > 0 ? ` [ALERTS: ${weatherAlerts.join('; ')}]` : ''}.`,
      weatherAlerts.length > 0 ? 'critical' : 'warning',
      activeEmergencies[0]?.id
    )
  );

  // STEP 3: Identify & sort Open relief requests by transparent priority score
  const openRequests = workingRequests
    .filter((r) => r.status === 'Open')
    .map((req) => ({
      request: req,
      priority: calculatePriorityScore(req),
    }))
    .sort((a, b) => b.priority.totalScore - a.priority.totalScore);

  if (openRequests.length === 0) {
    logs.push(
      createLog(
        'command-coordination',
        'Command & Coordination Agent',
        3,
        'NO_OPEN_REQUESTS',
        'All existing relief requests already have planned or dispatched deliveries.',
        'info'
      )
    );
    return finalize({
      newPlans,
      updatedInventory: workingInventory,
      updatedVehicles: workingVehicles,
      updatedRequests: workingRequests,
      logs,
      summary: 'No open relief requests pending planning.',
    });
  }

  logs.push(
    createLog(
      'command-coordination',
      'Command & Coordination Agent',
      3,
      'PRIORITIZED_QUEUE',
      `Ranked ${openRequests.length} open relief request(s). Top priority: ${openRequests[0].request.category} for ${openRequests[0].request.targetLocationName} (Score ${openRequests[0].priority.totalScore}/100).`,
      'decision',
      openRequests[0].request.id
    )
  );

  // Check low stock across inventory for Supply Discovery visibility
  const lowStockItems = workingInventory.filter(
    (item) => getEffectiveAvailableStock(item) <= item.reorderThreshold
  );
  if (lowStockItems.length > 0) {
    logs.push(
      createLog(
        'supply-discovery',
        'Supply Discovery Agent',
        4,
        'INVENTORY_SHORTAGE_SCAN',
        `Flagged ${lowStockItems.length} low-stock item(s): ${lowStockItems.map((i) => `${i.itemName} (${getEffectiveAvailableStock(i)} left)`).join(', ')}.`,
        'warning'
      )
    );
  }

  // STEPS 4 - 8: For each prioritized open request, collaborate across Supply, Route, Fleet, and Command agents
  for (const { request, priority } of openRequests) {
    const dupCheck = preventDuplicateDeliveryAssignment(request.id, allPlans);
    if (!dupCheck.valid) {
      logs.push(
        createLog(
          'command-coordination',
          'Command & Coordination Agent',
          7,
          'DUPLICATE_PREVENTED',
          dupCheck.reason ?? 'Duplicate delivery assignment prevented.',
          'warning',
          request.id
        )
      );
      continue;
    }

    // STEP 4: Supply Discovery Agent
    const supplierMatch = selectOptimalSupplier(request, input.suppliers, workingInventory);
    if (!supplierMatch) {
      logs.push(
        createLog(
          'supply-discovery',
          'Supply Discovery Agent',
          4,
          'SUPPLY_SHORTAGE_BLOCKER',
          `No operational supplier has sufficient unreserved stock for ${request.quantityRequested} ${request.unit} of ${request.category} (${request.targetLocationName}).`,
          'critical',
          request.id
        )
      );
      continue;
    }

    logs.push(
      createLog(
        'supply-discovery',
        'Supply Discovery Agent',
        4,
        'SUPPLIER_MATCHED',
        supplierMatch.reason,
        'info',
        supplierMatch.supplier.id
      )
    );

    // STEP 5: Route Optimization Agent
    let candidates: RouteCandidate[] = [];
    try {
      candidates = await computeRoutesWithFallback(
        supplierMatch.supplier.coordinates,
        request.targetCoordinates,
        hazardZones,
        `rt-${request.id}`
      );
    } catch {
      candidates = buildCandidateRoutes(
        supplierMatch.supplier.coordinates,
        request.targetCoordinates,
        hazardZones,
        `rt-${request.id}`
      );
    }

    const bestRoute = candidates.find((route) => route.hazardsIntersected.length === 0);

    if (!bestRoute) {
      const blockedCount = candidates.length;
      logs.push(
        createLog(
          'route-optimization',
          'Route Optimization Agent',
          5,
          'NO_VERIFIED_CLEAR_ROUTE',
          blockedCount === 0
            ? `No route candidates were returned for ${request.targetLocationName}. Planning stopped; operator review is required.`
            : `All ${blockedCount} candidate route(s) intersect modeled hazard zones for ${request.targetLocationName}. No delivery plan was generated; operator review and field verification are required.`,
          'critical',
          request.id
        )
      );
      continue;
    }

    const alternatives = candidates.filter((route) => route.id !== bestRoute.id);

    logs.push(
      createLog(
        'route-optimization',
        'Route Optimization Agent',
        5,
        'ROUTE_EVALUATED',
        `Selected "${bestRoute.label}" (${bestRoute.distanceKm} km, ~${bestRoute.estimatedMinutes} min, risk ${bestRoute.riskScore}/100). It avoids all currently modeled hazard zones, but field safety is not guaranteed. ${bestRoute.uncertaintyNote}`,
        'warning',
        request.id
      )
    );

    // STEP 6: Fleet Coordination Agent
    const vehicleMatch = selectOptimalVehicle(request, supplierMatch.supplier, workingVehicles);
    if (!vehicleMatch) {
      logs.push(
        createLog(
          'fleet-coordination',
          'Fleet Coordination Agent',
          6,
          'NO_ELIGIBLE_VEHICLE',
          `No Available vehicle with capacity >= ${request.quantityRequested} units for ${request.targetLocationName}.`,
          'critical',
          request.id
        )
      );
      continue;
    }

    logs.push(
      createLog(
        'fleet-coordination',
        'Fleet Coordination Agent',
        6,
        'VEHICLE_RESERVED',
        vehicleMatch.reason,
        'info',
        vehicleMatch.vehicle.id
      )
    );

    // STEP 7 & 8: Command & Coordination Agent creates Pending plan requiring operator approval (Step 9)
    const planId = `del-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const eta = new Date(Date.now() + bestRoute.estimatedMinutes * 60_000).toISOString();

    const plan: DeliveryPlan = {
      id: planId,
      requestId: request.id,
      emergencyId: request.emergencyId,
      supplierId: supplierMatch.supplier.id,
      inventoryItemId: supplierMatch.inventoryItem.id,
      vehicleId: vehicleMatch.vehicle.id,
      quantityAllocated: request.quantityRequested,
      priority,
      selectedRoute: bestRoute,
      alternativeRoutes: alternatives,
      status: 'Pending',
      approvalRequired: true,
      approvedBy: null,
      approvedAt: null,
      estimatedArrival: eta,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      selectionRationale: {
        supplierReason: supplierMatch.reason,
        vehicleReason: vehicleMatch.reason,
        routeReason: `Selected ${bestRoute.label} (${bestRoute.distanceKm} km, ~${bestRoute.estimatedMinutes} min) avoiding ${bestRoute.hazardsIntersected.length === 0 ? 'all modeled hazard zones' : `${bestRoute.hazardsIntersected.length} hazard zone(s)`}. Route safety is advisory only.`,
      },
      isSimulated: true,
    };

    // Reserve stock and mark vehicle Assigned to prevent over-allocation in subsequent loop iterations
    const invTarget = workingInventory.find((i) => i.id === supplierMatch.inventoryItem.id);
    if (invTarget) {
      invTarget.reservedQuantity += request.quantityRequested;
      invTarget.updatedAt = new Date().toISOString();
    }

    const vehTarget = workingVehicles.find((v) => v.id === vehicleMatch.vehicle.id);
    if (vehTarget) {
      vehTarget.availability = 'Assigned';
      vehTarget.assignedDeliveryId = planId;
    }

    const reqTarget = workingRequests.find((r) => r.id === request.id);
    if (reqTarget) {
      reqTarget.status = 'Planned';
    }

    allPlans.push(plan);
    newPlans.push(plan);

    logs.push(
      createLog(
        'command-coordination',
        'Command & Coordination Agent',
        8,
        'PLAN_GENERATED_FOR_APPROVAL',
        `Created prioritized relief plan ${planId} (Priority ${priority.totalScore}/100) for ${request.quantityRequested} ${request.unit} ${request.category} -> ${request.targetLocationName}. Pending human operator approval before dispatch.`,
        'decision',
        planId
      )
    );
  }

  return finalize({
    newPlans,
    updatedInventory: workingInventory,
    updatedVehicles: workingVehicles,
    updatedRequests: workingRequests,
    logs,
    summary:
      newPlans.length > 0
        ? `Generated ${newPlans.length} prioritized relief delivery plan(s) awaiting operator approval.`
        : 'Workflow completed with warnings; no new delivery plans could be scheduled.',
  });
}
