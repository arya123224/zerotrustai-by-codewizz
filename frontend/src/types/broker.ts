export type DecisionType =
  | 'ALLOW'
  | 'MONITOR'
  | 'STEP_UP'
  | 'BLOCK';

export type ResourceLevel =
  | 'Public'
  | 'Internal'
  | 'Confidential'
  | 'Restricted';

export type AgentId =
  | 'finance'
  | 'hr'
  | 'cloudops'
  | 'secinv'
  | 'support';

export type TrustTier =
  | 'TRUSTED'
  | 'MONITORED'
  | 'ELEVATED RISK'
  | 'RESTRICTED';

export type TimeframeKey = '1H' | '24H' | '7D' | '30D';

export type ConnectionMode = 'mock' | 'live';

export type SidebarTab =
  | 'dashboard'
  | 'live_stream'
  | 'agents'
  | 'tools'
  | 'threat_detection'
  | 'policy_engine'
  | 'attack_simulator'
  | 'audit_trail'
  | 'evaluation'
  | 'settings';

export interface AgentStatus {
  id: AgentId;
  name: string;
  shortName: string;
  trustScore: number;
  tier: TrustTier;
  toolCount: number;
  ringColor: 'cyan' | 'purple' | 'amber' | 'emerald' | 'crimson';
  ownerTeam: string;
  model: string;
  callsCount: number;
  blockedCount: number;
  lastActive: string;
}

export interface McpTool {
  id: string;
  name: string;
  agentId: AgentId;
  resourceLevel: ResourceLevel;
  riskTier: 'Low' | 'Medium' | 'High' | 'Critical';
  description: string;
  callsToday: number;
  requiresStepUpByDefault: boolean;
}

export interface ToolCallEvent {
  id: string;
  blockNumber: number;
  timestamp: string;
  displayTime: string;
  agentId: AgentId;
  agentName: string;
  toolName: string;
  resourceLevel: ResourceLevel;
  decision: DecisionType;
  threatScore: number;
  latencyMs: number;
  triggeredRule: string;
  explanation: string;
  promptSnippet: string;
  payload: Record<string, unknown>;
  prevHash: string;
  currentHash: string;
  stepUpStatus?: 'PENDING' | 'APPROVED' | 'DENIED';
}

export interface AuditLogEntry {
  eventId: string;
  blockNumber: number;
  timestamp: string;
  agentId: AgentId;
  agentName: string;
  toolName: string;
  resourceLevel: ResourceLevel;
  decision: DecisionType;
  threatScore: number;
  triggeredRule: string;
  prevHash: string;
  currentHash: string;
  tampered?: boolean;
}

export interface PolicyRule {
  id: string;
  agentId: AgentId;
  resourceLevel: ResourceLevel;
  defaultDecision: DecisionType;
  requireMfaStepUp: boolean;
  inspectPromptInjection: boolean;
  maxCallsPerMinute: number;
  updatedAt: string;
}

export interface ActivitySeriesPoint {
  label: string;
  allowed: number;
  blockedOrStepUp: number;
  streamAllowed: number;
  streamFlagged: number;
}

export interface DecisionMixSlice {
  decision: DecisionType;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

export interface HeatmapRow {
  agentId: AgentId;
  agentLabel: string;
  /** 14 hourly buckets, intensity 0 (low) to 4 (critical) */
  cells: number[];
}

export interface EvaluationMetric {
  id: string;
  label: string;
  valueText: string;
  percent: number;
  color: 'cyan' | 'purple' | 'amber';
}

export interface AuditFeedItem {
  id: string;
  title: string;
  subtitle: string;
  tone: 'crimson' | 'amber' | 'cyan' | 'emerald';
  iconType: 'shield' | 'lock' | 'check' | 'bolt';
}

export interface DashboardSummary {
  interceptedCalls: number;
  interceptedDelta: string;
  threatsBlocked: number;
  threatsDelta: string;
  brokerLatencyMs: number;
  latencyDelta: string;
  detectionAccuracy: number;
  enforcementRate: number;
  unreadAlerts: number;
  activitySeries: ActivitySeriesPoint[];
  decisionMix: DecisionMixSlice[];
  heatmap: HeatmapRow[];
  evaluationMetrics: EvaluationMetric[];
}

export interface BrokerEvaluateRequest {
  agentId: AgentId;
  toolName: string;
  resourceLevel: ResourceLevel;
  prompt: string;
  argumentsJson?: Record<string, unknown>;
  sessionId?: string;
  resetSession?: boolean;
  priorTaint?: boolean;
  simulatedOutput?: string;
}

export interface BrokerEvaluateResponse {
  event: ToolCallEvent;
  auditEntry: AuditLogEntry;
}

export interface AuditVerifyResult {
  valid: boolean;
  verifiedCount: number;
  brokenIndex: number | null;
  checkedAt: string;
}

export interface ThreatSignature {
  id: string;
  name: string;
  category: 'Prompt Injection' | 'Data Exfiltration' | 'Privilege Escalation' | 'Tool Poisoning';
  severity: 'Critical' | 'High' | 'Medium';
  pattern: string;
  matches24h: number;
  action: DecisionType;
  enabled: boolean;
}
