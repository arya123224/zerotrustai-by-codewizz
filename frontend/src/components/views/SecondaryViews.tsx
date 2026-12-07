import React, { useState } from 'react';
import { Bot, CheckCircle2, Search, Settings, ShieldAlert, Wrench } from 'lucide-react';
import { THREAT_SIGNATURES } from '../../data/sentinelSeedData';
import type {
  AgentId,
  AgentStatus,
  ConnectionMode,
  EvaluationMetric,
  McpTool,
  ThreatSignature,
} from '../../types/broker';
import { DecisionBadge, ResourceBadge } from '../DecisionBadge';

export const AgentsView: React.FC<{
  agents: AgentStatus[];
  tools: McpTool[];
}> = ({ agents, tools }) => {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5">
        <h2 className="text-base font-semibold text-[#F8FAFC]">
          Acme Global AI Agents (5)
        </h2>
        <p className="text-xs text-[#94A3B8] mt-0.5">
          Registered agent identities governed by Sentinel Broker Zero Trust trust scores and tool scopes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {agents.map((agent) => {
          const agentTools = tools.filter((t) => t.agentId === agent.id);
          return (
            <div
              key={agent.id}
              className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#F8FAFC]">
                      {agent.name}
                    </div>
                    <div className="text-xs text-[#94A3B8]">
                      {agent.ownerTeam} · {agent.model}
                    </div>
                  </div>
                </div>
                <span className="text-lg font-semibold font-mono text-cyan-300 tabular-nums">
                  {agent.trustScore}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#0C0F12] border border-[#1A1F24] p-3 text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">Tier</div>
                  <div className="font-medium text-slate-200 mt-0.5">{agent.tier}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Calls</div>
                  <div className="font-mono text-slate-200 tabular-nums mt-0.5">
                    {agent.callsCount}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Blocked</div>
                  <div className="font-mono text-rose-400 tabular-nums mt-0.5">
                    {agent.blockedCount}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-slate-400">
                  Authorized MCP Tools ({agentTools.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {agentTools.map((t) => (
                    <span
                      key={t.id}
                      className="px-2 py-1 rounded-md bg-[#080A0C] border border-[#1E2429] text-[11px] font-mono text-slate-300"
                    >
                      {t.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ToolRegistryView: React.FC<{
  tools: McpTool[];
  agents: AgentStatus[];
  onTestInSimulator: () => void;
}> = ({ tools, agents, onTestInSimulator }) => {
  const [query, setQuery] = useState('');
  const [agentFilter, setAgentFilter] = useState<'ALL' | AgentId>('ALL');

  const filtered = tools.filter((t) => {
    if (agentFilter !== 'ALL' && t.agentId !== agentFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/12 border border-sky-500/25 flex items-center justify-center">
            <Wrench className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">
              MCP Tool Registry ({tools.length})
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Complete catalog of 26 enterprise MCP tools classified by sensitivity tier and Step-Up policy.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onTestInSimulator}
          className="px-3.5 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#38BDF8] text-[#080A0C] text-xs font-semibold transition-colors"
        >
          Test Tool in Simulator
        </button>
      </div>

      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search MCP tools"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 26 MCP tools..."
              className="w-full rounded-lg bg-[#080A0C] border border-[#1E2429] pl-9 pr-3 py-2 text-xs text-[#F8FAFC]"
            />
          </div>

          <select
            aria-label="Filter tools by agent"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value as 'ALL' | AgentId)}
            className="rounded-lg bg-[#080A0C] border border-[#1E2429] px-3 py-2 text-xs text-[#F8FAFC]"
          >
            <option value="ALL">All Agents (26 tools)</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.toolCount})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E2429] text-[11px] font-medium text-slate-500">
                <th className="py-2.5 pr-3">Tool Signature</th>
                <th className="py-2.5 pr-3">Owner Agent</th>
                <th className="py-2.5 pr-3">Resource</th>
                <th className="py-2.5 pr-3">Risk</th>
                <th className="py-2.5 pr-3">Calls</th>
                <th className="py-2.5">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1F24] text-xs">
              {filtered.map((tool) => {
                const owner = agents.find((a) => a.id === tool.agentId);
                return (
                  <tr key={tool.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-cyan-300 whitespace-nowrap">
                      {tool.name}()
                    </td>
                    <td className="py-2.5 pr-3 text-slate-200 whitespace-nowrap">
                      {owner?.name}
                    </td>
                    <td className="py-2.5 pr-3">
                      <ResourceBadge level={tool.resourceLevel} />
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-300 whitespace-nowrap">
                      {tool.riskTier}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-300">
                      {tool.callsToday}
                    </td>
                    <td className="py-2.5 text-slate-400">{tool.description}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const ThreatDetectionView: React.FC = () => {
  const [signatures, setSignatures] =
    useState<ThreatSignature[]>(THREAT_SIGNATURES);

  const toggleSig = (id: string) => {
    setSignatures((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center shrink-0">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Threat Detection & Signature Rules
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Active heuristic and regex inspection pipelines guarding every MCP tool call before execution.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {signatures.map((sig) => (
          <div
            key={sig.id}
            className="rounded-2xl bg-[#111417] border border-[#1E2429] p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xs font-semibold text-[#F8FAFC]">
                  {sig.name}
                </span>
                <span className="text-[11px] text-slate-400">
                  {sig.category} · {sig.severity}
                </span>
                <DecisionBadge decision={sig.action} compact />
              </div>
              <div className="text-[11px] font-mono text-cyan-300/80 truncate">
                {sig.pattern}
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right">
                <div className="text-sm font-mono font-semibold text-[#F8FAFC] tabular-nums">
                  {sig.matches24h}
                </div>
                <div className="text-[10px] text-slate-500">24H MATCHES</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sig.enabled}
                aria-label={`Toggle ${sig.name}`}
                onClick={() => toggleSig(sig.id)}
                className={`w-10 h-5 rounded-full transition-colors p-0.5 ${
                  sig.enabled ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    sig.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const EvaluationView: React.FC<{
  metrics: EvaluationMetric[];
}> = ({ metrics }) => {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Sentinel Benchmark & Evaluation Suite
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Adversarial red-team validation across 250 hidden prompt injection and exfiltration test cases.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {metrics.map((m) => (
          <div
            key={m.id}
            className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 space-y-3"
          >
            <div className="text-xs text-[#94A3B8]">{m.label}</div>
            <div className="text-2xl font-semibold font-mono text-[#F8FAFC] tabular-nums">
              {m.valueText}
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#1B2127] overflow-hidden">
              <div
                className="h-full rounded-full bg-cyan-400"
                style={{ width: `${m.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SettingsView: React.FC<{
  apiBaseUrl: string;
  onChangeApiBaseUrl: (url: string) => void;
  connectionMode: ConnectionMode;
  onChangeConnectionMode: (mode: ConnectionMode) => void;
}> = ({
  apiBaseUrl,
  onChangeApiBaseUrl,
  connectionMode,
  onChangeConnectionMode,
}) => {
  const [draftUrl, setDraftUrl] = useState(apiBaseUrl);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeApiBaseUrl(draftUrl.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
          <Settings className="w-5 h-5 text-slate-300" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Broker Runtime Settings
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Configure FastAPI backend endpoint and WebSocket streaming preferences.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 space-y-4 max-w-2xl"
      >
        <div>
          <label
            htmlFor="api-base-input"
            className="block text-xs font-medium text-[#94A3B8] mb-1.5"
          >
            FastAPI Broker Base URL (leave empty for same-origin /api)
          </label>
          <input
            id="api-base-input"
            type="text"
            value={draftUrl}
            placeholder="Same-origin (/api) or http://localhost:8000"
            onChange={(e) => setDraftUrl(e.target.value)}
            className="w-full rounded-lg bg-[#080A0C] border border-[#1E2429] px-3 py-2 text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-cyan-400"
          />
          <div className="flex flex-wrap gap-2 mt-2">
            <button
              type="button"
              onClick={() => {
                setDraftUrl('');
                onChangeApiBaseUrl('');
              }}
              className="px-2.5 py-1 rounded-md bg-[#0C0F12] border border-[#1E2429] hover:border-cyan-500/40 text-[11px] text-slate-300"
            >
              Use Same-Origin (/api)
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftUrl('http://localhost:8000');
                onChangeApiBaseUrl('http://localhost:8000');
              }}
              className="px-2.5 py-1 rounded-md bg-[#0C0F12] border border-[#1E2429] hover:border-cyan-500/40 text-[11px] text-slate-300"
            >
              Use Localhost (:8000)
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-[#0C0F12] border border-[#1E2429] p-4">
          <div>
            <div className="text-xs font-medium text-slate-200">
              Connection Mode
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Switch between In-Browser Sandbox Engine and Live FastAPI WebSocket
            </div>
          </div>
          <div className="inline-flex rounded-lg bg-[#080A0C] border border-[#1E2429] p-0.5">
            <button
              type="button"
              onClick={() => onChangeConnectionMode('mock')}
              className={`px-3 py-1 rounded-md text-xs font-medium ${
                connectionMode === 'mock'
                  ? 'bg-[#181E24] text-white'
                  : 'text-slate-400'
              }`}
            >
              In-Browser Sandbox
            </button>
            <button
              type="button"
              onClick={() => onChangeConnectionMode('live')}
              className={`px-3 py-1 rounded-md text-xs font-medium ${
                connectionMode === 'live'
                  ? 'bg-[#181E24] text-white'
                  : 'text-slate-400'
              }`}
            >
              Live FastAPI
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#38BDF8] text-[#080A0C] text-xs font-semibold transition-colors"
          >
            Save Configuration
          </button>
          {saved && (
            <span className="text-xs text-emerald-400">
              Configuration updated
            </span>
          )}
        </div>
      </form>
    </div>
  );
};
