import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileSearch,
  RotateCcw,
  ShieldAlert,
  ShieldBan,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { ToolCallEvent } from '../types/broker';
import { ResourceBadge } from './DecisionBadge';

interface RightAlertInspectorRailProps {
  event: ToolCallEvent | null;
  selectionSignal?: number;
  onResetToLatest: () => void;
  onOpenInspectionDrawer: (event: ToolCallEvent) => void;
  onStepUpDecision: (eventId: string, approved: boolean) => void;
  onOpenLedgerModal: () => void;
}

const ANALYSIS_SERIES = [
  { t: '10:00', risk: 24, baseline: 18 },
  { t: '10:20', risk: 28, baseline: 19 },
  { t: '10:40', risk: 35, baseline: 21 },
  { t: '11:00', risk: 48, baseline: 22 },
  { t: '11:15', risk: 82, baseline: 24 },
  { t: 'Now', risk: 92, baseline: 25 },
];

export const RightAlertInspectorRail: React.FC<RightAlertInspectorRailProps> = ({
  event,
  selectionSignal = 0,
  onResetToLatest,
  onOpenInspectionDrawer,
  onStepUpDecision,
  onOpenLedgerModal,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (selectionSignal > 0) {
      setExpanded(true);
    }
  }, [selectionSignal]);

  if (!event) {
    return (
      <aside
        aria-label="Real-Time Alerts and Log Detail"
        className={`w-full rounded-2xl border px-4 py-3 flex items-center justify-between text-xs ${
          isLight
            ? 'bg-[#25332B] border-[#384A40] text-slate-200'
            : 'bg-[#101514] border-[#1E2724] text-slate-400'
        }`}
      >
        <span>Select an event from the timeline or stream to inspect real-time alert details.</span>
      </aside>
    );
  }

  const isPendingStepUp =
    event.decision === 'STEP_UP_VALIDATION' &&
    event.stepUpStatus !== 'APPROVED' &&
    event.stepUpStatus !== 'DENIED';

  const pillColor =
    event.decision === 'BLOCK'
      ? 'bg-rose-500 text-white'
      : event.decision === 'STEP_UP_VALIDATION'
      ? 'bg-amber-500 text-[#080A0C]'
      : event.decision === 'ALLOW_WITH_MONITORING'
      ? 'bg-sky-500 text-[#080A0C]'
      : 'bg-emerald-500 text-[#080A0C]';

  const decisionTitle =
    event.decision === 'BLOCK'
      ? 'Threat: Potential Data Exfiltration'
      : event.decision === 'STEP_UP_VALIDATION'
      ? 'Step-Up: Sensitive Tool Validation'
      : event.decision === 'ALLOW_WITH_MONITORING'
      ? 'Monitored: Confidential Access'
      : 'Cleared: Nominal Tool Call';

  const trendSeries = ANALYSIS_SERIES.map((pt, idx) =>
    idx === ANALYSIS_SERIES.length - 1 ? { ...pt, risk: event.threatScore } : pt
  );

  const shellSurface = isLight
    ? 'bg-gradient-to-r from-[#2E4036] via-[#25332B] to-[#1D2822] border-[#384A40] shadow-[0_14px_32px_rgba(24,36,28,0.14)]'
    : 'bg-gradient-to-r from-[#131918] via-[#101414] to-[#0C0F12] border-[#222B29] shadow-xl';

  const innerCardSurface = isLight
    ? 'bg-[#1B2620]/85 border-[#34473C]'
    : 'bg-[#0B0F0E] border-[#1D2624]';

  const subtleChipSurface = isLight
    ? 'bg-[#202E26] border-[#384B40] text-slate-200'
    : 'bg-[#18201E] border-[#25312E] text-slate-300';

  return (
    <aside
      aria-label="Real-Time Alerts and Log Detail"
      className={`w-full rounded-2xl border transition-all ${shellSurface}`}
    >
      {/* Compact Always-Accessible Quick Strip */}
      <div className="px-4 py-2.5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-3">
        {/* Left: Active Alert Identity */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider shrink-0 ${pillColor}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-85" />
            {event.decision.replace(/_/g, ' ')}
          </span>

          <div className="flex items-baseline gap-2 min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-[#F8FAFC] whitespace-nowrap shrink-0">
              {decisionTitle}
            </h2>
            <span className="text-[11px] font-mono text-slate-300/80 truncate min-w-0">
              {event.agentName} ·{' '}
              <span className="text-cyan-300">{event.toolName}()</span>
            </span>
          </div>
        </div>

        {/* Right: Key Metrics + Easy-Access Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-2.5 pr-2 border-r border-white/10 text-xs">
            <span className="text-slate-300 whitespace-nowrap">
              Risk{' '}
              <strong className="text-[#F8FAFC] font-mono tabular-nums">
                {event.threatScore}%
              </strong>
            </span>
            <span className="text-slate-300 whitespace-nowrap">
              Latency{' '}
              <strong className="text-[#F8FAFC] font-mono tabular-nums">
                {event.latencyMs}ms
              </strong>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full border text-[10px] font-mono whitespace-nowrap ${subtleChipSurface}`}
            >
              {event.triggeredRule.split('·')[0].trim()}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpenInspectionDrawer(event)}
            className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${subtleChipSurface} hover:border-slate-400`}
          >
            <FileSearch className="w-3.5 h-3.5 text-cyan-400" />
            Review Audit Log
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="px-3.5 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-slate-200 text-[#080A0C] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Minimize Inspector
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Inspect Alert Details
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expanded 3-Column Horizontal Alert & Log Detail Panel */}
      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Column 1: Threat Summary, Metrics & Policy Actions */}
          <div
            className={`lg:col-span-4 rounded-2xl border p-4 flex flex-col justify-between gap-3 ${innerCardSurface}`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold tracking-[0.14em] text-slate-400">
                  REAL-TIME ALERTS & LOG DETAIL
                </span>
                <button
                  type="button"
                  onClick={onResetToLatest}
                  aria-label="Reset inspector to latest alert"
                  title="Jump to latest alert"
                  className={`w-7 h-7 rounded-full border hover:border-slate-400 flex items-center justify-center transition-colors ${subtleChipSurface}`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <div className="text-[11px] text-slate-300/80 font-mono">
                  Today · {event.displayTime} UTC · Block #{event.blockNumber}
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2.5">
                  <div>
                    <div className="text-2xl font-semibold text-[#F8FAFC] tabular-nums leading-none">
                      {event.threatScore}
                      <span className="text-sm font-normal text-slate-400 ml-0.5">%</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">Risk Level</div>
                  </div>
                  <div>
                    <div className="text-2xl font-semibold text-[#F8FAFC] font-mono tabular-nums leading-none">
                      {event.latencyMs}
                      <span className="text-sm font-sans font-normal text-slate-400 ml-0.5">
                        ms
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Broker Latency
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {isPendingStepUp ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onStepUpDecision(event.id, true)}
                    className="py-2 px-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#080A0C] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => onStepUpDecision(event.id, false)}
                    className="py-2 px-3 rounded-full bg-rose-500/90 hover:bg-rose-500 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <ShieldBan className="w-3.5 h-3.5" />
                    Revoke
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLedgerModal}
                  className="w-full py-2 px-4 rounded-full bg-rose-500/90 hover:bg-rose-500 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Inspect Full Audit Chain
                </button>
              )}
            </div>
          </div>

          {/* Column 2: Wide Action Analysis Trend Card */}
          <div
            className={`lg:col-span-4 rounded-2xl border p-4 flex flex-col justify-between gap-2 ${innerCardSurface}`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-200">Action Analysis</span>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Today vs Baseline</span>
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-mono tabular-nums ${subtleChipSurface}`}
                >
                  {event.threatScore}% · {event.displayTime.slice(0, 5)}
                </span>
              </div>
            </div>

            <div className="h-[118px] w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart
                  data={trendSeries}
                  margin={{ top: 6, right: 6, left: 6, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="inspectorTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#22D3EE" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="t"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0C0F12',
                      border: '1px solid #1E2429',
                      borderRadius: '8px',
                      fontSize: '11px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="baseline"
                    stroke="#64748B"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="risk"
                    stroke="#F8FAFC"
                    strokeWidth={2}
                    fill="url(#inspectorTrendFill)"
                    dot={false}
                    activeDot={{ r: 3.5, fill: '#22D3EE' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Column 3: Agent Request Inspector & Anomaly Spectrum */}
          <div
            className={`lg:col-span-4 rounded-2xl border p-4 flex flex-col justify-between gap-2.5 ${innerCardSurface}`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold tracking-wider text-slate-400">
                  AGENT REQUEST INSPECTOR
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                  <Check className="w-3 h-3" />
                  SHA Verified
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#F8FAFC]">{event.agentName}</span>
                <div className="flex items-center gap-1.5">
                  <ResourceBadge level={event.resourceLevel} compact />
                  {event.decision === 'BLOCK' && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[9px] font-semibold">
                      UNAUTHORIZED
                    </span>
                  )}
                </div>
              </div>

              <div
                className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] text-cyan-300 truncate ${
                  isLight
                    ? 'bg-[#141D18] border-[#2E3F35]'
                    : 'bg-[#131817] border-[#1E2624]'
                }`}
              >
                {event.toolName}()
              </div>

              <p className="text-[11px] text-slate-300/85 leading-relaxed line-clamp-2">
                {event.explanation}
              </p>
            </div>

            {/* Compact Anomaly Spectrum */}
            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-slate-300 font-medium">
                  Anomaly Spectrum
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    event.threatScore >= 80
                      ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      : event.threatScore >= 50
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {event.threatScore >= 80
                    ? 'Critical'
                    : event.threatScore >= 50
                    ? 'Elevated'
                    : 'Nominal'}
                </span>
              </div>

              <div
                aria-hidden="true"
                className="h-5 flex items-end gap-1"
              >
                {[25, 32, 36, 48, 72, 94, 86, 90, 62, 42, 28, 22].map(
                  (pct, idx) => {
                    const isPeak = idx >= 4 && idx <= 7;
                    const activeColor =
                      event.threatScore >= 80
                        ? 'bg-rose-500'
                        : event.threatScore >= 50
                        ? 'bg-amber-400'
                        : 'bg-emerald-400';
                    return (
                      <span
                        key={idx}
                        className={`w-1 rounded-full ${
                          isPeak ? activeColor : 'bg-slate-600/80'
                        }`}
                        style={{
                          height: `${Math.max(
                            5,
                            Math.round(
                              ((isPeak
                                ? Math.max(pct, event.threatScore * 0.85)
                                : pct) /
                                100) *
                                20
                            )
                          )}px`,
                        }}
                      />
                    );
                  }
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
