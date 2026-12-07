import React from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  FileSearch,
  FlaskConical,
  LayoutGrid,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import type { SidebarTab } from '../types/broker';

interface FloatingDockProps {
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
  unreadAlerts: number;
}

const DOCK_ITEMS: Array<{
  id: SidebarTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'live_stream', label: 'Live Stream', icon: Activity },
  { id: 'agents', label: 'AI Agents (5)', icon: Bot },
  { id: 'tools', label: 'Tool Registry (26)', icon: Wrench },
  { id: 'threat_detection', label: 'Threat Detection', icon: ShieldAlert },
  { id: 'policy_engine', label: 'Policy Engine', icon: SlidersHorizontal },
  { id: 'attack_simulator', label: 'Attack Simulator', icon: FlaskConical },
  { id: 'audit_trail', label: 'Audit Trail', icon: FileSearch },
  { id: 'evaluation', label: 'Evaluation', icon: CheckCircle2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const FloatingDock: React.FC<FloatingDockProps> = ({
  activeTab,
  onSelectTab,
  unreadAlerts,
}) => {
  return (
    <nav
      aria-label="Workspace Dock"
      className="flex justify-center pt-0.5 pb-1"
    >
      <div className="inline-flex flex-wrap items-center justify-center gap-1 px-2.5 py-1.5 rounded-full bg-[#111417] border border-[#232B33] shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                isActive
                  ? 'bg-[#F8FAFC] text-[#080A0C] shadow-sm'
                  : 'text-slate-400 hover:text-[#F8FAFC] hover:bg-white/[0.06]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {isActive && (
                <span className="hidden sm:inline whitespace-nowrap">
                  {item.label}
                </span>
              )}
              {item.id === 'live_stream' && unreadAlerts > 0 && !isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 absolute top-1.5 right-1.5" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
