import asyncio
import json

import pytest

from backend.config import PROJECT_ROOT, Settings
from backend.domain import PaymentEvent
from backend.services.coordination import Busy, MemoryCoordinator
from backend.services.kafka_consumer import parse_messages
from data.synthetic.generator import SyntheticGenerator
from tests.conftest import NOW


def test_plain_postgres_urls_get_the_async_driver():
    settings = Settings(_env_file=None, database_url="postgresql://u:p@h/d", gemini_api_key=" ")
    assert settings.database_url == "postgresql+asyncpg://u:p@h/d"
    assert settings.gemini_api_key is None


def test_bad_stream_messages_are_skipped():
    good = json.dumps(
        {"event_id": "x1", "timestamp": NOW.isoformat(), "service": "payment-service",
         "event_type": "PAYMENT_INITIATED", "synthetic": True}
    ).encode()
    assert [e.event_id for e in parse_messages([b"{", None, good])] == ["x1"]


async def test_lock_is_exclusive_and_released():
    coordinator = MemoryCoordinator()
    async with coordinator.lock("k", ttl=5):
        with pytest.raises(Busy):
            async with coordinator.lock("k", ttl=5):
                pass
        with pytest.raises(Busy):
            async with coordinator.lock("k", ttl=5, wait=0.05):
                pass
    async with asyncio.timeout(1):
        async with coordinator.lock("k", ttl=5):
            pass


def test_generator_is_deterministic_and_never_writes_the_future():
    first, second = (SyntheticGenerator(seed=3, anchor=NOW).generate() for _ in range(2))
    assert first == second
    assert max(event.timestamp for event in first) <= NOW
    assert len({event.event_id for event in first}) == len(first)


def test_published_event_schema_is_current():
    published = json.loads((PROJECT_ROOT / "data/schemas/payment_event.schema.json").read_text(encoding="utf-8"))
    assert published == PaymentEvent.model_json_schema(), "Regenerate it: see docs/architecture.md"
