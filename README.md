# SignalGuard AI

### Multi-Agent Financial Research & Risk Intelligence Platform

![Project](https://img.shields.io/badge/Project-SignalGuard_AI-10B981)
![Team](https://img.shields.io/badge/Team-DEVNEXUS-blue)
![Hackathon](https://img.shields.io/badge/Hackathon-PromptWaves-orange)
![Status](https://img.shields.io/badge/Status-Research_Prototype-green)
![AI](https://img.shields.io/badge/Gemini-Access_Pending-yellow)

**Team:** DEVNEXUS  
**Event:** PromptWaves Hackathon  
**Development Stage:** Phase 10 — Final Integration  
**Project Type:** Educational Financial Research Prototype

---

## Project Overview

SignalGuard AI is a financial research and risk intelligence platform designed to make market research more transparent, structured, explainable, and evidence-driven.

The platform combines market data retrieval, multi-agent AI architecture, statistical simulations, market anomaly detection, hypothetical portfolio analysis, and macroeconomic stress testing within a unified research workspace.

Unlike conventional financial dashboards, SignalGuard AI emphasizes evidence traceability, uncertainty awareness, research governance, and transparent system diagnostics.

The platform is intended exclusively for educational and academic research.

---

## Problem Statement

Financial research often involves fragmented information, conflicting interpretations, market uncertainty, and insufficient transparency behind analytical conclusions.

Individual research tools may provide market data without explaining its limitations, while AI-generated analysis may introduce unsupported claims.

SignalGuard AI addresses these challenges through:

- Structured financial research workflows.
- Source-linked market evidence.
- Multiple analytical perspectives.
- Statistical uncertainty analysis.
- Hypothetical risk simulations.
- Transparent system and AI availability reporting.

---

## Key Features

### 1. Company Research Workspace

- Indian equity research using NSE/BSE symbols.
- Historical market price retrieval.
- Interactive price and volume charts.
- Company information and market statistics.
- Market data source attribution.
- Data freshness and market session indicators.

### 2. Multi-Agent AI Debate Architecture

The platform implements an orchestration architecture for four specialized analytical agents:

| Agent | Responsibility |
|---|---|
| Bull Agent | Examines positive evidence and growth opportunities |
| Bear Agent | Examines negative evidence and downside concerns |
| Risk Officer | Evaluates uncertainty, volatility, and risk exposure |
| Judge Agent | Synthesizes competing analytical perspectives |

The Gemini integration layer is implemented, but live AI generation requires authorized API access.

The application does not fabricate AI responses when the provider is unavailable.

### 3. Forecast & Statistical Simulation

- Historical market data analysis.
- Statistical scenario modeling.
- Uncertainty visualization.
- Hypothetical future outcome exploration.
- Research-oriented analytical charts.

Simulation results are illustrative and are not guaranteed market predictions.

### 4. Evidence Explorer

- Structured market evidence retrieval.
- Source-linked research records.
- Evidence identifiers and metadata.
- Research transparency and traceability.
- Data freshness information.

### 5. Market Anomaly Detection Center

- Historical price and volume analysis.
- Unusual market activity indicators.
- Research-oriented anomaly detection.
- Evidence verification workflows.

Anomaly indicators are research signals, not proof of market manipulation or illegal activity.

### 6. Paper Portfolio Sandbox

- Hypothetical portfolio management.
- Virtual capital analysis.
- Portfolio exposure visualization.
- Educational risk assessment.
- Simulated portfolio performance.

No real-money transactions or brokerage execution are supported.

### 7. Market Shock Simulator

An interactive stress-testing workspace for exploring hypothetical macroeconomic scenarios.

Supported scenario presets include:

- Market Crash
- Interest Rate Shock
- Liquidity Crunch
- Oil Shock
- Volatility Shock
- Neutral Scenario

The simulator provides:

- Historical volatility context.
- Combined scenario impact.
- Hypothetical stressed capital.
- Capital change calculations.
- Rule-based severity classification.
- Individual shock contribution charts.

Scenario sensitivities are illustrative assumptions, not calibrated company forecasts.

### 8. System Settings & Diagnostics

- Express backend connectivity.
- Python market service connectivity.
- Gemini configuration status.
- API latency monitoring.
- Runtime version information.
- Server uptime.
- Raw JSON inspection.
- System architecture overview.
- Research governance and disclosures.

---

## System Architecture

```mermaid
flowchart TD
    A[Research User] --> B[React Research Workspace]
    B --> C[Node.js Express API Gateway]
    C --> D[Python FastAPI Market Service]
    D --> E[Yahoo Finance via yfinance]
    C --> F[Gemini Multi-Agent Engine]
    F --> G[Bull Agent]
    F --> H[Bear Agent]
    F --> I[Risk Officer]
    G --> J[Judge Agent]
    H --> J
    I --> J
    J --> C
    C --> B
```

### Architecture Layers

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React, Vite, Tailwind CSS | Interactive research workspace |
| API Gateway | Node.js, Express | API communication and orchestration |
| Market Engine | Python, FastAPI, yfinance | Market data retrieval and processing |
| AI Reasoning | Google Gemini | Multi-agent research architecture |
| Visualization | Recharts | Analytical charts and simulations |

---

## Technology Stack

### Frontend

- React
- Vite
- JavaScript
- Tailwind CSS
- Framer Motion
- Lucide React
- Axios
- Recharts
- Sonner

### Backend

- Node.js
- Express.js
- CORS
- dotenv
- Nodemon

### Market Data Service

- Python
- FastAPI
- Uvicorn
- yfinance
- Pandas
- Cachetools

### Artificial Intelligence

- Google Gemini API
- Google GenAI SDK
- Multi-Agent Orchestration
- Evidence-Grounded Prompt Architecture

### Development Tools

- Visual Studio Code
- Git
- GitHub
- Postman
- npm

---

## Repository Structure

```text
SignalGuard-AI/
├── backend/
│   ├── routes/
│   ├── services/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── views/
│   │   └── App.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── market-service/
│   ├── main.py
│   └── .env.example
│
├── dataset/
├── docs/
├── .env.example
├── .gitignore
└── README.md
```

The directory tree represents the primary application structure and is not an exhaustive file listing.

---

## Getting Started

### Prerequisites

- Node.js 22.15.0 or compatible version
- npm
- Python
- Git
- Internet connectivity for market data retrieval

### 1. Clone the Repository

```bash
git clone https://github.com/Shresth-27/SignalGuard-AI.git
cd SignalGuard-AI
```

To access the Phase 10 integrated version:

```bash
git checkout phase-10-final-integration
```

### 2. Start the Python Market Service

Open a terminal from the project root.

```powershell
cd market-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install fastapi uvicorn yfinance pandas cachetools
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Market service:

```text
http://127.0.0.1:8000
```

### 3. Start the Express Backend

Open a separate terminal from the project root.

```powershell
cd backend
npm install
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

Health endpoint:

```text
http://localhost:5000/api/health
```

### 4. Start the Frontend

Open another terminal from the project root.

```powershell
cd frontend
npm install
npm run dev
```

Open the application:

```text
http://localhost:5173
```

Keep all three services running during local development.

---

## Environment Configuration

Use the provided `.env.example` files as configuration templates.

Gemini configuration belongs exclusively on the backend.

```env
GEMINI_API_KEY=your_authorized_api_key
GEMINI_MODEL=gemini-2.5-flash
```

Never expose API credentials in frontend code, screenshots, public repositories, or documentation.

Authorized Gemini API access is required to enable live AI generation.

---

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Backend and service diagnostics |
| GET | /api/analysis/status | AI provider configuration status |
| GET | /api/evidence/retrieve | Structured market evidence |
| POST | /api/analysis/event-context | Prepare market event context |
| POST | /api/analysis/debate | Multi-agent analysis orchestration |

---

## Development Roadmap

| Phase | Milestone | Status |
|---|---|---|
| 1 | Foundation and frontend workspace | Implemented |
| 2 | Market data integration | Implemented |
| 3 | Multi-agent AI integration architecture | Access pending |
| 4 | Statistical simulation | Implemented |
| 5 | Evidence Explorer | Implemented |
| 6 | Market anomaly detection | Implemented |
| 7 | Paper portfolio sandbox | Implemented |
| 8 | Market shock simulator | Implemented |
| 9 | System diagnostics and governance | Implemented |
| 10 | Final integration and frontend refinements | Implemented |
| 11 | Documentation and final submission | In progress |

---

## Verification Status

- Frontend production build completed successfully.
- Backend JavaScript syntax checks passed.
- Express backend connectivity verified locally.
- Python market service connectivity verified locally.
- Market shock simulation output demonstrated.
- System diagnostics and JSON inspection demonstrated.
- Phase-wise Git branches and backup tags maintained.
- Live Gemini response generation remains pending authorized access and end-to-end testing.

---

## Market Data Transparency

Market data is retrieved from Yahoo Finance through the yfinance Python library.

Important limitations:

- Market data may be delayed.
- Historical prices are not guaranteed to be real-time.
- Exchange holidays are not automatically detected by the current session-status model.
- External data availability depends on the provider.
- Historical performance does not guarantee future outcomes.

---

## Research Governance & Safety

SignalGuard AI follows the following research principles:

- Educational and academic research only.
- No real-money trading.
- No brokerage execution.
- No personalized investment recommendations.
- No fabricated AI responses when the provider is unavailable.
- Transparent market data source attribution.
- Hypothetical simulations are clearly identified.
- AI-generated conclusions require independent verification.
- Sensitive credentials must remain server-side.

---

## Current Limitations

- Authorized Gemini API access is pending.
- Live multi-agent generation requires end-to-end verification.
- Market data is delayed rather than an exchange-certified real-time feed.
- Statistical models and shock sensitivities are illustrative.
- Market anomaly indicators do not establish manipulation.
- The application is an academic prototype, not a production financial advisory platform.

---

## Future Enhancements

- Authorized Gemini activation and comprehensive AI testing.
- Advanced multi-agent cross-examination.
- Automated evidence citation validation.
- Exchange holiday calendar integration.
- Improved statistical model validation.
- Persistent research history.
- Authentication and API rate limiting.
- Production deployment and monitoring.

---

## Team DEVNEXUS

Developed for the PromptWaves Hackathon.

| Team Member | GitHub |
|---|---|
| Shresth Chourasiya | [Shresth-27](https://github.com/Shresth-27) |
| Niraj Patil | [Niraj-patil-07](https://github.com/Niraj-patil-07) |
| Uday | [uday15127](https://github.com/uday15127) |

---

## AI Coding Assistant Disclosure

SignalGuard AI was developed with engineering assistance from ChatGPT and Google Antigravity for project scaffolding, implementation support, debugging, interface development, and documentation.

Team DEVNEXUS is responsible for reviewing, testing, maintaining, and presenting the project.

---

## Disclaimer

SignalGuard AI is an educational financial research prototype.

The platform does not provide investment advice, guaranteed financial predictions, or real-money trading services. All research outputs and hypothetical simulations require independent verification.

---

<div align="center">

**SignalGuard AI**

Evidence-Driven Research | Transparent Intelligence | Risk Awareness

**Built by Team DEVNEXUS for PromptWaves**

</div>