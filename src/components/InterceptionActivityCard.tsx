import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { ActivitySeriesPoint, TimeframeKey } from '../types/broker';

interface InterceptionActivityCardProps {
  data: ActivitySeriesPoint[];
  totalCalls: number;
  timeframe: TimeframeKey;
}

interface CustomBarProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  isLight?: boolean;
}

const HatchedBarShape: React.FC<CustomBarProps> = ({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  isLight = false,
}) => {
  if (height <= 0 || width <= 0) return null;
  const r = Math.min(8, width / 2, height / 2);
  const path = `
    M ${x},${y + height}
    L ${x},${y + r}
    Q ${x},${y} ${x + r},${y}
    L ${x + width - r},${y}
    Q ${x + width},${y} ${x + width},${y + r}
    L ${x + width},${y + height}
    Z
  `;
  return (
    <g>
      <path
        d={path}
        fill={isLight ? 'url(#sentinelHatchPatternLight)' : 'url(#sentinelHatchPattern)'}
        stroke={isLight ? '#C6D0C5' : '#333B44'}
        strokeWidth={1}
      />
      {height > 10 && (
        <line
          x1={x + width * 0.25}
          y1={y + 6}
          x2={x + width * 0.75}
          y2={y + 6}
          stroke={isLight ? '#5C655D' : '#CBD5E1'}
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.75}
        />
      )}
    </g>
  );
};

export const InterceptionActivityCard: React.FC<InterceptionActivityCardProps> = ({
  data,
  totalCalls,
  timeframe,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [chartMode, setChartMode] = useState<'bars' | 'stream'>('bars');

  return (
    <section
      className={`rounded-2xl border p-5 flex flex-col justify-between ${
        isLight
          ? 'bg-white/95 border-[#DCE3DB] shadow-[0_10px_28px_rgba(24,26,24,0.045)]'
          : 'bg-[#111417] border-[#1E2429]'
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2
            className={`text-[15px] font-semibold tracking-tight ${
              isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
            }`}
          >
            Interception Activity
          </h2>
          <p
            className={`text-xs mt-0.5 ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            Allowed vs Blocked / Step-Up MCP invocations ({timeframe})
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {chartMode === 'stream' && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                isLight
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLight ? 'bg-emerald-600' : 'bg-emerald-400'
                }`}
              />
              Live
            </span>
          )}

          {/* Chart View Mode Toggle */}
          <div
            role="group"
            aria-label="Chart visualization mode"
            className={`inline-flex items-center border rounded-lg p-0.5 ${
              isLight
                ? 'bg-[#F4F7F3] border-[#DCE3DB]'
                : 'bg-[#0C0F12] border-[#1E2429]'
            }`}
          >
            <button
              type="button"
              onClick={() => setChartMode('bars')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                chartMode === 'bars'
                  ? isLight
                    ? 'bg-white text-[#181A18] shadow-xs'
                    : 'bg-[#181E24] text-[#F8FAFC]'
                  : isLight
                  ? 'text-[#5C655D] hover:text-[#181A18]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3
                className={`w-3.5 h-3.5 ${
                  isLight ? 'text-[#2E6B47]' : 'text-sky-400'
                }`}
              />
              Grouped Bars
            </button>
            <button
              type="button"
              onClick={() => setChartMode('stream')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                chartMode === 'stream'
                  ? isLight
                    ? 'bg-white text-[#181A18] shadow-xs'
                    : 'bg-[#181E24] text-[#F8FAFC]'
                  : isLight
                  ? 'text-[#5C655D] hover:text-[#181A18]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingUp
                className={`w-3.5 h-3.5 ${
                  isLight ? 'text-[#0F766E]' : 'text-cyan-400'
                }`}
              />
              Area Stream
            </button>
          </div>
        </div>
      </div>

      {/* Floating Callout Box in Area Stream Mode */}
      {chartMode === 'stream' && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div
            className={`inline-flex flex-col px-3.5 py-2 rounded-xl border ${
              isLight
                ? 'bg-[#F6F8F5] border-[#DCE3DB]'
                : 'bg-[#0C0F12] border-[#1E2429]'
            }`}
          >
            <span
              className={`text-base font-semibold tabular-nums ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              {totalCalls.toLocaleString()}
            </span>
            <span
              className={`text-[11px] ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              Intercepted Calls · {timeframe}
            </span>
          </div>
          <div
            className={`flex items-center gap-4 text-xs ${
              isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  isLight ? 'bg-[#2E6B47]' : 'bg-cyan-400'
                }`}
              />
              Allowed Stream
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-violet-500" />
              Monitored / Flagged
            </span>
          </div>
        </div>
      )}

      {/* Chart Viewport */}
      <div className="w-full h-[230px]">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          {chartMode === 'bars' ? (
            <BarChart
              data={data}
              margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
              barGap={10}
            >
              <defs>
                <pattern
                  id="sentinelHatchPattern"
                  width="8"
                  height="8"
                  patternTransform="rotate(45 0 0)"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="8" height="8" fill="#181C20" />
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="8"
                    stroke="#2B323A"
                    strokeWidth="3"
                  />
                </pattern>
                <pattern
                  id="sentinelHatchPatternLight"
                  width="8"
                  height="8"
                  patternTransform="rotate(45 0 0)"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="8" height="8" fill="#EAEFE9" />
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="8"
                    stroke="#CFD7CE"
                    strokeWidth="3"
                  />
                </pattern>
                <linearGradient id="allowedBlueBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isLight ? '#4A6E53' : '#60A5FA'} />
                  <stop offset="100%" stopColor={isLight ? '#2E4C37' : '#3B82F6'} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke={isLight ? '#E5EAE4' : '#1B2127'}
                vertical={false}
                strokeDasharray="0"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: isLight ? '#5C655D' : '#64748B', fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: isLight ? '#5C655D' : '#64748B', fontSize: 11 }}
              />
              <Tooltip
                cursor={{
                  fill: isLight ? 'rgba(24,26,24,0.04)' : 'rgba(255,255,255,0.03)',
                }}
                contentStyle={{
                  backgroundColor: isLight ? '#FFFFFF' : '#0C0F12',
                  border: isLight ? '1px solid #DCE3DB' : '1px solid #1E2429',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: isLight ? '#181A18' : '#F8FAFC',
                }}
              />
              <Bar
                dataKey="blockedOrStepUp"
                name="Blocked / Step-Up"
                barSize={26}
                shape={<HatchedBarShape isLight={isLight} />}
              />
              <Bar
                dataKey="allowed"
                name="Allowed"
                barSize={26}
                fill="url(#allowedBlueBar)"
                radius={[8, 8, 2, 2]}
              />
            </BarChart>
          ) : (
            <AreaChart
              data={data}
              margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
            >
              <defs>
                <linearGradient id="cyanAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={isLight ? '#2E6B47' : '#22D3EE'}
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="100%"
                    stopColor={isLight ? '#2E6B47' : '#22D3EE'}
                    stopOpacity={0.01}
                  />
                </linearGradient>
                <linearGradient id="violetAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke={isLight ? '#E5EAE4' : '#1B2127'}
                vertical={false}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: isLight ? '#5C655D' : '#64748B', fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: isLight ? '#5C655D' : '#64748B', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isLight ? '#FFFFFF' : '#0C0F12',
                  border: isLight ? '1px solid #DCE3DB' : '1px solid #1E2429',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: isLight ? '#181A18' : '#F8FAFC',
                }}
              />
              <Area
                type="monotone"
                dataKey="streamAllowed"
                name="Allowed Stream"
                stroke={isLight ? '#2E6B47' : '#22D3EE'}
                strokeWidth={2.5}
                fill="url(#cyanAreaFill)"
                dot={{
                  r: 3,
                  fill: isLight ? '#2E6B47' : '#22D3EE',
                  strokeWidth: 0,
                }}
                activeDot={{
                  r: 5,
                  fill: isLight ? '#2E6B47' : '#22D3EE',
                  stroke: isLight ? '#FFFFFF' : '#080A0C',
                  strokeWidth: 2,
                }}
              />
              <Area
                type="monotone"
                dataKey="streamFlagged"
                name="Monitored / Flagged"
                stroke="#8B5CF6"
                strokeWidth={2}
                strokeDasharray="4 4"
                fill="url(#violetAreaFill)"
                dot={{ r: 2.5, fill: '#8B5CF6', strokeWidth: 0 }}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Bottom Legend for Bar Mode */}
      {chartMode === 'bars' && (
        <div
          className={`flex items-center justify-center gap-6 mt-3 pt-1 text-xs ${
            isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <span
              className={`w-3.5 h-2.5 rounded-sm border inline-block ${
                isLight
                  ? 'bg-[#EAEFE9] border-[#C6D0C5]'
                  : 'bg-[#272D35] border-[#3C4550]'
              }`}
            />
            Blocked / Step-Up
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className={`w-3.5 h-2.5 rounded-sm inline-block ${
                isLight ? 'bg-[#3C6147]' : 'bg-[#4E8CF7]'
              }`}
            />
            Allowed
          </span>
        </div>
      )}
    </section>
  );
};
