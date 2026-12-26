"""Shared fixtures. Nothing here touches the network or a real database."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import pytest

from backend.assessment import Assessment, assess
from backend.config import PROJECT_ROOT
from backend.domain import Case, EventType, PaymentEvent, Service
from backend.safety.policy import RecoveryPolicy
from data.synthetic.generator import SyntheticGenerator

NOW = datetime(2026, 12, 1, 12, 0, tzinfo=UTC)

_SERVICES = {
    "PAYMENT": Service.PAYMENT,
    "RETRY": Service.RETRY,
    "PROCESSOR": Service.PROCESSOR,
    "BATCH": Service.BATCH,
    "DB": Service.DATABASE,
    "LEDGER": Service.LEDGER,
    "SETTLEMENT": Service.SETTLEMENT,
    "POLICY": Service.POLICY,
}


class EventLog:
    """Writes a small event log for one test. `at` counts seconds from an hour before NOW."""

    def __init__(self) -> None:
        self.events: list[PaymentEvent] = []

    def add(self, kind: str, at: float = 0, **fields) -> PaymentEvent:
        event = PaymentEvent(
            event_id=f"e{len(self.events) + 1}",
            timestamp=NOW - timedelta(hours=1) + timedelta(seconds=at),
            service=_SERVICES[kind.split("_")[0]],
            event_type=EventType(kind),
            synthetic=True,
            **fields,
        )
        self.events.append(event)
        return event

    def start(self, txn: str = "T1", at: float = 0, *, key: str | None = "k1", trace: str = "tr1", **fields) -> None:
        fields = {"amount_minor": 50_000, "currency": "INR", "attempt": 1, **fields}
        self.add("PAYMENT_INITIATED", at, transaction_id=txn, trace_id=trace, idempotency_key=key, **fields)


@pytest.fixture
def log() -> EventLog:
    return EventLog()


@pytest.fixture(scope="session")
def policy() -> RecoveryPolicy:
    return RecoveryPolicy.load(PROJECT_ROOT / "data" / "policies" / "recovery_policy.json")


@pytest.fixture
def assess_one(policy: RecoveryPolicy) -> Callable[[EventLog], Case]:
    """Assess a log that should contain exactly one payment."""

    def run(log: EventLog, now: datetime = NOW) -> Case:
        [case] = assess(log.events, policy, now).cases
        return case

    return run


@pytest.fixture(scope="session")
def dataset() -> list[PaymentEvent]:
    return SyntheticGenerator(seed=42, anchor=NOW).generate()


@pytest.fixture(scope="session")
def assessed(dataset: list[PaymentEvent], policy: RecoveryPolicy) -> Assessment:
    return assess(dataset, policy, NOW)
