"""State and dependencies passed between investigation agents."""

import operator
from dataclasses import dataclass
from datetime import datetime
from typing import Annotated, TypedDict

from backend.domain import (
    AgentStep,
    CaseStatus,
    CorrelatedTransaction,
    Incident,
    PaymentEvent,
    ProposedRecovery,
    Recommendation,
    ReconciliationReport,
    RootCause,
    SafetyVerdict,
    TimelineEntry,
    TransactionSnapshot,
)
from backend.safety.policy import RecoveryPolicy
from backend.services.llm import Reasoner


@dataclass(frozen=True)
class InvestigationContext:
    """Read-only dependencies, shared by every agent in one run."""

    policy: RecoveryPolicy
    now: datetime
    reasoner: Reasoner | None = None


class InvestigationState(TypedDict, total=False):
    # Inputs
    case_id: str
    events: list[PaymentEvent]
    infrastructure_events: list[PaymentEvent]
    incident: Incident | None
    suspected_duplicate_ids: list[str]

    # Written by the agents, in order
    transaction: CorrelatedTransaction
    timeline: list[TimelineEntry]
    snapshot: TransactionSnapshot
    status: CaseStatus
    root_cause: RootCause
    reconciliation: ReconciliationReport
    verdict: SafetyVerdict
    proposal: ProposedRecovery
    recommendation: Recommendation

    steps: Annotated[list[AgentStep], operator.add]
