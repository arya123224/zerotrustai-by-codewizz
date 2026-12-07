import React, { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type {
  AgentStatus,
  DecisionType,
  PolicyRule,
  ResourceLevel,
} from '../../types/broker';
import { DecisionBadge, ResourceBadge } from '../DecisionBadge';

interface PolicyEngineViewProps {
  agents: AgentStatus[];
  policies: PolicyRule[];
  onUpdatePolicy: (ruleId: string, patch: Partial<PolicyRule>) => Promise<void>;
}

const RESOURCE_LEVELS: ResourceLevel[] = [
  'Public',
  'Internal',
  'Confidential',
  'Restricted',
];

const DECISION_CYCLE: DecisionType[] = [
  'ALLOW',
  'ALLOW_WITH_MONITORING',
  'STEP_UP_VALIDATION',
  'BLOCK',
];

export const PolicyEngineView: React.FC<PolicyEngineViewProps> = ({
  agents,
  policies,
  onUpdatePolicy,
}) => {
  const [selectedRuleId, setSelectedRuleId] = useState<string>(
    policies[0]?.id ?? ''
  );

  const selectedRule =
    policies.find((p) => p.id === selectedRuleId) ?? policies[0];

  const cycleDecision = (rule: PolicyRule) => {
    const idx = DECISION_CYCLE.indexOf(rule.defaultDecision);
    const next = DECISION_CYCLE[(idx + 1) % DECISION_CYCLE.length];
    onUpdatePolicy(rule.id, {
      defaultDecision: next,
      requireMfaStepUp: next === 'STEP_UP_VALIDATION' || next === 'BLOCK',
    });
    setSelectedRuleId(rule.id);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">
              Zero Trust RBAC / ABAC Policy Engine
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Click any Agent × Resource cell to cycle enforcement policy, or fine-tune MFA Step-Up and injection scanning rules below.
            </p>
          </div>
        </div>
      </div>

      {/* 5 Agents x 4 Resource Levels Matrix */}
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#1E2429] text-xs text-slate-400">
              <th className="py-3 pr-4 font-medium">AI Agent</th>
              {RESOURCE_LEVELS.map((lvl) => (
                <th key={lvl} className="py-3 px-3 font-medium">
                  <ResourceBadge level={lvl} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1F24]">
            {agents.map((agent) => (
              <tr key={agent.id} className="hover:bg-white/[0.015]">
                <td className="py-4 pr-4">
                  <div className="text-xs font-semibold text-[#F8FAFC]">
                    {agent.name}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Trust {agent.trustScore}% · {agent.toolCount} tools
                  </div>
                </td>
                {RESOURCE_LEVELS.map((lvl) => {
                  const rule = policies.find(
                    (p) => p.agentId === agent.id && p.resourceLevel === lvl
                  );
                  if (!rule) return <td key={lvl} className="py-4 px-3" />;
                  const isSelected = selectedRule?.id === rule.id;

                  return (
                    <td key={lvl} className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => cycleDecision(rule)}
                        aria-label={`${agent.name} ${lvl} policy: ${rule.defaultDecision}. Click to change.`}
                        className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                          isSelected
                            ? 'bg-[#171E24] border-cyan-500/50'
                            : 'bg-[#0C0F12] border-[#1E2429] hover:border-slate-600'
                        }`}
                      >
                        <DecisionBadge decision={rule.defaultDecision} compact />
                        <div className="text-[10px] font-mono text-slate-500 mt-1.5">
                          {rule.maxCallsPerMinute > 0
                            ? `${rule.maxCallsPerMinute} req/min`
                            : '0 req/min (Locked)'}
                        </div>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Selected Cell Attribute Controls (ABAC) */}
      {selectedRule && (
        <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#F8FAFC]">
                ABAC Guardrails —{' '}
                {agents.find((a) => a.id === selectedRule.agentId)?.name} ×{' '}
                {selectedRule.resourceLevel}
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Changes take effect immediately on incoming MCP tool calls and Attack Simulator evaluations.
              </p>
            </div>
            <DecisionBadge decision={selectedRule.defaultDecision} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#0C0F12] border border-[#1E2429] p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-slate-200">
                  Require MFA Step-Up
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Pause execution for SecOps operator approval
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={selectedRule.requireMfaStepUp}
                onClick={() =>
                  onUpdatePolicy(selectedRule.id, {
                    requireMfaStepUp: !selectedRule.requireMfaStepUp,
                  })
                }
                className={`w-10 h-5 rounded-full transition-colors p-0.5 ${
                  selectedRule.requireMfaStepUp ? 'bg-amber-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    selectedRule.requireMfaStepUp ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="rounded-xl bg-[#0C0F12] border border-[#1E2429] p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-slate-200">
                  Prompt Injection Scan
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Inspect arguments and prompt context before dispatch
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={selectedRule.inspectPromptInjection}
                onClick={() =>
                  onUpdatePolicy(selectedRule.id, {
                    inspectPromptInjection: !selectedRule.inspectPromptInjection,
                  })
                }
                className={`w-10 h-5 rounded-full transition-colors p-0.5 ${
                  selectedRule.inspectPromptInjection
                    ? 'bg-emerald-500'
                    : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    selectedRule.inspectPromptInjection
                      ? 'translate-x-5'
                      : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="rounded-xl bg-[#0C0F12] border border-[#1E2429] p-4">
              <label
                htmlFor="policy-decision-select"
                className="block text-xs font-medium text-slate-200 mb-1.5"
              >
                Default Outcome
              </label>
              <select
                id="policy-decision-select"
                value={selectedRule.defaultDecision}
                onChange={(e) =>
                  onUpdatePolicy(selectedRule.id, {
                    defaultDecision: e.target.value as DecisionType,
                  })
                }
                className="w-full rounded-lg bg-[#080A0C] border border-[#1E2429] px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:outline-none focus:border-cyan-400"
              >
                {DECISION_CYCLE.map((d) => (
                  <option key={d} value={d}>
                    {d.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
