# SignalGuard AI

### Less Noise. More Evidence. Smarter Research.

**Team DEVNEXUS | PromptWaves Hackathon 2026**

![Status](https://img.shields.io/badge/Status-Deployed-success)
![AI](https://img.shields.io/badge/AI-Gnani%20Evon%20v3.5-blue)
![Frontend](https://img.shields.io/badge/Frontend-React-61DAFB)
![Backend](https://img.shields.io/badge/Backend-Node.js-339933)
![Python](https://img.shields.io/badge/Market%20Service-FastAPI-009688)

## Live Deployment

- Website: https://signalguard-ai-nu.vercel.app
- GitHub: https://github.com/Shresth-27/SignalGuard-AI
- Market Service: https://signalguard-market-service.onrender.com

## Overview

SignalGuard AI is an evidence-driven financial research and market intelligence platform designed to reduce information noise, identify market risks, and improve research transparency through multi-agent artificial intelligence.

The platform combines market data, financial news, historical volatility, evidence retrieval, adversarial AI research, and educational risk simulations within a unified dashboard.

## Problem Statement

Financial information is often fragmented, contradictory, delayed, or influenced by misleading narratives. Users may struggle to distinguish reliable evidence from speculation.

SignalGuard AI addresses this challenge by organizing market evidence, generating contrasting AI research perspectives, highlighting uncertainty, and providing transparent source references.

## Key Features

- Company research dashboard
- Historical price and volume visualization
- Financial news and evidence retrieval
- Multi-agent AI research engine
- Bull, Bear, Risk Officer and Judge agents
- Judge-controlled market event analysis
- Evidence IDs and original source references
- Market anomaly detection
- Information verification workspace
- Paper portfolio and risk management sandbox
- Market shock simulation
- Historical volatility analysis
- System diagnostics and governance dashboard
- Responsive professional user interface

## Multi-Agent AI Architecture

SignalGuard AI integrates Gnani AI using the Evon v3.5 language model.

### Bull Agent

Identifies positive business factors, growth opportunities and constructive evidence.

### Bear Agent

Examines adverse scenarios, negative evidence and weaknesses in the constructive thesis.

### Risk Officer

Evaluates volatility, uncertainty, data quality and potential downside risks.

### Judge Agent

Synthesizes the Bull, Bear and Risk Officer reports into a balanced educational research summary.

Agents execute sequentially to reduce concurrent API rate-limit errors.

Reports include evidence references, source URLs, limitations and generation timestamps.

## System Architecture

    User
      |
      v
    React Frontend (Vercel)
      |
      v
    Node.js + Express Backend (Render)
      |
      +----> Gnani AI / Evon v3.5
      |
      +----> Python FastAPI Market Service (Render)
                   |
                   v
             Yahoo Finance / yfinance

## Technology Stack

### Frontend

- React.js
- JavaScript
- HTML5
- CSS3
- Tailwind CSS
- Vite
- Lucide React
- Recharts

### Backend

- Node.js
- Express.js
- REST APIs

### Market Data Service

- Python
- FastAPI
- Uvicorn
- yfinance
- Pandas
- Cachetools

### Artificial Intelligence

- Gnani AI
- Evon v3.5
- Evidence-grounded prompting
- Multi-agent research orchestration

### Deployment

- Vercel
- Render
- GitHub

## Data Sources

- Yahoo Finance through yfinance
- Historical market price and volume data
- Financial news and associated publisher URLs
- Calculated historical volatility and market indicators

Market data may be delayed or end-of-day and should not be treated as a real-time trading feed.

## Repository Structure

    SignalGuard-AI/
    ├── frontend/
    ├── backend/
    │   ├── routes/
    │   ├── services/
    │   └── server.js
    ├── market-service/
    ├── dataset/
    ├── docs/
    ├── .env.example
    ├── .gitignore
    └── README.md

## Local Installation

Clone the repository:

    git clone https://github.com/Shresth-27/SignalGuard-AI.git
    cd SignalGuard-AI

### Python Market Service

    cd market-service
    python -m venv .venv
    .venv\Scripts\activate
    pip install -r requirements.txt
    python -m uvicorn main:app --host 127.0.0.1 --port 8000

### Node.js Backend

Open another terminal from the project root:

    cd backend
    npm install
    npm run dev

### React Frontend

Open another terminal from the project root:

    cd frontend
    npm install
    npm run dev

## Environment Variables

Configure the relevant environment variables using the repository's environment examples.

- GNANI_API_KEY
- MARKET_SERVICE_URL
- VITE_API_BASE_URL

An authorized Gnani API key is required for AI report generation.

Never commit API keys, passwords or private environment files to GitHub.

## Research Integrity and Safety

- Evidence-based research prompts
- Source URL transparency
- Uncertainty disclosure
- Delayed market data warnings
- Educational simulations
- No real-money trade execution
- No personalized investment recommendations
- Instructions to treat retrieved evidence as untrusted data

## Current Limitations

- Market data is not guaranteed to be real-time.
- Company profile information may occasionally be unavailable.
- AI-generated claims and citations require independent verification.
- API rate limits may affect response times.
- Free hosting instances may experience cold-start delays.
- Round 2 cross-examination remains planned.
- Forecast calibration and manipulation resistance require further evaluation.

## Future Scope

- Multi-round adversarial cross-examination
- Automated claim-to-source verification
- Improved probabilistic forecasting and calibration
- Advanced misinformation detection
- Additional authorized financial data integrations
- Improved caching and request management

## AI Development Disclosure

AI coding assistants were used during development for architecture planning, code generation, debugging, documentation and interface refinement.

The team integrated, deployed and tested the application.

## Team DEVNEXUS

- Shresth Chourasiya
- Niraj Patil
- Uday Singh Chauhan

Developed for PromptWaves Hackathon 2026.

## Disclaimer

SignalGuard AI is an educational financial research prototype. It does not provide investment advice, guarantee prediction accuracy or execute real-money trades.

All AI-generated information should be independently verified against original sources.

---

**SignalGuard AI — Less Noise. More Evidence. Smarter Research.**