import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import type {
  AuditLogEntry,
  AuditVerifyResult,
  DecisionType,
} from '../../types/broker';
import { DecisionBadge } from '../DecisionBadge';

interface AuditTrailViewProps {
  auditLogs: AuditLogEntry[];
  lastVerifyResult: AuditVerifyResult | null;
  onVerifyChain: () => Promise<AuditVerifyResult>;
}

export const AuditTrailView: React.FC<AuditTrailViewProps> = ({
  auditLogs,
  lastVerifyResult,
  onVerifyChain,
}) => {
  const [query, setQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState<'ALL' | DecisionType>('ALL');
  const [verifying, setVerifying] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (decisionFilter !== 'ALL' && entry.decision !== decisionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.eventId.toLowerCase().includes(q) ||
        entry.agentName.toLowerCase().includes(q) ||
        entry.toolName.toLowerCase().includes(q) ||
        entry.currentHash.toLowerCase().includes(q) ||
        entry.triggeredRule.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, query, decisionFilter]);

  const handleVerify = async () => {
    setVerifying(true);
    try {
      await onVerifyChain();
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Tamper-Evident Audit Trail
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Cryptographically linked SHA-256 event log across {auditLogs.length} recorded MCP blocks.
          </p>
        </div>

        <button
          type="button"
          onClick={handleVerify}
          disabled={verifying}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#38BDF8] text-[#080A0C] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="w-4 h-4" />
          {verifying ? 'Verifying SHA-256 Chain...' : 'Verify Chain Integrity'}
        </button>
      </div>

      {/* Verification Status Banner */}
      {lastVerifyResult && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-3 text-xs ${
            lastVerifyResult.valid
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {lastVerifyResult.valid ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>
              {lastVerifyResult.valid
                ? `SHA-256 Chain Integrity Verified — All ${lastVerifyResult.verifiedCount} audit blocks passed cryptographic continuity checks.`
                : `Hash chain break detected at block index ${lastVerifyResult.brokenIndex}.`}
            </span>
          </div>
          <span className="font-mono text-[11px] opacity-80">
            Checked {new Date(lastVerifyResult.checkedAt).toLocaleTimeString()}
          </span>
        </div>
      )}

      {/* Search + Filter Bar */}
      <div className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search audit logs"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Event ID, Agent, Tool, or SHA-256 hash..."
              className="w-full rounded-lg bg-[#080A0C] border border-[#1E2429] pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                'ALL',
                'ALLOW',
                'ALLOW_WITH_MONITORING',
                'STEP_UP_VALIDATION',
                'BLOCK',
              ] as const
            ).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setDecisionFilter(opt)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                  decisionFilter === opt
                    ? 'bg-[#1A232B] text-cyan-300 border border-cyan-500/30'
                    : 'bg-[#0C0F12] text-slate-400 border border-[#1E2429] hover:text-slate-200'
                }`}
              >
                {opt === 'ALL' ? 'All Outcomes' : opt.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Audit Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E2429] text-[10px] font-medium uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-2">Event ID</th>
                <th className="py-2.5 pr-2">Time</th>
                <th className="py-2.5 pr-2">Agent</th>
                <th className="py-2.5 pr-2">Tool</th>
                <th className="py-2.5 pr-2">Decision</th>
                <th className="py-2.5 pr-2">Prev Hash</th>
                <th className="py-2.5">Current Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1F24] text-[11px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No audit entries match the current search filter.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => (
                  <tr
                    key={`${entry.eventId}-${entry.blockNumber}`}
                    className="hover:bg-white/[0.02]"
                  >
                    <td className="py-2.5 pr-2 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                      #{entry.blockNumber}
                    </td>
                    <td className="py-2.5 pr-2 font-mono text-[10px] text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleTimeString('en-US', {
                        hour12: false,
                      })}
                    </td>
                    <td className="py-2.5 pr-2 text-slate-200 whitespace-nowrap">
                      {entry.agentName.replace(' Agent', '')}
                    </td>
                    <td className="py-2.5 pr-2 font-mono text-[11px] text-cyan-300 max-w-[160px] truncate">
                      {entry.toolName}()
                    </td>
                    <td className="py-2.5 pr-2">
                      <DecisionBadge decision={entry.decision} compact />
                    </td>
                    <td className="py-2.5 pr-2 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                      {entry.prevHash.slice(0, 8)}...{entry.prevHash.slice(-4)}
                    </td>
                    <td className="py-2.5 font-mono text-[10px] text-emerald-400 whitespace-nowrap">
                      {entry.currentHash.slice(0, 8)}...{entry.currentHash.slice(-6)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
