import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  PauseCircle,
  ShieldAlert,
  Truck,
  XCircle,
} from 'lucide-react';
import type { DeliveryStatus, EmergencyStatus, SeverityLevel } from '../types/domain';

export const SeverityBadge: React.FC<{ severity: SeverityLevel }> = ({ severity }) => {
  const config: Record<SeverityLevel, { classes: string; icon: React.ReactNode }> = {
    Critical: {
      classes: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
      icon: <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    High: {
      classes: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Medium: {
      classes: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
      icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Low: {
      classes: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
      icon: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
  };

  const { classes, icon } = config[severity];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
      aria-label={`Severity: ${severity}`}
    >
      {icon}
      <span>{severity}</span>
    </span>
  );
};

export const DeliveryStatusBadge: React.FC<{ status: DeliveryStatus }> = ({ status }) => {
  const config: Record<DeliveryStatus, { classes: string; icon: React.ReactNode }> = {
    Pending: {
      classes: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Approved: {
      classes: 'bg-blue-500/20 text-blue-200 border-blue-400/50',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Assigned: {
      classes: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50',
      icon: <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    'In Transit': {
      classes: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
      icon: <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Delivered: {
      classes: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Delayed: {
      classes: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
      icon: <PauseCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Cancelled: {
      classes: 'bg-slate-600/30 text-slate-300 border-slate-500/50',
      icon: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
  };

  const { classes, icon } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
      aria-label={`Delivery status: ${status}`}
    >
      {icon}
      <span>{status}</span>
    </span>
  );
};

export const EmergencyStatusBadge: React.FC<{ status: EmergencyStatus }> = ({ status }) => {
  const config: Record<EmergencyStatus, { classes: string; icon: React.ReactNode }> = {
    Active: {
      classes: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
      icon: <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Monitoring: {
      classes: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
      icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Contained: {
      classes: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
      icon: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Resolved: {
      classes: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
  };

  const { classes, icon } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
      aria-label={`Emergency status: ${status}`}
    >
      {icon}
      <span>{status}</span>
    </span>
  );
};
