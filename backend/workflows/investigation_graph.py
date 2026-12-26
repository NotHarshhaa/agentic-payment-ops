"""The LangGraph investigation workflow.

    correlation -> timeline -> failure analysis -> [root cause] -> reconciliation
        -> safety engine -> recovery recommendation -> safety enforcement

Root cause analysis is skipped for healthy payments. The safety engine runs before the recovery agent
so the agent can explain the verdict, and again after it so the agent cannot loosen it.
"""

from collections.abc import AsyncIterator

from langgraph.graph import END, START, StateGraph

from backend.agents.base import AgentResult, as_node
from backend.agents.event_correlation import correlate_events
from backend.agents.failure_analysis import analyse_failure, needs_root_cause
from backend.agents.reconciliation_analysis import analyse_reconciliation
from backend.agents.recovery_recommendation import finalise, propose_recovery
from backend.agents.root_cause_analysis import analyse_root_cause
from backend.agents.timeline_reconstruction import reconstruct_timeline
from backend.safety.engine import SafetyInput, evaluate
from backend.workflows.state import InvestigationContext, InvestigationState


async def evaluate_safety(state: InvestigationState, context: InvestigationContext) -> AgentResult:
    verdict = evaluate(
        SafetyInput(
            transaction=state["transaction"],
            snapshot=state["snapshot"],
            reconciliation=state["reconciliation"],
            status=state["status"],
            incident=state.get("incident"),
            suspected_duplicate_ids=state["suspected_duplicate_ids"],
        ),
        context.policy,
    )
    passed = sum(check.passed for check in verdict.checks)
    outcome = "A retry is allowed" if verdict.retry_permitted else "A retry is not allowed"
    return AgentResult({"verdict": verdict}, f"{outcome}: {passed} of {len(verdict.checks)} checks passed.")


def build_graph():
    graph = StateGraph(InvestigationState, context_schema=InvestigationContext)
    for name, label, agent in (
        ("event_correlation", "Event correlation", correlate_events),
        ("timeline_reconstruction", "Timeline", reconstruct_timeline),
        ("failure_analysis", "Failure analysis", analyse_failure),
        ("root_cause_analysis", "Root cause", analyse_root_cause),
        ("reconciliation_analysis", "Reconciliation", analyse_reconciliation),
        ("safety_engine", "Safety engine", evaluate_safety),
        ("recovery_recommendation", "Recovery proposal", propose_recovery),
        ("safety_enforcement", "Safety sign-off", finalise),
    ):
        graph.add_node(name, as_node(name, label, agent))

    graph.add_edge(START, "event_correlation")
    graph.add_edge("event_correlation", "timeline_reconstruction")
    graph.add_edge("timeline_reconstruction", "failure_analysis")
    graph.add_conditional_edges(
        "failure_analysis",
        lambda state: "root_cause_analysis" if needs_root_cause(state) else "reconciliation_analysis",
        ["root_cause_analysis", "reconciliation_analysis"],
    )
    graph.add_edge("root_cause_analysis", "reconciliation_analysis")
    graph.add_edge("reconciliation_analysis", "safety_engine")
    graph.add_edge("safety_engine", "recovery_recommendation")
    graph.add_edge("recovery_recommendation", "safety_enforcement")
    graph.add_edge("safety_enforcement", END)
    return graph.compile(name="payment_investigation")


_GRAPH = build_graph()


async def run_investigation(
    state: InvestigationState, context: InvestigationContext
) -> AsyncIterator[InvestigationState]:
    """Yield the full state after each agent finishes."""
    async for snapshot in _GRAPH.astream(state, context=context, stream_mode="values"):
        if snapshot.get("steps"):
            yield snapshot
