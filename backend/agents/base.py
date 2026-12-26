"""Shared wrapper that times, traces and records every agent."""

from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from time import perf_counter

from langgraph.runtime import Runtime

from backend.domain import AgentStep, PaymentEvent, ReasoningSource, ToolCall
from backend.services.telemetry import AGENT_LATENCY, tracer
from backend.workflows.state import InvestigationContext, InvestigationState


@dataclass
class AgentResult:
    """What an agent adds to the shared state, plus one line telling the operator what it found."""

    updates: dict
    summary: str
    evidence_event_ids: list[str] = field(default_factory=list)
    source: ReasoningSource = ReasoningSource.RULES
    tool_calls: list[ToolCall] = field(default_factory=list)


Agent = Callable[[InvestigationState, InvestigationContext], Awaitable[AgentResult]]
Node = Callable[[InvestigationState, Runtime[InvestigationContext]], Awaitable[dict]]


def as_node(name: str, label: str, agent: Agent) -> Node:
    async def node(state: InvestigationState, runtime: Runtime[InvestigationContext]) -> dict:
        started = perf_counter()
        with tracer.start_as_current_span(f"agent.{name}") as span:
            span.set_attribute("payment_ops.case_id", state["case_id"])
            result = await agent(state, runtime.context)
            span.set_attribute("payment_ops.source", result.source)
        elapsed = perf_counter() - started
        AGENT_LATENCY.labels(name).observe(elapsed)
        step = AgentStep(
            agent=name,
            label=label,
            summary=result.summary,
            source=result.source,
            duration_ms=round(elapsed * 1000, 2),
            evidence_event_ids=result.evidence_event_ids,
            tool_calls=result.tool_calls,
        )
        return {**result.updates, "steps": [step]}

    return node


def evidence_for_model(events: list[PaymentEvent]) -> list[dict]:
    """The event fields the model may see. Customer and merchant identifiers stay out."""
    fields = {
        "event_id", "timestamp", "service", "event_type", "attempt", "processor_ref", "resource", "reason_code",
        "message", "retry_allowed", "retry_limit",
    }
    return [event.model_dump(mode="json", include=fields, exclude_none=True) for event in events]
