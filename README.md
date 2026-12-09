# SignalGuard AI

**Team:** DEVNEXUS  
**Event:** PromptWaves Hackathon  
**Phase:** Foundation Setup

## Project Overview

**SignalGuard AI** is an autonomous multi-agent AI financial research desk built for the PromptWaves hackathon. The platform is designed to provide structured, auditable research workflows by separating a responsive research workspace frontend from an Express-based orchestration backend prepared for future Gemini API multi-agent integration.

> **Scope & Safety Notice:** This repository currently implements the foundational project setup only. It does **not** fabricate financial data or predictions, does **not** connect to external market data feeds, and does **not** implement real-money trading.

## Technology Stack

- **Frontend:** React + Vite (JavaScript), Tailwind CSS, Framer Motion, Lucide React, Axios, Recharts, Sonner
- **Backend:** Node.js, Express, CORS, dotenv, Nodemon
- **Planned AI Integration:** Gemini API
- **Optional Storage:** MySQL (only if required in later phases)

## Repository Structure

```text
SignalGuard-AI/
├── backend/              # Node.js + Express API server (Port 5000)
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/             # React + Vite web client (Port 5173)
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── dataset/              # Research datasets directory (private data gitignored)
├── docs/                 # Project architecture and documentation
│   └── architecture.md
├── .env.example          # Root environment variable placeholders
├── .gitignore            # Excludes node_modules, .env files, credentials, private datasets
└── README.md
```

## Proposed Architecture

1. **Client Layer (`frontend/`, Port `5173`):** React + Vite single-page application styled with Tailwind CSS, using Axios for backend communication, Lucide React for icons, Framer Motion for transitions, Recharts for future research visualizations, and Sonner for notifications.
2. **API & Agent Orchestration Layer (`backend/`, Port `5000`):** Express server exposing REST endpoints (currently `/api/health`) with CORS and environment-based configuration, designed to host Gemini API multi-agent pipelines in subsequent phases.
3. **Data & Documentation (`dataset/`, `docs/`):** Dedicated directories for hackathon research datasets and architecture specifications. See [docs/architecture.md](docs/architecture.md) for the system diagram.

## Setup Instructions

### Prerequisites

- Node.js (v20+ recommended; verified on v22.15.0)
- npm (verified on 10.9.2)

### 1. Configure Environment Variables

Copy the placeholder files to create local `.env` files if needed (never commit `.env` files):

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

### 2. Install & Run the Backend (Port 5000)

```bash
cd backend
npm install
npm run dev
```

Verify the health-check endpoint at `http://localhost:5000/api/health`.

### 3. Install & Run the Frontend (Port 5173)

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser to view the application and verify backend connectivity.

## AI Coding Assistant Disclosure

This project foundation was developed with assistance from **ChatGPT** and **Google Antigravity** for project scaffolding, configuration setup, and documentation. All architectural decisions, verification checks, and hackathon deliverables are reviewed and maintained by **Team DEVNEXUS**.
