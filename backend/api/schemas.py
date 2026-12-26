"""Request and response shapes that are not domain objects themselves."""

from typing import Literal

from pydantic import AwareDatetime, BaseModel, Field

from backend.domain import (
    Case,
    CaseStatus,
    CorrelationLink,
    Incident,
    Investigation,
    PaymentEvent,
    RecoveryAction,
    Review,
    ReviewDecision,
    TimelineEntry,
)


class ComponentHealth(BaseModel):
    ok: bool
    detail: str


class Health(BaseModel):
    ok: bool
    database: ComponentHealth
    coordination: ComponentHealth
    reasoning: ComponentHealth
    streaming: ComponentHealth


class CaseSummary(BaseModel):
    case_id: str
    status: CaseStatus
    needs_attention: bool
    actions: list[RecoveryAction]
    reason: str
    amount_minor: int | None
    currency: str | None
    merchant_id: str | None
    batch_id: str | None
    incident_id: str | None
    attempts: int
    first_event_at: AwareDatetime

    @classmethod
    def of(cls, case: Case) -> "CaseSummary":
        return cls(
            case_id=case.case_id,
            status=case.status,
            needs_attention=case.needs_attention,
            actions=case.verdict.actions,
            reason=case.verdict.reason,
            amount_minor=case.snapshot.amount_minor,
            currency=case.snapshot.currency,
            merchant_id=case.merchant_id,
            batch_id=case.batch_id,
            incident_id=case.incident_id,
            attempts=len(case.snapshot.attempts),
            first_event_at=case.snapshot.first_event_at,
        )


class CasePage(BaseModel):
    items: list[CaseSummary]
    total: int
    limit: int
    offset: int


class CaseDetail(BaseModel):
    case: Case
    timeline: list[TimelineEntry]
    links: list[CorrelationLink]
    events: list[PaymentEvent]
    incident: Incident | None
    investigations: list[Investigation]
    reviews: list[Review]


class ActionGroup(BaseModel):
    actions: list[RecoveryAction]
    count: int
    amounts_minor: dict[str, int]


class VolumeBucket(BaseModel):
    start: AwareDatetime
    healthy: int
    attention: int


class BatchSummary(BaseModel):
    batch_id: str
    started_at: AwareDatetime
    total: int
    attention: int
    outcome: str
    worker_crashed: bool


class Overview(BaseModel):
    latest_payment_at: AwareDatetime | None
    event_count: int
    case_count: int
    attention_count: int
    amounts_at_risk: dict[str, int]
    status_counts: dict[CaseStatus, int]
    action_groups: list[ActionGroup]
    volume: list[VolumeBucket]
    bucket_minutes: int
    incidents: list[Incident]
    batches: list[BatchSummary]


class IncidentDetail(BaseModel):
    incident: Incident
    evidence: list[PaymentEvent]
    action_groups: list[ActionGroup]
    cases: list[CaseSummary]


class IngestRequest(BaseModel):
    events: list[PaymentEvent] = Field(min_length=1, max_length=5000)


class IngestResult(BaseModel):
    received: int
    added: int


class DatasetRequest(BaseModel):
    seed: int | None = Field(default=None, ge=0, le=2**31 - 1)


class ReviewRequest(BaseModel):
    decision: ReviewDecision
    reviewer: str = Field(min_length=1, max_length=80, pattern=r"\S")
    note: str = Field(default="", max_length=1000)


class StepMessage(BaseModel):
    type: Literal["step"] = "step"
    step: dict


class ErrorMessage(BaseModel):
    type: Literal["error"] = "error"
    message: str
