import React from 'react';
import { Check, Lock, ShieldAlert, Zap } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { AuditFeedItem, EvaluationMetric } from '../types/broker';

interface DashboardTelemetryStripProps {
  evaluationMetrics: EvaluationMetric[];
  auditFeed: AuditFeedItem[];
  onOpenLedgerModal: () => void;
}

const FEED_ICON_STYLE_DARK: Record<
  AuditFeedItem['tone'],
  { bg: string; text: string }
> = {
  crimson: { bg: 'bg-rose-500/15 border-rose-500/30', text: 'text-rose-400' },
  amber: { bg: 'bg-amber-500/15 border-amber-500/30', text: 'text-amber-400' },
  cyan: { bg: 'bg-cyan-500/15 border-cyan-500/30', text: 'text-cyan-400' },
  emerald: {
    bg: 'bg-emerald-500/15 border-emerald-500/30',
    text: 'text-emerald-400',
  },
};

const FEED_ICON_STYLE_LIGHT: Record<
  AuditFeedItem['tone'],
  { bg: string; text: string }
> = {
  crimson: { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700' },
  amber: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700' },
  cyan: { bg: 'bg-sky-50 border-sky-200', text: 'text-sky-700' },
  emerald: {
    bg: 'bg-emerald-50 border-emerald-200',
    text: 'text-emerald-700',
  },
};

const BAR_GRADIENTS: Record<EvaluationMetric['color'], string> = {
  cyan: 'from-cyan-500 to-sky-300 shadow-[0_0_10px_rgba(34,211,238,0.4)]',
  purple: 'from-violet-600 to-purple-400 shadow-[0_0_10px_rgba(139,92,246,0.4)]',
  amber: 'from-amber-500 to-emerald-400 shadow-[0_0_10px_rgba(245,158,11,0.35)]',
};

export const DashboardTelemetryStrip: React.FC<DashboardTelemetryStripProps> = ({
  evaluationMetrics,
  auditFeed,
  onOpenLedgerModal,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <section
      aria-label="Evaluation Metrics and Tamper-Evident Audit Feed"
      className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch"
    >
      {/* Card 1: EVALUATION METRICS */}
      <div
        className={`rounded-3xl border p-5 flex flex-col justify-between ${
          isLight
            ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
            : 'bg-[#111417] border-[#1E2429]'
        }`}
      >
        <div>
          <div
            className={`text-[11px] font-semibold tracking-[0.12em] mb-4 ${
              isLight ? 'text-[#5C655D]' : 'text-slate-400'
            }`}
          >
            EVALUATION METRICS
          </div>
          <div className="space-y-5">
            {evaluationMetrics.map((metric) => (
              <div key={metric.id}>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className={isLight ? 'text-[#363E37]' : 'text-slate-300'}>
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
                  className={`h-2 w-full rounded-full overflow-hidden ${
                    isLight ? 'bg-[#E9EEE8]' : 'bg-[#171C21]'
                  }`}
                >
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${BAR_GRADIENTS[metric.color]}`}
                    style={{ width: `${metric.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className={`mt-6 pt-4 border-t flex items-center justify-between text-xs ${
            isLight ? 'border-[#E5EAE4]' : 'border-[#1A1F24]'
          }`}
        >
          <span className={isLight ? 'text-[#5C655D]' : 'text-slate-400'}>
            250 adversarial red-team runs
          </span>
          <span
            className={`font-mono font-medium ${
              isLight ? 'text-[#1F5E3B]' : 'text-emerald-400'
            }`}
          >
            Zero drift
          </span>
        </div>
      </div>

      {/* Card 3: TAMPER-EVIDENT AUDIT FEED */}
      <div
        className={`rounded-3xl border p-5 flex flex-col justify-between ${
          isLight
            ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
            : 'bg-[#111417] border-[#1E2429]'
        }`}
      >
        <div>
          <div className="flex items-center justify-between mb-4">
            <span
              className={`text-[11px] font-semibold tracking-[0.12em] ${
                isLight ? 'text-[#5C655D]' : 'text-slate-400'
              }`}
            >
              TAMPER-EVIDENT AUDIT FEED
            </span>
            <button
              type="button"
              onClick={onOpenLedgerModal}
              className={`text-[11px] font-medium transition-colors ${
                isLight
                  ? 'text-[#1F5E3B] hover:text-[#14442A]'
                  : 'text-cyan-400 hover:text-cyan-300'
              }`}
            >
              Verify Ledger →
            </button>
          </div>
          <div className="space-y-3.5">
            {auditFeed.map((item) => {
              const style = isLight
                ? FEED_ICON_STYLE_LIGHT[item.tone]
                : FEED_ICON_STYLE_DARK[item.tone];
              const Icon =
                item.iconType === 'shield'
                  ? ShieldAlert
                  : item.iconType === 'lock'
                  ? Lock
                  : item.iconType === 'check'
                  ? Check
                  : Zap;

              return (
                <div key={item.id} className="flex items-start gap-3">
                  <div
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${style.bg}`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${style.text}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs font-medium leading-snug ${
                        isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div
                      className={`text-[11px] font-mono truncate mt-0.5 ${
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
      </div>
    </section>
  );
};
