"""Builds the dashboard summary."""

from collections import Counter, defaultdict
from collections.abc import Iterable
from datetime import UTC, datetime

from backend.api.schemas import ActionGroup, BatchSummary, Overview, VolumeBucket
from backend.domain import CaseStatus, EventType, PaymentEvent, RecoveryAction
from backend.services.database import CaseRow
from backend.services.repository import Repository

BUCKET_MINUTES = 20
_BUCKETS = 24


async def build_overview(repository: Repository) -> Overview:
    rows = await repository.case_facts()
    attention = [row for row in rows if row.needs_attention]
    statuses = Counter(row.status for row in rows)
    return Overview(
        latest_payment_at=max((row.first_event_at for row in rows), default=None),
        event_count=await repository.count_events(),
        case_count=len(rows),
        attention_count=len(attention),
        amounts_at_risk=_totals(attention),
        status_counts={status: statuses[status] for status in CaseStatus},
        action_groups=group_by_action(attention),
        volume=_volume(rows),
        bucket_minutes=BUCKET_MINUTES,
        incidents=await repository.list_incidents(),
        batches=_batches(rows, await repository.batch_events()),
    )


def group_by_action(rows: Iterable[CaseRow]) -> list[ActionGroup]:
    groups: dict[str, list[CaseRow]] = defaultdict(list)
    for row in rows:
        groups[row.actions].append(row)
    return sorted(
        (
            ActionGroup(
                actions=[RecoveryAction(action) for action in actions.strip(",").split(",")],
                count=len(members),
                amounts_minor=_totals(members),
            )
            for actions, members in groups.items()
        ),
        key=lambda group: -group.count,
    )


def _totals(rows: Iterable[CaseRow]) -> dict[str, int]:
    totals: Counter[str] = Counter()
    for row in rows:
        if row.currency and row.amount_minor is not None:
            totals[row.currency] += row.amount_minor
    return dict(totals)


def _volume(rows: list[CaseRow]) -> list[VolumeBucket]:
    """Payments started per interval, ending at the newest payment rather than at the clock."""
    if not rows:
        return []
    width = BUCKET_MINUTES * 60
    last = int(max(row.first_event_at for row in rows).timestamp()) // width
    counts: Counter[tuple[int, bool]] = Counter(
        (int(row.first_event_at.timestamp()) // width, row.needs_attention) for row in rows
    )
    return [
        VolumeBucket(
            start=datetime.fromtimestamp(index * width, UTC),
            healthy=counts[index, False],
            attention=counts[index, True],
        )
        for index in range(last - _BUCKETS + 1, last + 1)
    ]


def _batches(rows: list[CaseRow], events: list[PaymentEvent]) -> list[BatchSummary]:
    members: dict[str, list[CaseRow]] = defaultdict(list)
    for row in rows:
        if row.batch_id:
            members[row.batch_id].append(row)
    logged: dict[str, dict[EventType, PaymentEvent]] = defaultdict(dict)
    for event in events:
        if event.batch_id:
            logged[event.batch_id][event.event_type] = event

    batches = []
    for batch_id, cases in members.items():
        finished = logged[batch_id].get(EventType.BATCH_FINISHED)
        started = logged[batch_id].get(EventType.BATCH_STARTED)
        batches.append(
            BatchSummary(
                batch_id=batch_id,
                started_at=started.timestamp if started else min(c.first_event_at for c in cases),
                total=len(cases),
                attention=sum(c.needs_attention for c in cases),
                outcome=finished.message if finished else "Still running",
                worker_crashed=EventType.BATCH_WORKER_CRASHED in logged[batch_id],
            )
        )
    return sorted(batches, key=lambda batch: batch.started_at, reverse=True)
