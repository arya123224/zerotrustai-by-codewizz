import React, { useMemo, useState } from 'react';
import { Download, Lock, Radio, Search } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { DecisionType, ToolCallEvent } from '../types/broker';
import { DecisionBadge } from './DecisionBadge';

interface DashboardAuditTableProps {
  events: ToolCallEvent[];
  selectedEventId: string | null;
  connectionMode: 'mock' | 'live';
  liveConnected?: boolean;
  onSelectEvent: (event: ToolCallEvent) => void;
  onInspectEvent: (event: ToolCallEvent) => void;
  onOpenLedgerModal: () => void;
  onExportJson: () => void;
}

type FilterOutcome = 'ALL' | DecisionType;

const FILTER_OPTIONS: Array<{ id: FilterOutcome; label: string }> = [
  { id: 'ALL', label: 'ALL' },
  { id: 'BLOCK', label: 'BLOCK' },
  { id: 'STEP_UP', label: 'STEP-UP' },
  { id: 'MONITOR', label: 'MONITOR' },
  { id: 'ALLOW', label: 'ALLOW' },
];

export const DashboardAuditTable: React.FC<DashboardAuditTableProps> = ({
  events,
  selectedEventId,
  connectionMode,
  liveConnected = false,
  onSelectEvent,
  onInspectEvent,
  onOpenLedgerModal,
  onExportJson,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [outcomeFilter, setOutcomeFilter] = useState<FilterOutcome>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events
      .filter((ev) => {
        const matchesOutcome =
          outcomeFilter === 'ALL' || ev.decision === outcomeFilter;
        if (!matchesOutcome) return false;
        if (!q) return true;
        return (
          ev.agentName.toLowerCase().includes(q) ||
          ev.toolName.toLowerCase().includes(q) ||
          ev.resourceLevel.toLowerCase().includes(q) ||
          ev.explanation.toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [events, outcomeFilter, searchQuery]);

  return (
    <section
      aria-label="Live Interception Stream and Security Audit Trail"
      className={`rounded-3xl border p-5 space-y-4 ${
        isLight
          ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
          : 'bg-[#111417] border-[#1E2429]'
      }`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              className={`text-[15px] font-semibold tracking-tight ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              Live Interception Stream & Security Audit Trail
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                isLight
                  ? 'bg-[#E9F2EA] border-[#CCE0CE] text-[#1F5E3B]'
                  : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
              }`}
            >
              <Radio className="w-3 h-3" />
              {connectionMode === 'live'
                ? liveConnected
                  ? 'Live FastAPI Stream'
                  : 'Sandbox Fallback Stream'
                : 'Sandbox Broker Stream'}
            </span>
          </div>
          <p
            className={`text-xs mt-0.5 ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            Click any interception row to load its full payload, risk analysis, and policy actions in the inspector panel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Decision Pills */}
          <div
            role="group"
            aria-label="Filter stream by outcome"
            className={`inline-flex flex-wrap items-center gap-1 rounded-full border p-1 ${
              isLight
                ? 'bg-[#F4F7F3] border-[#DCE3DB]'
                : 'bg-[#0C0F12] border-[#1E2429]'
            }`}
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = outcomeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOutcomeFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? isLight
                        ? 'bg-[#181A18] text-white'
                        : 'bg-[#F8FAFC] text-[#080A0C]'
                      : isLight
                      ? 'text-[#5C655D] hover:text-[#181A18]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search
              className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                isLight ? 'text-[#727B73]' : 'text-slate-500'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search agent, tool, resource"
              aria-label="Search interception stream"
              className={`w-40 sm:w-44 rounded-full border pl-8 pr-3 py-1.5 text-xs focus:outline-none ${
                isLight
                  ? 'bg-[#F6F8F5] border-[#DCE3DB] text-[#181A18] placeholder:text-[#727B73] focus:border-[#2E6B47]'
                  : 'bg-[#0C0F12] border-[#1E2429] text-[#F8FAFC] placeholder:text-slate-500 focus:border-cyan-400'
              }`}
            />
          </div>

          {/* Export JSON */}
          <button
            type="button"
            onClick={onExportJson}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors whitespace-nowrap ${
              isLight
                ? 'bg-[#F5F7F4] hover:bg-[#EAEFE9] border-[#DCE3DB] text-[#181A18]'
                : 'bg-[#181D22] hover:bg-[#222930] border-[#242C34] text-slate-200'
            }`}
          >
            <Download
              className={`w-3.5 h-3.5 ${
                isLight ? 'text-[#1F5E3B]' : 'text-cyan-400'
              }`}
            />
            Export JSON
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr
              className={`border-b text-[10px] font-semibold uppercase tracking-wider ${
                isLight
                  ? 'border-[#E3E8E2] text-[#727B73]'
                  : 'border-[#1E2429] text-slate-500'
              }`}
            >
              <th className="py-2.5 pr-3 w-[84px]">Timestamp</th>
              <th className="py-2.5 pr-3 w-[124px]">Source Agent</th>
              <th className="py-2.5 pr-3 w-[205px]">Tool Call</th>
              <th className="py-2.5 pr-3 w-[160px]">Target Resource</th>
              <th className="py-2.5 pr-3 w-[108px]">Decision</th>
              <th className="py-2.5 pr-3">Security Reason</th>
              <th className="py-2.5 w-[132px] text-right">Hash Chain</th>
            </tr>
          </thead>
          <tbody
            className={`divide-y text-xs ${
              isLight ? 'divide-[#ECEFEA]' : 'divide-[#1A1F24]/80'
            }`}
          >
            {filteredEvents.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className={`py-8 text-center text-xs ${
                    isLight ? 'text-[#5C655D]' : 'text-slate-500'
                  }`}
                >
                  No intercepted calls match your current filter.
                </td>
              </tr>
            ) : (
              filteredEvents.map((ev) => {
                const isSelected = selectedEventId === ev.id;
                return (
                  <tr
                    key={ev.id}
                    onClick={() => {
                      onSelectEvent(ev);
                      onInspectEvent(ev);
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? isLight
                          ? 'bg-[#EEF4EF]'
                          : 'bg-cyan-500/[0.06]'
                        : isLight
                        ? 'hover:bg-[#F5F8F4]'
                        : 'hover:bg-white/[0.025]'
                    }`}
                  >
                    <td
                      className={`py-3 pr-3 font-mono text-[11px] tabular-nums whitespace-nowrap ${
                        isLight ? 'text-[#5C655D]' : 'text-slate-400'
                      }`}
                    >
                      {ev.displayTime}
                    </td>
                    <td
                      className={`py-3 pr-3 font-medium whitespace-nowrap ${
                        isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {ev.agentName}
                    </td>
                    <td
                      className={`py-3 pr-3 font-mono text-[11px] truncate max-w-[205px] ${
                        isLight ? 'text-[#0F766E]' : 'text-cyan-300'
                      }`}
                    >
                      {ev.toolName}()
                    </td>
                    <td
                      className={`py-3 pr-3 text-[11px] whitespace-nowrap ${
                        isLight ? 'text-[#363E37]' : 'text-slate-300'
                      }`}
                    >
                      {ev.resourceLevel} Scope
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <DecisionBadge decision={ev.decision} compact />
                    </td>
                    <td
                      className={`py-3 pr-3 text-[11px] truncate max-w-[260px] ${
                        isLight ? 'text-[#5C655D]' : 'text-slate-400'
                      }`}
                    >
                      {ev.explanation}
                    </td>
                    <td
                      className="py-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={onOpenLedgerModal}
                        title="Open Hash-Verified Immutable Audit Ledger"
                        className={`inline-flex items-center gap-1 font-mono text-[11px] transition-colors ${
                          isLight
                            ? 'text-[#1F5E3B] hover:text-[#14442A]'
                            : 'text-emerald-400 hover:text-emerald-300'
                        }`}
                      >
                        <Lock className="w-3 h-3" />
                        {ev.currentHash.slice(0, 12)}...
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
