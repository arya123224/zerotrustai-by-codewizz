import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Bell,
  Menu,
  Moon,
  Radio,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { ConnectionMode, TimeframeKey } from '../types/broker';

interface TopHeaderProps {
  pageTitle: string;
  unreadAlerts: number;
  connectionMode: ConnectionMode;
  liveConnected: boolean;
  liveNotice: string | null;
  onToggleConnectionMode: (mode: ConnectionMode) => void;
  timeframe: TimeframeKey;
  onSelectTimeframe: (tf: TimeframeKey) => void;
  onExportAudit: (format: 'json' | 'csv') => void;
  onOpenMobileMenu: () => void;
  onOpenLiveStream: () => void;
  onOpenSettings?: () => void;
}

const TIMEFRAMES: TimeframeKey[] = ['1H', '24H', '7D', '30D'];

export const TopHeader: React.FC<TopHeaderProps> = ({
  pageTitle,
  unreadAlerts,
  connectionMode,
  liveConnected,
  liveNotice,
  onToggleConnectionMode,
  timeframe,
  onSelectTimeframe,
  onExportAudit,
  onOpenMobileMenu,
  onOpenLiveStream,
  onOpenSettings,
}) => {
  const { theme, setTheme } = useTheme();
  const isLight = theme === 'light';
  const [exportOpen, setExportOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isLiveFallback = connectionMode === 'live' && !liveConnected;
  const isLiveOk = connectionMode === 'live' && liveConnected;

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
    <header
      className={`border-b backdrop-blur-md px-4 sm:px-6 py-3.5 transition-colors ${
        isLight
          ? 'border-[#DCE3DB] bg-[#F5F8F4]/90'
          : 'border-[#1A1F24] bg-[#080A0C]/95'
      }`}
    >
      <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-3">
        {/* Left: Title + Subtitle + Truthful Status Pill */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className={`lg:hidden p-2 rounded-lg border shrink-0 ${
              isLight
                ? 'bg-white border-[#DDE3DB] text-[#353C36] hover:text-[#181A18]'
                : 'bg-[#111417] border-[#1E2429] text-slate-300 hover:text-white'
            }`}
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className={`text-lg sm:text-xl font-semibold tracking-tight whitespace-nowrap ${
                  isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
                }`}
              >
                {pageTitle}
              </h1>
              {isLiveFallback ? (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  title={
                    liveNotice ??
                    'Broker API unreachable — running in-browser Sandbox fallback. Click to configure endpoint.'
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                    isLight
                      ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                      : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isLight ? 'bg-amber-600' : 'bg-amber-400'
                    }`}
                  />
                  API Offline · Sandbox
                </button>
              ) : (
                <span
                  title={
                    isLiveOk
                      ? 'Connected to FastAPI Broker & WebSocket stream'
                      : 'Client-side ZeroTrust Policy & Detection Engine active'
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap shrink-0 ${
                    isLight
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                      isLight ? 'bg-emerald-600' : 'bg-emerald-400'
                    }`}
                  />
                  {isLiveOk ? 'Live API Active' : 'Live Intercepting'}
                </span>
              )}
            </div>
            <p
              className={`text-xs mt-0.5 truncate ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              Sentinel Sandbox · Acme Global · 5 Agents · 26 MCP Tools
              {isLiveOk ? ' · Remote Broker Connected' : ''}
            </p>
          </div>
        </div>

        {/* Right: Cohesive Upper-Right Utility Dock + Action Controls */}
        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0 ml-auto">
          {/* Unified Segmented Control Dock (Timeframe | Connection | Theme) */}
          <div
            className={`contents md:inline-flex md:flex-nowrap md:items-center md:h-9 md:px-1 md:rounded-xl md:border md:gap-1 ${
              isLight
                ? 'md:bg-white md:border-[#DDE3DB] md:shadow-xs'
                : 'md:bg-[#0C0F12] md:border-[#1E2429]'
            }`}
          >
            {/* Segmented Timeframe Filter */}
            <div
              role="group"
              aria-label="Timeframe filter"
              className={`inline-flex items-center h-9 md:h-7 p-1 md:p-0 rounded-xl md:rounded-lg border md:border-0 ${
                isLight
                  ? 'bg-white border-[#DDE3DB] shadow-xs md:bg-transparent md:shadow-none'
                  : 'bg-[#0C0F12] border-[#1E2429] md:bg-transparent'
              }`}
            >
              {TIMEFRAMES.map((tf) => {
                const active = timeframe === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => onSelectTimeframe(tf)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 flex items-center justify-center ${
                      active
                        ? isLight
                          ? 'bg-[#181A18] text-white'
                          : 'bg-[#132924] text-emerald-400 border border-emerald-500/30'
                        : isLight
                        ? 'text-[#5C655D] hover:text-[#181A18] border border-transparent'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {tf}
                  </button>
                );
              })}
            </div>

            <span
              aria-hidden="true"
              className={`hidden md:block w-px h-4 mx-0.5 shrink-0 ${
                isLight ? 'bg-[#E2E7E1]' : 'bg-[#1E2429]'
              }`}
            />

            {/* Sandbox / Live API Connection Toggle */}
            <div
              role="group"
              aria-label="Broker connection mode"
              className={`inline-flex items-center h-9 md:h-7 p-1 md:p-0 rounded-xl md:rounded-lg border md:border-0 ${
                isLight
                  ? 'bg-white border-[#DDE3DB] shadow-xs md:bg-transparent md:shadow-none'
                  : 'bg-[#0C0F12] border-[#1E2429] md:bg-transparent'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleConnectionMode('mock')}
                title="Run in-browser ZeroTrust Policy & Detection Engine"
                className={`h-7 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  connectionMode === 'mock'
                    ? isLight
                      ? 'bg-[#EEF2ED] text-[#181A18] border-[#C6D1C4] font-semibold'
                      : 'bg-[#13222B] text-[#F8FAFC] border-cyan-500/35'
                    : isLight
                    ? 'text-[#5C655D] hover:text-[#181A18] border-transparent'
                    : 'text-slate-400 hover:text-slate-200 border-transparent'
                }`}
              >
                <Radio
                  className={`w-3 h-3 ${
                    isLight ? 'text-[#2F6F49]' : 'text-cyan-400'
                  }`}
                />
                Sandbox
              </button>
              <button
                type="button"
                onClick={() => onToggleConnectionMode('live')}
                title={
                  liveConnected
                    ? 'Connected to remote FastAPI Broker'
                    : liveNotice ?? 'Connect to FastAPI Broker API'
                }
                className={`h-7 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  connectionMode === 'live'
                    ? liveConnected
                      ? isLight
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold'
                        : 'bg-[#132924] text-emerald-300 border-emerald-500/35'
                      : isLight
                      ? 'bg-amber-50 text-amber-800 border-amber-300 font-semibold'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    : isLight
                    ? 'text-[#5C655D] hover:text-[#181A18] border-transparent'
                    : 'text-slate-400 hover:text-slate-200 border-transparent'
                }`}
              >
                {liveConnected ? (
                  <Wifi
                    className={`w-3 h-3 ${
                      isLight ? 'text-emerald-700' : 'text-emerald-400'
                    }`}
                  />
                ) : (
                  <WifiOff
                    className={`w-3 h-3 ${
                      isLight ? 'text-amber-600' : 'text-amber-400'
                    }`}
                  />
                )}
                Live API
              </button>
            </div>

            <span
              aria-hidden="true"
              className={`hidden md:block w-px h-4 mx-0.5 shrink-0 ${
                isLight ? 'bg-[#E2E7E1]' : 'bg-[#1E2429]'
              }`}
            />

            {/* Dark / Light Theme Switcher */}
            <div
              role="group"
              aria-label="Color theme"
              className={`inline-flex items-center h-9 md:h-7 p-1 md:p-0 rounded-xl md:rounded-lg border md:border-0 ${
                isLight
                  ? 'bg-white border-[#DDE3DB] shadow-xs md:bg-transparent md:shadow-none'
                  : 'bg-[#0C0F12] border-[#1E2429] md:bg-transparent'
              }`}
            >
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`h-7 inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  theme === 'dark'
                    ? 'bg-[#16222A] text-[#F8FAFC] border-cyan-500/30'
                    : 'text-[#5C655D] hover:text-[#181A18] border-transparent'
                }`}
              >
                <Moon
                  className={`w-3 h-3 ${
                    theme === 'dark' ? 'text-cyan-400' : 'text-[#5C655D]'
                  }`}
                />
                Dark
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`h-7 inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  theme === 'light'
                    ? 'bg-[#181A18] text-white border-[#181A18]'
                    : 'text-slate-400 hover:text-slate-200 border-transparent'
                }`}
              >
                <Sun
                  className={`w-3 h-3 ${
                    theme === 'light' ? 'text-amber-300' : 'text-slate-400'
                  }`}
                />
                Light
              </button>
            </div>
          </div>

          {/* Primary Actions: Alert Bell + Export Audit CTA */}
          <div className="inline-flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenLiveStream}
              aria-label={`Open Live Stream (${unreadAlerts} unread alerts)`}
              className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                isLight
                  ? 'bg-white border-[#DDE3DB] hover:border-[#BFC9BE] text-[#353C36] shadow-xs'
                  : 'bg-[#0C0F12] border-[#1E2429] hover:border-slate-600 text-slate-300'
              }`}
            >
              <Bell className="w-4 h-4" />
              {unreadAlerts > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadAlerts}
                </span>
              )}
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setExportOpen((v) => !v)}
                aria-expanded={exportOpen}
                className={`h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isLight
                    ? 'bg-[#181A18] hover:bg-[#2A2E2A] text-white shadow-sm'
                    : 'bg-[#22D3EE] hover:bg-[#38BDF8] text-[#080A0C] shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                }`}
              >
                <ArrowUp className="w-3.5 h-3.5 stroke-[2.4]" />
                Export Audit
              </button>

              {exportOpen && (
                <div
                  className={`absolute right-0 mt-2 w-44 rounded-xl border shadow-2xl py-1.5 z-40 ${
                    isLight
                      ? 'bg-white border-[#DCE3DB]'
                      : 'bg-[#111417] border-[#1E2429]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onExportAudit('json');
                      setExportOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs transition-colors flex items-center justify-between ${
                      isLight
                        ? 'text-[#181A18] hover:bg-[#F2F5F1]'
                        : 'text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <span>Download JSON</span>
                    <span
                      className={`font-mono text-[10px] ${
                        isLight ? 'text-[#0F766E]' : 'text-cyan-400'
                      }`}
                    >
                      .json
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onExportAudit('csv');
                      setExportOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs transition-colors flex items-center justify-between ${
                      isLight
                        ? 'text-[#181A18] hover:bg-[#F2F5F1]'
                        : 'text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <span>Download CSV</span>
                    <span
                      className={`font-mono text-[10px] ${
                        isLight ? 'text-emerald-700' : 'text-emerald-400'
                      }`}
                    >
                      .csv
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
