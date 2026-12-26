"""Root Cause Analysis Agent: explains why the payment failed, citing the events that show it.

The rules always produce an answer. When Gemini is configured it reviews the same evidence, and its
answer is used only if every event it cites exists.
"""

import logging
from typing import Literal

from pydantic import BaseModel, Field

from backend.agents.base import AgentResult, evidence_for_model, plural
from backend.domain import (
    CaseStatus,
    IncidentKind,
    LedgerState,
    PaymentState,
    ProcessorState,
    ReasoningSource,
    RootCause,
    RootCauseCode,
    SettlementState,
)
from backend.domain import EventType as E
from backend.services.llm import LLMError
from backend.services.telemetry import LLM_CALLS
from backend.workflows.state import InvestigationContext, InvestigationState

logger = logging.getLogger(__name__)

_TASK = (
    "Explain the root cause of this payment's problem in two or three sentences. Choose the code that "
    "fits best, and cite the event_id of every event you rely on. `rule_conclusion` is what simple rules "
    "concluded: agree only if the evidence supports it."
)

_INCIDENT_CAUSES = {
    IncidentKind.DB_POOL_EXHAUSTION: (
        RootCauseCode.DB_POOL_EXHAUSTION,
        "The processor accepted the charge, but the ledger could not get a database connection to record it.",
    ),
    IncidentKind.GATEWAY_OUTAGE: (
        RootCauseCode.GATEWAY_OUTAGE,
        "The gateway refused the connection, so the charge request was never delivered.",
    ),
    IncidentKind.BATCH_WORKER_CRASH: (
        RootCauseCode.BATCH_WORKER_CRASH,
        "The batch worker crashed before it sent this payment.",
    ),
}


class RootCauseDraft(BaseModel):
    """The shape Gemini must answer in."""

    code: RootCauseCode
    scope: Literal["infrastructure", "transaction"]
    summary: str = Field(min_length=1, max_length=900)
    confidence: Literal["high", "medium", "low"]
    evidence_event_ids: list[str] = Field(min_length=1)


async def analyse_root_cause(state: InvestigationState, context: InvestigationContext) -> AgentResult:
    cause = root_cause_from_rules(state)
    note = ""
    if context.reasoner:
        try:
            cause = await _ask_model(state, context, cause)
            LLM_CALLS.labels("root_cause_analysis", "used").inc()
        except LLMError as error:
            LLM_CALLS.labels("root_cause_analysis", "failed").inc()
            logger.warning("Root cause for %s fell back to rules: %s", state["case_id"], error)
            note = f" Gemini was not used: {error}."
    return AgentResult({"root_cause": cause}, cause.summary + note, cause.evidence_event_ids, cause.source)


async def _ask_model(state: InvestigationState, context: InvestigationContext, rule: RootCause) -> RootCause:
    events = [*state["transaction"].events, *state["infrastructure_events"]]
    incident = state.get("incident")
    evidence = {
        "status": state["status"],
        "states": state["snapshot"].model_dump(mode="json", include={
            "payment_state", "processor_state", "database_state", "ledger_state", "settlement_state", "idempotency_state",
        }),
        "incident": incident and {
            "title": incident.title, "resource": incident.resource,
            "affected_payments": len(incident.case_ids), "still_open": incident.is_open,
        },
        "rule_conclusion": {"code": rule.code, "summary": rule.summary},
        "events": evidence_for_model(events),
    }
    draft = await context.reasoner.answer(_TASK, evidence, RootCauseDraft)
    if unknown := set(draft.evidence_event_ids) - {event.event_id for event in events}:
        raise LLMError(f"it cited {plural(len(unknown), 'event')} that {'does' if len(unknown) == 1 else 'do'} not exist")
    return RootCause(
        **draft.model_dump(),
        source=ReasoningSource.GEMINI,
        rule_code=rule.code if rule.code is not draft.code else None,
    )


def root_cause_from_rules(state: InvestigationState) -> RootCause:
    snapshot, status, incident = state["snapshot"], state["status"], state.get("incident")
    events = [*state["transaction"].events, *state["infrastructure_events"]]

    def cause(code: RootCauseCode, summary: str, *kinds: E, confidence="high", scope="transaction") -> RootCause:
        cited = [e.event_id for e in events if e.event_type in kinds]
        return RootCause(
            code=code, scope=scope, summary=summary, confidence=confidence,
            evidence_event_ids=cited or [state["transaction"].events[-1].event_id],
        )

    if status is CaseStatus.CONFLICTING:
        return cause(
            RootCauseCode.CONFLICTING_ACKNOWLEDGEMENTS,
            "The processor reported both an acceptance and a rejection for the same charge.",
            E.PROCESSOR_ACCEPTED, E.PROCESSOR_REJECTED,
        )
    if status is CaseStatus.DUPLICATE:
        return cause(
            RootCauseCode.DUPLICATE_RETRY,
            f"A retry was sent after a timeout, and the payment was charged {len(snapshot.accepted_refs)} times "
            f"({', '.join(snapshot.accepted_refs)}).",
            E.PAYMENT_TIMEOUT, E.RETRY_ATTEMPTED, E.PROCESSOR_ACCEPTED, E.LEDGER_POSTED,
        )
    if incident and incident.kind in _INCIDENT_CAUSES:
        code, summary = _INCIDENT_CAUSES[incident.kind]
        affected = len(incident.case_ids)
        shared = f" The same incident on {incident.resource} hit {plural(affected, 'payment')}." if affected > 1 else ""
        return cause(
            code, summary + shared,
            E.DB_POOL_EXHAUSTED, E.DB_CONNECTION_ERROR, E.LEDGER_POST_FAILED, E.PROCESSOR_OUTAGE_STARTED,
            E.PROCESSOR_UNREACHABLE, E.BATCH_WORKER_CRASHED, E.BATCH_ITEM_FAILED, E.PROCESSOR_ACCEPTED,
            scope="infrastructure",
        )
    if snapshot.accepted_refs and snapshot.ledger_state is LedgerState.POST_FAILED:
        reason = next((e.reason_code for e in events if e.event_type is E.LEDGER_POST_FAILED and e.reason_code), None)
        return cause(
            RootCauseCode.LEDGER_POSTING_FAILURE,
            f"The processor accepted the charge, but the ledger refused the entry{f' ({reason})' if reason else ''}.",
            E.PROCESSOR_ACCEPTED, E.LEDGER_POST_FAILED,
        )
    if snapshot.accepted_refs and snapshot.ledger_state is LedgerState.NOT_POSTED:
        timed_out = snapshot.payment_state is PaymentState.TIMEOUT
        return cause(
            RootCauseCode.LOST_ACKNOWLEDGEMENT,
            "The processor accepted the charge, but the acceptance never reached the payment service, "
            "so nothing was posted to the ledger.",
            E.PROCESSOR_ACCEPTED, E.PAYMENT_TIMEOUT, confidence="high" if timed_out else "medium",
        )
    if status is CaseStatus.INCONSISTENT and snapshot.accepted_refs:
        if snapshot.settlement_state is SettlementState.SETTLED:
            return cause(
                RootCauseCode.SETTLEMENT_MISMATCH,
                "The payment settled for a different amount than was charged.",
                E.PROCESSOR_ACCEPTED, E.LEDGER_POSTED, E.SETTLEMENT_SETTLED,
            )
        return cause(
            RootCauseCode.SETTLEMENT_DELAY,
            "The charge and ledger entry are fine, but settlement has not arrived within its time limit.",
            E.LEDGER_POSTED, E.SETTLEMENT_PENDING, confidence="medium",
        )
    if snapshot.processor_state is ProcessorState.NO_ACK and not snapshot.captured:
        return cause(
            RootCauseCode.NO_ACKNOWLEDGEMENT,
            "The request was sent but the processor never answered, so whether it charged the customer is unknown.",
            E.PROCESSOR_REQUEST_SENT, E.PAYMENT_TIMEOUT, confidence="medium",
        )
    if snapshot.processor_state is ProcessorState.REJECTED:
        reason = snapshot.attempts[-1].reason_code
        return cause(
            RootCauseCode.ISSUER_DECLINE, f"The issuer declined the charge ({reason or 'no reason given'}).",
            E.PROCESSOR_REJECTED,
        )
    if snapshot.processor_state is ProcessorState.UNREACHABLE:
        return cause(
            RootCauseCode.GATEWAY_OUTAGE,
            "The gateway refused the connection. No wider outage was reported at the time.",
            E.PROCESSOR_UNREACHABLE, confidence="low",
        )
    if state["suspected_duplicate_ids"]:
        return cause(
            RootCauseCode.DUPLICATE_RETRY,
            f"This looks like the same purchase as {', '.join(state['suspected_duplicate_ids'])}, sent again with a "
            "new idempotency key.",
            E.PAYMENT_INITIATED, confidence="medium",
        )
    return cause(RootCauseCode.UNKNOWN, "The events do not show why this payment is in this state.", confidence="low")
