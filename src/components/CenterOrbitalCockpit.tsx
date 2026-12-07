import React from 'react';
import {
  Activity,
  Bot,
  Flame,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type {
  AgentId,
  AgentStatus,
  DashboardSummary,
  TimeframeKey,
} from '../types/broker';
import { AgentThreatHeatmapCard } from './AgentThreatHeatmapCard';
import { AgentTrustScoresCard } from './AgentTrustScoresCard';
import { InterceptionActivityCard } from './InterceptionActivityCard';

export type CenterViewMode = 'orbital' | 'activity' | 'heatmap' | 'agents';

interface CenterOrbitalCockpitProps {
  summary: DashboardSummary;
  agents: AgentStatus[];
  selectedAgentScope: 'all' | AgentId;
  onSelectAgentScope: (scope: 'all' | AgentId) => void;
  centerMode: CenterViewMode;
  onChangeCenterMode: (mode: CenterViewMode) => void;
  timeframe: TimeframeKey;
  onSimulateCheck: () => void;
}

export const CenterOrbitalCockpit: React.FC<CenterOrbitalCockpitProps> = ({
  summary,
  agents,
  selectedAgentScope,
  onSelectAgentScope,
  centerMode,
  onChangeCenterMode,
  timeframe,
  onSimulateCheck,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const scopedAgent =
    selectedAgentScope === 'all'
      ? null
      : agents.find((a) => a.id === selectedAgentScope) ?? null;

  const healthScore = scopedAgent ? scopedAgent.trustScore : 95;
  const allowSlice =
    summary.decisionMix.find((d) => d.decision === 'ALLOW')?.percentage ?? 58;
  const monitorSlice =
    summary.decisionMix.find((d) => d.decision === 'ALLOW_WITH_MONITORING')
      ?.percentage ?? 28;
  const stepUpSlice =
    summary.decisionMix.find((d) => d.decision === 'STEP_UP_VALIDATION')
      ?.percentage ?? 9;
  const blockSlice =
    summary.decisionMix.find((d) => d.decision === 'BLOCK')?.percentage ?? 5;

  const ringRadius = 104;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (healthScore / 100) * ringCircumference;

  return (
    <div className="w-full min-w-0">
      {/* Top Action + Center Hero Stage + Embedded Agent Trust Scores */}
      <div
        className={`relative rounded-3xl border p-4 sm:p-5 flex flex-col lg:flex-row items-stretch justify-between gap-5 min-h-[340px] overflow-hidden ${
          isLight
            ? 'bg-gradient-to-b from-[#F8FAF7]/85 to-[#EFF4EE]/85 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.035)]'
            : 'bg-[#0C0F12]/80 border-[#1A1F24]'
        }`}
      >
        <div className="relative flex-1 min-w-0 flex flex-col items-center justify-center">
          {/* Top Centered Primary Pill */}
          <div className="w-full flex items-center justify-center mb-3">
            <button
              type="button"
              onClick={onSimulateCheck}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-full border text-xs font-semibold transition-all whitespace-nowrap ${
                isLight
                  ? 'bg-[#181A18] hover:bg-[#2A2E2A] border-[#181A18] text-white shadow-md'
                  : 'bg-[#151B20] hover:bg-[#1B232A] border-cyan-500/35 hover:border-cyan-400 text-[#F8FAFC] shadow-[0_0_24px_rgba(34,211,238,0.12)]'
              }`}
            >
              <Plus
                className={`w-3.5 h-3.5 stroke-[2.5] ${
                  isLight ? 'text-white' : 'text-cyan-400'
                }`}
              />
              Simulate Policy Check
            </button>
          </div>

          {/* Right Floating Vertical 4-Icon View Switcher */}
          <div
            role="group"
            aria-label="Center stage view mode"
            className={`hidden sm:flex flex-col gap-1.5 p-1.5 rounded-2xl border shadow-xl absolute right-0 top-1/2 -translate-y-1/2 z-10 ${
              isLight
                ? 'bg-white border-[#DCE3DB] shadow-[0_8px_24px_rgba(24,26,24,0.08)]'
                : 'bg-[#111417] border-[#1E2429]'
            }`}
          >
          <button
            type="button"
            title="Orbital Health & Decision Mix"
            aria-label="Orbital Health and Decision Mix"
            onClick={() => onChangeCenterMode('orbital')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
              centerMode === 'orbital'
                ? isLight
                  ? 'bg-[#181A18] text-white'
                  : 'bg-[#F8FAFC] text-[#080A0C]'
                : isLight
                ? 'text-[#5C655D] hover:text-[#181A18] hover:bg-[#F2F5F1]'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Interception Activity Graph"
            aria-label="Interception Activity Graph"
            onClick={() => onChangeCenterMode('activity')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
              centerMode === 'activity'
                ? isLight
                  ? 'bg-[#181A18] text-white'
                  : 'bg-[#F8FAFC] text-[#080A0C]'
                : isLight
                ? 'text-[#5C655D] hover:text-[#181A18] hover:bg-[#F2F5F1]'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Activity className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Agent Threat Heatmap"
            aria-label="Agent Threat Heatmap"
            onClick={() => onChangeCenterMode('heatmap')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
              centerMode === 'heatmap'
                ? isLight
                  ? 'bg-[#181A18] text-white'
                  : 'bg-[#F8FAFC] text-[#080A0C]'
                : isLight
                ? 'text-[#5C655D] hover:text-[#181A18] hover:bg-[#F2F5F1]'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Flame className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Agent Trust Scores"
            aria-label="Agent Trust Scores"
            onClick={() => onChangeCenterMode('agents')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
              centerMode === 'agents'
                ? isLight
                  ? 'bg-[#181A18] text-white'
                  : 'bg-[#F8FAFC] text-[#080A0C]'
                : isLight
                ? 'text-[#5C655D] hover:text-[#181A18] hover:bg-[#F2F5F1]'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Bot className="w-4 h-4" />
          </button>
        </div>

        {/* Mode 1: Signature Orbital Gauge + 4 Decision Mix Satellite Circles */}
        {centerMode === 'orbital' && (
          <div className="w-full max-w-[620px] sm:pr-12 flex flex-col md:flex-row items-center justify-center gap-3 xl:gap-4 min-[1580px]:gap-5 my-1">
            {/* Left Orbital Column */}
            <div className="flex md:flex-col items-center justify-center gap-3 md:gap-5">
              {/* Top-Left Satellite: ALLOW / Policy Rigor */}
              <div
                className={`w-[96px] h-[96px] min-[1580px]:w-[114px] min-[1580px]:h-[114px] rounded-full border flex flex-col items-center justify-center text-center p-2 ${
                  isLight
                    ? 'bg-white/95 border-[#E1E6E0] shadow-[0_10px_28px_rgba(24,26,24,0.06)]'
                    : 'bg-[#111417] border-[#1E2429] shadow-[0_14px_32px_rgba(0,0,0,0.45)]'
                }`}
              >
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-semibold tracking-wider ${
                    isLight
                      ? 'bg-[#E5EFE7] text-[#1F5E3B]'
                      : 'bg-emerald-500/15 text-emerald-400'
                  }`}
                >
                  ALLOW
                </span>
                <div
                  className={`text-[9px] min-[1580px]:text-[10px] mt-0.5 min-[1580px]:mt-1 ${
                    isLight ? 'text-[#5C655D]' : 'text-slate-400'
                  }`}
                >
                  Policy Rigor
                </div>
                <div
                  className={`text-lg min-[1580px]:text-xl font-semibold tabular-nums leading-tight ${
                    isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                  }`}
                >
                  {allowSlice}%
                </div>
                <div
                  className={`text-[9px] min-[1580px]:text-[10px] ${
                    isLight ? 'text-[#727B73]' : 'text-slate-500'
                  }`}
                >
                  Permitted
                </div>
              </div>

              {/* Bottom-Left Satellite: STEP-UP / Audit Integrity */}
              <div
                className={`w-[96px] h-[96px] min-[1580px]:w-[114px] min-[1580px]:h-[114px] rounded-full border flex flex-col items-center justify-center text-center p-2 ${
                  isLight
                    ? 'bg-white/95 border-[#E1E6E0] shadow-[0_10px_28px_rgba(24,26,24,0.06)]'
                    : 'bg-[#111417] border-[#1E2429] shadow-[0_14px_32px_rgba(0,0,0,0.45)]'
                }`}
              >
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-semibold tracking-wider ${
                    isLight
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  STEP-UP
                </span>
                <div
                  className={`text-[9px] min-[1580px]:text-[10px] mt-0.5 min-[1580px]:mt-1 ${
                    isLight ? 'text-[#5C655D]' : 'text-slate-400'
                  }`}
                >
                  Audit Integrity
                </div>
                <div
                  className={`text-lg min-[1580px]:text-xl font-semibold tabular-nums leading-tight ${
                    isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                  }`}
                >
                  {stepUpSlice}%
                </div>
                <div
                  className={`text-[9px] min-[1580px]:text-[10px] ${
                    isLight ? 'text-[#727B73]' : 'text-slate-500'
                  }`}
                >
                  100% Hash
                </div>
              </div>
            </div>

            {/* Centerpiece Circular Gauge */}
            <div className="relative w-[196px] h-[196px] min-[1580px]:w-[224px] min-[1580px]:h-[224px] shrink-0 flex items-center justify-center">
              <div
                aria-hidden="true"
                className={`absolute inset-3 rounded-full ${
                  isLight
                    ? 'bg-[radial-gradient(circle,#D9E6D6_0%,#E9F0E6_58%,#F6F8F5_100%)] shadow-[0_14px_40px_rgba(61,104,73,0.12)]'
                    : 'bg-[radial-gradient(circle,rgba(16,185,129,0.16)_0%,rgba(17,20,23,0.92)_72%)] shadow-[0_0_50px_rgba(16,185,129,0.12)]'
                }`}
              />
              <svg
                className="w-full h-full -rotate-90"
                viewBox="0 0 232 232"
                aria-hidden="true"
              >
                <circle
                  cx="116"
                  cy="116"
                  r={ringRadius}
                  fill="none"
                  stroke={isLight ? '#DCE4DA' : '#1C2329'}
                  strokeWidth="5"
                />
                <circle
                  cx="116"
                  cy="116"
                  r={ringRadius}
                  fill="none"
                  stroke={isLight ? '#4A6E53' : '#34D399'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{
                    filter: isLight
                      ? 'drop-shadow(0 4px 10px rgba(74,110,83,0.22))'
                      : 'drop-shadow(0 0 10px rgba(52,211,153,0.45))',
                  }}
                />
              </svg>

              {/* Glowing Top Arc Knob */}
              <div
                aria-hidden="true"
                className={`absolute top-[5px] min-[1580px]:top-[8px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 min-[1580px]:w-3 min-[1580px]:h-3 rounded-full border-2 ${
                  isLight
                    ? 'bg-white border-[#4A6E53] shadow-sm'
                    : 'bg-[#0C0F12] border-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
                }`}
              />

              {/* Center Metric Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5">
                <span
                  className={`text-[9px] min-[1580px]:text-[10px] font-semibold tracking-[0.12em] ${
                    isLight ? 'text-[#535C54]' : 'text-slate-400'
                  }`}
                >
                  {scopedAgent
                    ? `${scopedAgent.shortName.toUpperCase()} HEALTH`
                    : 'AGENT SECURITY HEALTH'}
                </span>
                <div
                  className={`text-[42px] min-[1580px]:text-[50px] font-medium tracking-tight tabular-nums leading-none mt-1 ${
                    isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                  }`}
                >
                  {healthScore}
                  <span
                    className={`text-xl min-[1580px]:text-2xl font-normal ml-0.5 ${
                      isLight ? 'text-[#5C655D]' : 'text-slate-400'
                    }`}
                  >
                    %
                  </span>
                </div>
                <div
                  className={`text-[11px] font-medium mt-1 ${
                    isLight ? 'text-[#2E6B47]' : 'text-emerald-400'
                  }`}
                >
                  {healthScore >= 80 ? 'SAFE · Secure this hour' : 'ELEVATED · Monitored'}
                </div>

                {/* Mini Heartbeat Sparkline inside Circle */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 90 16"
                  className="w-20 h-4 mt-2 overflow-visible"
                >
                  <polyline
                    fill="none"
                    stroke={isLight ? '#4A554C' : '#64748B'}
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points="2,13 18,12 32,11 46,9 60,10 74,7 86,8"
                  />
                  <circle
                    cx="86"
                    cy="8"
                    r="2.5"
                    fill={isLight ? '#D94E41' : '#F59E0B'}
                  />
                </svg>
              </div>
            </div>

            {/* Right Orbital Column */}
            <div className="flex md:flex-col items-center justify-center gap-3 md:gap-5">
              {/* Top-Right Satellite: MONITORED / Enforcement */}
              <div
                className={`w-[96px] h-[96px] min-[1580px]:w-[114px] min-[1580px]:h-[114px] rounded-full border flex flex-col items-center justify-center text-center p-2 ${
                  isLight
                    ? 'bg-white/95 border-[#E1E6E0] shadow-[0_10px_28px_rgba(24,26,24,0.06)]'
                    : 'bg-[#111417] border-[#1E2429] shadow-[0_14px_32px_rgba(0,0,0,0.45)]'
                }`}
              >
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-semibold tracking-wider ${
                    isLight
                      ? 'bg-sky-50 text-sky-700'
                      : 'bg-sky-500/15 text-sky-400'
                  }`}
                >
                  MONITORED
                </span>
                <div
                  className={`text-[9px] min-[1580px]:text-[10px] mt-0.5 min-[1580px]:mt-1 ${
                    isLight ? 'text-[#5C655D]' : 'text-slate-400'
                  }`}
                >
                  Telemetry
                </div>
                <div
                  className={`text-lg min-[1580px]:text-xl font-semibold tabular-nums leading-tight ${
                    isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                  }`}
                >
                  {monitorSlice}%
                </div>
                <div
                  className={`text-[9px] min-[1580px]:text-[10px] ${
                    isLight ? 'text-[#727B73]' : 'text-slate-500'
                  }`}
                >
                  100% Enforced
                </div>
              </div>

              {/* Bottom-Right Satellite: BLOCKED Rate */}
              <div
                className={`w-[96px] h-[96px] min-[1580px]:w-[114px] min-[1580px]:h-[114px] rounded-full border flex flex-col items-center justify-center text-center p-2 ${
                  isLight
                    ? 'bg-white/95 border-[#E1E6E0] shadow-[0_10px_28px_rgba(24,26,24,0.06)]'
                    : 'bg-[#111417] border-[#1E2429] shadow-[0_14px_32px_rgba(0,0,0,0.45)]'
                }`}
              >
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-semibold tracking-wider ${
                    isLight
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  BLOCKED
                </span>
                <div
                  className={`text-[9px] min-[1580px]:text-[10px] mt-0.5 min-[1580px]:mt-1 ${
                    isLight ? 'text-[#5C655D]' : 'text-slate-400'
                  }`}
                >
                  Blocked Rate
                </div>
                <div
                  className={`text-lg min-[1580px]:text-xl font-semibold tabular-nums leading-tight ${
                    isLight ? 'text-[#C93B3B]' : 'text-rose-400'
                  }`}
                >
                  {blockSlice}%
                </div>
                <div
                  className={`text-[9px] min-[1580px]:text-[10px] ${
                    isLight ? 'text-[#B9382D]' : 'text-rose-400/80'
                  }`}
                >
                  Mitigated
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mode 2: Full Interception Activity Chart */}
        {centerMode === 'activity' && (
          <div className="w-full sm:pr-12">
            <InterceptionActivityCard
              data={summary.activitySeries}
              totalCalls={summary.interceptedCalls}
              timeframe={timeframe}
            />
          </div>
        )}

        {/* Mode 3: Agent Threat Heatmap */}
        {centerMode === 'heatmap' && (
          <div className="w-full sm:pr-12">
            <AgentThreatHeatmapCard rows={summary.heatmap} />
          </div>
        )}

        {/* Mode 4: Agent Trust Scores Roster */}
        {centerMode === 'agents' && (
          <div
            className={`w-full sm:pr-12 rounded-2xl border p-5 ${
              isLight
                ? 'bg-white border-[#DCE3DB]'
                : 'bg-[#111417] border-[#1E2429]'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2
                  className={`text-sm font-semibold ${
                    isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                  }`}
                >
                  Acme Global Agent Trust Scores
                </h2>
                <p
                  className={`text-xs ${
                    isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
                  }`}
                >
                  Live Zero Trust reputation across 5 registered MCP nodes
                </p>
              </div>
              <span
                className={`text-xs font-mono ${
                  isLight ? 'text-[#2E6B47]' : 'text-emerald-400'
                }`}
              >
                5/5 ACTIVE
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {agents.map((ag) => (
                <div
                  key={ag.id}
                  className={`rounded-xl border p-3 flex items-center justify-between ${
                    isLight
                      ? 'bg-[#F5F7F4] border-[#E3E8E2]'
                      : 'bg-[#0C0F12] border-[#1E2429]'
                  }`}
                >
                  <div>
                    <div
                      className={`text-xs font-semibold ${
                        isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {ag.name}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        isLight ? 'text-[#5C655D]' : 'text-slate-400'
                      }`}
                    >
                      {ag.tier} · {ag.toolCount} tools
                    </div>
                  </div>
                  <div
                    className={`text-lg font-semibold font-mono tabular-nums ${
                      isLight ? 'text-[#0F766E]' : 'text-cyan-300'
                    }`}
                  >
                    {ag.trustScore}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>

        {/* Integrated Agent Trust Scores Panel Inside Simulate Policy Check Box */}
        <AgentTrustScoresCard
          embedded
          agents={agents}
          selectedAgentScope={selectedAgentScope}
          onSelectAgentScope={onSelectAgentScope}
        />
      </div>
    </div>
  );
};
