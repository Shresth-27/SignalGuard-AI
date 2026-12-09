# SignalGuard AI — Proposed Architecture

**Team:** DEVNEXUS  
**Hackathon:** PromptWaves  
**Phase:** Project Foundation

## High-Level Overview

SignalGuard AI is structured as a decoupled full-stack application separating the interactive research desk UI (`frontend/`) from the orchestration API (`backend/`):

```text
+-----------------------------------+       HTTP / JSON       +------------------------------------+
|       Frontend (Port 5173)        | <---------------------> |        Backend (Port 5000)         |
|  React + Vite + Tailwind CSS      |   /api/health & REST    |  Node.js + Express                 |
|  Axios, Framer Motion, Recharts,  |                         |  CORS, dotenv, Health Check API    |
|  Lucide React, Sonner             |                         |  Future: Gemini API Orchestrator   |
+-----------------------------------+                         +------------------------------------+
                                                                                 |
                                                                                 v (Future / Optional)
                                                              +------------------------------------+
                                                              |  Local Datasets (dataset/)         |
                                                              |  Optional MySQL Persistence        |
                                                              +------------------------------------+
```

## Current Foundation Scope

- **Frontend (`frontend/`):** React + Vite (JavaScript) configured on port `5173` with a Vite dev proxy for `/api` -> `http://localhost:5000` and direct Axios health-check verification.
- **Backend (`backend/`):** Node.js + Express server configured on port `5000` with CORS, `dotenv`, and `GET /api/health` endpoint.
- **Datasets (`dataset/`):** Isolated storage folder (excluded from Git tracking for private datasets).
- **Documentation (`docs/`):** Architecture notes and future multi-agent workflow specifications.

## Planned Multi-Agent Research Desk (Future Phases)

In subsequent hackathon phases, the backend will coordinate specialized Gemini API-powered research agents (e.g., document ingestion, quantitative signal validation, risk/compliance guardrails, and research synthesis) strictly over approved datasets without real-money trading execution.
