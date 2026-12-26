# 🚀 Agentic Payment Ops

### Agentic AI-Powered Payment Operations Intelligence & Reconciliation Platform

<p align="center">
  <strong>Investigate. Correlate. Understand. Reconcile. Recover Safely.</strong>
</p>

<p align="center">
  An intelligent financial operations platform that uses multi-agent AI workflows, distributed event correlation, and deterministic safety controls to investigate payment failures and recommend evidence-backed recovery actions.
</p>

---

## 🎯 Overview

**Agentic Payment Ops** is an AI-powered payment operations intelligence platform designed to investigate failed, delayed, uncertain, and potentially duplicated payment transactions across distributed financial systems.

Modern payment ecosystems involve multiple interconnected services, including payment gateways, transaction processors, retry services, batch processing systems, databases, ledgers, and settlement platforms.

When a payment request times out, the actual transaction outcome may remain unknown. The payment processor might have successfully accepted the transaction even though the originating application never received an acknowledgement.

Automatically retrying such transactions can result in duplicate charges and financial inconsistencies.

Agentic Payment Ops addresses this challenge by correlating distributed payment events, reconstructing transaction timelines, identifying infrastructure-level failure patterns, analyzing supporting evidence, and recommending safe recovery actions.

**The platform combines Agentic AI intelligence with deterministic financial safety mechanisms.**

## 💡 Problem Statement

Traditional payment monitoring systems often identify failures without providing sufficient context to understand what actually happened across distributed services.

Common challenges include:

- Payment timeouts with unknown downstream outcomes.
- Duplicate payment attempts caused by unsafe retries.
- Processor acceptance without internal ledger posting.
- Database connection exhaustion affecting multiple transactions.
- Partial batch processing failures.
- Inconsistent transaction and settlement records.
- Manual investigation across multiple log sources.
- Missing evidence linking root causes to actual events.

The platform aims to transform fragmented payment logs into actionable operational intelligence.

## 🏗️ Core Capabilities

### 1. Intelligent Payment Event Correlation

Correlates events across multiple distributed services using:

- Transaction IDs
- Trace IDs
- Idempotency keys
- Processor references
- Batch IDs
- Event timestamps

### 2. Transaction Timeline Reconstruction

Reconstructs the complete lifecycle of a payment transaction by combining events from different services.

Provides chronological visibility into:

- Payment initiation
- Processor communication
- Retry attempts
- Gateway acknowledgements
- Batch processing
- Database operations
- Ledger posting
- Settlement updates

### 3. AI-Powered Root Cause Analysis

Uses agentic workflows to investigate transaction failures and identify potential root causes.

Supports investigation of:

- Payment gateway timeouts
- Processor outages
- Database connection pool exhaustion
- Batch processing failures
- Ledger posting exceptions
- Duplicate retry attempts
- Conflicting transaction states

### 4. Intelligent Failure Pattern Detection

Identifies correlated failures across multiple transactions to distinguish individual transaction issues from infrastructure-wide incidents.

For example, 50 failed transactions caused by one database connection pool exhaustion incident should be investigated as a common infrastructure problem.

### 5. Evidence-Backed Recovery Recommendations

Generates recovery recommendations based on transaction state, processor acknowledgements, ledger records, and configured safety policies.

Supported recommendations:

| Action | Description |
|---|---|
| RETRY | Recommend retry when deterministic policy permits |
| DO_NOT_RETRY | Prevent potentially duplicate payment attempts |
| HOLD_FOR_VERIFICATION | Hold transactions with uncertain outcomes |
| RECONCILE | Investigate processor, ledger, and settlement inconsistencies |
| ESCALATE | Refer complex or conflicting cases for human investigation |

### 6. Intelligent Operations Dashboard

Provides a centralized interface for:

- Payment batch health
- Transaction monitoring
- Failure clusters
- Transaction timelines
- Root cause explanations
- Evidence inspection
- Recovery recommendations
- Audit history

---

## 🧠 Agentic AI Architecture

The platform uses **LangGraph** to orchestrate specialized investigation workflows.

### Investigation Workflow

1. **Event Correlation Agent** — Identifies related transaction events across distributed services.
2. **Timeline Reconstruction Agent** — Rebuilds the transaction lifecycle.
3. **Failure Analysis Agent** — Detects infrastructure and transaction-level failure patterns.
4. **Root Cause Analysis Agent** — Investigates failures using supporting log evidence.
5. **Reconciliation Analysis Agent** — Compares processor, ledger, and settlement states.
6. **Recovery Recommendation Agent** — Generates evidence-backed recovery recommendations.

### Deterministic Safety Engine

The deterministic safety engine operates independently of LLM reasoning.

It validates:

- Processor acknowledgement status
- Transaction state
- Idempotency keys
- Retry limits
- Duplicate attempt detection
- Allowed transaction state transitions
- Configured recovery policies

**Critical architectural principle:** The LLM can analyze and recommend, but it cannot override deterministic safety controls.

No actual payment execution, reversal, or ledger posting is performed by the prototype.

---

## 🔄 System Architecture

```mermaid
flowchart TB
    A[Payment Event Sources] --> B[FastAPI Backend]
    B --> C[Event Normalization]
    C --> D[Transaction Correlation]
    D --> E[LangGraph Investigation Workflow]

    E --> F[Event Correlation Agent]
    F --> G[Timeline Reconstruction]
    G --> H[Failure Analysis Agent]
    H --> I[Root Cause Analysis Agent]
    I --> J[Reconciliation Analysis Agent]

    J --> K[Deterministic Safety Engine]
    K --> L[Recovery Recommendation]

    L --> M[Operations Dashboard]
    L --> N[Audit & Evidence Store]

    O[PostgreSQL] <--> B
    P[Redis] <--> B
```

---

## 📊 Data Sources

The platform correlates five major categories of payment operational data.

| Data Source | Purpose |
|---|---|
| Payment & Retry Events | Transaction initiation and retry history |
| Processor Gateway | Processor acceptance, rejection, and acknowledgements |
| Batch & Database | Batch execution and database health |
| Ledger & Settlement | Financial posting and settlement status |
| Safety Policies | Idempotency, retry limits, and recovery restrictions |

### Example Transaction Scenario

Consider a transaction of ₹5,000.

| Component | Observed State |
|---|---|
| Payment Service | TIMEOUT |
| Payment Processor | ACCEPTED |
| Database | CONNECTION_ERROR |
| Internal Ledger | NOT_POSTED |
| Settlement | PENDING |
| Idempotency | EXISTING KEY |

**AI Investigation Result:**

The processor accepted the payment, but the internal ledger posting failed following a database connection error.

**Recommended Action:**

`DO_NOT_RETRY + RECONCILE`

**Reason:** The processor acceptance is confirmed. Initiating another payment attempt could create a duplicate charge. The existing transaction should be reconciled.

---

## 🛡️ Safety & Reliability

Financial operations require strict controls around transaction integrity.

The platform follows these principles:

- **Idempotency First:** Detect previously processed transaction attempts.
- **No Blind Retries:** A timeout does not automatically indicate payment failure.
- **Evidence-Based Decisions:** Root cause explanations must reference supporting events.
- **Deterministic Validation:** Safety decisions are enforced using application logic.
- **Human-in-the-Loop:** Uncertain and conflicting cases can be escalated.
- **Auditability:** Preserve investigation results and recommendation history.
- **Fail-Safe Defaults:** Unknown transaction outcomes should be held for verification rather than automatically retried.

The LLM is never the authority for executing financial operations.

---

## 🧰 Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, Tailwind CSS |
| Backend | Python, FastAPI |
| Agent Orchestration | LangGraph |
| LLM | Google Gemini |
| Database | PostgreSQL |
| Cache & Coordination | Redis |
| Event Streaming | Apache Kafka (optional) |
| Observability | OpenTelemetry |
| Monitoring | Prometheus, Grafana |
| Testing | Pytest |
| Containerization | Docker |

---

## 📁 Project Structure

```text
agentic-payment-ops/
├── backend/
│   ├── agents/            Six investigation agents, one per file
│   ├── api/               REST and streaming endpoints
│   ├── correlation/       Event matching, timelines, shared incidents
│   ├── reconciliation/    Processor, ledger and settlement comparison
│   ├── safety/            Deterministic retry checks and policy enforcement
│   ├── services/          Database, Redis, Gemini, Kafka, telemetry
│   ├── workflows/         LangGraph investigation graph
│   ├── assessment.py      Runs the deterministic pipeline over all events
│   ├── domain.py          Events, cases, verdicts and other shared models
│   └── main.py
├── data/
│   ├── policies/          Retry limits and other recovery rules
│   ├── schemas/           JSON Schema for a payment event
│   └── synthetic/         Synthetic event generator
├── frontend/              Next.js dashboard (app, components, lib)
├── observability/         Prometheus and Grafana configuration
├── docker/                Dockerfiles for the API and dashboard
├── docs/                  Architecture notes
├── tests/
├── docker-compose.yml
└── requirements.txt
```

See [docs/architecture.md](docs/architecture.md) for how the parts fit together.

---

## 🧪 Synthetic Data & Testing

The platform supports synthetic payment scenarios for testing and demonstration.

Example scenarios:

1. Processor timeout with downstream acceptance.
2. Payment gateway outage.
3. Database connection pool exhaustion.
4. Duplicate retry attempts.
5. Partial batch completion.
6. Ledger posting failure.
7. Conflicting processor acknowledgements.
8. Pending settlement reconciliation.

Synthetic records should be explicitly labelled and must not be confused with real financial transactions.

---

## 🚀 Getting Started

### Run everything with Docker

```bash
git clone https://github.com/NotHarshhaa/agentic-payment-ops.git
cd agentic-payment-ops
docker compose up --build
```

Open the dashboard at http://localhost:3000. The API reference is at http://localhost:8000/docs. A synthetic dataset loads on first start. Try `TXN-500000`, the ₹5,000 scenario above.

To add Prometheus, Grafana, Jaeger and Kafka, put these lines in `.env`:

```env
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4318
```

```bash
docker compose --profile observability --profile streaming up --build
```

| Service | Address | Change the port with |
|---|---|---|
| Dashboard | http://localhost:3000 | `DASHBOARD_PORT` |
| API | http://localhost:8000 | `API_PORT` |
| Grafana | http://localhost:3001 | `GRAFANA_PORT` |
| Prometheus | http://localhost:9090 | `PROMETHEUS_PORT` |
| Jaeger | http://localhost:16686 | `JAEGER_PORT` |

If a port is already in use, set its variable in `.env`.

### Run without Docker

You need Python 3.11+ and Node.js 20.9+. PostgreSQL, Redis and a Gemini key are optional.

**1. Start the API** from the project root:

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

**2. Start the dashboard** in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

### Configuration

Every setting is optional. Copy `.env.example` to `.env` and set the ones you need.

| Variable | When it is not set |
|---|---|
| `GEMINI_API_KEY` | Built-in rules explain root causes and next steps |
| `DATABASE_URL` | Data goes to a local SQLite file |
| `REDIS_URL` | Locks and cache stay in memory, which suits one worker |
| `KAFKA_BOOTSTRAP_SERVERS` | Events arrive only through the API |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Traces are not exported |

If the API is not on port 8000, set `BACKEND_URL` in `frontend/.env.local`.

### Run tests

```bash
pytest
```

### Generate a dataset

```bash
python -m data.synthetic.generator --seed 42 --out data/synthetic/events.json
```

---

## 📈 Expected Outcomes

The platform aims to improve financial operations through:

- Faster payment failure investigations.
- Better visibility across distributed payment services.
- Reduced risk of duplicate payment attempts.
- Evidence-backed root cause analysis.
- Improved reconciliation workflows.
- Reduced manual investigation effort.
- Consistent recovery policy enforcement.

Actual improvements should be measured through pilot testing against a baseline.

---

## 🔮 Roadmap

- [x] Multi-agent payment investigation workflow.
- [x] Transaction event correlation engine.
- [x] Automated transaction timeline reconstruction.
- [x] AI-powered root cause analysis.
- [x] Deterministic payment safety engine.
- [x] Idempotency and retry policy validation.
- [x] Intelligent reconciliation engine.
- [x] Interactive payment operations dashboard.
- [x] Synthetic payment data generator.
- [x] OpenTelemetry-based distributed tracing.
- [x] Kafka-based real-time event ingestion.
- [ ] Advanced failure clustering.
- [ ] Human-in-the-loop approval workflows. Reviews are recorded today, but reviewers do not sign in.
- [ ] Comprehensive evaluation and observability.

---

## 🔐 Security Disclaimer

This project is intended for research, educational purposes, and controlled demonstrations.

- Do not use real payment credentials or sensitive financial information in synthetic datasets.
- Do not connect the prototype to live payment execution systems.
- Never allow LLM-generated recommendations to bypass deterministic safety policies.
- Validate all transaction state transitions independently.
- The API and dashboard have no sign-in. Do not expose them beyond your own machine or a private network.

This project does not execute payments, issue refunds, reverse transactions, or modify financial ledgers.

---

## 🤝 Contributing

Contributions, feature requests, bug reports, and architectural discussions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement and test your changes.
4. Submit a pull request.

---

## 📜 License

Licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

<p align="center">
  <strong>Built with Python, LangGraph, FastAPI, and Agentic AI.</strong>
  <br/>
  <em>Making financial operations more intelligent, observable, and safe.</em>
</p>
