# Architecture

Events are the only source of truth. Everything else (cases, incidents, verdicts) is computed from them and can be rebuilt at any time.

```text
events ──> correlation ──> snapshot ──> reconciliation ──> safety verdict ──> read models ──> dashboard
                                                                 │
                              LangGraph investigation <──────────┘  (on request, one payment at a time)
```

## Two paths, one set of rules

**On ingestion**, `backend/assessment.py` runs the deterministic pipeline over all events and replaces the read models in one transaction. Every payment has a safety verdict before anyone investigates it.

**On request**, the LangGraph workflow investigates one payment with the same functions, adds the root cause and next steps, and streams each step to the browser.

| Step | Module | Can use Gemini |
|---|---|---|
| Event correlation | `agents/event_correlation.py` | No |
| Timeline | `agents/timeline_reconstruction.py` | No |
| Failure analysis | `agents/failure_analysis.py` | No |
| Root cause (skipped for healthy payments) | `agents/root_cause_analysis.py` | Yes |
| Reconciliation | `agents/reconciliation_analysis.py` | No |
| Safety engine | `safety/engine.py` | Never |
| Recovery proposal | `agents/recovery_recommendation.py` | Yes |
| Safety sign-off | `safety/engine.py` | Never |

## Correlation

The processor never logs our transaction ID, and settlement logs only the processor reference. Events are merged when they share a transaction ID, trace ID, idempotency key or processor reference, directly or through other events.

- A trace that covers several payments, such as one trace per batch, is not used for merging.
- Batch IDs and timestamps only attach context. They never merge payments.
- Two payments with the same merchant, customer and amount within 30 minutes, but different keys, are flagged as a suspected duplicate rather than merged.

## Safety engine

A retry is allowed only when all seven checks pass:

1. **Processor acknowledgement:** every attempt is confirmed not to have charged the customer.
2. **Transaction state:** no ledger entry or settlement record exists.
3. **State transitions:** each charge moved through allowed states.
4. **Idempotency key:** every attempt used the same key, for the same amount.
5. **Duplicate attempts:** there is no second charge or matching payment.
6. **Retry limit:** attempts remain.
7. **Recovery policy:** the failure reason is retryable, the incident is over, and the amount is under the limit.

Missing evidence counts as unknown, not as failure. `tests/test_safety.py` removes each log line in turn from every risky payment and checks that none becomes retryable.

`enforce()` is the only route from an agent's proposal to a recommendation. A proposal can make the result stricter, for example by adding an escalation. It cannot unlock a retry or drop a required action.

Limits live in `data/policies/recovery_policy.json`. Change `version` whenever you change a value: it is stored with every verdict, and with every investigation in the audit log.

## Gemini

Gemini explains; it never decides. Each answer must match a schema and may cite only events it was shown. If a call fails, times out, or cites an event that does not exist, the agent uses its rule-based answer and says so in the step. Customer and merchant IDs are not sent.

## Storage and coordination

- `events` and `audit_log` are append-only. Loading a new synthetic dataset clears the events but keeps the audit log.
- Redis holds locks and a five-second overview cache. Without it, both live in process memory, which is correct for a single worker only.
- A rebuild reads every event. That suits a prototype with thousands of events. For much more, rebuild only the payments touched by new events.

## Known limits

- **There is no sign-in.** Reviewer names are typed, not verified. Keep the API on a private address.
- Tables are created on startup. There are no migrations yet.

## Changing the event format

Edit `PaymentEvent` in `backend/domain.py`, then regenerate the published schema:

```bash
python -c "import json; from backend.domain import PaymentEvent; print(json.dumps(PaymentEvent.model_json_schema(), indent=2))" > data/schemas/payment_event.schema.json
```
