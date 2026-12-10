import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import App from '../App';

// Recharts ResponsiveContainer relies on ResizeObserver in browser environments
beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe('Full 10-Page Navigation & Feature Integration', () => {
  it('exercises Dashboard map layers, AI Assistant, Live Map, Agents, Suppliers, Inventory, Vehicles, Deliveries, Analytics, and Settings', async () => {
    render(<App />);

    // 1. Command Dashboard + Map Layer Toggles + Gemini Assistant
    await waitFor(() => {
      expect(screen.getByText(/Command Operations Dashboard/i)).toBeInTheDocument();
    });

    const hazardToggle = screen.getByRole('button', { name: 'Hazard Zones' });
    expect(hazardToggle).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(hazardToggle);
    expect(hazardToggle).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(hazardToggle);

    // Ask Gemini Operations Assistant grounded question
    fireEvent.click(screen.getByRole('button', { name: /Which suppliers have available drinking water\?/i }));
    await waitFor(() => {
      expect(screen.getByText(/AquaPure Regional Depot/i)).toBeInTheDocument();
    });

    // 2. Live Monitoring Map
    fireEvent.click(screen.getByRole('button', { name: /Live Monitoring Map/i }));
    expect(screen.getByText(/Affected Zones & Access Advisories/i)).toBeInTheDocument();

    // 3. AI Agent Control Center
    fireEvent.click(screen.getByRole('button', { name: /AI Agent Control Center/i }));
    expect(screen.getByText(/Shared Multi-Agent Collaboration Pipeline/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Filter logs by agent/i), {
      target: { value: 'route-optimization' },
    });
    fireEvent.change(screen.getByLabelText(/Filter logs by agent/i), {
      target: { value: 'all' },
    });

    // 4. Supplier Management
    fireEvent.click(screen.getByRole('button', { name: /Supplier Management/i }));
    fireEvent.change(screen.getByLabelText(/Supplier Name/i), {
      target: { value: 'Metro Relief Warehouse' },
    });
    fireEvent.change(screen.getByLabelText(/Region \/ Hub/i), {
      target: { value: 'Central West' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Register Supplier' }));
    expect(screen.getByText('Metro Relief Warehouse')).toBeInTheDocument();

    // 5. Inventory Management (Add item + Stock Adjustment + Validation)
    fireEvent.click(screen.getByRole('button', { name: /Inventory Management/i }));
    expect(screen.getByText(/Shortage Alerts/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Supply Item Name/i), {
      target: { value: 'Emergency Water Pouches' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Supply Stock/i }));
    expect(screen.getByText('Emergency Water Pouches')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Increase stock of Emergency Water Pouches by 50/i }));
    expect(screen.getAllByText('300 cases').length).toBeGreaterThanOrEqual(1);

    // 6. Vehicle Management (Register vehicle)
    fireEvent.click(screen.getByRole('button', { name: /Vehicle Management/i }));
    fireEvent.change(screen.getByLabelText(/Vehicle ID/i), {
      target: { value: 'RG-TRK-09' },
    });
    fireEvent.change(screen.getByLabelText(/Driver Name/i), {
      target: { value: 'K. Arjun' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Vehicle to Fleet/i }));
    expect(screen.getByText('RG-TRK-09')).toBeInTheDocument();

    // 7. Delivery Coordination (Create Request)
    fireEvent.click(screen.getByRole('button', { name: /Delivery Coordination/i }));
    fireEvent.change(screen.getByLabelText(/Destination Location/i), {
      target: { value: 'West Basin Sector 9' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Relief Request/i }));
    expect(screen.getByText(/West Basin Sector 9/i)).toBeInTheDocument();

    // 8. Analytics & Reports
    fireEvent.click(screen.getByRole('button', { name: /Analytics & Reports/i }));
    expect(screen.getByText(/Analytics & Operational Reports/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Window:/i), { target: { value: '3' } });

    // 9. Settings + Demo Reset
    fireEvent.click(screen.getByRole('button', { name: /^Settings$/i }));
    expect(screen.getByText(/Cloud & API Integration Status/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset Flood Relief Demo Scenario/i }));
    expect(screen.getByText(/Demo flood scenario restored to baseline\./i)).toBeInTheDocument();
  });
});
