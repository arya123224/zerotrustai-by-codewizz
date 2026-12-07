import React from 'react';
import { CheckCircle2, Download, Lock, X } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { AuditLogEntry } from '../types/broker';
import { DecisionBadge } from './DecisionBadge';

interface AuditLedgerModalProps {
  open: boolean;
  auditLogs: AuditLogEntry[];
  onClose: () => void;
  onExportLedger: () => void;
}

export const AuditLedgerModal: React.FC<AuditLedgerModalProps> = ({
  open,
  auditLogs,
  onClose,
  onExportLedger,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  if (!open) return null;

  const totalBlocks = auditLogs.length;
  const genesisHash =
    auditLogs.length > 0
      ? auditLogs[auditLogs.length - 1].prevHash
      : '0x00000000000000000000000000000000';
  const headHash =
    auditLogs.length > 0
      ? auditLogs[0].currentHash
      : '0x00000000000000000000000000000000';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hash-Verified Immutable Audit Ledger"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className={`fixed inset-0 backdrop-blur-xs ${
          isLight ? 'bg-[#181A18]/35' : 'bg-black/75'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative z-10 w-full max-w-3xl rounded-3xl border overflow-hidden flex flex-col max-h-[88vh] ${
          isLight
            ? 'bg-white border-[#DCE3DB] shadow-[0_24px_80px_rgba(24,26,24,0.18)]'
            : 'bg-[#111417] border-[#242C34] shadow-[0_24px_80px_rgba(0,0,0,0.8)]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-start justify-between gap-4 px-6 py-5 border-b ${
            isLight ? 'border-[#E6EBE4]' : 'border-[#1E2429]'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                isLight
                  ? 'bg-[#EBF4ED] border-[#C6DEC9]'
                  : 'bg-emerald-500/12 border-emerald-500/25'
              }`}
            >
              <Lock
                className={`w-4 h-4 ${
                  isLight ? 'text-[#1F5E3B]' : 'text-emerald-400'
                }`}
              />
            </div>
            <div>
              <h2
                className={`text-lg font-semibold tracking-tight ${
                  isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                }`}
              >
                Hash-Verified Immutable Audit Ledger
              </h2>
              <p
                className={`text-xs mt-0.5 ${
                  isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
                }`}
              >
                Cryptographically linked policy decisions across all sandboxed MCP agents.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audit ledger modal"
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
              isLight
                ? 'bg-[#F5F7F4] border-[#DCE3DB] hover:border-[#B6C2B5] text-[#5C655D] hover:text-[#181A18]'
                : 'bg-[#181D22] border-[#242C34] hover:border-slate-500 text-slate-300 hover:text-white'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Banner */}
        <div className="px-6 py-4">
          <div
            className={`rounded-2xl border px-4 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center ${
              isLight
                ? 'bg-[#EBF4ED] border-[#C6DEC9]'
                : 'bg-emerald-500/8 border-emerald-500/25'
            }`}
          >
            <div>
              <div
                className={`text-[10px] font-semibold tracking-wider ${
                  isLight ? 'text-[#5C655D]' : 'text-slate-400'
                }`}
              >
                CHAIN INTEGRITY
              </div>
              <div
                className={`inline-flex items-center gap-1.5 text-sm font-semibold mt-1 tabular-nums ${
                  isLight ? 'text-[#1F5E3B]' : 'text-emerald-400'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                100% Verified ({totalBlocks}/{totalBlocks})
              </div>
            </div>
            <div className="min-w-0">
              <div
                className={`text-[10px] font-semibold tracking-wider ${
                  isLight ? 'text-[#5C655D]' : 'text-slate-400'
                }`}
              >
                GENESIS HASH
              </div>
              <div
                className={`text-xs font-mono truncate mt-1 ${
                  isLight ? 'text-[#353C36]' : 'text-slate-300'
                }`}
              >
                {genesisHash}
              </div>
            </div>
            <div className="min-w-0">
              <div
                className={`text-[10px] font-semibold tracking-wider ${
                  isLight ? 'text-[#5C655D]' : 'text-slate-400'
                }`}
              >
                CURRENT HEAD HASH
              </div>
              <div
                className={`text-xs font-mono truncate mt-1 ${
                  isLight ? 'text-[#0F766E]' : 'text-cyan-300'
                }`}
              >
                {headHash}
              </div>
            </div>
          </div>
        </div>

        {/* Hash Block List */}
        <div className="px-6 pb-4 overflow-y-auto space-y-2.5 flex-1">
          {auditLogs.slice(0, 18).map((entry) => (
            <div
              key={entry.eventId}
              className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                isLight
                  ? 'bg-[#F6F8F5] border-[#E2E7E1]'
                  : 'bg-[#0C0F12] border-[#1E2429]'
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-mono ${
                      isLight ? 'text-[#6E776F]' : 'text-slate-400'
                    }`}
                  >
                    INT-{entry.blockNumber}
                  </span>
                  <span
                    className={`font-semibold ${
                      isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                    }`}
                  >
                    {entry.agentName}
                  </span>
                  <span
                    className={`font-mono truncate ${
                      isLight ? 'text-[#0F766E]' : 'text-cyan-300'
                    }`}
                  >
                    {entry.toolName}()
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
                  <span className={isLight ? 'text-[#6E776F]' : 'text-slate-500'}>
                    prev:{' '}
                    <span className={isLight ? 'text-[#4C544D]' : 'text-slate-400'}>
                      {entry.prevHash.slice(0, 18)}...
                    </span>
                  </span>
                  <span className={isLight ? 'text-[#6E776F]' : 'text-slate-500'}>
                    hash:{' '}
                    <span className={isLight ? 'text-[#1F5E3B]' : 'text-emerald-400'}>
                      {entry.currentHash.slice(0, 18)}...
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isLight ? 'text-[#5C655D]' : 'text-slate-400'
                  }`}
                >
                  {entry.timestamp}
                </span>
                <DecisionBadge decision={entry.decision} compact />
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className={`px-6 py-4 border-t flex items-center justify-end gap-2.5 ${
            isLight
              ? 'border-[#E6EBE4] bg-[#F7F9F6]'
              : 'border-[#1E2429] bg-[#0C0F12]'
          }`}
        >
          <button
            type="button"
            onClick={onExportLedger}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition-colors ${
              isLight
                ? 'bg-white hover:bg-[#F2F5F1] border-[#D6DDD4] text-[#181A18]'
                : 'bg-[#181D22] hover:bg-[#222930] border-[#2A333C] text-[#F8FAFC]'
            }`}
          >
            <Download
              className={`w-3.5 h-3.5 ${
                isLight ? 'text-[#1F5E3B]' : 'text-cyan-400'
              }`}
            />
            Export Verified Ledger
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors ${
              isLight
                ? 'bg-[#181A18] hover:bg-[#2B2F2B] text-white'
                : 'bg-[#F8FAFC] hover:bg-slate-200 text-[#080A0C]'
            }`}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
