import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import type { DecisionType, ResourceLevel } from '../types/broker';

const DECISION_META: Record<
  DecisionType,
  {
    label: string;
    shortLabel: string;
    darkClass: string;
    lightClass: string;
    dotColor: string;
  }
> = {
  ALLOW: {
    label: 'ALLOW',
    shortLabel: 'ALLOW',
    darkClass:
      'bg-emerald-500/12 text-emerald-400 border border-emerald-500/25',
    lightClass:
      'bg-emerald-50 text-emerald-700 border border-emerald-200',
    dotColor: '#10B981',
  },
  ALLOW_WITH_MONITORING: {
    label: 'ALLOW WITH MONITORING',
    shortLabel: 'MONITORED',
    darkClass: 'bg-sky-500/12 text-sky-400 border border-sky-500/25',
    lightClass: 'bg-sky-50 text-sky-700 border border-sky-200',
    dotColor: '#38BDF8',
  },
  STEP_UP_VALIDATION: {
    label: 'STEP-UP VALIDATION',
    shortLabel: 'STEP-UP',
    darkClass: 'bg-amber-500/12 text-amber-400 border border-amber-500/25',
    lightClass: 'bg-amber-50 text-amber-700 border border-amber-200',
    dotColor: '#F59E0B',
  },
  BLOCK: {
    label: 'BLOCK',
    shortLabel: 'BLOCK',
    darkClass: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
    lightClass: 'bg-rose-50 text-rose-700 border border-rose-200',
    dotColor: '#F43F5E',
  },
};

const RESOURCE_DARK_META: Record<ResourceLevel, string> = {
  Public: 'text-slate-400 bg-slate-800/60 border-slate-700/50',
  Internal: 'text-sky-300 bg-sky-950/50 border-sky-800/40',
  Confidential: 'text-amber-300 bg-amber-950/40 border-amber-700/40',
  Restricted: 'text-rose-300 bg-rose-950/50 border-rose-700/40',
};

const RESOURCE_LIGHT_META: Record<ResourceLevel, string> = {
  Public: 'text-slate-600 bg-slate-100 border-slate-200',
  Internal: 'text-sky-700 bg-sky-50 border-sky-200',
  Confidential: 'text-amber-700 bg-amber-50 border-amber-200',
  Restricted: 'text-rose-700 bg-rose-50 border-rose-200',
};

export const DecisionBadge: React.FC<{
  decision: DecisionType;
  compact?: boolean;
}> = ({ decision, compact = false }) => {
  const { theme } = useTheme();
  const meta = DECISION_META[decision];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md font-medium tracking-tight whitespace-nowrap shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${theme === 'light' ? meta.lightClass : meta.darkClass}`}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
      />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
};

export const ResourceBadge: React.FC<{
  level: ResourceLevel;
  compact?: boolean;
}> = ({ level, compact = false }) => {
  const { theme } = useTheme();
  const meta =
    theme === 'light' ? RESOURCE_LIGHT_META[level] : RESOURCE_DARK_META[level];
  return (
    <span
      className={`inline-flex items-center rounded font-medium border whitespace-nowrap shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${meta}`}
    >
      {level}
    </span>
  );
};
