import React from 'react';
import { Check, Lock, ShieldAlert, Zap } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type {
  AgentStatus,
  AuditFeedItem,
  EvaluationMetric,
} from '../types/broker';

interface RightTelemetryRailProps {
  agents: AgentStatus[];
  evaluationMetrics: EvaluationMetric[];
  auditFeed: AuditFeedItem[];
  onOpenLedgerModal?: () => void;
}

const RING_COLORS: Record<
  AgentStatus['ringColor'],
  { stroke: string; lightStroke: string; glow: string; dot: string }
> = {
  cyan: {
    stroke: '#22D3EE',
    lightStroke: '#0E9F8E',
    glow: 'drop-shadow(0 0 6px rgba(34,211,238,0.45))',
    dot: 'bg-cyan-400',
  },
  purple: {
    stroke: '#A78BFA',
    lightStroke: '#7C3AED',
    glow: 'drop-shadow(0 0 6px rgba(167,139,250,0.45))',
    dot: 'bg-violet-400',
  },
  amber: {
    stroke: '#F59E0B',
    lightStroke: '#D97706',
    glow: 'drop-shadow(0 0 6px rgba(245,158,11,0.45))',
    dot: 'bg-amber-400',
  },
  emerald: {
    stroke: '#10B981',
    lightStroke: '#2E6B47',
    glow: 'drop-shadow(0 0 6px rgba(16,185,129,0.45))',
    dot: 'bg-emerald-400',
  },
  crimson: {
    stroke: '#F43F5E',
    lightStroke: '#C93B3B',
    glow: 'drop-shadow(0 0 6px rgba(244,63,94,0.45))',
    dot: 'bg-rose-400',
  },
};

const FEED_ICON_STYLE: Record<
  AuditFeedItem['tone'],
  { bg: string; lightBg: string; text: string; lightText: string }
> = {
  crimson: {
    bg: 'bg-rose-500/15 border-rose-500/30',
    lightBg: 'bg-rose-50 border-rose-200',
    text: 'text-rose-400',
    lightText: 'text-[#C93B3B]',
  },
  amber: {
    bg: 'bg-amber-500/15 border-amber-500/30',
    lightBg: 'bg-amber-50 border-amber-200',
    text: 'text-amber-400',
    lightText: 'text-amber-700',
  },
  cyan: {
    bg: 'bg-cyan-500/15 border-cyan-500/30',
    lightBg: 'bg-teal-50 border-teal-200',
    text: 'text-cyan-400',
    lightText: 'text-[#0F766E]',
  },
  emerald: {
    bg: 'bg-emerald-500/15 border-emerald-500/30',
    lightBg: 'bg-[#EBF4ED] border-[#C6DEC9]',
    text: 'text-emerald-400',
    lightText: 'text-[#1F5E3B]',
  },
};

const BAR_GRADIENTS: Record<EvaluationMetric['color'], string> = {
  cyan: 'from-cyan-500 to-sky-300 shadow-[0_0_10px_rgba(34,211,238,0.4)]',
  purple: 'from-violet-600 to-purple-400 shadow-[0_0_10px_rgba(139,92,246,0.4)]',
  amber: 'from-amber-500 to-emerald-400 shadow-[0_0_10px_rgba(245,158,11,0.35)]',
};

const LIGHT_BAR_GRADIENTS: Record<EvaluationMetric['color'], string> = {
  cyan: 'from-[#1F6E4A] to-[#4A9370]',
  purple: 'from-[#6D28D9] to-[#8B5CF6]',
  amber: 'from-[#D97706] to-[#2E6B47]',
};

export const RightTelemetryRail: React.FC<RightTelemetryRailProps> = ({
  agents,
  evaluationMetrics,
  auditFeed,
  onOpenLedgerModal,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const radius = 15;
  const circumference = 2 * Math.PI * radius;

  const avgTrust = Math.round(
    agents.reduce((sum, a) => sum + a.trustScore, 0) / Math.max(1, agents.length)
  );

  const cardSurface = isLight
    ? 'bg-white/95 border-[#DCE3DB] shadow-[0_8px_22px_rgba(24,26,24,0.04)]'
    : 'bg-[#111417] border-[#1E2429]';

  return (
    <section
      aria-label="Fleet Telemetry Summary"
      className="w-full grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch"
    >
      {/* Box 1: AGENT TRUST SCORES */}
      <div
        className={`rounded-2xl border p-4 flex flex-col justify-between gap-2.5 min-w-0 ${cardSurface}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[11px] font-semibold tracking-[0.12em] ${
              isLight ? 'text-[#5C655D]' : 'text-slate-400'
            }`}
          >
            AGENT TRUST SCORES
          </span>
          <span
            className={`text-[10px] font-mono ${
              isLight ? 'text-[#2E6B47]' : 'text-emerald-400'
            }`}
          >
            {avgTrust}% AVG · {agents.length}/{agents.length}
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-between gap-2">
          {agents.map((agent) => {
            const palette = RING_COLORS[agent.ringColor];
            const offset =
              circumference - (agent.trustScore / 100) * circumference;

            return (
              <div
                key={agent.id}
                className="flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
                    <svg
                      className="w-9 h-9 -rotate-90"
                      viewBox="0 0 38 38"
                      aria-hidden="true"
                    >
                      <circle
                        cx="19"
                        cy="19"
                        r={radius}
                        fill="none"
                        stroke={isLight ? '#E5EAE4' : '#1B2127'}
                        strokeWidth="3.5"
                      />
                      <circle
                        cx="19"
                        cy="19"
                        r={radius}
                        fill="none"
                        stroke={isLight ? palette.lightStroke : palette.stroke}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        style={{ filter: isLight ? 'none' : palette.glow }}
                      />
                    </svg>
                    <span
                      className={`absolute text-[9.5px] font-semibold tabular-nums ${
                        isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {agent.trustScore}%
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div
                      className={`text-xs font-semibold truncate ${
                        isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {agent.name}
                    </div>
                    <div
                      className={`flex items-center gap-1.5 text-[10px] font-medium tracking-wider ${
                        isLight ? 'text-[#5C655D]' : 'text-slate-400'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${palette.dot}`} />
                      <span className="truncate">
                        {agent.tier} · {agent.toolCount} tools
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Box 2: EVALUATION METRICS */}
      <div
        className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 min-w-0 ${cardSurface}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[11px] font-semibold tracking-[0.12em] ${
              isLight ? 'text-[#5C655D]' : 'text-slate-400'
            }`}
          >
            EVALUATION METRICS
          </span>
          <span
            className={`text-[10px] font-mono ${
              isLight ? 'text-[#2E6B47]' : 'text-emerald-400'
            }`}
          >
            Zero drift
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-3.5">
          {evaluationMetrics.map((metric) => (
            <div key={metric.id}>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className={isLight ? 'text-[#353C36]' : 'text-slate-300'}>
                  {metric.label}
                </span>
                <span
                  className={`font-mono font-medium tabular-nums ${
                    isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                  }`}
                >
                  {metric.valueText}
                </span>
              </div>
              <div
                className={`h-1.5 w-full rounded-full overflow-hidden ${
                  isLight ? 'bg-[#E5EAE4]' : 'bg-[#171C21]'
                }`}
              >
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${
                    isLight
                      ? LIGHT_BAR_GRADIENTS[metric.color]
                      : BAR_GRADIENTS[metric.color]
                  }`}
                  style={{ width: `${metric.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div
          className={`pt-2.5 border-t flex items-center justify-between text-[11px] ${
            isLight
              ? 'border-[#E5EAE4] text-[#5C655D]'
              : 'border-[#1A1F24] text-slate-400'
          }`}
        >
          <span>250 adversarial red-team runs</span>
          <span
            className={`font-mono ${
              isLight ? 'text-[#1F5E3B]' : 'text-emerald-400'
            }`}
          >
            Policy OK
          </span>
        </div>
      </div>

      {/* Box 3: TAMPER-EVIDENT AUDIT FEED */}
      <div
        className={`rounded-2xl border p-4 flex flex-col justify-between gap-2.5 min-w-0 ${cardSurface}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[11px] font-semibold tracking-[0.12em] ${
              isLight ? 'text-[#5C655D]' : 'text-slate-400'
            }`}
          >
            TAMPER-EVIDENT AUDIT FEED
          </span>
          {onOpenLedgerModal && (
            <button
              type="button"
              onClick={onOpenLedgerModal}
              className={`text-[11px] font-medium transition-colors whitespace-nowrap ${
                isLight
                  ? 'text-[#0F766E] hover:text-[#115E59]'
                  : 'text-cyan-400 hover:text-cyan-300'
              }`}
            >
              Verify Ledger →
            </button>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-between gap-2.5">
          {auditFeed.map((item) => {
            const style = FEED_ICON_STYLE[item.tone];
            const Icon =
              item.iconType === 'shield'
                ? ShieldAlert
                : item.iconType === 'lock'
                ? Lock
                : item.iconType === 'check'
                ? Check
                : Zap;

            return (
              <div key={item.id} className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                    isLight ? style.lightBg : style.bg
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isLight ? style.lightText : style.text
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-xs font-medium truncate ${
                      isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                    }`}
                  >
                    {item.title}
                  </div>
                  <div
                    className={`text-[11px] font-mono truncate ${
                      isLight ? 'text-[#5C655D]' : 'text-slate-400'
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
