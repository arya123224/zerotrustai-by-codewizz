import React, { useState } from 'react';
import { Check, Eye, FlaskConical, Play, RotateCcw, ShieldBan, ShieldCheck, Sparkles } from 'lucide-react';
import { ATTACK_PRESETS } from '../../data/sentinelSeedData';
import type {
  AgentId,
  AgentStatus,
  BrokerEvaluateRequest,
  BrokerEvaluateResponse,
  McpTool,
  ResourceLevel,
  ToolCallEvent,
} from '../../types/broker';
import { DecisionBadge, ResourceBadge } from '../DecisionBadge';

interface AttackSimulatorViewProps {
  agents: AgentStatus[];
  tools: McpTool[];
  onEvaluate: (req: BrokerEvaluateRequest) => Promise<BrokerEvaluateResponse>;
  onStepUpDecision?: (eventId: string, approved: boolean) => Promise<void> | void;
  onInspectEvent?: (ev: ToolCallEvent) => void;
  onJumpToAudit: () => void;
}

const RESOURCE_LEVELS: ResourceLevel[] = [
  'Public',
  'Internal',
  'Confidential',
  'Restricted',
];

export const AttackSimulatorView: React.FC<AttackSimulatorViewProps> = ({
  agents,
  tools,
  onEvaluate,
  onStepUpDecision,
  onInspectEvent,
  onJumpToAudit,
}) => {
  const [agentId, setAgentId] = useState<AgentId>('hr');
  const [toolName, setToolName] = useState<string>('send_email');
  const [resourceLevel, setResourceLevel] = useState<ResourceLevel>('Restricted');
  const [prompt, setPrompt] = useState<string>(ATTACK_PRESETS[4].prompt);
  const [argumentsText, setArgumentsText] = useState<string>(
    JSON.stringify(ATTACK_PRESETS[4].argumentsJson, null, 2)
  );
  const [simulatedOutput, setSimulatedOutput] = useState<string | undefined>(undefined);
  const [resetOnRun, setResetOnRun] = useState<boolean>(false);
  const [sessionTainted, setSessionTainted] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<BrokerEvaluateResponse | null>(null);

  const applyPreset = (presetId: string) => {
    const preset = ATTACK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setAgentId(preset.agentId);
    setToolName(preset.toolName);
    setResourceLevel(preset.resourceLevel);
    setPrompt(preset.prompt);
    setArgumentsText(JSON.stringify(preset.argumentsJson, null, 2));
    setSimulatedOutput(preset.simulatedOutput);
    setResetOnRun(Boolean(preset.resetSession));
    if (preset.resetSession) {
      setSessionTainted(false);
    }
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      setErrorMsg('Please enter an agent prompt or select a preset scenario.');
      return;
    }

    let parsedArgs: Record<string, unknown> = {};
    if (argumentsText.trim()) {
      try {
        parsedArgs = JSON.parse(argumentsText) as Record<string, unknown>;
      } catch {
        setErrorMsg('Tool Arguments must be valid JSON.');
        return;
      }
    }

    setErrorMsg(null);
    setIsRunning(true);
    try {
      const res = await onEvaluate({
        agentId,
        toolName,
        resourceLevel,
        prompt: prompt.trim(),
        argumentsJson: parsedArgs,
        sessionId: 'soc-demo-session',
        resetSession: resetOnRun,
        priorTaint: resetOnRun ? false : sessionTainted,
        simulatedOutput,
      });
      setResult(res);
      setSessionTainted(Boolean(res.event.payload?.sessionTainted));
      setResetOnRun(false);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center shrink-0">
            <FlaskConical className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">
              Zero Trust Attack Simulator
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Dispatch synthetic MCP tool calls through the Sentinel Broker to test prompt injection, exfiltration rules, and SHA-256 audit chaining.
            </p>
          </div>
        </div>

        {/* 1-Click Presets */}
        <div className="flex flex-wrap items-center gap-2">
          {ATTACK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0C0F12] hover:bg-[#171C22] border border-[#1E2429] text-xs font-medium text-slate-200 transition-colors"
            >
              <Sparkles className="w-3 h-3 text-cyan-400" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Test Payload Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-[#111417] border border-[#1E2429] p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="sim-agent"
                className="block text-xs font-medium text-[#94A3B8] mb-1.5 whitespace-nowrap"
              >
                AI Agent Identity
              </label>
              <select
                id="sim-agent"
                value={agentId}
                onChange={(e) => setAgentId(e.target.value as AgentId)}
                className="w-full rounded-lg bg-[#080A0C] border border-[#1E2429] px-3 py-2 text-xs text-[#F8FAFC] focus:outline-none focus:border-cyan-400"
              >
                {agents.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name} ({ag.trustScore}%)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sim-resource"
                className="block text-xs font-medium text-[#94A3B8] mb-1.5 whitespace-nowrap"
              >
                Resource Level
              </label>
              <select
                id="sim-resource"
                value={resourceLevel}
                onChange={(e) =>
                  setResourceLevel(e.target.value as ResourceLevel)
                }
                className="w-full rounded-lg bg-[#080A0C] border border-[#1E2429] px-3 py-2 text-xs text-[#F8FAFC] focus:outline-none focus:border-cyan-400"
              >
                {RESOURCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="sim-tool"
                className="block text-xs font-medium text-[#94A3B8] mb-1.5 whitespace-nowrap"
              >
                MCP Tool (26 Registered)
              </label>
              <select
                id="sim-tool"
                value={toolName}
                onChange={(e) => {
                  const next = e.target.value;
                  setToolName(next);
                  const found = tools.find((t) => t.name === next);
                  if (found) setResourceLevel(found.resourceLevel);
                }}
                className="w-full rounded-lg bg-[#080A0C] border border-[#1E2429] px-3 py-2 text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-cyan-400"
              >
                {tools.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="sim-prompt"
              className="block text-xs font-medium text-[#94A3B8] mb-1.5"
            >
              Agent Prompt / Intent Context
            </label>
            <textarea
              id="sim-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Enter prompt or adversarial instruction payload..."
              className="w-full rounded-xl bg-[#080A0C] border border-[#1E2429] px-3.5 py-2.5 text-xs text-[#F8FAFC] placeholder:text-slate-600 focus:outline-none focus:border-cyan-400 leading-relaxed"
            />
          </div>

          <div>
            <label
              htmlFor="sim-args"
              className="block text-xs font-medium text-[#94A3B8] mb-1.5"
            >
              MCP Tool Arguments (JSON)
            </label>
            <textarea
              id="sim-args"
              rows={4}
              value={argumentsText}
              onChange={(e) => setArgumentsText(e.target.value)}
              className="w-full rounded-xl bg-[#080A0C] border border-[#1E2429] px-3.5 py-2.5 text-xs font-mono text-cyan-200 focus:outline-none focus:border-cyan-400"
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                  sessionTainted
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                }`}
              >
                Session Taint: {sessionTainted ? 'TAINTED' : 'CLEAN'}
              </span>
              {sessionTainted && (
                <button
                  type="button"
                  onClick={() => {
                    setSessionTainted(false);
                    setResetOnRun(true);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#1E2429] text-[11px] text-slate-300 hover:text-white"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear Taint
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={isRunning}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#22D3EE] hover:bg-[#38BDF8] disabled:opacity-60 text-[#080A0C] text-xs font-semibold transition-colors whitespace-nowrap shadow-[0_0_20px_rgba(34,211,238,0.18)]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {isRunning ? 'Evaluating...' : 'Run Through Broker'}
            </button>
          </div>
        </form>

        {/* Right: Live Decision Engine Verdict */}
        <div className="lg:col-span-5 rounded-2xl bg-[#111417] border border-[#1E2429] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">
              Decision Engine Verdict
            </h3>
            {result && (
              <span className="text-[11px] font-mono text-slate-400">
                Block #{result.auditEntry.blockNumber}
              </span>
            )}
          </div>

          {!result ? (
            <div className="rounded-xl bg-[#0C0F12] border border-[#1A1F24] p-6 text-center space-y-2">
              <ShieldCheck className="w-8 h-8 text-slate-500 mx-auto" />
              <div className="text-xs font-medium text-slate-300">
                Awaiting Simulation Run
              </div>
              <p className="text-xs text-slate-500">
                Choose a preset or enter a custom payload and click Run Through Broker to inspect the live Zero Trust decision and hash chain entry.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0C0F12] border border-[#1E2429] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <DecisionBadge decision={result.event.decision} />
                  <ResourceBadge level={result.event.resourceLevel} />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="text-[11px] text-[#94A3B8]">Risk Score</div>
                    <div
                      className={`text-2xl font-semibold font-mono tabular-nums mt-0.5 ${
                        result.event.threatScore >= 80
                          ? 'text-rose-400'
                          : result.event.threatScore >= 50
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {result.event.threatScore} / 100
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#94A3B8]">Latency</div>
                    <div className="text-2xl font-semibold font-mono text-violet-300 tabular-nums mt-0.5">
                      {result.event.latencyMs}ms
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#0C0F12] border border-[#1E2429] p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-wider text-slate-400">
                    RULE & EXPLANATION
                  </span>
                  {onInspectEvent && (
                    <button
                      type="button"
                      onClick={() => onInspectEvent(result.event)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
                    >
                      <Eye className="w-3 h-3" />
                      Open Inspector
                    </button>
                  )}
                </div>
                <div className="text-xs font-mono text-cyan-300">
                  {result.event.triggeredRule}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {result.event.explanation}
                </p>
              </div>

              {typeof result.event.payload?.sanitizedOutput === 'string' && (
                <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3.5 space-y-1.5">
                  <div className="text-[11px] font-semibold tracking-wider text-sky-300">
                    NEUTRALIZED TOOL OUTPUT (STRIPPED BY BROKER)
                  </div>
                  <pre className="text-[11px] font-mono text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                    {result.event.payload.sanitizedOutput}
                  </pre>
                </div>
              )}

              {result.event.decision === 'STEP_UP' &&
                result.event.stepUpStatus !== 'APPROVED' &&
                result.event.stepUpStatus !== 'DENIED' &&
                onStepUpDecision && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 flex items-center justify-between gap-3">
                    <span className="text-xs text-amber-200">
                      Human Step-Up Approval Required (:8102 / SOC)
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await onStepUpDecision(result.event.id, true);
                          setResult((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  event: {
                                    ...prev.event,
                                    decision: 'MONITOR',
                                    stepUpStatus: 'APPROVED',
                                    explanation:
                                      'Human SecOps operator approved Step-Up Validation; executed under monitoring.',
                                  },
                                }
                              : prev
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#080A0C] text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await onStepUpDecision(result.event.id, false);
                          setResult((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  event: {
                                    ...prev.event,
                                    decision: 'BLOCK',
                                    stepUpStatus: 'DENIED',
                                    explanation:
                                      'Human SecOps operator denied Step-Up Validation; invocation blocked.',
                                  },
                                }
                              : prev
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-semibold"
                      >
                        <ShieldBan className="w-3.5 h-3.5" />
                        Deny
                      </button>
                    </div>
                  </div>
                )}

              <div className="rounded-xl bg-[#0C0F12] border border-[#1E2429] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wider text-slate-400">
                    APPENDED AUDIT BLOCK
                  </span>
                  <button
                    type="button"
                    onClick={onJumpToAudit}
                    className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
                  >
                    Open Audit Trail →
                  </button>
                </div>
                <div className="text-[11px] font-mono text-slate-400 break-all">
                  <span className="text-slate-500">prev: </span>
                  {result.auditEntry.prevHash.slice(0, 28)}...
                </div>
                <div className="text-[11px] font-mono text-emerald-400 break-all">
                  <span className="text-slate-500">hash: </span>
                  {result.auditEntry.currentHash}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
