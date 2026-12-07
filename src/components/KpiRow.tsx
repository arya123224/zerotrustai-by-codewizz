import React from 'react';
import { Activity, Cpu, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { DashboardSummary } from '../types/broker';

interface KpiRowProps {
  summary: DashboardSummary;
}

export const KpiRow: React.FC<KpiRowProps> = ({ summary }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <section
      aria-label="Key Security Metrics"
      className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 min-[1380px]:gap-4"
    >
      {/* Card 1: Emerald bottom accent + mini vertical equalizer bars */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-3.5 lg:p-4 min-[1380px]:p-5 min-w-0 ${
          isLight
            ? 'bg-white/95 border-[#DCE3DB] shadow-[0_8px_24px_rgba(24,26,24,0.04)]'
            : 'bg-[#111417] border-[#1E2429]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-8 -left-8 w-32 h-32 rounded-full blur-2xl ${
            isLight ? 'bg-emerald-500/8' : 'bg-emerald-500/10'
          }`}
        />
        <div className="flex items-center justify-between gap-1.5 mb-2.5 min-[1380px]:mb-3">
          <div
            className={`w-7 h-7 min-[1380px]:w-8 min-[1380px]:h-8 rounded-lg border flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-emerald-500/12 border-emerald-500/25'
            }`}
          >
            <Activity
              className={`w-3.5 h-3.5 min-[1380px]:w-4 min-[1380px]:h-4 ${
                isLight ? 'text-emerald-700' : 'text-emerald-400'
              }`}
            />
          </div>
          <span
            className={`text-[9px] min-[1180px]:text-[10px] font-medium tracking-wider truncate ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            MCP TRAFFIC
          </span>
        </div>
        <div
          className={`text-[11px] min-[1380px]:text-xs font-medium truncate ${
            isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
          }`}
        >
          Intercepted Calls
        </div>
        <div className="flex items-end justify-between gap-2 mt-1.5">
          <div
            className={`text-[22px] lg:text-2xl min-[1380px]:text-[26px] leading-none font-semibold tracking-tight tabular-nums ${
              isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
            }`}
          >
            {summary.interceptedCalls.toLocaleString()}
          </div>
          {/* Mini equalizer bars */}
          <div aria-hidden="true" className="flex items-end gap-0.5 min-[1380px]:gap-1 h-5 min-[1380px]:h-6 shrink-0">
            {[42, 68, 54, 88, 64, 96, 76].map((h, i) => (
              <span
                key={i}
                className={`w-1 rounded-full ${
                  isLight ? 'bg-emerald-600/80' : 'bg-emerald-400/80'
                }`}
                style={{ height: `${Math.round((h / 100) * 20)}px` }}
              />
            ))}
          </div>
        </div>
        <div
          className={`text-[10px] min-[1180px]:text-[11px] mt-2 tabular-nums truncate ${
            isLight ? 'text-emerald-700 font-medium' : 'text-emerald-400'
          }`}
        >
          ▲ {summary.interceptedDelta}
        </div>
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r ${
            isLight
              ? 'from-emerald-500/10 via-emerald-600/70 to-emerald-500/10'
              : 'from-emerald-500/20 via-emerald-400 to-emerald-500/20'
          }`}
        />
      </div>

      {/* Card 2: Crimson top + bottom accent + mini jagged sparkline */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-3.5 lg:p-4 min-[1380px]:p-5 min-w-0 ${
          isLight
            ? 'bg-white/95 border-[#DCE3DB] shadow-[0_8px_24px_rgba(24,26,24,0.04)]'
            : 'bg-[#111417] border-[#1E2429]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-8 -left-8 w-32 h-32 rounded-full blur-2xl ${
            isLight ? 'bg-rose-500/8' : 'bg-rose-500/10'
          }`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-rose-500/70 to-transparent"
        />
        <div className="flex items-center justify-between gap-1.5 mb-2.5 min-[1380px]:mb-3">
          <div
            className={`w-7 h-7 min-[1380px]:w-8 min-[1380px]:h-8 rounded-lg border flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-rose-50 border-rose-200'
                : 'bg-rose-500/12 border-rose-500/25'
            }`}
          >
            <ShieldAlert
              className={`w-3.5 h-3.5 min-[1380px]:w-4 min-[1380px]:h-4 ${
                isLight ? 'text-rose-700' : 'text-rose-400'
              }`}
            />
          </div>
          <span
            className={`text-[9px] min-[1180px]:text-[10px] font-medium tracking-wider truncate ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            ZERO TRUST BLOCKS
          </span>
        </div>
        <div
          className={`text-[11px] min-[1380px]:text-xs font-medium truncate ${
            isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
          }`}
        >
          Threats Blocked
        </div>
        <div className="flex items-end justify-between gap-2 mt-1.5">
          <div
            className={`text-[22px] lg:text-2xl min-[1380px]:text-[26px] leading-none font-semibold tracking-tight tabular-nums ${
              isLight ? 'text-[#C93B3B]' : 'text-rose-400'
            }`}
          >
            {summary.threatsBlocked}
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 64 24"
            className="w-11 min-[1380px]:w-14 h-5 min-[1380px]:h-6 overflow-visible shrink-0"
          >
            <polyline
              fill="none"
              stroke={isLight ? '#D94E41' : '#F43F5E'}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              points="2,18 12,15 22,20 33,10 43,13 53,5 62,8"
            />
          </svg>
        </div>
        <div
          className={`text-[10px] min-[1180px]:text-[11px] mt-2 tabular-nums truncate ${
            isLight ? 'text-[#B9382D] font-medium' : 'text-rose-400/90'
          }`}
        >
          ▲ {summary.threatsDelta}
        </div>
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r ${
            isLight
              ? 'from-rose-500/10 via-rose-500/65 to-rose-500/10'
              : 'from-rose-500/20 via-rose-500 to-rose-500/20'
          }`}
        />
      </div>

      {/* Card 3: Violet top accent + mini line sparkline */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-3.5 lg:p-4 min-[1380px]:p-5 min-w-0 ${
          isLight
            ? 'bg-white/95 border-[#DCE3DB] shadow-[0_8px_24px_rgba(24,26,24,0.04)]'
            : 'bg-[#111417] border-[#1E2429]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-8 -left-8 w-32 h-32 rounded-full blur-2xl ${
            isLight ? 'bg-violet-500/8' : 'bg-violet-500/12'
          }`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-violet-500/70 to-transparent"
        />
        <div className="flex items-center justify-between gap-1.5 mb-2.5 min-[1380px]:mb-3">
          <div
            className={`w-7 h-7 min-[1380px]:w-8 min-[1380px]:h-8 rounded-lg border flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-violet-50 border-violet-200'
                : 'bg-violet-500/12 border-violet-500/25'
            }`}
          >
            <Cpu
              className={`w-3.5 h-3.5 min-[1380px]:w-4 min-[1380px]:h-4 ${
                isLight ? 'text-violet-700' : 'text-violet-400'
              }`}
            />
          </div>
          <span
            className={`text-[9px] min-[1180px]:text-[10px] font-medium tracking-wider truncate ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            BROKER OVERHEAD
          </span>
        </div>
        <div
          className={`text-[11px] min-[1380px]:text-xs font-medium truncate ${
            isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
          }`}
        >
          Broker Latency
        </div>
        <div className="flex items-end justify-between gap-2 mt-1.5">
          <div
            className={`text-[22px] lg:text-2xl min-[1380px]:text-[26px] leading-none font-semibold tracking-tight font-mono tabular-nums ${
              isLight ? 'text-[#5B21B6]' : 'text-violet-300'
            }`}
          >
            {summary.brokerLatencyMs}ms
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 64 24"
            className="w-11 min-[1380px]:w-14 h-5 min-[1380px]:h-6 overflow-visible shrink-0"
          >
            <polyline
              fill="none"
              stroke={isLight ? '#7C3AED' : '#8B5CF6'}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              points="2,16 14,13 24,15 36,8 48,10 62,5"
            />
          </svg>
        </div>
        <div
          className={`text-[10px] min-[1180px]:text-[11px] mt-2 tabular-nums truncate ${
            isLight ? 'text-[#5C655D]' : 'text-slate-400'
          }`}
        >
          ▼ {summary.latencyDelta}
        </div>
      </div>

      {/* Card 4: Amber top accent + mini sparkline */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-3.5 lg:p-4 min-[1380px]:p-5 min-w-0 ${
          isLight
            ? 'bg-white/95 border-[#DCE3DB] shadow-[0_8px_24px_rgba(24,26,24,0.04)]'
            : 'bg-[#111417] border-[#1E2429]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-8 -left-8 w-32 h-32 rounded-full blur-2xl ${
            isLight ? 'bg-amber-500/8' : 'bg-amber-500/10'
          }`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-500/75 to-transparent"
        />
        <div className="flex items-center justify-between gap-1.5 mb-2.5 min-[1380px]:mb-3">
          <div
            className={`w-7 h-7 min-[1380px]:w-8 min-[1380px]:h-8 rounded-lg border flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-amber-50 border-amber-200'
                : 'bg-amber-500/12 border-amber-500/25'
            }`}
          >
            <ShieldCheck
              className={`w-3.5 h-3.5 min-[1380px]:w-4 min-[1380px]:h-4 ${
                isLight ? 'text-amber-700' : 'text-amber-400'
              }`}
            />
          </div>
          <span
            className={`text-[9px] min-[1180px]:text-[10px] font-medium tracking-wider truncate ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            POLICY BENCHMARK
          </span>
        </div>
        <div
          className={`text-[11px] min-[1380px]:text-xs font-medium truncate ${
            isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
          }`}
        >
          Detection Accuracy
        </div>
        <div className="flex items-end justify-between gap-2 mt-1.5">
          <div
            className={`text-[22px] lg:text-2xl min-[1380px]:text-[26px] leading-none font-semibold tracking-tight tabular-nums ${
              isLight ? 'text-[#B45309]' : 'text-amber-400'
            }`}
          >
            {summary.detectionAccuracy.toFixed(1)}%
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 64 24"
            className="w-11 min-[1380px]:w-14 h-5 min-[1380px]:h-6 overflow-visible shrink-0"
          >
            <polyline
              fill="none"
              stroke={isLight ? '#D97706' : '#F59E0B'}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              points="2,20 15,16 26,17 38,10 50,12 62,4"
            />
          </svg>
        </div>
        <div
          className={`text-[10px] min-[1180px]:text-[11px] mt-2 tabular-nums truncate ${
            isLight ? 'text-amber-700 font-medium' : 'text-amber-400/90'
          }`}
        >
          ▲ {summary.enforcementRate}% enforcement
        </div>
      </div>
    </section>
  );
};
