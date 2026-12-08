import { useMemo, useState } from 'react';
import { AuditLedgerModal } from './components/AuditLedgerModal';
import {
  CenterOrbitalCockpit,
  type CenterViewMode,
} from './components/CenterOrbitalCockpit';
import { DashboardAuditTable } from './components/DashboardAuditTable';
import { DashboardTelemetryStrip } from './components/DashboardTelemetryStrip';
import { EvaluationAuditTimeline } from './components/EvaluationAuditTimeline';
import { InspectionDrawer } from './components/InspectionDrawer';
import { KpiRow } from './components/KpiRow';
import { LeftSandboxRail } from './components/LeftSandboxRail';
import { RightAlertInspectorRail } from './components/RightAlertInspectorRail';
import { RightTelemetryRail } from './components/RightTelemetryRail';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { AttackSimulatorView } from './components/views/AttackSimulatorView';
import { AuditTrailView } from './components/views/AuditTrailView';
import { LiveStreamView } from './components/views/LiveStreamView';
import { PolicyEngineView } from './components/views/PolicyEngineView';
import {
  AgentsView,
  EvaluationView,
  SettingsView,
  ThreatDetectionView,
  ToolRegistryView,
} from './components/views/SecondaryViews';
import { useTheme } from './contexts/ThemeContext';
import { useBrokerStream } from './hooks/useBrokerStream';
import type { AgentId, SidebarTab } from './types/broker';
import { formatAuditCsv } from './utils/brokerEngine';

const TAB_TITLES: Record<SidebarTab, string> = {
  dashboard: 'Zero Trust AI Broker',
  live_stream: 'Live MCP Interception Stream',
  agents: 'AI Agents Roster',
  tools: 'MCP Tool Registry',
  threat_detection: 'Threat Detection Engine',
  policy_engine: 'Policy Engine',
  attack_simulator: 'Attack Simulator',
  audit_trail: 'Cryptographic Audit Trail',
  evaluation: 'Benchmark Evaluation',
  settings: 'Broker Settings',
};

export default function App() {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const broker = useBrokerStream();
  const [activeTab, setActiveTab] = useState<SidebarTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedAgentScope, setSelectedAgentScope] = useState<'all' | AgentId>(
    'all'
  );
  const [selectedTimelineEventId, setSelectedTimelineEventId] = useState<
    string | null
  >(null);
  const [inspectorSignal, setInspectorSignal] = useState(0);
  const [centerMode, setCenterMode] = useState<CenterViewMode>('orbital');
  const [drawerEventId, setDrawerEventId] = useState<string | null>(null);
  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);

  const scopedEvents = useMemo(
    () =>
      selectedAgentScope === 'all'
        ? broker.events
        : broker.events.filter((e) => e.agentId === selectedAgentScope),
    [broker.events, selectedAgentScope]
  );

  const inspectedRailEvent = useMemo(() => {
    if (selectedTimelineEventId) {
      const found = broker.events.find((e) => e.id === selectedTimelineEventId);
      if (found) return found;
    }
    return (
      scopedEvents.find(
        (e) => e.decision === 'BLOCK' || e.decision === 'STEP_UP'
      ) ??
      scopedEvents[0] ??
      broker.events[0] ??
      null
    );
  }, [broker.events, scopedEvents, selectedTimelineEventId]);

  const drawerEvent = useMemo(
    () => broker.events.find((e) => e.id === drawerEventId) ?? null,
    [broker.events, drawerEventId]
  );

  const handleExportAudit = (format: 'json' | 'csv') => {
    const content =
      format === 'json'
        ? JSON.stringify(broker.auditLogs, null, 2)
        : formatAuditCsv(broker.auditLogs);
    const mime =
      format === 'json' ? 'application/json' : 'text/csv;charset=utf-8;';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sentinel-audit-${new Date().toISOString().slice(0, 10)}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`min-h-screen flex overflow-x-clip transition-colors ${
        isLight
          ? 'bg-gradient-to-br from-[#EAEFE9] via-[#EFF3EE] to-[#E6ECE5] text-[#181A18]'
          : 'bg-[#080A0C] text-[#F8FAFC]'
      }`}
    >
      {/* Persistent Left Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadAlerts={broker.unreadAlerts}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Right Shell: Top Header + Workspace Body */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopHeader
          pageTitle={TAB_TITLES[activeTab]}
          unreadAlerts={broker.unreadAlerts}
          connectionMode={broker.connectionMode}
          liveConnected={broker.liveConnected}
          liveNotice={broker.liveNotice}
          onToggleConnectionMode={broker.setConnectionMode}
          timeframe={broker.timeframe}
          onSelectTimeframe={broker.setTimeframe}
          onExportAudit={handleExportAudit}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenLiveStream={() => setActiveTab('live_stream')}
          onOpenSettings={() => setActiveTab('settings')}
        />

        {activeTab === 'dashboard' ? (
          /* Sequential Dark-Mode Cockpit Dashboard */
          <main className="flex-1 min-w-0 px-4 sm:px-5 py-5 space-y-5 max-w-[1440px] w-full mx-auto">
            {/* Sequence 1: 4 Signature Top KPI Cards */}
            <KpiRow summary={broker.summary} />

            {/* Sequence 2: Simulated Policy Cockpit (with Agent Trust Scores inside top hero box) */}
            <CenterOrbitalCockpit
              summary={broker.summary}
              agents={broker.agents}
              selectedAgentScope={selectedAgentScope}
              onSelectAgentScope={setSelectedAgentScope}
              centerMode={centerMode}
              onChangeCenterMode={setCenterMode}
              timeframe={broker.timeframe}
              onSimulateCheck={() => setActiveTab('attack_simulator')}
            />

            {/* Sequence 3: Evaluation Metrics & Tamper-Evident Audit Feed */}
            <DashboardTelemetryStrip
              evaluationMetrics={broker.summary.evaluationMetrics}
              auditFeed={broker.auditFeed}
              onOpenLedgerModal={() => setLedgerModalOpen(true)}
            />

            {/* Sequence 4: 3-Column Strip (Sentinel Sandbox, Mitigated Threat Frequency, MCP Security Broker) */}
            <LeftSandboxRail
              agents={broker.agents}
              tools={broker.tools}
              events={broker.events}
              selectedAgentScope={selectedAgentScope}
              onSelectAgentScope={setSelectedAgentScope}
              totalCalls={broker.summary.interceptedCalls}
              blockedCalls={broker.summary.threatsBlocked}
              onOpenLiveStream={() => setActiveTab('live_stream')}
              onOpenPolicyEngine={() => setActiveTab('policy_engine')}
              onEvaluateTestAction={() => setActiveTab('attack_simulator')}
            />

            {/* Sequence 5: Evaluation & Execution Audit Timeline */}
            <EvaluationAuditTimeline
              events={broker.events}
              selectedAgentScope={selectedAgentScope}
              selectedEventId={inspectedRailEvent?.id ?? null}
              isOrbitalActive={centerMode === 'orbital'}
              onSelectEvent={(ev) => {
                setSelectedTimelineEventId(ev.id);
                setInspectorSignal((n) => n + 1);
              }}
              onActivateOrbitalOverview={() => setCenterMode('orbital')}
              onNavigateTab={setActiveTab}
              onOpenLedgerModal={() => setLedgerModalOpen(true)}
            />

            {/* Sequence 5: Accessible Horizontal Real-Time Alert & Log Detail Inspector */}
            <RightAlertInspectorRail
              event={inspectedRailEvent}
              selectionSignal={inspectorSignal}
              onResetToLatest={() => setSelectedTimelineEventId(null)}
              onOpenInspectionDrawer={(ev) => setDrawerEventId(ev.id)}
              onStepUpDecision={broker.resolveStepUp}
              onOpenLedgerModal={() => setLedgerModalOpen(true)}
            />

            {/* Sequence 6 (Bottom): Full-Width Live Interception Stream & Security Audit Trail */}
            <DashboardAuditTable
              events={scopedEvents}
              selectedEventId={inspectedRailEvent?.id ?? null}
              connectionMode={broker.connectionMode}
              liveConnected={broker.liveConnected}
              onSelectEvent={(ev) => {
                setSelectedTimelineEventId(ev.id);
                setInspectorSignal((n) => n + 1);
              }}
              onInspectEvent={(ev) => setDrawerEventId(ev.id)}
              onOpenLedgerModal={() => setLedgerModalOpen(true)}
              onExportJson={() => handleExportAudit('json')}
            />
          </main>
        ) : (
          /* Secondary Governance & Lab Views with Top 3-Box Telemetry Strip */
          <div className="flex-1 flex flex-col min-w-0 px-4 sm:px-6 py-5 space-y-5 max-w-[1440px] w-full mx-auto">
            <RightTelemetryRail
              agents={broker.agents}
              evaluationMetrics={broker.summary.evaluationMetrics}
              auditFeed={broker.auditFeed}
              onOpenLedgerModal={() => setLedgerModalOpen(true)}
            />

            <main
              className={`min-w-0 ${
                isLight ? 'sentinel-secondary-light' : ''
              }`}
            >
              {activeTab === 'live_stream' && (
                <LiveStreamView
                  events={broker.events}
                  streamPaused={broker.streamPaused}
                  onTogglePause={() => broker.setStreamPaused((p) => !p)}
                  onInspectEvent={(ev) => setDrawerEventId(ev.id)}
                  onStepUpDecision={broker.resolveStepUp}
                  onClearUnread={broker.clearUnreadAlerts}
                />
              )}

              {activeTab === 'agents' && (
                <AgentsView agents={broker.agents} tools={broker.tools} />
              )}

              {activeTab === 'tools' && (
                <ToolRegistryView
                  tools={broker.tools}
                  agents={broker.agents}
                  onTestInSimulator={() => setActiveTab('attack_simulator')}
                />
              )}

              {activeTab === 'threat_detection' && <ThreatDetectionView />}

              {activeTab === 'policy_engine' && (
                <PolicyEngineView
                  agents={broker.agents}
                  policies={broker.policies}
                  onUpdatePolicy={broker.updatePolicy}
                />
              )}

              {activeTab === 'attack_simulator' && (
                <AttackSimulatorView
                  agents={broker.agents}
                  tools={broker.tools}
                  onEvaluate={broker.evaluateAttack}
                  onStepUpDecision={broker.resolveStepUp}
                  onInspectEvent={(ev) => setDrawerEventId(ev.id)}
                  onJumpToAudit={() => setActiveTab('audit_trail')}
                />
              )}

              {activeTab === 'audit_trail' && (
                <AuditTrailView
                  auditLogs={broker.auditLogs}
                  lastVerifyResult={broker.lastVerifyResult}
                  onVerifyChain={broker.verifyChain}
                />
              )}

              {activeTab === 'evaluation' && (
                <EvaluationView metrics={broker.summary.evaluationMetrics} />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  apiBaseUrl={broker.apiBaseUrl}
                  onChangeApiBaseUrl={broker.setApiBaseUrl}
                  connectionMode={broker.connectionMode}
                  onChangeConnectionMode={broker.setConnectionMode}
                />
              )}
            </main>
          </div>
        )}
      </div>

      {/* Slide-over Payload & SHA-256 Inspection Drawer */}
      <InspectionDrawer
        event={drawerEvent}
        onClose={() => setDrawerEventId(null)}
        onStepUpDecision={broker.resolveStepUp}
      />

      {/* Hash-Verified Immutable Audit Ledger Modal */}
      <AuditLedgerModal
        open={ledgerModalOpen}
        auditLogs={broker.auditLogs}
        onClose={() => setLedgerModalOpen(false)}
        onExportLedger={() => handleExportAudit('json')}
      />
    </div>
  );
}
