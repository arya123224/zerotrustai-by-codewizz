import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import type { HeatmapRow } from '../types/broker';

interface AgentThreatHeatmapCardProps {
  rows: HeatmapRow[];
}

const DARK_INTENSITY_STYLES: Record<number, string> = {
  0: 'bg-[#101C20] border border-[#16272C]',
  1: 'bg-[#0F4D53] border border-[#156B73]',
  2: 'bg-[#10B981]/75 border border-emerald-400/50 shadow-[0_0_8px_rgba(16,185,129,0.22)]',
  3: 'bg-[#F59E0B]/85 border border-amber-400/60 shadow-[0_0_10px_rgba(245,158,11,0.3)]',
  4: 'bg-[#F43F5E]/90 border border-rose-400/70 shadow-[0_0_10px_rgba(244,63,94,0.35)]',
};

const LIGHT_INTENSITY_STYLES: Record<number, string> = {
  0: 'bg-[#EEF2EC] border border-[#DFE5DD]',
  1: 'bg-[#D4E4D8] border border-[#BBD4C1]',
  2: 'bg-[#4A8B63] border border-[#3C7652]',
  3: 'bg-[#E59B38] border border-[#D48825]',
  4: 'bg-[#D94E41] border border-[#C13D31]',
};

const INTENSITY_LABELS: Record<number, string> = {
  0: 'Baseline',
  1: 'Low',
  2: 'Elevated',
  3: 'High',
  4: 'Critical',
};

export const AgentThreatHeatmapCard: React.FC<AgentThreatHeatmapCardProps> = ({
  rows,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const styles = isLight ? LIGHT_INTENSITY_STYLES : DARK_INTENSITY_STYLES;

  return (
    <section
      className={`rounded-2xl border p-5 flex flex-col justify-between ${
        isLight
          ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
          : 'bg-[#111417] border-[#1E2429]'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`w-2 h-2 rounded-full ${
                isLight ? 'bg-amber-600' : 'bg-amber-400'
              }`}
            />
            <h2
              className={`text-[15px] font-semibold tracking-tight ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              Agent Threat Heatmap
            </h2>
          </div>
          <span
            className={`text-[11px] font-mono ${
              isLight ? 'text-[#5C655D]' : 'text-slate-400'
            }`}
          >
            14H WINDOW
          </span>
        </div>
        <p
          className={`text-xs mt-1 ${
            isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
          }`}
        >
          Hourly security trigger intensity across Acme Global agents
        </p>
      </div>

      {/* Matrix Grid */}
      <div className="my-5 space-y-2.5 overflow-x-auto">
        {rows.map((row) => (
          <div key={row.agentId} className="flex items-center gap-2.5 min-w-[300px]">
            <span
              className={`w-9 text-[11px] font-mono font-medium shrink-0 ${
                isLight ? 'text-[#5C655D]' : 'text-slate-400'
              }`}
            >
              {row.agentLabel}
            </span>
            <div className="grid grid-cols-14 gap-1.5 flex-1">
              {row.cells.map((level, idx) => (
                <div
                  key={idx}
                  title={`${row.agentLabel} · T-${13 - idx}h · ${INTENSITY_LABELS[level] ?? 'Low'}`}
                  className={`h-5 rounded-[5px] transition-transform duration-150 hover:scale-110 ${
                    styles[level] ?? styles[0]
                  }`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div
        className={`flex items-center justify-between pt-3 border-t text-[11px] ${
          isLight
            ? 'border-[#E2E7E1] text-[#5C655D]'
            : 'border-[#1A1F24] text-[#94A3B8]'
        }`}
      >
        <span>Trigger Severity</span>
        <div className="flex items-center gap-1.5">
          <span>Low</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className={`w-3.5 h-3.5 rounded-[4px] ${styles[lvl]}`}
            />
          ))}
          <span>Critical</span>
        </div>
      </div>
    </section>
  );
};
