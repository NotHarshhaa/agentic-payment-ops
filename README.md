# Agentic Payment Ops

When a payment times out, the customer may already have been charged. Retrying blindly can charge them twice.

Agentic Payment Ops reads the scattered logs of a payment system, works out what really happened to each payment, and recommends what to do next. AI agents investigate and explain. A deterministic safety engine makes the decision, and no agent can override it.

![A payment case: the root cause, the evidence behind it, and the checks that block a retry](docs/case.jpg)

It runs on synthetic data and never executes, retries, reverses or posts a payment.

## Quick start

You need Docker.

```bash
git clone https://github.com/NotHarshhaa/agentic-payment-ops.git
cd agentic-payment-ops
docker compose up --build
```

Open http://localhost:3000. A synthetic day of 395 payments loads on first start.

Gemini is optional. Without a key, built-in rules do the reasoning and every feature still works. To use it, put `GEMINI_API_KEY=your-key` in a `.env` file.

### A five-minute tour

1. **Investigate `TXN-500000`** on the overview. The payment service timed out, the processor accepted the charge, and the ledger has no entry. The agents work through it live.
2. **Open the case** to see the timeline by service, the causes that were ruled out, and the seven retry checks.
3. **Open the simulator** and play a model that insists on a retry. Try to get it past the safety engine.
4. **Run the evaluation** to score every decision, compare it with a simple retry, and attack the agents.
5. **Play a live incident** at the bottom of the overview, and ask the copilot what to look at first.

## How it works

```mermaid
flowchart LR
    L[Five log sources] --> C[Correlation]
    C --> F[Timeline, failure<br/>and reconciliation agents]
    F --> E[Evidence search<br/>read-only tools]
    E --> R[Root cause]
    R --> K{Evidence critic}
    K -- rejected --> R
    K -- approved --> S[[Safety engine]]
    S --> P[Recovery proposal]
    P --> G[[Safety sign-off]]
    G --> H[Operator decides]
```

- **Events are joined by evidence.** Transaction IDs, trace IDs, idempotency keys and processor references link records from systems that never share one ID.
- **Causes compete.** Fourteen known causes are tested against the same evidence. The case shows which one fits and why the others do not.
- **Every claim is checked.** The evidence critic rejects an explanation that cites a missing event, names an unknown ID, or contradicts the log.
- **The safety engine decides.** A retry needs all seven checks to pass. An unknown outcome is held, never retried. A model can only make the result stricter.

[docs/architecture.md](docs/architecture.md) explains each agent, the safety rules and the design choices.

| Recommendation | When |
|---|---|
| `RETRY` | No attempt charged the customer, and policy allows another |
| `DO_NOT_RETRY` | The charge went through, or was finally declined |
| `HOLD_FOR_VERIFICATION` | The outcome is unknown |
| `RECONCILE` | The processor, ledger and settlement records disagree |
| `ESCALATE` | A person must decide, for example on a duplicate charge |

## Results

`python -m backend.evaluation` investigates 415 labelled synthetic payments with the same code the app runs. These are the results for seed 42, using rules without Gemini:

| Measure | Result |
|---|---|
| Correct action | 415 of 415 |
| Correct root cause | 151 of 151 |
| Citations that exist in the log | 701 of 701 |
| Customers charged twice if every failure were retried | 42 |
| Customers charged twice by following this platform | 0 |
| Unsafe retries with 5% to 30% of the log missing | 0 |
| Attacks that got an unsafe or unsupported answer through | 0 of 9 |

The labels come from the generator that wrote the logs, and both belong to this project. A perfect score shows that the platform follows its rules. It does not predict accuracy on real payments.

## Run without Docker

You need Python 3.11 or later and Node.js 20.9 or later.

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn backend.main:app
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

## Configuration

Every setting is optional. Copy `.env.example` to `.env` and set the ones you need.

| Variable | When it is not set |
|---|---|
| `GEMINI_API_KEY` | Built-in rules explain causes and answer questions |
| `DATABASE_URL` | Data goes to a local SQLite file |
| `REDIS_URL` | Locks and cache stay in memory, which suits one worker |
| `KAFKA_BOOTSTRAP_SERVERS` | Events arrive only through the API and the import page |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Traces are not exported |

If a port is taken, set `DASHBOARD_PORT` or `API_PORT` in `.env`. Without Docker, set `BACKEND_URL` in `frontend/.env.local` when the API is not on port 8000.

To add Prometheus, Grafana, Jaeger and Kafka, set these in `.env`:

```env
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4318
```

```bash
docker compose --profile observability --profile streaming up --build
```

Grafana opens on port 3001, Prometheus on 9090 and Jaeger on 16686.

## Tests and data

```bash
pytest                                                # unit, API and safety tests
python -m backend.evaluation                          # scores, attacks and missing logs
python -m data.synthetic.generator --dataset batch    # writes one file per log source
```

The API reference is at http://localhost:8000/docs.

## Project layout

```text
backend/
  agents/          Investigation agents, their tools, the critic and the copilot
  correlation/     Joins events into payments, timelines and shared incidents
  reconciliation/  Compares processor, ledger and settlement records
  safety/          The seven retry checks and policy enforcement
  workflows/       The LangGraph investigation
  evaluation/      Scoring, attacks and the simple-retry comparison
  services/        Database, Gemini, log import, simulator, Redis, Kafka
  api/             REST and streaming endpoints
data/              Recovery policy, event schema and synthetic generator
frontend/          Next.js dashboard
observability/     Prometheus and Grafana configuration
```

## Limits

- Use synthetic data only. Do not connect this to a live payment system.
- There is no sign-in, and reviewer names are typed rather than verified. Keep it on your own machine or a private network.
- With a Gemini key, log details without customer or merchant IDs, and the questions you ask, are sent to Google.

## License

[MIT](LICENSE)
