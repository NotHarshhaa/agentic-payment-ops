"""Use cases: load events, rebuild the read models, and run investigations."""

import logging
import uuid
from collections.abc import AsyncIterator, Iterable
from dataclasses import dataclass
from datetime import UTC, datetime
from time import perf_counter

from backend.assessment import assess
from backend.domain import AgentStep, Case, CaseStatus, Investigation, PaymentEvent
from backend.safety.policy import RecoveryPolicy
from backend.services.coordination import Coordinator
from backend.services.llm import Reasoner
from backend.services.repository import CONTEXT_MARGIN, Repository
from backend.services.telemetry import (
    CASES,
    EVENTS_INGESTED,
    INVESTIGATIONS,
    OPEN_INCIDENTS,
    RECOMMENDATIONS,
    SAFETY_OVERRIDES,
    tracer,
)
from backend.workflows.investigation_graph import run_investigation
from backend.workflows.state import InvestigationContext, InvestigationState
from data.synthetic.generator import SyntheticGenerator

logger = logging.getLogger(__name__)

OVERVIEW_CACHE_KEY = "overview"
_REBUILD_LOCK_SECONDS = 60
_INVESTIGATION_LOCK_SECONDS = 120


@dataclass
class Operations:
    repository: Repository
    coordinator: Coordinator
    policy: RecoveryPolicy
    reasoner: Reasoner | None

    async def ingest(self, events: Iterable[PaymentEvent], *, source: str) -> int:
        """Store new events and refresh every case. Sending the same event twice is harmless."""
        added = await self.repository.add_events(events)
        if added:
            EVENTS_INGESTED.labels(source).inc(added)
            await self.repository.add_audit("system", "EVENTS_INGESTED", {"count": added, "source": source})
            await self.rebuild()
        return added

    async def load_synthetic_dataset(self, seed: int, *, actor: str) -> int:
        """Replace the current dataset with a fresh synthetic one that ends now."""
        events = SyntheticGenerator(seed=seed).generate()
        async with self.coordinator.lock("rebuild", ttl=_REBUILD_LOCK_SECONDS, wait=30):
            await self.repository.clear_dataset()
            added = await self.repository.add_events(events)
            await self.repository.add_audit(actor, "DATASET_LOADED", {"count": added, "seed": seed})
            await self._rebuild_locked()
        EVENTS_INGESTED.labels("synthetic").inc(added)
        return added

    async def rebuild(self) -> None:
        async with self.coordinator.lock("rebuild", ttl=_REBUILD_LOCK_SECONDS, wait=30):
            await self._rebuild_locked()

    async def _rebuild_locked(self) -> None:
        with tracer.start_as_current_span("rebuild_read_models"):
            assessment = assess(await self.repository.all_events(), self.policy, datetime.now(UTC))
            await self.repository.replace_read_models(assessment.cases, assessment.incidents)
            await self.coordinator.drop(OVERVIEW_CACHE_KEY)
        for status in CaseStatus:
            CASES.labels(status).set(sum(case.status is status for case in assessment.cases))
        OPEN_INCIDENTS.set(sum(incident.is_open for incident in assessment.incidents))
        logger.info("Rebuilt %d cases and %d incidents", len(assessment.cases), len(assessment.incidents))

    async def investigate(self, case: Case, *, actor: str) -> AsyncIterator[AgentStep | Investigation]:
        """Yield each agent's step as it finishes, then the saved investigation."""
        async with self.coordinator.lock(f"investigate:{case.case_id}", ttl=_INVESTIGATION_LOCK_SECONDS):
            started_at, started = datetime.now(UTC), perf_counter()
            with tracer.start_as_current_span("investigation") as span:
                span.set_attribute("payment_ops.case_id", case.case_id)
                state = await self._gather(case)
                context = InvestigationContext(policy=self.policy, now=started_at, reasoner=self.reasoner)
                async for state in run_investigation(state, context):
                    yield state["steps"][-1]

            investigation = Investigation(
                investigation_id=f"INV-{uuid.uuid4().hex[:12].upper()}",
                case_id=case.case_id,
                started_at=started_at,
                duration_ms=round((perf_counter() - started) * 1000, 1),
                steps=state["steps"],
                root_cause=state["root_cause"],
                reconciliation=state["reconciliation"],
                verdict=state["verdict"],
                recommendation=state["recommendation"],
            )
            await self._record(investigation, actor)
        yield investigation

    async def _gather(self, case: Case) -> InvestigationState:
        incident = await self.repository.get_incident(case.incident_id) if case.incident_id else None
        return InvestigationState(
            case_id=case.case_id,
            events=await self.repository.events_by_id(case.event_ids),
            infrastructure_events=await self.surrounding_infrastructure(case),
            incident=incident,
            suspected_duplicate_ids=case.suspected_duplicate_ids,
            steps=[],
        )

    async def surrounding_infrastructure(self, case: Case) -> list[PaymentEvent]:
        """Infrastructure events near the payment that involve its batch or its incident's resource."""
        start = case.snapshot.first_event_at - CONTEXT_MARGIN
        end = case.snapshot.last_event_at + CONTEXT_MARGIN
        incident = await self.repository.get_incident(case.incident_id) if case.incident_id else None
        if incident:
            start = min(start, incident.started_at)
            end = max(end, incident.ended_at or end)
        return [
            event
            for event in await self.repository.infrastructure_events(start, end)
            if (event.batch_id and event.batch_id == case.batch_id)
            or (incident and event.resource == incident.resource)
        ]

    async def _record(self, investigation: Investigation, actor: str) -> None:
        recommendation = investigation.recommendation
        summary = {
            "investigation_id": investigation.investigation_id,
            "root_cause": investigation.root_cause.code.value,
            "actions": [action.value for action in recommendation.actions],
            "policy_version": investigation.verdict.policy_version,
        }
        audit = [("INVESTIGATION_COMPLETED", summary)]
        if recommendation.overridden:
            proposed = [action.value for action in recommendation.proposed_actions]
            audit.append(("SAFETY_OVERRIDE", {**summary, "proposed_actions": proposed}))
            SAFETY_OVERRIDES.inc()
        await self.repository.save_investigation(investigation, audit, actor)
        INVESTIGATIONS.labels(investigation.root_cause.code).inc()
        for action in recommendation.actions:
            RECOMMENDATIONS.labels(action).inc()
