import type {
  AgentStatus,
  AuditLogEntry,
  AuditVerifyResult,
  BrokerEvaluateRequest,
  BrokerEvaluateResponse,
  DashboardSummary,
  PolicyRule,
  TimeframeKey,
  ToolCallEvent,
} from '../types/broker';

function resolveDefaultApiBase(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) return configured;
  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    // Deployed host (e.g. Vercel): use same-origin /api/v1/* serverless endpoint
    return '';
  }
  return 'http://localhost:8000';
}

export const API_BASE = resolveDefaultApiBase();

export function getBrokerWebSocketUrl(baseUrl: string = API_BASE): string {
  const normalized = baseUrl.replace(/\/+$/, '');
  if (!normalized && typeof window !== 'undefined') {
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProto}//${window.location.host}/ws/interceptions`;
  }
  if (normalized.startsWith('https://')) {
    return `${normalized.replace(/^https:\/\//, 'wss://')}/ws/interceptions`;
  }
  if (normalized.startsWith('http://')) {
    return `${normalized.replace(/^http:\/\//, 'ws://')}/ws/interceptions`;
  }
  return `ws://${normalized}/ws/interceptions`;
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  baseUrl: string = API_BASE
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    });
    if (!res.ok) {
      throw new Error(`Broker API ${res.status}: ${res.statusText}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export const brokerApi = {
  fetchHealth(baseUrl?: string) {
    return requestJson<{ ok: boolean; mode?: string; policy_version?: string }>(
      '/api/v1/health',
      {},
      baseUrl
    );
  },

  fetchDashboardSummary(timeframe: TimeframeKey, baseUrl?: string) {
    return requestJson<DashboardSummary>(
      `/api/v1/dashboard/summary?timeframe=${encodeURIComponent(timeframe)}`,
      {},
      baseUrl
    );
  },

  fetchAgents(baseUrl?: string) {
    return requestJson<AgentStatus[]>('/api/v1/agents', {}, baseUrl);
  },

  fetchInterceptions(limit = 50, baseUrl?: string) {
    return requestJson<ToolCallEvent[]>(
      `/api/v1/interceptions?limit=${limit}`,
      {},
      baseUrl
    );
  },

  evaluateBrokerCall(payload: BrokerEvaluateRequest, baseUrl?: string) {
    return requestJson<BrokerEvaluateResponse>(
      '/api/v1/broker/evaluate',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      baseUrl
    );
  },

  submitStepUpDecision(
    eventId: string,
    approved: boolean,
    baseUrl?: string
  ) {
    return requestJson<ToolCallEvent>(
      `/api/v1/broker/step-up/${encodeURIComponent(eventId)}`,
      {
        method: 'POST',
        body: JSON.stringify({ approved }),
      },
      baseUrl
    );
  },

  fetchAuditLogs(limit = 200, baseUrl?: string) {
    return requestJson<AuditLogEntry[]>(
      `/api/v1/audit/logs?limit=${limit}`,
      {},
      baseUrl
    );
  },

  verifyAuditLogs(baseUrl?: string) {
    return requestJson<AuditVerifyResult>('/api/v1/audit/verify', {}, baseUrl);
  },

  fetchPolicies(baseUrl?: string) {
    return requestJson<PolicyRule[]>('/api/v1/policies', {}, baseUrl);
  },

  updatePolicyRule(rule: PolicyRule, baseUrl?: string) {
    return requestJson<PolicyRule>(
      '/api/v1/policies',
      {
        method: 'PUT',
        body: JSON.stringify(rule),
      },
      baseUrl
    );
  },
};
