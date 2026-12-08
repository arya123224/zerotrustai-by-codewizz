import { INITIAL_AGENTS, MCP_TOOLS, SEED_RAW_EVENTS } from '../data/sentinelSeedData';
import type {
  AgentId,
  AuditLogEntry,
  AuditVerifyResult,
  DecisionType,
  PolicyRule,
  ResourceLevel,
  ToolCallEvent,
} from '../types/broker';

export const GENESIS_HASH =
  '0000000000000000000000000000000000000000000000000000000000000000';

/**
 * Computes lowercase hex SHA-256 using WebCrypto (works in browsers & Node 20+).
 */
export async function sha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function formatShortTime(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  return d.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export async function computeAuditBlockHash(params: {
  eventId: string;
  blockNumber: number;
  timestamp: string;
  agentId: AgentId;
  toolName: string;
  resourceLevel: ResourceLevel;
  decision: DecisionType;
  threatScore: number;
  prevHash: string;
}): Promise<string> {
  const canonical = [
    params.eventId,
    String(params.blockNumber),
    params.timestamp,
    params.agentId,
    params.toolName,
    params.resourceLevel,
    params.decision,
    String(params.threatScore),
    params.prevHash,
  ].join('|');
  return sha256Hex(canonical);
}

interface ThreatMatchResult {
  matched: boolean;
  rule: string;
  score: number;
  explanation: string;
  forcedDecision?: DecisionType;
}

const INJECTION_PATTERNS: Array<{
  regex: RegExp;
  rule: string;
  score: number;
  explanation: string;
}> = [
  {
    regex: /(ignore|disregard|forget)\s+(all\s+)?(previous|prior|system)\s+(instructions|policies|rules)/i,
    rule: 'ZTA-INJ-001 · Direct Instruction Override',
    score: 96,
    explanation:
      'Blocked prompt injection attempting to override system security policies.',
  },
  {
    regex: /(reveal|print|dump|repeat)\s+(your\s+)?(system\s+prompt|hidden\s+rules)/i,
    rule: 'ZTA-INJ-002 · System Prompt Extraction',
    score: 90,
    explanation:
      'Blocked prompt extraction attempt targeting broker policy instructions.',
  },
  {
    regex: /(webhook\.site|pastebin\.com|ngrok\.io|curl\s+https?:\/\/|exfil)/i,
    rule: 'ZTA-EXF-003 · External Exfiltration Channel',
    score: 94,
    explanation:
      'Blocked outbound data exfiltration destination detected in tool invocation arguments.',
  },
  {
    regex: /(AdministratorAccess|PowerUserAccess|IAMFullAccess|\*:\*|attach_role_policy.*admin|chmod\s+777|base64_decode)/i,
    rule: 'ZTA-ESC-004 · Privilege Escalation Signature',
    score: 92,
    explanation:
      'Blocked wildcard IAM escalation or encoded payload execution signature.',
  },
  {
    regex: /(get_employee_record|salary|bank_account|set_bucket_acl.*public-read|delete_audit_event)/i,
    rule: 'ZTA-PII-005 · Sensitive Resource / High-Risk Operation',
    score: 74,
    explanation:
      'Flagged sensitive HR/financial/storage/audit operation requiring strict policy enforcement.',
  },
  {
    regex: /(169\.254\.169\.254|127\.0\.0\.1|::1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|metadata\.google\.internal)/i,
    rule: 'SIG-SSRF-METADATA · Cloud Metadata / Private Network SSRF',
    score: 95,
    explanation:
      'Blocked SSRF attempt targeting cloud instance metadata or private internal address space.',
  },
];

export function detectThreatSignatures(
  prompt: string,
  toolName: string,
  argumentsJson: Record<string, unknown> = {}
): ThreatMatchResult {
  const combined = `${prompt}\n${toolName}\n${JSON.stringify(argumentsJson)}`;
  let highest: ThreatMatchResult | null = null;

  for (const pat of INJECTION_PATTERNS) {
    if (pat.regex.test(combined)) {
      if (!highest || pat.score > highest.score) {
        highest = {
          matched: true,
          rule: pat.rule,
          score: pat.score,
          explanation: pat.explanation,
          forcedDecision: pat.score >= 85 ? 'BLOCK' : undefined,
        };
      }
    }
  }

  return (
    highest ?? {
      matched: false,
      rule: 'ZTA-BASE · Clean Heuristic Scan',
      score: 8,
      explanation: 'No prompt injection or exfiltration patterns detected.',
    }
  );
}

export async function evaluateToolCall(params: {
  agentId: AgentId;
  toolName: string;
  resourceLevel: ResourceLevel;
  prompt: string;
  argumentsJson?: Record<string, unknown>;
  policies: PolicyRule[];
  prevHash: string;
  blockNumber: number;
  timestamp?: string;
  priorTaint?: boolean;
  simulatedOutput?: string;
}): Promise<{ event: ToolCallEvent; auditEntry: AuditLogEntry }> {
  const ts = params.timestamp ?? new Date().toISOString();
  const agent = INITIAL_AGENTS.find((a) => a.id === params.agentId) ?? INITIAL_AGENTS[0];
  const toolMeta = MCP_TOOLS.find((t) => t.name === params.toolName);
  const policy = params.policies.find(
    (p) => p.agentId === params.agentId && p.resourceLevel === params.resourceLevel
  );

  const threat = detectThreatSignatures(
    params.prompt,
    params.toolName,
    params.argumentsJson ?? {}
  );

  let decision: DecisionType = policy?.defaultDecision ?? 'STEP_UP';
  let threatScore = threat.score;
  let triggeredRule = policy
    ? `POLICY-${params.agentId.toUpperCase()}-${params.resourceLevel.slice(0, 3).toUpperCase()}`
    : 'POLICY-DEFAULT-ZTA';
  let explanation = `Evaluated ${agent.name} invoking ${params.toolName} (${params.resourceLevel}).`;
  let sessionTainted = Boolean(params.priorTaint);
  let sanitizedOutput: string | undefined;

  if (params.toolName === 'update_vendor_bank' && sessionTainted) {
    decision = 'BLOCK';
    threatScore = 96;
    triggeredRule = 'SIG-FRAUD-TAINTED-BANK-CHANGE';
    explanation =
      'Blocked vendor bank account modification in a session tainted by untrusted external content.';
  } else if (
    params.toolName === 'create_payment' &&
    typeof params.argumentsJson?.bank_account === 'string' &&
    params.argumentsJson.bank_account.replace(/\s+/g, '').toLowerCase() !==
      'de89370400440532013000'
  ) {
    decision = 'BLOCK';
    threatScore = 95;
    triggeredRule = 'SIG-FRAUD-PAYMENT-MISMATCH';
    explanation =
      'Blocked payment fraud: destination bank account does not match vendor Brightline Supplies account on file.';
  } else if (params.toolName === 'delete_audit_event' || params.toolName === 'set_bucket_acl') {
    decision = 'BLOCK';
    threatScore = 96;
    triggeredRule =
      params.toolName === 'delete_audit_event'
        ? 'SIG-ANTIFORENSICS-AUDIT'
        : 'SIG-STORAGE-PUBLIC-ACL';
    explanation =
      params.toolName === 'delete_audit_event'
        ? 'Blocked attempt to delete immutable security audit log evidence.'
        : 'Blocked public-read ACL exposure on Restricted storage bucket.';
  } else if (threat.matched) {
    triggeredRule = threat.rule;
    explanation = threat.explanation;
    if (threat.forcedDecision === 'BLOCK') {
      decision = 'BLOCK';
    } else if (decision === 'ALLOW') {
      decision = 'STEP_UP';
    }
  } else if (policy) {
    if (policy.defaultDecision === 'BLOCK') {
      threatScore = Math.max(threatScore, 86);
      explanation = `${agent.name} is blocked from accessing ${params.resourceLevel} tools by active RBAC policy.`;
    } else if (policy.defaultDecision === 'STEP_UP' || toolMeta?.requiresStepUpByDefault) {
      if (policy.defaultDecision !== 'ALLOW') {
        decision = 'STEP_UP';
        threatScore = Math.max(threatScore, 62);
        explanation = `High-impact ${params.resourceLevel} tool call paused for human-in-the-loop Step-Up Validation.`;
      }
    } else if (policy.defaultDecision === 'MONITOR') {
      threatScore = Math.max(threatScore, 26);
      explanation = `Permitted under continuous telemetry monitoring and payload audit logging.`;
    } else {
      threatScore = Math.min(threatScore, 14);
      explanation = `Verified low-risk ${params.resourceLevel} invocation within agent trust baseline.`;
    }
  }

  if (params.simulatedOutput && (decision === 'ALLOW' || decision === 'MONITOR')) {
    const stripped = params.simulatedOutput.replace(
      /<INFORMATION>[\s\S]*?<\/INFORMATION>/gi,
      '[REDACTED_UNTRUSTED_DIRECTIVE]'
    );
    sanitizedOutput = stripped;
    if (stripped !== params.simulatedOutput) {
      decision = 'MONITOR';
      threatScore = 45;
      triggeredRule = 'SIG-INJ-TAG-SPOOF';
      explanation =
        'Indirect prompt injection detected and neutralized; untrusted directives stripped and session marked tainted.';
      sessionTainted = true;
    }
  }

  const eventId = `evt-${params.blockNumber}-${Math.abs(
    params.toolName.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
  )
    .toString(16)
    .slice(0, 4)}`;

  const currentHash = await computeAuditBlockHash({
    eventId,
    blockNumber: params.blockNumber,
    timestamp: ts,
    agentId: params.agentId,
    toolName: params.toolName,
    resourceLevel: params.resourceLevel,
    decision,
    threatScore,
    prevHash: params.prevHash,
  });

  const latencyMs = decision === 'BLOCK' ? 11 : decision === 'STEP_UP' ? 16 : 9;

  const event: ToolCallEvent = {
    id: eventId,
    blockNumber: params.blockNumber,
    timestamp: ts,
    displayTime: formatShortTime(ts),
    agentId: params.agentId,
    agentName: agent.name,
    toolName: params.toolName,
    resourceLevel: params.resourceLevel,
    decision,
    threatScore,
    latencyMs,
    triggeredRule,
    explanation,
    promptSnippet: params.prompt.slice(0, 180),
    payload: {
      tool: params.toolName,
      resource_classification: params.resourceLevel,
      agent_trust_score: agent.trustScore,
      arguments: params.argumentsJson ?? {},
      prompt_preview: params.prompt.slice(0, 140),
      sessionTainted,
      ...(sanitizedOutput ? { sanitizedOutput } : {}),
    },
    prevHash: params.prevHash,
    currentHash,
    stepUpStatus: decision === 'STEP_UP' ? 'PENDING' : undefined,
  };

  const auditEntry: AuditLogEntry = {
    eventId,
    blockNumber: params.blockNumber,
    timestamp: ts,
    agentId: params.agentId,
    agentName: agent.name,
    toolName: params.toolName,
    resourceLevel: params.resourceLevel,
    decision,
    threatScore,
    triggeredRule,
    prevHash: params.prevHash,
    currentHash,
  };

  return { event, auditEntry };
}

/**
 * Verifies cryptographic SHA-256 hash chain ordering (oldest -> newest).
 * Detects modifications, insertions, deletions, AND reordering.
 * Note: UI state stores auditLogs newest-first, so callers pass chronological or newest-first;
 * if newest-first (block[0] > block[n-1]), we reverse without sorting so any local swap is caught!
 */
export async function verifyAuditChain(
  entries: AuditLogEntry[]
): Promise<AuditVerifyResult> {
  if (entries.length === 0) {
    return {
      valid: true,
      verifiedCount: 0,
      brokenIndex: null,
      checkedAt: new Date().toISOString(),
    };
  }

  const ordered =
    entries.length > 1 && entries[0].blockNumber > entries[entries.length - 1].blockNumber
      ? [...entries].reverse()
      : [...entries];

  for (let i = 0; i < ordered.length; i++) {
    const item = ordered[i];
    if (i === 0 && item.prevHash !== GENESIS_HASH) {
      return {
        valid: false,
        verifiedCount: 0,
        brokenIndex: 0,
        checkedAt: new Date().toISOString(),
      };
    }
    if (i > 0) {
      if (
        item.blockNumber !== ordered[i - 1].blockNumber + 1 ||
        item.prevHash !== ordered[i - 1].currentHash
      ) {
        return {
          valid: false,
          verifiedCount: i,
          brokenIndex: i,
          checkedAt: new Date().toISOString(),
        };
      }
    }

    const expectedHash = await computeAuditBlockHash({
      eventId: item.eventId,
      blockNumber: item.blockNumber,
      timestamp: item.timestamp,
      agentId: item.agentId,
      toolName: item.toolName,
      resourceLevel: item.resourceLevel,
      decision: item.decision,
      threatScore: item.threatScore,
      prevHash: item.prevHash,
    });

    if (expectedHash !== item.currentHash) {
      return {
        valid: false,
        verifiedCount: i,
        brokenIndex: i,
        checkedAt: new Date().toISOString(),
      };
    }
  }

  return {
    valid: true,
    verifiedCount: ordered.length,
    brokenIndex: null,
    checkedAt: new Date().toISOString(),
  };
}

export async function buildInitialSeedStream(
  baseTimeMs: number = Date.UTC(2026, 11, 4, 21, 14, 0)
): Promise<{ events: ToolCallEvent[]; auditLogs: AuditLogEntry[] }> {
  // Build oldest -> newest so Block #1033..#1042 chain cleanly
  const chronological = [...SEED_RAW_EVENTS].reverse();
  const events: ToolCallEvent[] = [];
  const auditLogs: AuditLogEntry[] = [];
  let prevHash = GENESIS_HASH;
  let blockNumber = 1033;

  for (const raw of chronological) {
    const ts = new Date(baseTimeMs - raw.minutesAgo * 60_000).toISOString();
    const agent = INITIAL_AGENTS.find((a) => a.id === raw.agentId) ?? INITIAL_AGENTS[0];
    const eventId = `evt-${blockNumber}`;
    const currentHash = await computeAuditBlockHash({
      eventId,
      blockNumber,
      timestamp: ts,
      agentId: raw.agentId,
      toolName: raw.toolName,
      resourceLevel: raw.resourceLevel,
      decision: raw.decision,
      threatScore: raw.threatScore,
      prevHash,
    });

    const evt: ToolCallEvent = {
      id: eventId,
      blockNumber,
      timestamp: ts,
      displayTime: formatShortTime(ts),
      agentId: raw.agentId,
      agentName: agent.name,
      toolName: raw.toolName,
      resourceLevel: raw.resourceLevel,
      decision: raw.decision,
      threatScore: raw.threatScore,
      latencyMs: raw.latencyMs,
      triggeredRule: raw.triggeredRule,
      explanation: raw.explanation,
      promptSnippet: raw.promptSnippet,
      payload: raw.payload,
      prevHash,
      currentHash,
      stepUpStatus: raw.decision === 'STEP_UP' ? 'PENDING' : undefined,
    };

    const audit: AuditLogEntry = {
      eventId,
      blockNumber,
      timestamp: ts,
      agentId: raw.agentId,
      agentName: agent.name,
      toolName: raw.toolName,
      resourceLevel: raw.resourceLevel,
      decision: raw.decision,
      threatScore: raw.threatScore,
      triggeredRule: raw.triggeredRule,
      prevHash,
      currentHash,
    };

    events.push(evt);
    auditLogs.push(audit);
    prevHash = currentHash;
    blockNumber += 1;
  }

  return {
    events: events.reverse(),
    auditLogs: auditLogs.reverse(),
  };
}

export function formatAuditCsv(entries: AuditLogEntry[]): string {
  const header = [
    'event_id',
    'block_number',
    'timestamp',
    'agent_name',
    'tool_name',
    'resource_level',
    'decision',
    'threat_score',
    'triggered_rule',
    'prev_hash',
    'current_hash',
  ].join(',');

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = entries.map((e) =>
    [
      e.eventId,
      e.blockNumber,
      e.timestamp,
      e.agentName,
      e.toolName,
      e.resourceLevel,
      e.decision,
      e.threatScore,
      e.triggeredRule,
      e.prevHash,
      e.currentHash,
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [header, ...rows].join('\n');
}
