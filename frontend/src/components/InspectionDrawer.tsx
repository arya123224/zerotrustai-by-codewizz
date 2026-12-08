import React from 'react';
import { Check, ShieldBan, X } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { ToolCallEvent } from '../types/broker';
import { DecisionBadge, ResourceBadge } from './DecisionBadge';

interface InspectionDrawerProps {
  event: ToolCallEvent | null;
  onClose: () => void;
  onStepUpDecision: (eventId: string, approved: boolean) => void;
}

export const InspectionDrawer: React.FC<InspectionDrawerProps> = ({
  event,
  onClose,
  onStepUpDecision,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  if (!event) return null;

  const isPendingStepUp =
    event.decision === 'STEP_UP' &&
    event.stepUpStatus !== 'APPROVED' &&
    event.stepUpStatus !== 'DENIED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${event.toolName}`}
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        className={`fixed inset-0 backdrop-blur-xs ${
          isLight ? 'bg-[#181A18]/30' : 'bg-black/65'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative z-10 w-full max-w-lg border-l h-full overflow-y-auto p-6 flex flex-col gap-5 shadow-2xl ${
          isLight
            ? 'bg-[#F7F9F6] border-[#DCE3DB]'
            : 'bg-[#0C0F12] border-[#1E2429]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-start justify-between gap-4 border-b pb-4 ${
            isLight ? 'border-[#E2E7E1]' : 'border-[#1A1F24]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <DecisionBadge decision={event.decision} />
              <ResourceBadge level={event.resourceLevel} />
              <span
                className={`text-xs font-mono ${
                  isLight ? 'text-[#5C655D]' : 'text-slate-400'
                }`}
              >
                Block #{event.blockNumber}
              </span>
            </div>
            <h2
              className={`text-base font-semibold font-mono mt-2.5 ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              {event.toolName}()
            </h2>
            <p
              className={`text-xs mt-0.5 ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              {event.agentName} · {event.timestamp}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspection drawer"
            className={`p-2 rounded-lg border transition-colors ${
              isLight
                ? 'bg-white border-[#DCE3DB] text-[#5C655D] hover:text-[#181A18]'
                : 'bg-[#111417] border-[#1E2429] text-slate-400 hover:text-white'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Threat Score & Latency */}
        <div className="grid grid-cols-2 gap-3">
          <div
            className={`rounded-xl border p-3.5 ${
              isLight
                ? 'bg-white border-[#E2E7E1]'
                : 'bg-[#111417] border-[#1E2429]'
            }`}
          >
            <div
              className={`text-[11px] ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              Threat Score
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span
                className={`text-xl font-semibold font-mono tabular-nums ${
                  event.threatScore >= 80
                    ? isLight
                      ? 'text-[#C93B3B]'
                      : 'text-rose-400'
                    : event.threatScore >= 50
                    ? isLight
                      ? 'text-amber-700'
                      : 'text-amber-400'
                    : isLight
                    ? 'text-[#1F6E4A]'
                    : 'text-emerald-400'
                }`}
              >
                {event.threatScore}/100
              </span>
            </div>
            <div
              className={`h-1.5 w-full rounded-full mt-2 overflow-hidden ${
                isLight ? 'bg-[#E5EAE4]' : 'bg-[#1B2127]'
              }`}
            >
              <div
                className={`h-full rounded-full ${
                  event.threatScore >= 80
                    ? 'bg-rose-500'
                    : event.threatScore >= 50
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${event.threatScore}%` }}
              />
            </div>
          </div>

          <div
            className={`rounded-xl border p-3.5 ${
              isLight
                ? 'bg-white border-[#E2E7E1]'
                : 'bg-[#111417] border-[#1E2429]'
            }`}
          >
            <div
              className={`text-[11px] ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              Broker Latency
            </div>
            <div
              className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
                isLight ? 'text-[#6D28D9]' : 'text-violet-300'
              }`}
            >
              {event.latencyMs}ms
            </div>
            <div
              className={`text-[11px] mt-2 font-mono ${
                isLight ? 'text-[#727B73]' : 'text-slate-500'
              }`}
            >
              Event {event.id}
            </div>
          </div>
        </div>

        {/* Triggered Rule & Explanation */}
        <div
          className={`rounded-xl border p-4 space-y-2 ${
            isLight
              ? 'bg-white border-[#E2E7E1]'
              : 'bg-[#111417] border-[#1E2429]'
          }`}
        >
          <div
            className={`text-[11px] font-semibold tracking-wider ${
              isLight ? 'text-[#5C655D]' : 'text-slate-400'
            }`}
          >
            TRIGGERED POLICY RULE
          </div>
          <div
            className={`text-xs font-mono ${
              isLight ? 'text-[#0F766E]' : 'text-cyan-300'
            }`}
          >
            {event.triggeredRule}
          </div>
          <p
            className={`text-xs leading-relaxed ${
              isLight ? 'text-[#353C36]' : 'text-slate-300'
            }`}
          >
            {event.explanation}
          </p>
        </div>

        {typeof event.payload?.sanitizedOutput === 'string' && (
          <div
            className={`rounded-xl border p-4 space-y-2 ${
              isLight
                ? 'bg-sky-50 border-sky-200'
                : 'bg-sky-500/10 border-sky-500/30'
            }`}
          >
            <div
              className={`text-[11px] font-semibold tracking-wider ${
                isLight ? 'text-sky-800' : 'text-sky-300'
              }`}
            >
              SANITIZED OUTPUT (INSPECT_OUTPUT) · SESSION TAINTED
            </div>
            <pre
              className={`text-[11px] font-mono whitespace-pre-wrap break-words leading-relaxed ${
                isLight ? 'text-slate-800' : 'text-slate-200'
              }`}
            >
              {event.payload.sanitizedOutput}
            </pre>
          </div>
        )}

        {/* Step-Up Actions */}
        {isPendingStepUp && (
          <div
            className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
              isLight
                ? 'bg-amber-50 border-amber-200'
                : 'bg-amber-500/10 border-amber-500/30'
            }`}
          >
            <div
              className={`text-xs ${
                isLight ? 'text-amber-900' : 'text-amber-200'
              }`}
            >
              Human SecOps validation required to release this MCP call.
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onStepUpDecision(event.id, true)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isLight
                    ? 'bg-[#1F6E4A] hover:bg-[#19593B] text-white'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-[#080A0C]'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                Approve
              </button>
              <button
                type="button"
                onClick={() => onStepUpDecision(event.id, false)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  isLight
                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                    : 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border-rose-500/40'
                }`}
              >
                <ShieldBan className="w-3.5 h-3.5" />
                Deny
              </button>
            </div>
          </div>
        )}

        {/* JSON Payload */}
        <div className="space-y-2">
          <div
            className={`text-[11px] font-semibold tracking-wider ${
              isLight ? 'text-[#5C655D]' : 'text-slate-400'
            }`}
          >
            INTERCEPTED JSON PAYLOAD
          </div>
          <pre
            className={`rounded-xl border p-3.5 text-[11px] font-mono overflow-x-auto leading-relaxed ${
              isLight
                ? 'bg-[#EFF3EE] border-[#DCE3DB] text-[#181A18]'
                : 'bg-[#080A0C] border-[#1E2429] text-slate-300'
            }`}
          >
            {JSON.stringify(event.payload, null, 2)}
          </pre>
        </div>

        {/* Cryptographic Hash Chain */}
        <div
          className={`rounded-xl border p-4 space-y-2.5 ${
            isLight
              ? 'bg-white border-[#E2E7E1]'
              : 'bg-[#111417] border-[#1E2429]'
          }`}
        >
          <div
            className={`text-[11px] font-semibold tracking-wider ${
              isLight ? 'text-[#5C655D]' : 'text-slate-400'
            }`}
          >
            CRYPTOGRAPHIC AUDIT CHAIN (SHA-256)
          </div>
          <div>
            <div
              className={`text-[10px] ${
                isLight ? 'text-[#727B73]' : 'text-slate-500'
              }`}
            >
              Previous Block Hash
            </div>
            <div
              className={`text-[11px] font-mono break-all mt-0.5 ${
                isLight ? 'text-[#4C544D]' : 'text-slate-400'
              }`}
            >
              {event.prevHash}
            </div>
          </div>
          <div>
            <div
              className={`text-[10px] ${
                isLight ? 'text-[#727B73]' : 'text-slate-500'
              }`}
            >
              Current Block Hash
            </div>
            <div
              className={`text-[11px] font-mono break-all mt-0.5 ${
                isLight ? 'text-[#1F5E3B]' : 'text-emerald-400'
              }`}
            >
              {event.currentHash}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
