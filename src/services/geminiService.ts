import { calculatePriorityScore, getEffectiveAvailableStock } from '../engine/optimization';
import type {
  DeliveryPlan,
  Emergency,
  InventoryItem,
  ReliefRequest,
  Supplier,
  Vehicle,
  WeatherObservation,
} from '../types/domain';

export interface OperationalSnapshot {
  emergencies: Emergency[];
  requests: ReliefRequest[];
  suppliers: Supplier[];
  inventory: InventoryItem[];
  vehicles: Vehicle[];
  deliveries: DeliveryPlan[];
  weather: WeatherObservation;
}

export interface AssistantReply {
  answer: string;
  source: 'GEMINI_API' | 'LOCAL_GROUNDED_ENGINE';
  groundedFacts: string[];
}

function getFunctionsBaseUrl(): string {
  return import.meta.env.VITE_FUNCTIONS_BASE_URL?.trim() || '/api';
}

/**
 * Deterministic, strictly grounded local response when Gemini backend is unavailable.
 * Never fabricates inventory, vehicle locations, weather, or completed deliveries.
 */
export function answerOperationalQuestionLocally(
  question: string,
  snapshot: OperationalSnapshot
): AssistantReply {
  const q = question.toLowerCase();
  const facts: string[] = [];

  if (q.includes('immediate') || q.includes('attention') || q.includes('urgent') || q.includes('priority')) {
    const active = snapshot.emergencies.filter((e) => e.status !== 'Resolved');
    const openReqs = snapshot.requests
      .filter((r) => r.status === 'Open')
      .map((r) => ({ req: r, priority: calculatePriorityScore(r) }))
      .sort((a, b) => b.priority.totalScore - a.priority.totalScore);

    if (active.length === 0 && openReqs.length === 0) {
      return {
        answer: 'There are currently no active emergencies or open relief requests recorded in the system.',
        source: 'LOCAL_GROUNDED_ENGINE',
        groundedFacts: ['0 active emergencies', '0 open requests'],
      };
    }

    const topEmg = active[0];
    const topReq = openReqs[0];
    if (topEmg) facts.push(`Emergency: ${topEmg.title} (${topEmg.severity}, ${topEmg.affectedPopulation.toLocaleString()} affected)`);
    if (topReq) facts.push(`Top open request: ${topReq.req.category} at ${topReq.req.targetLocationName} (Priority ${topReq.priority.totalScore}/100)`);

    const lines = [
      topEmg
        ? `Primary Emergency: "${topEmg.title}" (${topEmg.severity} severity, ${topEmg.status}, ~${topEmg.affectedPopulation.toLocaleString()} affected across ${topEmg.affectedLocations.length} zone(s)).`
        : 'No active emergencies listed.',
      topReq
        ? `Highest-priority Open Request: ${topReq.req.quantityRequested} ${topReq.req.unit} of ${topReq.req.category} for ${topReq.req.targetLocationName} (Priority Score: ${topReq.priority.totalScore}/100 — ${topReq.priority.explanation}).`
        : 'No open relief requests awaiting planning.',
    ];

    return {
      answer: lines.join('\n\n'),
      source: 'LOCAL_GROUNDED_ENGINE',
      groundedFacts: facts,
    };
  }

  if (q.includes('water') || q.includes('supplier') || q.includes('stock') || q.includes('inventory')) {
    const categoryFilter = q.includes('water')
      ? 'Drinking Water'
      : q.includes('food')
        ? 'Food Packets'
        : q.includes('medicine')
          ? 'Medicines'
          : null;

    const matchingItems = snapshot.inventory.filter((item) => {
      if (categoryFilter && item.category !== categoryFilter) return false;
      return getEffectiveAvailableStock(item) > 0;
    });

    if (matchingItems.length === 0) {
      return {
        answer: `No unreserved stock found${categoryFilter ? ` for ${categoryFilter}` : ''} in current supplier records.`,
        source: 'LOCAL_GROUNDED_ENGINE',
        groundedFacts: ['0 matching unreserved inventory lines'],
      };
    }

    const lines = matchingItems.map((item) => {
      const sup = snapshot.suppliers.find((s) => s.id === item.supplierId);
      const avail = getEffectiveAvailableStock(item);
      facts.push(`${sup?.name ?? item.supplierId}: ${avail} ${item.unit} ${item.category}`);
      return `- ${sup?.name ?? 'Unknown Supplier'} (${sup?.operationalStatus ?? 'Unknown'}): ${avail} unreserved ${item.unit} of ${item.itemName} (${item.quantityAvailable} total, ${item.reservedQuantity} reserved).`;
    });

    return {
      answer: `Available ${categoryFilter ?? 'essential'} inventory from registered suppliers:\n${lines.join('\n')}`,
      source: 'LOCAL_GROUNDED_ENGINE',
      groundedFacts: facts,
    };
  }

  if (q.includes('vehicle') || q.includes('fleet') || q.includes('truck')) {
    const available = snapshot.vehicles.filter((v) => v.availability === 'Available');
    const assigned = snapshot.vehicles.filter((v) => v.availability === 'Assigned');
    facts.push(`${available.length} available vehicles`, `${assigned.length} assigned vehicles`);

    const availList =
      available.length > 0
        ? available
            .map(
              (v) =>
                `- ${v.vehicleCode} (${v.vehicleType}, cap ${v.capacityUnits}, driver ${v.driverName}) near ${v.currentLocationName}`
            )
            .join('\n')
        : 'None currently Available.';

    return {
      answer: `Fleet Status: ${available.length} Available, ${assigned.length} Assigned (${snapshot.vehicles.length} total).\n\nAvailable Vehicles:\n${availList}`,
      source: 'LOCAL_GROUNDED_ENGINE',
      groundedFacts: facts,
    };
  }

  if (q.includes('delay')) {
    const delayed = snapshot.deliveries.filter((d) => d.status === 'Delayed');
    if (delayed.length === 0) {
      return {
        answer: 'No deliveries are currently marked as Delayed in the system.',
        source: 'LOCAL_GROUNDED_ENGINE',
        groundedFacts: ['0 delayed deliveries'],
      };
    }
    const list = delayed.map((d) => `- Plan ${d.id}: ${d.quantityAllocated} units via ${d.selectedRoute.label} (ETA ${d.estimatedArrival})`).join('\n');
    return {
      answer: `Delayed deliveries (${delayed.length}):\n${list}`,
      source: 'LOCAL_GROUNDED_ENGINE',
      groundedFacts: delayed.map((d) => `Delayed: ${d.id}`),
    };
  }

  if (q.includes('allocat') || q.includes('action') || q.includes('command')) {
    const pendingApproval = snapshot.deliveries.filter((d) => d.status === 'Pending');
    const openReqs = snapshot.requests.filter((r) => r.status === 'Open');
    const lowStock = snapshot.inventory.filter((i) => getEffectiveAvailableStock(i) <= i.reorderThreshold);

    const actions: string[] = [];
    if (openReqs.length > 0) {
      actions.push(`1. Run the 5-Agent Collaboration Workflow to generate plans for ${openReqs.length} open request(s).`);
    }
    if (pendingApproval.length > 0) {
      actions.push(`2. Review and approve ${pendingApproval.length} pending delivery plan(s) in Delivery Coordination.`);
    }
    if (lowStock.length > 0) {
      actions.push(`3. Replenish ${lowStock.length} low-stock item(s): ${lowStock.map((i) => i.itemName).join(', ')}.`);
    }
    if (actions.length === 0) {
      actions.push('All open requests are currently planned/dispatched and no pending approvals remain.');
    }

    return {
      answer: `Recommended Command Center Actions:\n${actions.join('\n')}`,
      source: 'LOCAL_GROUNDED_ENGINE',
      groundedFacts: [
        `${openReqs.length} open requests`,
        `${pendingApproval.length} pending approvals`,
        `${lowStock.length} low-stock alerts`,
      ],
    };
  }

  // General operational situation summary
  const activeEmgCount = snapshot.emergencies.filter((e) => e.status !== 'Resolved').length;
  const openCount = snapshot.requests.filter((r) => r.status === 'Open').length;
  const inTransitCount = snapshot.deliveries.filter((d) => d.status === 'In Transit').length;
  const completedCount = snapshot.deliveries.filter((d) => d.status === 'Delivered').length;
  const availVehicles = snapshot.vehicles.filter((v) => v.availability === 'Available').length;

  return {
    answer: [
      `Operational Situation (${snapshot.weather.source === 'OPEN_METEO_LIVE' ? 'Live Weather + App State' : 'Demo / Local App State'}):`,
      `- Active Emergencies: ${activeEmgCount}`,
      `- Open Relief Requests: ${openCount}`,
      `- Deliveries: ${inTransitCount} In Transit, ${completedCount} Delivered, ${snapshot.deliveries.filter((d) => d.status === 'Pending').length} Pending Approval`,
      `- Available Fleet: ${availVehicles}/${snapshot.vehicles.length} vehicles`,
      `- Weather (${snapshot.weather.locationName}): ${snapshot.weather.condition}, ${snapshot.weather.temperatureC}°C, Rainfall ${snapshot.weather.rainfallMm} mm, Wind ${snapshot.weather.windSpeedKmh} km/h`,
    ].join('\n'),
    source: 'LOCAL_GROUNDED_ENGINE',
    groundedFacts: [
      `${activeEmgCount} active emergencies`,
      `${openCount} open requests`,
      `${availVehicles} available vehicles`,
    ],
  };
}

export async function askAiOperationsAssistant(
  question: string,
  snapshot: OperationalSnapshot
): Promise<AssistantReply> {
  const trimmed = question.trim();
  if (!trimmed) {
    return {
      answer: 'Please enter an operational question.',
      source: 'LOCAL_GROUNDED_ENGINE',
      groundedFacts: [],
    };
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);

    const res = await fetch(`${getFunctionsBaseUrl()}/ai-assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: trimmed, snapshot }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`AI backend HTTP ${res.status}`);
    }

    const data = await res.json();
    if (!data?.answer) {
      throw new Error('Empty answer from Gemini backend');
    }

    return {
      answer: String(data.answer),
      source: 'GEMINI_API',
      groundedFacts: Array.isArray(data.groundedFacts) ? data.groundedFacts : [],
    };
  } catch {
    return answerOperationalQuestionLocally(trimmed, snapshot);
  }
}
