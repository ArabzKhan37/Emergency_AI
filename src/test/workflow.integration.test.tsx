import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { runMultiAgentWorkflow } from '../agents/orchestrator';
import App from '../App';
import {
  DEFAULT_SETTINGS,
  INITIAL_DELIVERY_PLANS,
  INITIAL_EMERGENCIES,
  INITIAL_INVENTORY,
  INITIAL_REQUESTS,
  INITIAL_SUPPLIERS,
  INITIAL_VEHICLES,
  INITIAL_WEATHER,
} from '../data/demoData';

describe('Multi-Agent Collaboration & Operational Workflows', () => {
  it('coordinates all 5 agents to create prioritized Pending plans requiring operator approval', async () => {
    const result = await runMultiAgentWorkflow({
      emergencies: INITIAL_EMERGENCIES,
      requests: INITIAL_REQUESTS,
      suppliers: INITIAL_SUPPLIERS,
      inventory: INITIAL_INVENTORY,
      vehicles: INITIAL_VEHICLES,
      existingPlans: INITIAL_DELIVERY_PLANS,
      weather: INITIAL_WEATHER,
      settings: DEFAULT_SETTINGS,
    });

    expect(result.newPlans.length).toBeGreaterThanOrEqual(2);
    for (const plan of result.newPlans) {
      expect(plan.status).toBe('Pending');
      expect(plan.approvalRequired).toBe(true);
      expect(plan.selectionRationale.supplierReason).toBeTruthy();
      expect(plan.selectionRationale.vehicleReason).toBeTruthy();
      expect(plan.selectionRationale.routeReason).toBeTruthy();
    }

    const agentIds = new Set(result.logs.map((l) => l.agentId));
    expect(agentIds.has('disaster-monitoring')).toBe(true);
    expect(agentIds.has('supply-discovery')).toBe(true);
    expect(agentIds.has('route-optimization')).toBe(true);
    expect(agentIds.has('fleet-coordination')).toBe(true);
    expect(agentIds.has('command-coordination')).toBe(true);
  });

  it('supports emergency creation and emergency status updates', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Command Operations Dashboard/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Emergency Management/i }));
    expect(screen.getByText(/Report New Emergency/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Emergency Title/i), {
      target: { value: 'Harbor Dyke Breach' },
    });
    fireEvent.change(screen.getByLabelText(/Affected Location/i), {
      target: { value: 'Harbor West Basin' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Emergency/i }));

    expect(screen.getByText('Harbor Dyke Breach')).toBeInTheDocument();

    // Close resolved emergency
    const closeButtons = screen.getAllByRole('button', { name: /Close Resolved/i });
    fireEvent.click(closeButtons[0]);
    expect(screen.getByLabelText('Emergency status: Resolved')).toBeInTheDocument();
  });

  it('runs the 5-agent workflow in UI, enforces operator approval, and advances delivery workflow', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Command Operations Dashboard/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Run 5-Agent Coordination Workflow/i }));

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Approve Plan/i }).length).toBeGreaterThan(0);
    });

    // Approve first generated plan
    fireEvent.click(screen.getAllByRole('button', { name: /Approve Plan/i })[0]);

    // Navigate to Delivery Coordination and advance Approved -> In Transit -> Delivered
    fireEvent.click(screen.getByRole('button', { name: /Delivery Coordination/i }));

    const dispatchButtons = await screen.findAllByRole('button', { name: /Dispatch \(In Transit\)/i });
    expect(dispatchButtons.length).toBeGreaterThan(0);
    fireEvent.click(dispatchButtons[0]);

    const markDeliveredButtons = await screen.findAllByRole('button', { name: /Mark Delivered/i });
    expect(markDeliveredButtons.length).toBeGreaterThan(0);
    fireEvent.click(markDeliveredButtons[0]);

    await waitFor(() => {
      expect(screen.getAllByText('Delivered').length).toBeGreaterThanOrEqual(2);
    });
  });
});
