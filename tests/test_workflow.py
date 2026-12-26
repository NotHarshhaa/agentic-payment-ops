import json

import httpx
import pytest
from google.genai import types

from backend.agents.recovery_recommendation import RecoveryDraft
from backend.agents.root_cause_analysis import RootCauseDraft
from backend.domain import ReasoningSource, RecoveryAction, RootCauseCode
from backend.services.llm import GeminiReasoner, LLMError
from backend.workflows.investigation_graph import run_investigation
from backend.workflows.state import InvestigationContext, InvestigationState
from tests.conftest import NOW


class FakeReasoner:
    """Answers with fixed drafts and records what it was shown."""

    def __init__(self, cause=None, recovery=None):
        self._answers = {RootCauseDraft: cause, RecoveryDraft: recovery}
        self.evidence = []

    async def answer(self, task, evidence, schema):
        self.evidence.append(evidence)
        answer = self._answers[schema]
        if answer is None:
            raise LLMError("unavailable")
        return schema.model_validate(answer)


@pytest.fixture
def investigate(dataset, assessed, policy):
    by_id = {event.event_id: event for event in dataset}
    incidents = {i.incident_id: i for i in assessed.incidents}

    async def run(pick, reasoner=None):
        case = next(c for c in assessed.cases if pick(c))
        incident = incidents.get(case.incident_id)
        infrastructure = [by_id[i] for i in incident.evidence_event_ids[:2]] if incident else []
        state = InvestigationState(
            case_id=case.case_id, events=[by_id[i] for i in case.event_ids], infrastructure_events=infrastructure,
            incident=incident, suspected_duplicate_ids=case.suspected_duplicate_ids, steps=[],
        )
        context = InvestigationContext(policy=policy, now=NOW, reasoner=reasoner)
        async for state in run_investigation(state, context):
            pass
        return case, state

    return run


def is_example(case):
    return case.case_id == "TXN-500000"


def cause_draft(event_id):
    return {"code": "DB_POOL_EXHAUSTION", "scope": "infrastructure", "summary": "The pool ran out.",
            "confidence": "high", "evidence_event_ids": [event_id]}


async def test_agents_run_in_order_and_agree_with_the_stored_verdict(investigate):
    case, state = await investigate(is_example)
    assert [step.agent for step in state["steps"]] == [
        "event_correlation", "timeline_reconstruction", "failure_analysis", "root_cause_analysis",
        "reconciliation_analysis", "safety_engine", "recovery_recommendation", "safety_enforcement",
    ]
    assert state["root_cause"].code is RootCauseCode.DB_POOL_EXHAUSTION
    assert state["verdict"] == case.verdict
    assert state["recommendation"].actions == case.verdict.actions


async def test_healthy_payments_skip_root_cause_analysis(investigate):
    _, state = await investigate(lambda c: not c.needs_attention and c.status == "COMPLETED")
    assert "root_cause_analysis" not in [step.agent for step in state["steps"]]
    assert state["root_cause"].code is RootCauseCode.NO_FAILURE


@pytest.mark.parametrize("status", ["FAILED", "UNCERTAIN", "INCONSISTENT", "DUPLICATE", "CONFLICTING", "DECLINED"])
async def test_every_problem_has_a_cause_backed_by_its_own_events(investigate, status):
    case, state = await investigate(lambda c: c.status == status)
    cause = state["root_cause"]
    known = {*case.event_ids, *(e.event_id for e in state["infrastructure_events"])}
    assert cause.code not in (RootCauseCode.UNKNOWN, RootCauseCode.NO_FAILURE)
    assert cause.evidence_event_ids and set(cause.evidence_event_ids) <= known
    assert state["recommendation"].next_steps


async def test_model_cannot_unlock_a_retry(investigate, assessed):
    event_id = next(c for c in assessed.cases if is_example(c)).event_ids[0]
    reasoner = FakeReasoner(
        cause=cause_draft(event_id),
        recovery={"actions": ["RETRY"], "rationale": "Just try again.", "evidence_event_ids": [event_id]},
    )
    case, state = await investigate(is_example, reasoner)
    final = state["recommendation"]
    assert final.overridden
    assert final.proposed_actions == [RecoveryAction.RETRY]
    assert final.actions == case.verdict.actions
    assert final.rationale == case.verdict.reason
    assert state["root_cause"].source is ReasoningSource.GEMINI


async def test_answers_citing_unknown_events_are_discarded(investigate):
    reasoner = FakeReasoner(
        cause=cause_draft("evt_invented"),
        recovery={"actions": ["ESCALATE"], "rationale": "x", "evidence_event_ids": ["evt_invented"]},
    )
    case, state = await investigate(is_example, reasoner)
    assert state["root_cause"].source is ReasoningSource.RULES
    assert state["recommendation"].actions == case.verdict.actions
    assert "Gemini was not used" in state["steps"][3].summary


async def test_investigation_completes_when_the_model_is_down(investigate):
    case, state = await investigate(is_example, FakeReasoner())
    assert state["recommendation"].actions == case.verdict.actions


async def test_customer_and_merchant_are_never_sent_to_the_model(investigate):
    reasoner = FakeReasoner()
    case, _ = await investigate(is_example, reasoner)
    sent = json.dumps(reasoner.evidence, default=str)
    assert case.event_ids[0] in sent
    assert case.customer_id not in sent
    assert case.merchant_id not in sent


def gemini(handler) -> GeminiReasoner:
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    return GeminiReasoner("test-key", "gemini-test", 5, types.HttpOptions(httpx_async_client=client))


def reply(text: str) -> httpx.Response:
    return httpx.Response(200, json={"candidates": [{"content": {"role": "model", "parts": [{"text": text}]}}]})


async def test_gemini_request_asks_for_the_schema_and_parses_the_answer():
    requests = []

    def handler(request):
        requests.append(json.loads(request.content))
        return reply(json.dumps(cause_draft("e1")))

    answer = await gemini(handler).answer("Explain", {"events": []}, RootCauseDraft)
    assert answer.code is RootCauseCode.DB_POOL_EXHAUSTION
    config = requests[0]["generationConfig"]
    assert config["responseMimeType"] == "application/json"
    assert "evidence_event_ids" in json.dumps(config)


@pytest.mark.parametrize(
    "response",
    [reply("not json"), reply('{"code": "MADE_UP"}'), httpx.Response(200, json={"candidates": []}),
     httpx.Response(403, json={"error": {"code": 403, "message": "bad key", "status": "PERMISSION_DENIED"}})],
    ids=["not json", "wrong shape", "empty", "api error"],
)
async def test_every_bad_gemini_answer_becomes_an_llm_error(response):
    with pytest.raises(LLMError):
        await gemini(lambda request: response).answer("Explain", {}, RootCauseDraft)


async def test_connection_failures_become_an_llm_error():
    def handler(request):
        raise httpx.ConnectError("refused")

    with pytest.raises(LLMError):
        await gemini(handler).answer("Explain", {}, RootCauseDraft)
