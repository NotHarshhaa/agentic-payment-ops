/** Mirrors the backend's response models in backend/domain.py and backend/api/schemas.py. */

export type Action = "RETRY" | "DO_NOT_RETRY" | "HOLD_FOR_VERIFICATION" | "RECONCILE" | "ESCALATE";

export type Status =
  | "COMPLETED"
  | "IN_FLIGHT"
  | "DECLINED"
  | "FAILED"
  | "UNCERTAIN"
  | "INCONSISTENT"
  | "DUPLICATE"
  | "CONFLICTING";

/** Totals in minor units, keyed by currency code. */
export type Amounts = Record<string, number>;

export type Source = "rules" | "gemini";

export interface CaseSummary {
  case_id: string;
  status: Status;
  needs_attention: boolean;
  actions: Action[];
  reason: string;
  amount_minor: number | null;
  currency: string | null;
  merchant_id: string | null;
  batch_id: string | null;
  incident_id: string | null;
  attempts: number;
  first_event_at: string;
}

export interface CasePage {
  items: CaseSummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface ActionGroup {
  actions: Action[];
  count: number;
  amounts_minor: Amounts;
}

export interface Incident {
  incident_id: string;
  kind: "DB_POOL_EXHAUSTION" | "GATEWAY_OUTAGE" | "BATCH_WORKER_CRASH" | "SHARED_FAILURE";
  title: string;
  resource: string;
  started_at: string;
  ended_at: string | null;
  case_ids: string[];
  amounts_minor: Amounts;
}

export interface VolumeBucket {
  start: string;
  healthy: number;
  attention: number;
}

export interface Batch {
  batch_id: string;
  started_at: string;
  total: number;
  attention: number;
  outcome: string;
  worker_crashed: boolean;
}

export interface Overview {
  latest_payment_at: string | null;
  event_count: number;
  case_count: number;
  attention_count: number;
  amounts_at_risk: Amounts;
  status_counts: Record<Status, number>;
  action_groups: ActionGroup[];
  volume: VolumeBucket[];
  bucket_minutes: number;
  incidents: Incident[];
  batches: Batch[];
}

export interface PaymentEvent {
  event_id: string;
  timestamp: string;
  service: string;
  event_type: string;
  transaction_id: string | null;
  trace_id: string | null;
  idempotency_key: string | null;
  processor_ref: string | null;
  batch_id: string | null;
  resource: string | null;
  reason_code: string | null;
  message: string;
}

export interface TimelineEntry {
  event_id: string;
  timestamp: string;
  offset_ms: number;
  service: string;
  event_type: string;
  title: string;
  detail: string;
  tone: "neutral" | "good" | "warning" | "critical";
  context: boolean;
}

export interface SafetyCheck {
  rule: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface Verdict {
  actions: Action[];
  reason: string;
  checks: SafetyCheck[];
  policy_version: string;
}

export interface Reconciliation {
  records: {
    system: "processor" | "ledger" | "settlement";
    state: string;
    amount_minor: number | null;
    reference: string | null;
  }[];
  discrepancies: { code: string; detail: string; event_ids: string[] }[];
}

export interface AgentStep {
  agent: string;
  label: string;
  summary: string;
  source: Source;
  duration_ms: number;
}

export interface Investigation {
  investigation_id: string;
  case_id: string;
  started_at: string;
  duration_ms: number;
  steps: AgentStep[];
  root_cause: {
    code: string;
    scope: "infrastructure" | "transaction";
    summary: string;
    confidence: "high" | "medium" | "low";
    evidence_event_ids: string[];
    source: Source;
    rule_code: string | null;
  };
  recommendation: {
    actions: Action[];
    rationale: string;
    next_steps: string[];
    evidence_event_ids: string[];
    proposed_actions: Action[];
    overridden: boolean;
    source: Source;
  };
}

export type ReviewDecision = "ACKNOWLEDGED" | "ESCALATED" | "DISPUTED";

export interface Review {
  decision: ReviewDecision;
  reviewer: string;
  note: string;
  created_at: string;
}

export interface CaseDetail {
  case: {
    case_id: string;
    transaction_ids: string[];
    batch_id: string | null;
    merchant_id: string | null;
    incident_id: string | null;
    suspected_duplicate_ids: string[];
    status: Status;
    snapshot: {
      payment_state: string;
      processor_state: string;
      database_state: string;
      ledger_state: string;
      settlement_state: string;
      idempotency_state: string;
      attempts: { number: number; outcome: string }[];
      amount_minor: number | null;
      currency: string | null;
      first_event_at: string;
    };
    reconciliation: Reconciliation;
    verdict: Verdict;
  };
  timeline: TimelineEntry[];
  links: { key: string; value: string; event_ids: string[]; services: string[] }[];
  events: PaymentEvent[];
  incident: Incident | null;
  investigations: Investigation[];
  reviews: Review[];
}

export interface IncidentDetail {
  incident: Incident;
  evidence: PaymentEvent[];
  action_groups: ActionGroup[];
  cases: CaseSummary[];
}

export interface AuditEntry {
  audit_id: number;
  created_at: string;
  actor: string;
  action: string;
  case_id: string | null;
  detail: Record<string, unknown>;
}

export interface Health {
  ok: boolean;
  reasoning: { ok: boolean; detail: string };
}
