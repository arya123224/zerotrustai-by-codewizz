import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Bell, Radio, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import type {
  ConnectionMode,
  DashboardSummary,
  SidebarTab,
  TimeframeKey,
} from '../types/broker';

interface CockpitTopBarProps {
  activeTab: SidebarTab;
  summary: DashboardSummary;
  connectionMode: ConnectionMode;
  liveConnected: boolean;
  liveNotice: string | null;
  onToggleConnectionMode: (mode: ConnectionMode) => void;
  timeframe: TimeframeKey;
  onSelectTimeframe: (tf: TimeframeKey) => void;
  onExportAudit: (format: 'json' | 'csv') => void;
  onOpenLiveStream: () => void;
}

const TIMEFRAMES: TimeframeKey[] = ['1H', '24H', '7D', '30D'];

export const CockpitTopBar: React.FC<CockpitTopBarProps> = ({
  summary,
  connectionMode,
  liveConnected,
  liveNotice,
  onToggleConnectionMode,
  timeframe,
  onSelectTimeframe,
  onExportAudit,
  onOpenLiveStream,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="w-full border-b border-[#1A1F24] bg-[#080A0C]/95 backdrop-blur-md px-4 sm:px-6 py-3.5">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* Zone 1: Brand Lockup */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-2xl bg-[#111417] border border-[#262E36] flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.12)]">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-[15px] font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap">
              Zero Trust AI Broker
            </h1>
            <p className="text-[11px] text-[#94A3B8] whitespace-nowrap">
              Sentinel Sandbox · Acme Global
              {liveNotice ? ` · Fallback` : ''}
            </p>
          </div>
        </div>

        {/* Zone 2: Inline 4-Metric Telemetry Strip (matches uploaded header layout) */}
        <div className="hidden xl:flex items-center gap-4 min-[1400px]:gap-8 px-2 min-[1400px]:px-4">
          <div>
            <div className="text-[11px] text-[#94A3B8] whitespace-nowrap">
              Threat Detection
            </div>
            <div className="text-xl font-semibold text-[#F8FAFC] tabular-nums leading-tight mt-0.5">
              {summary.detectionAccuracy.toFixed(1)}
              <span className="text-xs font-normal text-slate-400 ml-0.5">%</span>
            </div>
          </div>

          <div className="h-7 w-px bg-[#1E2429]" aria-hidden="true" />

          <div>
            <div className="text-[11px] text-[#94A3B8] whitespace-nowrap">
              Audit Validity
            </div>
            <div className="text-xl font-semibold text-[#F8FAFC] tabular-nums leading-tight mt-0.5">
              100
              <span className="text-xs font-medium text-emerald-400 ml-1">
                % Verified
              </span>
            </div>
          </div>

          <div className="h-7 w-px bg-[#1E2429]" aria-hidden="true" />

          <div>
            <div className="text-[11px] text-[#94A3B8] whitespace-nowrap">
              System Latency
            </div>
            <div className="text-xl font-semibold text-[#F8FAFC] font-mono tabular-nums leading-tight mt-0.5">
              {summary.brokerLatencyMs}
              <span className="text-xs font-sans font-normal text-slate-400 ml-0.5">
                ms
              </span>
            </div>
          </div>

          <div className="h-7 w-px bg-[#1E2429]" aria-hidden="true" />

          <div>
            <div className="text-[11px] text-[#94A3B8] whitespace-nowrap">
              Live Agents Active
            </div>
            <div className="text-xl font-semibold text-[#F8FAFC] tabular-nums leading-tight mt-0.5">
              5/5
              <span className="text-xs font-normal text-slate-400 ml-1">
                MCP
              </span>
            </div>
          </div>
        </div>

        {/* Zone 3: Live Controls, Timeframe, Bell, Export CTA */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {/* Timeframe Pill */}
          <div
            role="group"
            aria-label="Timeframe filter"
            className="hidden sm:inline-flex items-center rounded-full bg-[#111417] border border-[#1E2429] p-0.5"
          >
            {TIMEFRAMES.map((tf) => {
              const active = timeframe === tf;
              return (
                <button
                  key={tf}
                  type="button"
                  onClick={() => onSelectTimeframe(tf)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium tabular-nums transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#172823] text-emerald-400 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {tf}
                </button>
              );
            })}
          </div>

          {/* Live / Mock Connection Pill */}
          <div
            role="group"
            aria-label="Broker connection mode"
            className="inline-flex items-center rounded-full bg-[#111417] border border-[#1E2429] p-0.5"
          >
            <button
              type="button"
              onClick={() => onToggleConnectionMode('mock')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                connectionMode === 'mock'
                  ? 'bg-[#181E24] text-[#F8FAFC]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <Radio className="w-3 h-3 text-cyan-400" />
              Live
            </button>
            <button
              type="button"
              onClick={() => onToggleConnectionMode('live')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                connectionMode === 'live'
                  ? 'bg-[#181E24] text-[#F8FAFC]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {liveConnected ? (
                <Wifi className="w-3 h-3 text-emerald-400" />
              ) : (
                <WifiOff className="w-3 h-3 text-amber-400" />
              )}
              API
            </button>
          </div>

          {/* Alert Bell */}
          <button
            type="button"
            onClick={onOpenLiveStream}
            aria-label={`Open Live Stream (${summary.unreadAlerts} unread alerts)`}
            className="relative w-9 h-9 rounded-full bg-[#111417] border border-[#1E2429] hover:border-slate-600 flex items-center justify-center text-slate-300 transition-colors shrink-0"
          >
            <Bell className="w-4 h-4" />
            {summary.unreadAlerts > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {summary.unreadAlerts}
              </span>
            )}
          </button>

          {/* Export Audit CTA */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              aria-expanded={exportOpen}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#22D3EE] hover:bg-[#38BDF8] text-[#080A0C] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 shadow-[0_0_20px_rgba(34,211,238,0.18)]"
            >
              <ArrowUp className="w-3.5 h-3.5 stroke-[2.4]" />
              Export Audit
            </button>

            {exportOpen && (
              <div className="absolute right-0 mt-2 w-44 rounded-xl bg-[#111417] border border-[#1E2429] shadow-2xl py-1.5 z-50">
                <button
                  type="button"
                  onClick={() => {
                    onExportAudit('json');
                    setExportOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-slate-200 hover:bg-white/5 transition-colors flex items-center justify-between"
                >
                  <span>Download JSON</span>
                  <span className="font-mono text-[10px] text-cyan-400">.json</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onExportAudit('csv');
                    setExportOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-slate-200 hover:bg-white/5 transition-colors flex items-center justify-between"
                >
                  <span>Download CSV</span>
                  <span className="font-mono text-[10px] text-emerald-400">.csv</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
