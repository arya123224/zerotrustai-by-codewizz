import React from 'react';
import {
  FileSearch,
  Filter,
  LayoutGrid,
  Radio,
  Settings,
  Shield,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type {
  AgentId,
  DecisionType,
  SidebarTab,
  ToolCallEvent,
} from '../types/broker';

interface EvaluationAuditTimelineProps {
  events: ToolCallEvent[];
  selectedAgentScope: 'all' | AgentId;
  selectedEventId: string | null;
  isOrbitalActive: boolean;
  onSelectEvent: (event: ToolCallEvent) => void;
  onActivateOrbitalOverview: () => void;
  onNavigateTab: (tab: SidebarTab) => void;
  onOpenLedgerModal: () => void;
}

const DECISION_DOT: Record<DecisionType, string> = {
  ALLOW: 'bg-emerald-500',
  ALLOW_WITH_MONITORING: 'bg-sky-500',
  STEP_UP_VALIDATION: 'bg-amber-500',
  BLOCK: 'bg-rose-500',
};

const DECISION_TIME_PILL_DARK: Record<DecisionType, string> = {
  ALLOW: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35',
  ALLOW_WITH_MONITORING: 'bg-sky-500/20 text-sky-300 border-sky-500/35',
  STEP_UP_VALIDATION: 'bg-amber-500/20 text-amber-300 border-amber-500/35',
  BLOCK: 'bg-rose-500/25 text-rose-300 border-rose-500/40',
};

const DECISION_TIME_PILL_LIGHT: Record<DecisionType, string> = {
  ALLOW: 'bg-[#1F6E4A] text-white border-[#1F6E4A]',
  ALLOW_WITH_MONITORING: 'bg-[#0369A1] text-white border-[#0369A1]',
  STEP_UP_VALIDATION: 'bg-[#D97706] text-white border-[#D97706]',
  BLOCK: 'bg-[#C93B3B] text-white border-[#C93B3B]',
};

const DECISION_VERB: Record<DecisionType, string> = {
  ALLOW: 'Allow',
  ALLOW_WITH_MONITORING: 'Monitor',
  STEP_UP_VALIDATION: 'Step-Up',
  BLOCK: 'Block',
};

export const EvaluationAuditTimeline: React.FC<
  EvaluationAuditTimelineProps
> = ({
  events,
  selectedAgentScope,
  selectedEventId,
  isOrbitalActive,
  onSelectEvent,
  onActivateOrbitalOverview,
  onNavigateTab,
  onOpenLedgerModal,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const scopedEvents =
    selectedAgentScope === 'all'
      ? events
      : events.filter((e) => e.agentId === selectedAgentScope);

  const timelineEvents = scopedEvents.slice(0, 4);

  const nowTime =
    timelineEvents[0]?.displayTime.slice(0, 5) ||
    new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <section
      aria-label="Evaluation and Execution Audit Timeline"
      className={`rounded-3xl border p-4 space-y-2.5 ${
        isLight
          ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
          : 'bg-[#111417] border-[#1E2429]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            className={`text-[14px] font-semibold ${
              isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
            }`}
          >
            Evaluation & Execution Audit Timeline
          </h2>
          <p
            className={`text-[11px] mt-0.5 ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            Today · {scopedEvents.length} policy evaluations captured
          </p>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-white text-[11px] font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${
            isLight ? 'bg-[#C94A3F]' : 'bg-rose-500/85'
          }`}
        >
          Now {nowTime}
        </span>
      </div>

      {/* Time Tick Axis */}
      <div
        className={`grid grid-cols-6 text-[10px] font-mono border-b pb-1 ${
          isLight
            ? 'text-[#727B73] border-[#E5EAE4]'
            : 'text-slate-500 border-[#1A1F24]'
        }`}
      >
        <span>10:00</span>
        <span>10:30</span>
        <span>11:00</span>
        <span>11:30</span>
        <span>12:00</span>
        <span className="text-right">Now</span>
      </div>

      {/* Staggered Horizontal Event Pills */}
      <div className="relative space-y-2 pt-0.5">
        {/* Vertical Live Marker Line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 right-[36px] w-px bg-rose-500/30"
        />

        {timelineEvents.length === 0 ? (
          <div
            className={`py-4 text-center text-xs ${
              isLight ? 'text-[#5C655D]' : 'text-slate-500'
            }`}
          >
            No intercepted events for the selected agent scope yet.
          </div>
        ) : (
          timelineEvents.map((ev, index) => {
            const isSelected = selectedEventId === ev.id;
            const leftOffsets = [
              'ml-0 mr-4',
              'ml-4 mr-1',
              'ml-8 mr-0',
              'ml-2 mr-6',
            ];
            return (
              <div
                key={ev.id}
                className={leftOffsets[index % leftOffsets.length]}
              >
                <button
                  type="button"
                  onClick={() => onSelectEvent(ev)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-1.5 rounded-full border text-left transition-all ${
                    isSelected
                      ? isLight
                        ? 'bg-white border-[#2E6B47] ring-1 ring-[#2E6B47]/20 shadow-sm'
                        : 'bg-[#182128] border-cyan-400/50 shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                      : isLight
                      ? 'bg-[#F8FAF7] border-[#E0E6DF] hover:border-[#B8C3B6]'
                      : 'bg-[#0C0F12] border-[#1E2429] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        DECISION_DOT[ev.decision]
                      }`}
                    />
                    <span
                      className={`text-xs font-semibold whitespace-nowrap ${
                        isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {DECISION_VERB[ev.decision]} (
                      {ev.agentName.replace(' Agent', '')})
                    </span>
                    <span
                      className={`text-[11px] font-mono truncate ${
                        isLight ? 'text-[#5C655D]' : 'text-slate-400'
                      }`}
                    >
                      {ev.toolName}() · {ev.resourceLevel}
                    </span>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-medium tabular-nums shrink-0 ${
                      isLight
                        ? DECISION_TIME_PILL_LIGHT[ev.decision]
                        : DECISION_TIME_PILL_DARK[ev.decision]
                    }`}
                  >
                    {ev.displayTime.slice(0, 5)}
                  </span>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Compact 6-icon Cockpit Quick Dock */}
      <div className="flex justify-center pt-1">
        <div
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border shadow-lg ${
            isLight
              ? 'bg-white border-[#DCE3DB] shadow-[0_6px_18px_rgba(24,26,24,0.06)]'
              : 'bg-[#0C0F12] border-[#1E2429]'
          }`}
        >
          <button
            type="button"
            onClick={onActivateOrbitalOverview}
            title="Orbital Overview"
            aria-label="Orbital Overview"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isOrbitalActive
                ? isLight
                  ? 'bg-[#181A18] text-white'
                  : 'bg-[#F8FAFC] text-[#080A0C]'
                : isLight
                ? 'text-[#5C655D] hover:text-[#181A18]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('threat_detection')}
            title="Threat Detection Engine"
            aria-label="Threat Detection Engine"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isLight
                ? 'text-[#5C655D] hover:text-[#181A18]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('policy_engine')}
            title="Policy Engine"
            aria-label="Open Policy Engine"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isLight
                ? 'text-[#5C655D] hover:text-[#181A18]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenLedgerModal}
            title="Hash-Verified Audit Ledger"
            aria-label="Open Hash-Verified Audit Ledger"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isLight
                ? 'text-[#5C655D] hover:text-[#1F5E3B]'
                : 'text-slate-400 hover:text-emerald-400'
            }`}
          >
            <FileSearch className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('live_stream')}
            title="Live Interception Stream"
            aria-label="Open Live Interception Stream"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isLight
                ? 'text-[#5C655D] hover:text-[#0F766E]'
                : 'text-slate-400 hover:text-cyan-400'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('settings')}
            title="Broker Settings"
            aria-label="Open Broker Settings"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isLight
                ? 'text-[#5C655D] hover:text-[#181A18]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
