import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { DecisionMixSlice } from '../types/broker';

interface DecisionMixCardProps {
  slices: DecisionMixSlice[];
  totalCalls: number;
}

export const DecisionMixCard: React.FC<DecisionMixCardProps> = ({
  slices,
  totalCalls,
}) => {
  return (
    <section className="rounded-2xl bg-[#111417] border border-[#1E2429] p-5 flex flex-col justify-between">
      <div>
        <h2 className="text-[15px] font-semibold text-[#F8FAFC] tracking-tight">
          Decision Mix
        </h2>
        <p className="text-xs text-[#94A3B8] mt-0.5">
          Zero Trust broker outcomes
        </p>
      </div>

      {/* Donut Chart */}
      <div className="relative h-[180px] my-2 flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart>
            <Pie
              data={slices}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={78}
              paddingAngle={4}
              cornerRadius={6}
              stroke="none"
            >
              {slices.map((entry) => (
                <Cell key={entry.decision} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#0C0F12',
                border: '1px solid #1E2429',
                borderRadius: '10px',
                fontSize: '12px',
                color: '#F8FAFC',
              }}
              formatter={(value, name) => [
                `${Number(value ?? 0).toLocaleString()} calls`,
                String(name ?? ''),
              ]}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center Total Overlay */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-semibold text-[#F8FAFC] tabular-nums leading-none">
            {totalCalls.toLocaleString()}
          </span>
          <span className="text-[11px] text-[#94A3B8] mt-1">calls</span>
        </div>
      </div>

      {/* Color-Coded Outcome Percentage Rows */}
      <div className="space-y-2 pt-2 border-t border-[#1A1F24]">
        {slices.map((slice) => (
          <div
            key={slice.decision}
            className="flex items-center justify-between text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: slice.color }}
              />
              <span className="text-slate-300 truncate">{slice.label}</span>
            </div>
            <span className="font-mono font-medium text-[#F8FAFC] tabular-nums ml-2 shrink-0">
              {slice.percentage}%
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
