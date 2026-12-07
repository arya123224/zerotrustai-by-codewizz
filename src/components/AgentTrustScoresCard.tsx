import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import type { AgentId, AgentStatus } from '../types/broker';

interface AgentTrustScoresCardProps {
  agents: AgentStatus[];
  selectedAgentScope: 'all' | AgentId;
  onSelectAgentScope: (scope: 'all' | AgentId) => void;
  embedded?: boolean;
}

const RING_COLORS: Record<
  AgentStatus['ringColor'],
  { stroke: string; glow: string; dot: string }
> = {
  cyan: {
    stroke: '#22D3EE',
    glow: 'drop-shadow(0 0 6px rgba(34,211,238,0.45))',
    dot: 'bg-cyan-400',
  },
  purple: {
    stroke: '#A78BFA',
    glow: 'drop-shadow(0 0 6px rgba(167,139,250,0.45))',
    dot: 'bg-violet-400',
  },
  amber: {
    stroke: '#F59E0B',
    glow: 'drop-shadow(0 0 6px rgba(245,158,11,0.45))',
    dot: 'bg-amber-400',
  },
  emerald: {
    stroke: '#10B981',
    glow: 'drop-shadow(0 0 6px rgba(16,185,129,0.45))',
    dot: 'bg-emerald-400',
  },
  crimson: {
    stroke: '#F43F5E',
    glow: 'drop-shadow(0 0 6px rgba(244,63,94,0.45))',
    dot: 'bg-rose-400',
  },
};

export const AgentTrustScoresCard: React.FC<AgentTrustScoresCardProps> = ({
  agents,
  selectedAgentScope,
  onSelectAgentScope,
  embedded = false,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const radius = embedded ? 17 : 19;
  const circumference = 2 * Math.PI * radius;

  const avgTrust = Math.round(
    agents.reduce((sum, a) => sum + a.trustScore, 0) / Math.max(1, agents.length)
  );

  const containerClasses = embedded
    ? `w-full lg:w-[300px] xl:w-[328px] shrink-0 rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 ${
        isLight
          ? 'bg-white/90 border-[#DDE4DC] shadow-[0_6px_18px_rgba(24,26,24,0.04)]'
          : 'bg-[#111417]/95 border-[#1E2429]'
      }`
    : `w-full xl:w-[320px] min-[1560px]:w-[340px] xl:shrink-0 rounded-3xl border p-5 flex flex-col justify-between gap-4 ${
        isLight
          ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
          : 'bg-[#111417] border-[#1E2429]'
      }`;

  return (
    <section aria-label="Agent Trust Scores" className={containerClasses}>
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[11px] font-semibold tracking-[0.12em] ${
            isLight ? 'text-[#5C655D]' : 'text-slate-400'
          }`}
        >
          AGENT TRUST SCORES
        </span>
        {selectedAgentScope !== 'all' ? (
          <button
            type="button"
            onClick={() => onSelectAgentScope('all')}
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors ${
              isLight
                ? 'bg-[#181A18] text-white hover:bg-[#2C302C]'
                : 'bg-[#181E24] text-cyan-300 border border-cyan-500/30 hover:border-cyan-400'
            }`}
          >
            Reset Scope
          </button>
        ) : (
          <span
            className={`text-[10px] font-mono ${
              isLight ? 'text-[#2E6B47]' : 'text-emerald-400'
            }`}
          >
            {agents.length}/{agents.length} ACTIVE
          </span>
        )}
      </div>

      <div
        className={`flex-1 flex flex-col justify-between ${
          embedded ? 'gap-1.5' : 'gap-3 py-1'
        }`}
      >
        {agents.map((agent) => {
          const palette = RING_COLORS[agent.ringColor];
          const offset =
            circumference - (agent.trustScore / 100) * circumference;
          const isSelected = selectedAgentScope === agent.id;

          return (
            <button
              key={agent.id}
              type="button"
              onClick={() =>
                onSelectAgentScope(isSelected ? 'all' : agent.id)
              }
              className={`w-full text-left rounded-2xl flex items-center transition-colors border ${
                embedded ? 'px-2.5 py-1.5 gap-3' : 'px-2.5 py-2 -mx-1 gap-3.5'
              } ${
                isSelected
                  ? isLight
                    ? 'bg-[#EAF2EB] border-[#B6D2BC]'
                    : 'bg-emerald-500/10 border-emerald-500/30'
                  : isLight
                  ? 'border-transparent hover:bg-[#F5F8F4]'
                  : 'border-transparent hover:bg-white/[0.03]'
              }`}
            >
              <div
                className={`relative shrink-0 flex items-center justify-center ${
                  embedded ? 'w-10 h-10' : 'w-12 h-12'
                }`}
              >
                <svg
                  className={`${embedded ? 'w-10 h-10' : 'w-12 h-12'} -rotate-90`}
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                >
                  <circle
                    cx="24"
                    cy="24"
                    r={radius}
                    fill="none"
                    stroke={isLight ? '#E5EAE4' : '#1B2127'}
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r={radius}
                    fill="none"
                    stroke={palette.stroke}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    style={{ filter: isLight ? 'none' : palette.glow }}
                  />
                </svg>
                <span
                  className={`absolute font-semibold tabular-nums ${
                    embedded ? 'text-[10px]' : 'text-[11px]'
                  } ${isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'}`}
                >
                  {agent.trustScore}%
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div
                  className={`font-semibold truncate ${
                    embedded ? 'text-[12.5px]' : 'text-[13px]'
                  } ${isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'}`}
                >
                  {agent.name}
                </div>
                <div
                  className={`flex items-center gap-1.5 text-[10px] font-medium tracking-wider mt-0.5 ${
                    isLight ? 'text-[#5C655D]' : 'text-slate-400'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${palette.dot}`} />
                  <span className="truncate">
                    {agent.tier} · {agent.toolCount} tools
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div
        className={`${
          embedded ? 'pt-2.5' : 'pt-3'
        } border-t flex items-center justify-between text-xs ${
          isLight ? 'border-[#E5EAE4]' : 'border-[#1A1F24]'
        }`}
      >
        <span className={isLight ? 'text-[#5C655D]' : 'text-slate-400'}>
          Fleet Trust Average
        </span>
        <span
          className={`font-mono font-semibold tabular-nums ${
            isLight ? 'text-[#1F5E3B]' : 'text-emerald-400'
          }`}
        >
          {avgTrust}% · Enforcing
        </span>
      </div>
    </section>
  );
};
