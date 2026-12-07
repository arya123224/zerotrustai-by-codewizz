import React from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  FileSearch,
  FlaskConical,
  LayoutDashboard,
  Lock,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Wrench,
  X,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { SidebarTab } from '../types/broker';

interface SidebarProps {
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
  unreadAlerts: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: SidebarTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeText?: string;
  badgeTone?: 'orange' | 'purple';
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  unreadAlerts,
  mobileOpen,
  onCloseMobile,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const sections: Array<{ title: string; items: NavItem[] }> = [
    {
      title: 'OVERVIEW',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        {
          id: 'live_stream',
          label: 'Live Stream',
          icon: Activity,
          badgeText: unreadAlerts > 0 ? String(unreadAlerts) : undefined,
          badgeTone: 'orange',
        },
        { id: 'agents', label: 'AI Agents (5)', icon: Bot },
        { id: 'tools', label: 'Tool Registry (26)', icon: Wrench },
      ],
    },
    {
      title: 'SECURITY',
      items: [
        { id: 'threat_detection', label: 'Threat Detection', icon: ShieldAlert },
        { id: 'policy_engine', label: 'Policy Engine', icon: SlidersHorizontal },
        {
          id: 'attack_simulator',
          label: 'Attack Simulator',
          icon: FlaskConical,
          badgeText: 'Lab',
          badgeTone: 'purple',
        },
      ],
    },
    {
      title: 'GOVERNANCE',
      items: [
        { id: 'audit_trail', label: 'Audit Trail', icon: FileSearch },
        { id: 'evaluation', label: 'Evaluation', icon: CheckCircle2 },
        { id: 'settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  const handleClick = (id: SidebarTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const navContent = (
    <div
      className={`flex flex-col h-full border-r w-[240px] select-none transition-colors ${
        isLight
          ? 'bg-[#F6F9F5]/95 border-[#DCE3DB]'
          : 'bg-[#0C0F12] border-[#1A1F24]'
      }`}
    >
      {/* Top Brand Mark */}
      <div
        className={`flex items-center justify-between px-5 py-5 border-b ${
          isLight ? 'border-[#DCE3DB]/80' : 'border-[#1A1F24]/70'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm shrink-0 ${
              isLight ? 'bg-[#181A18]' : 'bg-white'
            }`}
          >
            <Lock
              className={`w-4 h-4 stroke-[2.3] ${
                isLight ? 'text-white' : 'text-[#080A0C]'
              }`}
            />
          </div>
          <div className="min-w-0">
            <div
              className={`text-[15px] font-semibold tracking-tight whitespace-nowrap ${
                isLight ? 'text-[#181A18]' : 'text-[#F8FAFC]'
              }`}
            >
              Sentinel Broker
            </div>
            <div
              className={`text-[11px] whitespace-nowrap ${
                isLight ? 'text-[#5C655D]' : 'text-[#94A3B8]'
              }`}
            >
              Acme Global · MCP
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className={`lg:hidden p-1.5 rounded-lg ${
            isLight
              ? 'text-[#5C655D] hover:text-[#181A18] hover:bg-black/5'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav aria-label="Primary Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {sections.map((section) => (
          <div key={section.title}>
            <div
              className={`px-3 mb-2 text-[10px] font-semibold tracking-[0.12em] ${
                isLight ? 'text-[#778078]' : 'text-slate-500'
              }`}
            >
              {section.title}
            </div>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleClick(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors duration-150 ${
                        isActive
                          ? isLight
                            ? 'bg-[#E3EDE5] text-[#1F5E3B] font-semibold'
                            : 'bg-emerald-500/10 text-emerald-400'
                          : isLight
                          ? 'text-[#535C54] hover:text-[#181A18] hover:bg-[#EAF0E9]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.03]'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full ${
                            isLight
                              ? 'bg-[#2E6B47]'
                              : 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.75)]'
                          }`}
                        />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive
                              ? isLight
                                ? 'text-[#1F5E3B]'
                                : 'text-emerald-400'
                              : isLight
                              ? 'text-[#6E776F]'
                              : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate whitespace-nowrap">{item.label}</span>
                      </span>
                      {item.badgeText && (
                        <span
                          className={`ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums shrink-0 ${
                            item.badgeTone === 'orange'
                              ? 'bg-orange-500 text-white'
                              : isLight
                              ? 'bg-violet-100 text-violet-700 border border-violet-200'
                              : 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                          }`}
                        >
                          {item.badgeText}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Sandbox Status */}
      <div
        className={`px-4 py-3.5 border-t ${
          isLight ? 'border-[#DCE3DB]' : 'border-[#1A1F24]'
        }`}
      >
        <div
          className={`rounded-xl border px-3 py-2.5 ${
            isLight
              ? 'bg-[#EDF2EC] border-[#DCE3DB]'
              : 'bg-[#111417] border-[#1E2429]'
          }`}
        >
          <div
            className={`text-[11px] font-medium ${
              isLight ? 'text-[#181A18]' : 'text-slate-300'
            }`}
          >
            Sentinel Sandbox v2.4
          </div>
          <div
            className={`text-[11px] font-mono mt-0.5 ${
              isLight ? 'text-[#5C655D]' : 'text-slate-500'
            }`}
          >
            SHA-256 Chain Active
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{navContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
