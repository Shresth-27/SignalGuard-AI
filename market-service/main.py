"""FastAPI market-data microservice for SignalGuard AI (Indian equities via yfinance)."""

import os
import sys

from fastapi import FastAPI, HTTPException, Query
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
import yfinance as yf

from services.yahoo_client import (
    MarketProviderError,
    build_evidence_packet,
    cache_diagnostics,
    get_company_info,
    get_historical_prices,
    get_indian_market_status,
    get_market_news,
    search_indian_equities,
    utc_now_iso,
)

app = FastAPI(
    title="SignalGuard AI Market Data Service",
    description="Educational & research-only Indian equity market data service using yfinance.",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5000",
        "http://localhost:5000",
    ],
    allow_methods=["GET"],
    allow_headers=["*"],
)


def _raise_http(err: MarketProviderError) -> None:
    raise HTTPException(
        status_code=err.status_code,
        detail={"code": err.code, "message": err.message},
    )


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "SignalGuard AI Python Market Service",
        "pythonVersion": sys.version.split()[0],
        "yfinanceVersion": getattr(yf, "__version__", "unknown"),
        "port": int(os.getenv("PORT", "8000")),
        "provider": "Yahoo Finance (via yfinance Apache 2.0)",
        "providerTerms": "Delayed data for personal, educational, and non-commercial research use only.",
        "isDelayed": True,
        "marketStatus": get_indian_market_status(),
        "cache": cache_diagnostics(),
        "timestamp": utc_now_iso(),
    }


@app.get("/market/search")
async def market_search(
    q: str = Query(..., min_length=1, max_length=60),
    indian_only: bool = Query(True),
    limit: int = Query(10, ge=1, le=20),
) -> dict:
    try:
        return await run_in_threadpool(search_indian_equities, q, indian_only, limit)
    except MarketProviderError as err:
        _raise_http(err)


@app.get("/market/history")
async def market_history(
    symbol: str = Query(..., min_length=1, max_length=24),
    period: str = Query("1mo"),
    interval: str = Query("1d"),
) -> dict:
    try:
        return await run_in_threadpool(get_historical_prices, symbol, period, interval)
    except MarketProviderError as err:
        _raise_http(err)


@app.get("/market/info")
async def market_info(symbol: str = Query(..., min_length=1, max_length=24)) -> dict:
    try:
        return await run_in_threadpool(get_company_info, symbol)
    except MarketProviderError as err:
        _raise_http(err)


@app.get("/market/news")
async def market_news(
    symbol: str = Query(..., min_length=1, max_length=24),
    limit: int = Query(8, ge=1, le=20),
) -> dict:
    try:
        return await run_in_threadpool(get_market_news, symbol, limit)
    except MarketProviderError as err:
        _raise_http(err)


@app.get("/market/evidence")
async def market_evidence(symbol: str = Query(..., min_length=1, max_length=24)) -> dict:
    try:
        return await run_in_threadpool(build_evidence_packet, symbol)
    except MarketProviderError as err:
        _raise_http(err)
