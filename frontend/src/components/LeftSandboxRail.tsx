import React from 'react';
import { ChevronRight, Plus, Shield, ShieldCheck } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type {
  AgentId,
  AgentStatus,
  McpTool,
  ResourceLevel,
  ToolCallEvent,
} from '../types/broker';

interface LeftSandboxRailProps {
  agents: AgentStatus[];
  tools: McpTool[];
  events: ToolCallEvent[];
  selectedAgentScope: 'all' | AgentId;
  onSelectAgentScope: (scope: 'all' | AgentId) => void;
  totalCalls: number;
  blockedCalls: number;
  onOpenLiveStream: () => void;
  onOpenPolicyEngine: () => void;
  onEvaluateTestAction: () => void;
}

const WAVEFORM_BARS = [
  14, 18, 22, 16, 26, 36, 48, 66, 84, 96, 78, 92, 68, 52, 34, 24, 28, 20, 16,
  14,
];

export const LeftSandboxRail: React.FC<LeftSandboxRailProps> = ({
  agents,
  tools,
  events,
  selectedAgentScope,
  onSelectAgentScope,
  totalCalls,
  blockedCalls,
  onOpenLiveStream,
  onOpenPolicyEngine,
  onEvaluateTestAction,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const scopedTools =
    selectedAgentScope === 'all'
      ? tools
      : tools.filter((t) => t.agentId === selectedAgentScope);

  const countByResource = (level: ResourceLevel) => {
    const toolCount = scopedTools.filter((t) => t.resourceLevel === level).length;
    const eventCount = events.filter(
      (e) =>
        e.resourceLevel === level &&
        (selectedAgentScope === 'all' || e.agentId === selectedAgentScope)
    ).length;
    return toolCount * 4 + eventCount;
  };

  const allowRate = Math.max(40, Math.round(totalCalls / 10));
  const interceptRate = Math.max(12, blockedCalls * 4);

  return (
    <section
      aria-label="Sentinel Sandbox, Mitigated Threat Frequency, and MCP Security Broker"
      className="w-full grid grid-cols-1 md:grid-cols-3 items-stretch gap-4 min-w-0"
    >
      {/* Box 1: Sentinel Sandbox Scope & Resource Classification */}
      <div
        className={`rounded-3xl border p-4 flex flex-col justify-between space-y-3 min-w-0 ${
          isLight
            ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
            : 'bg-[#111417] border-[#1E2429]'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-2xl border flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-[#E9F2EA] border-[#CCE0CE]'
                : 'bg-emerald-500/12 border-emerald-500/25'
            }`}
          >
            <Shield
              className={`w-4 h-4 ${
                isLight ? 'text-[#2E6B47]' : 'text-emerald-400'
              }`}
            />
          </div>
          <div className="min-w-0">
            <h2
              className={`text-[14px] font-semibold leading-tight ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              Sentinel Sandbox
            </h2>
            <div
              className={`text-[11px] mt-0.5 ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              Status:{' '}
              <span
                className={`font-semibold ${
                  isLight ? 'text-[#2E6B47]' : 'text-emerald-400'
                }`}
              >
                ACTIVE
              </span>{' '}
              · Acme Global
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="sandbox-scope-select"
            className={`block text-[11px] font-medium mb-1 ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            Inspect Live Agent Rule Scope
          </label>
          <select
            id="sandbox-scope-select"
            value={selectedAgentScope}
            onChange={(e) =>
              onSelectAgentScope(e.target.value as 'all' | AgentId)
            }
            className={`w-full rounded-xl border px-3 py-1.5 text-xs font-medium focus:outline-none ${
              isLight
                ? 'bg-[#F6F8F5] border-[#DCE3DB] text-[#181A18] focus:border-[#2E6B47]'
                : 'bg-[#0C0F12] border-[#1E2429] text-[#F8FAFC] focus:border-cyan-400'
            }`}
          >
            <option value="all">All Active Agents (5 MCP Nodes)</option>
            {agents.map((ag) => (
              <option key={ag.id} value={ag.id}>
                {ag.name} ({ag.toolCount} Tools)
              </option>
            ))}
          </select>
        </div>

        {/* Agent Scope Chips */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onSelectAgentScope('all')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
              selectedAgentScope === 'all'
                ? isLight
                  ? 'bg-[#181A18] text-white font-semibold'
                  : 'bg-[#F8FAFC] text-[#080A0C] font-semibold'
                : isLight
                ? 'bg-[#EDF2EC] text-[#454D46] hover:bg-[#E1E8DF]'
                : 'bg-[#181D22] text-slate-300 hover:bg-[#20272E]'
            }`}
          >
            All
          </button>
          {agents.map((ag) => {
            const active = selectedAgentScope === ag.id;
            return (
              <button
                key={ag.id}
                type="button"
                onClick={() => onSelectAgentScope(ag.id)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                  active
                    ? isLight
                      ? 'bg-[#DCECE0] text-[#1F5E3B] border border-[#A9CEB2]'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : isLight
                    ? 'bg-[#EDF2EC] text-[#454D46] hover:bg-[#E1E8DF] border border-transparent'
                    : 'bg-[#181D22] text-slate-300 hover:bg-[#20272E] border border-transparent'
                }`}
              >
                {ag.shortName}
              </button>
            );
          })}
        </div>

        {/* 2x2 Resource Classification Counts */}
        <div className="grid grid-cols-2 gap-1.5">
          <div
            className={`rounded-xl border px-2.5 py-1.5 flex items-center justify-between ${
              isLight
                ? 'bg-[#F5F7F4] border-[#E3E8E2]'
                : 'bg-[#0C0F12] border-[#1A1F24]'
            }`}
          >
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] ${
                isLight ? 'text-[#363E37]' : 'text-slate-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isLight ? 'bg-emerald-600' : 'bg-emerald-400'
                }`}
              />
              Public
            </span>
            <span
              className={`text-xs font-semibold font-mono tabular-nums ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              {countByResource('Public')}
            </span>
          </div>
          <div
            className={`rounded-xl border px-2.5 py-1.5 flex items-center justify-between ${
              isLight
                ? 'bg-[#F5F7F4] border-[#E3E8E2]'
                : 'bg-[#0C0F12] border-[#1A1F24]'
            }`}
          >
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] ${
                isLight ? 'text-[#363E37]' : 'text-slate-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isLight ? 'bg-amber-500' : 'bg-amber-400'
                }`}
              />
              Internal
            </span>
            <span
              className={`text-xs font-semibold font-mono tabular-nums ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              {countByResource('Internal')}
            </span>
          </div>
          <div
            className={`rounded-xl border px-2.5 py-1.5 flex items-center justify-between ${
              isLight
                ? 'bg-[#F5F7F4] border-[#E3E8E2]'
                : 'bg-[#0C0F12] border-[#1A1F24]'
            }`}
          >
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] ${
                isLight ? 'text-[#363E37]' : 'text-slate-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isLight ? 'bg-orange-500' : 'bg-orange-400'
                }`}
              />
              Confidential
            </span>
            <span
              className={`text-xs font-semibold font-mono tabular-nums ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              {countByResource('Confidential')}
            </span>
          </div>
          <div
            className={`rounded-xl border px-2.5 py-1.5 flex items-center justify-between ${
              isLight
                ? 'bg-[#F5F7F4] border-[#E3E8E2]'
                : 'bg-[#0C0F12] border-[#1A1F24]'
            }`}
          >
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] ${
                isLight ? 'text-[#363E37]' : 'text-slate-300'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Restricted
            </span>
            <span
              className={`text-xs font-semibold font-mono tabular-nums ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              {countByResource('Restricted')}
            </span>
          </div>
        </div>

        {/* Footer Policy Status */}
        <div
          className={`pt-2 border-t flex items-center justify-between text-xs ${
            isLight ? 'border-[#E5EAE4]' : 'border-[#1A1F24]'
          }`}
        >
          <div>
            <div
              className={`text-[10px] ${
                isLight ? 'text-[#727B73]' : 'text-slate-500'
              }`}
            >
              Active Policy
            </div>
            <div
              className={`font-mono font-semibold mt-0.5 ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              ZT-GLOBAL-01
            </div>
          </div>
          <div className="text-right">
            <div
              className={`text-[10px] ${
                isLight ? 'text-[#727B73]' : 'text-slate-500'
              }`}
            >
              Enforcement
            </div>
            <div
              className={`inline-flex items-center gap-1 font-medium mt-0.5 ${
                isLight ? 'text-[#2E6B47]' : 'text-emerald-400'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Enforcing
            </div>
          </div>
        </div>
      </div>

      {/* Box 2: Mitigated Threat Frequency (Symmetrical Waveform Intercept Graph) */}
      <div
        className={`rounded-3xl border p-4 flex flex-col justify-between gap-3 min-w-0 ${
          isLight
            ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
            : 'bg-[#111417] border-[#1E2429]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2
              className={`text-[14px] font-semibold ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              Mitigated Threat Frequency
            </h2>
            <p
              className={`text-[11px] mt-0.5 ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              Live · real-time broker stream
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLiveStream}
            aria-label="Open full interception stream"
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
              isLight
                ? 'bg-[#F5F7F4] border-[#DCE3DB] hover:border-[#AEB9AC] text-[#353C36]'
                : 'bg-[#0C0F12] border-[#1E2429] hover:border-slate-600 text-slate-300'
            }`}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Symmetrical Capsule Bar Waveform */}
        <div
          aria-label="Threat frequency waveform"
          className="h-14 flex items-center justify-between gap-1 px-1"
        >
          {WAVEFORM_BARS.map((heightPct, i) => {
            const isHot = i >= 6 && i <= 13;
            const isPeak = i >= 8 && i <= 11;
            return (
              <span
                key={i}
                className={`w-1 rounded-full transition-all duration-300 ${
                  isLight
                    ? isPeak
                      ? 'bg-[#D94E41]'
                      : isHot
                      ? 'bg-[#E58D67]'
                      : 'bg-[#D5DBD4]'
                    : isPeak
                    ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.55)]'
                    : isHot
                    ? 'bg-amber-400/90'
                    : 'bg-slate-600/70'
                }`}
                style={{ height: `${Math.max(10, Math.round((heightPct / 100) * 52))}px` }}
              />
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span
              className={`text-2xl min-[1380px]:text-[28px] font-semibold tabular-nums leading-none ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              {totalCalls.toLocaleString()}
            </span>
            <span
              className={`text-[11px] ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              Interceptions
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full border text-[10px] font-medium tabular-nums whitespace-nowrap shrink-0 ${
              isLight
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
            }`}
          >
            +{blockedCalls} blocked
          </span>
        </div>
      </div>

      {/* Box 3: MCP Security Broker Throughput */}
      <div
        className={`rounded-3xl border p-4 flex flex-col justify-between gap-2.5 min-w-0 ${
          isLight
            ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
            : 'bg-[#111417] border-[#1E2429]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2
              className={`text-[14px] font-semibold ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              MCP Security Broker
            </h2>
            <p
              className={`text-[11px] mt-0.5 ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              Continuous connection check · Today
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPolicyEngine}
            aria-label="Open Policy Engine"
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
              isLight
                ? 'bg-[#F5F7F4] border-[#DCE3DB] hover:border-[#AEB9AC] text-[#353C36]'
                : 'bg-[#0C0F12] border-[#1E2429] hover:border-slate-600 text-slate-300'
            }`}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-baseline gap-1.5">
          <span
            className={`text-[28px] font-semibold tabular-nums leading-none ${
              isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
            }`}
          >
            {allowRate}
          </span>
          <span
            className={`text-base font-medium tabular-nums ${
              isLight ? 'text-[#6E776F]' : 'text-slate-400'
            }`}
          >
            /{interceptRate}
          </span>
          <span
            className={`text-xs ml-1 ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            msgs/sec
          </span>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span
            className={`text-[10px] font-medium tracking-wider ${
              isLight ? 'text-[#5C655D]' : 'text-slate-400'
            }`}
          >
            ALLOW / INTERCEPT
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
              isLight
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
            }`}
          >
            Healthy
          </span>
        </div>

        {/* 0–200 msg/s Tick Gauge Ruler */}
        <div className="pt-1 space-y-1">
          <div
            aria-hidden="true"
            className="flex items-center justify-between px-0.5"
          >
            {Array.from({ length: 29 }).map((_, idx) => {
              const markerIdx = Math.min(
                28,
                Math.max(4, Math.round((Math.min(allowRate, 200) / 200) * 28))
              );
              const isMarker = idx === markerIdx;
              const isActive = idx < markerIdx;
              return (
                <span
                  key={idx}
                  className={`rounded-full ${
                    isMarker
                      ? isLight
                        ? 'w-[2.5px] h-4 bg-[#D94E41]'
                        : 'w-[2.5px] h-4 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]'
                      : isActive
                      ? isLight
                        ? 'w-[1.5px] h-2.5 bg-[#5C655D]'
                        : 'w-[1.5px] h-2.5 bg-slate-400'
                      : isLight
                      ? 'w-[1.5px] h-2.5 bg-[#D4DAD3]'
                      : 'w-[1.5px] h-2.5 bg-slate-700'
                  }`}
                />
              );
            })}
          </div>
          <div
            className={`flex items-center justify-between text-[10px] font-mono ${
              isLight ? 'text-[#727B73]' : 'text-slate-500'
            }`}
          >
            <span>0</span>
            <span>200 msg/s</span>
          </div>
        </div>

        {/* Evaluate Test Action + Quick Add */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onEvaluateTestAction}
            className={`flex-1 py-2 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
              isLight
                ? 'bg-[#181A18] hover:bg-[#2B302B] text-white'
                : 'bg-[#F8FAFC] hover:bg-slate-200 text-[#080A0C]'
            }`}
          >
            Evaluate Test Action
          </button>
          <button
            type="button"
            onClick={onEvaluateTestAction}
            aria-label="Run quick test interception"
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
              isLight
                ? 'bg-[#181A18] hover:bg-[#2B302B] border-[#181A18] text-white'
                : 'bg-[#181D22] hover:bg-[#222930] border-[#262E36] text-[#F8FAFC]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
