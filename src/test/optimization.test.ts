import { describe, expect, it } from 'vitest';
import {
  INITIAL_DELIVERY_PLANS,
  INITIAL_EMERGENCIES,
  INITIAL_INVENTORY,
  INITIAL_REQUESTS,
  INITIAL_SUPPLIERS,
  INITIAL_VEHICLES,
} from '../data/demoData';
import {
  buildCandidateRoutes,
  calculatePriorityScore,
  extractHazardZones,
  preventDuplicateDeliveryAssignment,
  selectOptimalSupplier,
  selectOptimalVehicle,
  validateInventoryAllocation,
  validateStockQuantityUpdate,
  validateVehicleAssignment,
} from '../engine/optimization';
import type { ReliefRequest } from '../types/domain';

describe('Resource Optimization & Safety Guards', () => {
  it('ranks critical drinking water for large affected population higher than low-urgency blankets', () => {
    const waterReq: ReliefRequest = {
      ...INITIAL_REQUESTS[0],
      category: 'Drinking Water',
      severity: 'Critical',
      affectedPeople: 6400,
      urgencyHours: 3,
    };
    const blanketReq: ReliefRequest = {
      ...INITIAL_REQUESTS[3],
      category: 'Blankets',
      severity: 'Low',
      affectedPeople: 400,
      urgencyHours: 24,
    };

    const waterScore = calculatePriorityScore(waterReq);
    const blanketScore = calculatePriorityScore(blanketReq);

    expect(waterScore.totalScore).toBeGreaterThan(blanketScore.totalScore);
    expect(waterScore.totalScore).toBeGreaterThanOrEqual(85);
    expect(waterScore.explanation).toContain('Drinking Water');
  });

  it('prevents assigning unavailable or over-allocated inventory', () => {
    const item = { ...INITIAL_INVENTORY[0], quantityAvailable: 200, reservedQuantity: 150 };
    const supplier = INITIAL_SUPPLIERS[0];

    // 50 unreserved left, requesting 80 should fail
    const overAlloc = validateInventoryAllocation(item, supplier, 80);
    expect(overAlloc.valid).toBe(false);
    expect(overAlloc.reason).toContain('Insufficient unreserved stock');

    // Closed supplier should fail
    const closedCheck = validateInventoryAllocation(item, { ...supplier, operationalStatus: 'Closed' }, 20);
    expect(closedCheck.valid).toBe(false);

    // Valid quantity within unreserved stock should pass
    const okCheck = validateInventoryAllocation(item, supplier, 40);
    expect(okCheck.valid).toBe(true);
  });

  it('prevents dropping stock below reserved quantity or negative values', () => {
    expect(validateStockQuantityUpdate(-5, 0).valid).toBe(false);
    expect(validateStockQuantityUpdate(100, 150).valid).toBe(false);
    expect(validateStockQuantityUpdate(200, 150).valid).toBe(true);
  });

  it('prevents assigning unavailable, already-assigned, or undersized vehicles', () => {
    const assignedVeh = INITIAL_VEHICLES.find((v) => v.availability === 'Assigned');
    expect(validateVehicleAssignment(assignedVeh, 50).valid).toBe(false);

    const smallVeh = INITIAL_VEHICLES.find((v) => v.capacityUnits === 250);
    expect(validateVehicleAssignment(smallVeh, 400).valid).toBe(false);

    const readyTanker = INITIAL_VEHICLES.find((v) => v.id === 'veh-3');
    expect(validateVehicleAssignment(readyTanker, 450).valid).toBe(true);
  });

  it('prevents duplicate delivery assignments for the same active request', () => {
    const dup = preventDuplicateDeliveryAssignment('req-103', INITIAL_DELIVERY_PLANS);
    expect(dup.valid).toBe(false);
    expect(dup.reason).toContain('Duplicate assignment prevented');

    const fresh = preventDuplicateDeliveryAssignment('req-101', INITIAL_DELIVERY_PLANS);
    expect(fresh.valid).toBe(true);
  });

  it('selects optimal operational supplier and vehicle with rationale', () => {
    const req = INITIAL_REQUESTS[0]; // 450 cases Drinking Water
    const supplierPick = selectOptimalSupplier(req, INITIAL_SUPPLIERS, INITIAL_INVENTORY);
    expect(supplierPick).not.toBeNull();
    expect(supplierPick?.supplier.operationalStatus).toBe('Operational');

    const vehiclePick = selectOptimalVehicle(req, supplierPick!.supplier, INITIAL_VEHICLES);
    expect(vehiclePick).not.toBeNull();
    expect(vehiclePick!.vehicle.capacityUnits).toBeGreaterThanOrEqual(req.quantityRequested);
  });

  it('evaluates candidate routes around hazard zones and never claims guaranteed safety', () => {
    const zones = extractHazardZones(INITIAL_EMERGENCIES);
    const routes = buildCandidateRoutes(
      INITIAL_SUPPLIERS[2].coordinates,
      INITIAL_REQUESTS[0].targetCoordinates,
      zones,
      'test-rt'
    );

    expect(routes.length).toBe(3);
    for (const rt of routes) {
      expect(rt.uncertaintyNote.toLowerCase()).toMatch(/not guaranteed|cannot guarantee/);
    }
  });
});
