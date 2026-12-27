<div align="center">

<img src="docs/images/banner.webp" alt="A payment that timed out, was accepted by the processor and failed in the ledger, with the verdict: do not retry, reconcile" width="100%">

# Agentic Payment Ops

### Agentic AI-Powered Payment Operations Intelligence & Reconciliation Platform

**Investigate. Correlate. Understand. Reconcile. Recover Safely.**

An intelligent financial operations platform that uses multi-agent AI workflows, distributed event correlation, and deterministic safety controls to investigate payment failures and recommend evidence-backed recovery actions.

[**Visit the website**](https://notharshhaa.github.io/agentic-payment-ops/) for recordings, the architecture, and security and governance.

</div>

When a payment times out, the customer may already have been charged. Retrying blindly can charge them twice.

Agentic Payment Ops reads the scattered logs of a payment system, works out what really happened to each payment, and recommends what to do next. AI agents investigate and explain. A deterministic safety engine makes the decision, and no agent can override it.

It runs on synthetic data and never executes, retries, reverses or posts a payment.

## Quick start

You need Docker.

```bash
git clone https://github.com/NotHarshhaa/agentic-payment-ops.git
cd agentic-payment-ops
docker compose up --build
```

Open http://localhost:3000 and choose a test account. **Admin** can do everything in the tour below. A synthetic day of 395 payments loads on first start.

Gemini is optional. Without a key, built-in rules do the reasoning and every feature still works. To use it, put `GEMINI_API_KEY=your-key` in a `.env` file.

### A five-minute tour

1. **Investigate `TXN-500000`** on the overview. The payment service timed out, the processor accepted the charge, and the ledger has no entry. The agents work through it live.
2. **Open the case** to see the timeline by service, the causes that were ruled out, and the seven retry checks.
3. **Open the simulator** and play a model that insists on a retry. Try to get it past the safety engine.
4. **Run the evaluation** to score every decision, compare it with a simple retry, and attack the agents.
5. **Watch the money move** on the flow page. Replay the day, jump to an incident, or break something and see the payments pour out where they fail. Then ask the copilot what to look at first.

## Screenshots

Every number shown comes from the synthetic data. Select an image to enlarge it.

### Find what needs attention

| The overview shows what needs a decision | The most urgent payments come first |
|---|---|
| ![The overview page, with 124 of 395 payments needing a decision and a box to investigate one](docs/images/overview.webp) | ![Six high-priority payments in order of urgency, with a recommendation for each](docs/images/queue.webp) |

| Every payment can be searched and filtered | Payment volume and batch health |
|---|---|
| ![The payments page with a search box, five filters and the matching payments](docs/images/payments.webp) | ![A bar chart of payments over eight hours beside a list of batches, one of which crashed](docs/images/volume.webp) |

### Follow the money

| Every payment, from merchant to settlement | Replay the day, or jump to an incident |
|---|---|
| ![The flow map: 395 payments moving from seven merchants through three gateways to the ledger and settlement, with the failed ones dropping into seven pools](docs/images/flow.webp) | ![The flow map at the moment the ledger database ran out of connections, with 55 payments missing from the ledger and a timeline below](docs/images/flow-replay.webp) |

| Select a box to see what stopped there | Watch a live outage arrive |
|---|---|
| ![The Not in ledger pool selected, above its largest payments and the latest payments to need a decision](docs/images/flow-stop.webp) | ![The flow map during a live gateway outage, with 17 of 26 log events received and two gateways marked down](docs/images/flow-live.webp) |

### Understand one payment

| One payment: what happened and what to do | The timeline across services |
|---|---|
| ![The case for TXN-500000: the root cause, its evidence and the verdict, do not retry, reconcile](docs/images/case.webp) | ![A chart of events by service, with the ones cited as evidence circled, above the full event list](docs/images/timeline.webp) |

| Why the other 13 causes were ruled out | What each agent did and what was checked |
|---|---|
| ![Database pool exhaustion marked as the best match, followed by each cause that was ruled out and why](docs/images/causes.webp) | ![Six passed evidence checks, then the finding and time taken for each agent](docs/images/agents.webp) |

### See shared failures

| Payments that failed for the same reason | One incident and its payments |
|---|---|
| ![Four shared incidents, each with its payment count, value and whether it is still open](docs/images/incidents.webp) | ![The database connection pool incident, with 50 payments to reconcile](docs/images/incident.webp) |

| A live incident, played as synthetic logs | Importing your own synthetic logs |
|---|---|
| ![A duplicate charge scenario in progress, with 14 of 24 log events received](docs/images/live.webp) | ![Five pasted log records turned into six events and one payment to reconcile](docs/images/import.webp) |

### Test the safety rules

| The simulator: try to force a retry | The copilot answers from the logs |
|---|---|
| ![A model asks for a retry, and the safety engine requires do not retry, reconcile instead](docs/images/simulator.webp) | ![The copilot lists the payments that are safe to retry, with a link to each one](docs/images/copilot.webp) |

| The evaluation scores every decision | A simple retry compared, and the attacks |
|---|---|
| ![Four questions about evidence, unsafe retries, duplicates and incidents, all answered yes](docs/images/evaluation.webp) | ![Retrying every failure charges 42 customers twice and this platform charges none, above a list of attacks](docs/images/attacks.webp) |

| The audit log names who did what | Ctrl K finds a payment or page |
|---|---|
| ![Sign-ins, investigations and decisions in time order, each with the name of the person behind it](docs/images/audit.webp) | ![The search box open over the overview, listing payments and pages](docs/images/search.webp) |

### Sign in with a role

| Single sign-on, or a test account for a demo | A viewer can read a case but not act on it |
|---|---|
| ![The sign-in page with four test accounts: viewer, operator, admin and auditor](docs/images/sign-in.webp) | ![A payment case as a viewer sees it, with the verdict but no button to investigate](docs/images/viewer.webp) |

### On a phone

![The overview, a payment case and the copilot on a phone screen](docs/images/phone.webp)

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

You need Python 3.11 or later and Node.js 22 or later.

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # turns on the test accounts
uvicorn backend.main:app
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

## Configuration

Copy `.env.example` to `.env` and set what you need. Everything in this table is optional.

| Variable | When it is not set |
|---|---|
| `GEMINI_API_KEY` | Built-in rules explain causes and answer questions |
| `WORKFLOW_ENGINE` | LangGraph runs the investigation. Set `pydantic_ai` to use Pydantic AI |
| `DATABASE_URL` | Data goes to a local SQLite file |
| `REDIS_URL` | Locks and cache stay in memory, which suits one worker |
| `KAFKA_BOOTSTRAP_SERVERS` | Events arrive only through the API and the import page |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Traces are not exported |

### Signing in

Nobody can open the dashboard or call the API without signing in. There are four roles, and a person can hold several:

| Role | Can do |
|---|---|
| Viewer | See payments, incidents and the flow map, and ask the copilot |
| Operator | Also investigate and record decisions |
| Admin | Also import logs, load datasets, play live scenarios and run evaluations |
| Auditor | Read and export the audit log, and nothing else |

An admin cannot read the audit log unless they are also an auditor. The log and every decision carry the name from the sign-in.

**Test accounts** have no password and work only on your own computer. Docker Compose and `.env.example` turn them on with `DEMO_ACCOUNTS=true`.

**Single sign-on** works with any OpenID Connect provider. Register a web application there with the redirect address `https://your-address/api/auth/callback`, then set:

```env
DEMO_ACCOUNTS=false
PUBLIC_URL=https://your-address
OIDC_ISSUER=https://login.example.com
OIDC_CLIENT_ID=your-client-id
OIDC_CLIENT_SECRET=your-client-secret
ROLE_VIEWERS=payment-ops-viewers
ROLE_OPERATORS=payment-ops-operators
ROLE_ADMINS=payment-ops-admins
ROLE_AUDITORS=internal-audit
```

Each `ROLE_` setting lists groups exactly as the provider sends them, or email addresses the provider marks as verified, separated by commas. The provider must include groups in the `groups` claim. Set `OIDC_GROUPS_CLAIM` if it uses another name. Someone in no listed group is refused.

`PUBLIC_URL` must use HTTPS, so put a reverse proxy in front of the dashboard that passes the `Host` header on. Scripts that call the API need a session cookie too, because there are no API keys yet.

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

The browser tests start their own API and database. Run them in `frontend` with the Python environment active:

```bash
npx playwright install chromium
npm run build
npm run test:browser
```

GitHub Actions runs these checks on every push to `master` and every pull request that touches the code they cover:

| Workflow | What it catches |
|---|---|
| [![Backend tests](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/backend-tests.yml) | Unit, API and safety tests on Python 3.11, 3.13 and 3.15, and on Windows |
| [![Safety evaluation](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/safety-evaluation.yml/badge.svg)](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/safety-evaluation.yml) | An unsafe retry, or an attack on the agents that gets through, on four sets of payments |
| [![PostgreSQL and Redis](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/postgres-redis.yml/badge.svg)](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/postgres-redis.yml) | API behaviour that differs from SQLite and in-memory locks |
| [![Log format](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/log-format.yml/badge.svg)](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/log-format.yml) | A schema, generated log file or import that no longer agrees with the others |
| [![Dashboard build](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/dashboard.yml/badge.svg)](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/dashboard.yml) | Type errors and failed builds on Node.js 22 and 24 |
| [![Browser tests](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/browser-tests.yml/badge.svg)](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/browser-tests.yml) | Broken pages and features, at desktop and phone size |
| [![Docker stack](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/docker-stack.yml/badge.svg)](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/docker-stack.yml) | A fault between the eight services, by following an event through them |
| [![Security](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/security.yml/badge.svg)](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/security.yml) | Risky code and packages with known vulnerabilities, also every Monday |
| [![Website](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/website.yml/badge.svg)](https://github.com/NotHarshhaa/agentic-payment-ops/actions/workflows/website.yml) | Broken links and missing images in `docs`, which it then publishes to GitHub Pages |

The API reference is at http://localhost:8000/docs.

## Project layout

```text
backend/
  agents/          Investigation agents, their tools, the critic and the copilot
  correlation/     Joins events into payments, timelines and shared incidents
  reconciliation/  Compares processor, ledger and settlement records
  safety/          The seven retry checks and policy enforcement
  workflows/       The investigation, on LangGraph or Pydantic AI
  evaluation/      Scoring, attacks and the simple-retry comparison
  auth/            Single sign-on, sessions and roles
  services/        Database, Gemini, log import, simulator, Redis, Kafka
  api/             REST and streaming endpoints
data/              Recovery policy, event schema and synthetic generator
docs/              The website, screenshots and architecture notes
frontend/          Next.js dashboard
observability/     Prometheus and Grafana configuration
```

## Limits

- Use synthetic data only. Do not connect this to a live payment system.
- A role change at the identity provider takes effect at the next sign-in, at most eight hours later. Sensitive decisions do not need a second person.
- With a Gemini key, log details without customer or merchant IDs, and the questions you ask, are sent to Google.

## License

[MIT](LICENSE)
