import React from 'react';
import { Check, Eye } from 'lucide-react';
import type { ToolCallEvent } from '../types/broker';
import { DecisionBadge, ResourceBadge } from './DecisionBadge';

interface LiveStreamTableCardProps {
  events: ToolCallEvent[];
  onInspectEvent: (event: ToolCallEvent) => void;
  onApproveStepUp: (eventId: string) => void;
  onViewAllStream: () => void;
}

export const LiveStreamTableCard: React.FC<LiveStreamTableCardProps> = ({
  events,
  onInspectEvent,
  onApproveStepUp,
  onViewAllStream,
}) => {
  const visibleEvents = events.slice(0, 7);

  return (
    <section className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex flex-col">
      <div className="flex items-center justify-between gap-3 mb-3.5">
        <div>
          <h2 className="text-[15px] font-semibold text-[#F8FAFC] tracking-tight">
            Live MCP Interception Stream
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Click any invocation to inspect payload, policy rule, and SHA-256 hash
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAllStream}
          className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
        >
          Full Stream →
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse table-fixed">
          <thead>
            <tr className="border-b border-[#1E2429] text-[10px] font-medium uppercase tracking-wider text-slate-500">
              <th className="py-2 pr-2 w-[56px] font-medium">Time</th>
              <th className="py-2 pr-2 w-[64px] font-medium">Agent</th>
              <th className="py-2 pr-2 font-medium">Tool Call</th>
              <th className="py-2 pr-2 w-[78px] font-medium">Resource</th>
              <th className="py-2 pr-2 w-[82px] font-medium">Decision</th>
              <th className="py-2 w-[66px] text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1F24]/80 text-[11px]">
            {visibleEvents.map((ev) => {
              const isPendingStepUp =
                ev.decision === 'STEP_UP_VALIDATION' &&
                ev.stepUpStatus !== 'APPROVED' &&
                ev.stepUpStatus !== 'DENIED';

              return (
                <tr
                  key={ev.id}
                  onClick={() => onInspectEvent(ev)}
                  className="hover:bg-white/[0.025] cursor-pointer transition-colors group"
                >
                  <td className="py-2.5 pr-2 font-mono text-[10px] text-slate-400 tabular-nums whitespace-nowrap">
                    {ev.displayTime.slice(0, 5)}
                  </td>
                  <td className="py-2.5 pr-2 text-slate-200 font-medium truncate">
                    {ev.agentName.replace(' Agent', '')}
                  </td>
                  <td className="py-2.5 pr-2 font-mono text-[10px] text-cyan-300/90 truncate">
                    {ev.toolName}()
                  </td>
                  <td className="py-2.5 pr-2">
                    <ResourceBadge level={ev.resourceLevel} compact />
                  </td>
                  <td className="py-2.5 pr-2">
                    <DecisionBadge decision={ev.decision} compact />
                  </td>
                  <td
                    className="py-2.5 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isPendingStepUp ? (
                      <button
                        type="button"
                        onClick={() => onApproveStepUp(ev.id)}
                        className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[10px] font-medium transition-colors"
                      >
                        <Check className="w-2.5 h-2.5" />
                        Approve
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onInspectEvent(ev)}
                        aria-label={`Inspect ${ev.toolName}`}
                        className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-[#181D22] hover:bg-[#222930] text-slate-300 text-[10px] font-medium transition-colors"
                      >
                        <Eye className="w-2.5 h-2.5" />
                        Inspect
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
