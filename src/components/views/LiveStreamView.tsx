import React, { useMemo, useState } from 'react';
import { Check, Eye, Pause, Play, Search, ShieldBan } from 'lucide-react';
import type { DecisionType, ResourceLevel, ToolCallEvent } from '../../types/broker';
import { DecisionBadge, ResourceBadge } from '../DecisionBadge';

interface LiveStreamViewProps {
  events: ToolCallEvent[];
  streamPaused: boolean;
  onTogglePause: () => void;
  onInspectEvent: (event: ToolCallEvent) => void;
  onStepUpDecision: (eventId: string, approved: boolean) => void;
  onClearUnread: () => void;
}

export const LiveStreamView: React.FC<LiveStreamViewProps> = ({
  events,
  streamPaused,
  onTogglePause,
  onInspectEvent,
  onStepUpDecision,
  onClearUnread,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState<'ALL' | DecisionType>('ALL');
  const [resourceFilter, setResourceFilter] = useState<'ALL' | ResourceLevel>('ALL');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (decisionFilter !== 'ALL' && ev.decision !== decisionFilter) return false;
      if (resourceFilter !== 'ALL' && ev.resourceLevel !== resourceFilter) return false;
      if (!q) return true;
      return (
        ev.toolName.toLowerCase().includes(q) ||
        ev.agentName.toLowerCase().includes(q) ||
        ev.triggeredRule.toLowerCase().includes(q) ||
        ev.promptSnippet.toLowerCase().includes(q)
      );
    });
  }, [events, searchQuery, decisionFilter, resourceFilter]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Live MCP Interception Stream
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Real-time inspection feed of all intercepted agent tool calls across Acme Global.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClearUnread}
            className="px-3 py-1.5 rounded-lg bg-[#0C0F12] border border-[#1E2429] hover:border-slate-600 text-xs text-slate-300 transition-colors"
          >
            Mark Alerts Read
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              streamPaused
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30'
            }`}
          >
            {streamPaused ? (
              <>
                <Play className="w-3.5 h-3.5" />
                Resume Stream
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause Stream
              </>
            )}
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Filter interception stream"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by agent, tool name, rule, or prompt..."
              className="w-full rounded-lg bg-[#080A0C] border border-[#1E2429] pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <select
            aria-label="Filter by decision"
            value={decisionFilter}
            onChange={(e) => setDecisionFilter(e.target.value as 'ALL' | DecisionType)}
            className="rounded-lg bg-[#080A0C] border border-[#1E2429] px-3 py-2 text-xs text-[#F8FAFC]"
          >
            <option value="ALL">All Decisions</option>
            <option value="ALLOW">ALLOW</option>
            <option value="ALLOW_WITH_MONITORING">ALLOW WITH MONITORING</option>
            <option value="STEP_UP_VALIDATION">STEP-UP VALIDATION</option>
            <option value="BLOCK">BLOCK</option>
          </select>

          <select
            aria-label="Filter by resource level"
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value as 'ALL' | ResourceLevel)}
            className="rounded-lg bg-[#080A0C] border border-[#1E2429] px-3 py-2 text-xs text-[#F8FAFC]"
          >
            <option value="ALL">All Resources</option>
            <option value="Public">Public</option>
            <option value="Internal">Internal</option>
            <option value="Confidential">Confidential</option>
            <option value="Restricted">Restricted</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E2429] text-[11px] font-medium text-slate-500">
                <th className="py-2.5 pr-3">Time</th>
                <th className="py-2.5 pr-3">Agent</th>
                <th className="py-2.5 pr-3">Tool Call</th>
                <th className="py-2.5 pr-3">Resource</th>
                <th className="py-2.5 pr-3">Score</th>
                <th className="py-2.5 pr-3">Decision</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1F24] text-xs">
              {filtered.map((ev) => {
                const isPending =
                  ev.decision === 'STEP_UP_VALIDATION' &&
                  ev.stepUpStatus !== 'APPROVED' &&
                  ev.stepUpStatus !== 'DENIED';
                return (
                  <tr
                    key={ev.id}
                    onClick={() => onInspectEvent(ev)}
                    className="hover:bg-white/[0.025] cursor-pointer"
                  >
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                      {ev.displayTime}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-200 whitespace-nowrap">
                      {ev.agentName}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-cyan-300 whitespace-nowrap">
                      {ev.toolName}()
                    </td>
                    <td className="py-2.5 pr-3">
                      <ResourceBadge level={ev.resourceLevel} />
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] tabular-nums text-slate-300">
                      {ev.threatScore}
                    </td>
                    <td className="py-2.5 pr-3">
                      <DecisionBadge decision={ev.decision} />
                    </td>
                    <td
                      className="py-2.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        {isPending && (
                          <>
                            <button
                              type="button"
                              onClick={() => onStepUpDecision(ev.id, true)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px]"
                            >
                              <Check className="w-3 h-3" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => onStepUpDecision(ev.id, false)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[11px]"
                            >
                              <ShieldBan className="w-3 h-3" />
                              Deny
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onInspectEvent(ev)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#181D22] text-slate-300 text-[11px]"
                        >
                          <Eye className="w-3 h-3" />
                          Inspect
                        </button>
                      </div>
                    </td>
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
