"""Yahoo Finance market-data wrapper with TTL caching and IST market-clock metadata."""

from datetime import datetime, time as dt_time, timezone
import math
import os
import re
from threading import Lock
from typing import Any
from zoneinfo import ZoneInfo

from cachetools import TTLCache
import pandas as pd
import yfinance as yf

IST_TZ = ZoneInfo("Asia/Kolkata")
INDIAN_EXCHANGE_CODES = {"NSI", "NSE", "BSE", "BOM"}
VALID_PERIODS = {"5d", "1mo", "3mo", "6mo", "1y", "2y"}
VALID_INTERVALS = {"1h", "1d", "1wk"}
SYMBOL_RE = re.compile(r"^[A-Z0-9^.\-&]{1,24}$")

MARKET_CACHE_TTL = int(os.getenv("CACHE_TTL_SECONDS", "180"))
NEWS_CACHE_TTL = int(os.getenv("NEWS_CACHE_TTL_SECONDS", "300"))

_market_cache: TTLCache[str, Any] = TTLCache(maxsize=256, ttl=MARKET_CACHE_TTL)
_news_cache: TTLCache[str, Any] = TTLCache(maxsize=128, ttl=NEWS_CACHE_TTL)
_cache_lock = Lock()


class MarketProviderError(Exception):
    """Structured error carrying HTTP status code for FastAPI translation."""

    def __init__(self, status_code: int, message: str, code: str = "PROVIDER_ERROR"):
        super().__init__(message)
        self.status_code = status_code
        self.message = message
        self.code = code


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def get_indian_market_status() -> dict[str, Any]:
    """Computes NSE/BSE regular equity session status in IST (09:15-15:30 Mon-Fri)."""
    now_ist = datetime.now(IST_TZ)
    weekday = now_ist.weekday()
    current_t = now_ist.time()
    open_t = dt_time(9, 15)
    close_t = dt_time(15, 30)

    if weekday >= 5:
        state = "CLOSED"
        reason = "Weekend (NSE/BSE closed)"
    elif current_t < open_t:
        state = "CLOSED"
        reason = "Pre-market (regular session opens 09:15 IST)"
    elif current_t > close_t:
        state = "CLOSED"
        reason = "After-hours (regular session closed 15:30 IST)"
    else:
        state = "OPEN"
        reason = "Regular cash session (09:15-15:30 IST); provider feed remains delayed"

    return {
        "exchangeGroup": "NSE/BSE",
        "state": state,
        "reason": reason,
        "istTimestamp": now_ist.isoformat(),
        "note": "Exchange calendar holidays are not automatically detected; closed sessions return latest completed bars.",
    }


def normalize_indian_symbol(raw_symbol: str) -> str:
    """Normalizes and validates a ticker symbol, defaulting bare symbols to NSE (.NS)."""
    cleaned = raw_symbol.strip().upper()
    if not cleaned or not SYMBOL_RE.match(cleaned):
        raise MarketProviderError(400, "Invalid ticker symbol format.", "INVALID_SYMBOL")
    if "." not in cleaned and not cleaned.startswith("^"):
        return f"{cleaned}.NS"
    return cleaned


def _translate_yfinance_error(exc: Exception, symbol: str = "") -> MarketProviderError:
    msg = str(exc) or "Unknown Yahoo Finance error"
    lowered = msg.lower()
    if "429" in lowered or "too many requests" in lowered or "rate limit" in lowered:
        return MarketProviderError(
            429,
            "Yahoo Finance rate limit reached. Please retry shortly; cached data is used where available.",
            "RATE_LIMITED",
        )
    if "timed out" in lowered or "connection" in lowered or "name resolution" in lowered:
        return MarketProviderError(
            503,
            "Unable to reach Yahoo Finance upstream due to a network or DNS failure.",
            "NETWORK_UNAVAILABLE",
        )
    if "not found" in lowered or "404" in lowered:
        return MarketProviderError(
            404,
            f"No market record found for {symbol or 'requested symbol'}.",
            "SYMBOL_NOT_FOUND",
        )
    return MarketProviderError(502, f"Market data retrieval failed: {msg}", "UPSTREAM_FAILURE")


def _safe_float(value: Any) -> float | None:
    if value is None:
        return None
    try:
        num = float(value)
        return None if (math.isnan(num) or math.isinf(num)) else num
    except (TypeError, ValueError):
        return None


def _safe_int(value: Any) -> int | None:
    num = _safe_float(value)
    return int(round(num)) if num is not None else None


def _build_metadata(source_url: str, cached: bool = False) -> dict[str, Any]:
    return {
        "provider": "Yahoo Finance (via yfinance Apache 2.0)",
        "providerUsageScope": "Personal, educational, and non-commercial research use only",
        "sourceUrl": source_url,
        "retrievedAt": utc_now_iso(),
        "isDelayed": True,
        "freshness": "Delayed (~15 min intraday / end-of-day; not real-time)",
        "cached": cached,
        "marketStatus": get_indian_market_status(),
    }


def search_indian_equities(query: str, indian_only: bool = True, limit: int = 10) -> dict[str, Any]:
    cleaned = query.strip()
    if len(cleaned) < 1:
        raise MarketProviderError(400, "Search query parameter 'q' is required.", "EMPTY_QUERY")

    cache_key = f"search:{cleaned.lower()}:{indian_only}:{limit}"
    with _cache_lock:
        if cache_key in _market_cache:
            cached_payload = dict(_market_cache[cache_key])
            cached_payload["metadata"] = {**cached_payload["metadata"], "cached": True}
            return cached_payload

    try:
        search = yf.Search(cleaned, max_results=20, news_count=0)
        raw_quotes = getattr(search, "quotes", None) or []
    except Exception as exc:
        raise _translate_yfinance_error(exc) from exc

    results = []
    for item in raw_quotes:
        symbol = str(item.get("symbol") or "").strip().upper()
        exchange = str(item.get("exchange") or "").strip().upper()
        if not symbol:
            continue
        is_indian = symbol.endswith(".NS") or symbol.endswith(".BO") or exchange in INDIAN_EXCHANGE_CODES
        if indian_only and not is_indian:
            continue
        results.append(
            {
                "symbol": symbol,
                "name": item.get("shortname") or item.get("longname") or symbol,
                "exchange": item.get("exchDisp") or exchange or "Unknown",
                "exchangeCode": exchange,
                "quoteType": item.get("quoteType") or "EQUITY",
                "sourceUrl": f"https://finance.yahoo.com/quote/{symbol}",
            }
        )
        if len(results) >= limit:
            break

    payload = {
        "query": cleaned,
        "indianOnly": indian_only,
        "count": len(results),
        "results": results,
        "metadata": _build_metadata(f"https://finance.yahoo.com/lookup?s={cleaned}", cached=False),
    }
    with _cache_lock:
        _market_cache[cache_key] = payload
    return payload


def _compute_empirical_stats(df: pd.DataFrame, interval: str) -> dict[str, Any]:
    closes = df["Close"].dropna()
    volumes = df["Volume"].dropna()

    latest_close = _safe_float(closes.iloc[-1]) if len(closes) >= 1 else None
    previous_close = _safe_float(closes.iloc[-2]) if len(closes) >= 2 else None
    first_close = _safe_float(closes.iloc[0]) if len(closes) >= 1 else None

    period_change_pct = None
    if first_close and latest_close and first_close > 0:
        period_change_pct = round(((latest_close - first_close) / first_close) * 100.0, 2)

    day_change_pct = None
    if previous_close and latest_close and previous_close > 0:
        day_change_pct = round(((latest_close - previous_close) / previous_close) * 100.0, 2)

    returns_pct = closes.pct_change().dropna() * 100.0
    empirical_returns = None
    if len(returns_pct) >= 2:
        empirical_returns = {
            "sampleSize": int(len(returns_pct)),
            "minPct": round(float(returns_pct.min()), 2),
            "p10Pct": round(float(returns_pct.quantile(0.10)), 2),
            "p50Pct": round(float(returns_pct.quantile(0.50)), 2),
            "p90Pct": round(float(returns_pct.quantile(0.90)), 2),
            "maxPct": round(float(returns_pct.max()), 2),
            "meanPct": round(float(returns_pct.mean()), 2),
            "stdPct": round(float(returns_pct.std(ddof=1)), 2),
            "disclaimer": "Empirical historical bar-to-bar return distribution only; not a forward prediction.",
        }

    annualized_vol_pct = None
    if interval == "1d" and len(returns_pct) >= 5:
        daily_std = float(returns_pct.std(ddof=1)) / 100.0
        annualized_vol_pct = round(daily_std * math.sqrt(252.0) * 100.0, 2)

    latest_volume = _safe_int(volumes.iloc[-1]) if len(volumes) >= 1 else None
    trailing_window = volumes.iloc[:-1].tail(20) if len(volumes) > 1 else volumes
    avg_vol_20 = _safe_float(trailing_window.mean()) if len(trailing_window) >= 1 else None
    vol_std_20 = _safe_float(trailing_window.std(ddof=1)) if len(trailing_window) >= 2 else None
    vol_z_score = None
    if latest_volume is not None and avg_vol_20 is not None and vol_std_20 and vol_std_20 > 0:
        vol_z_score = round((latest_volume - avg_vol_20) / vol_std_20, 2)

    return {
        "latestClose": round(latest_close, 2) if latest_close is not None else None,
        "previousClose": round(previous_close, 2) if previous_close is not None else None,
        "dayChangePct": day_change_pct,
        "periodChangePct": period_change_pct,
        "periodHigh": round(_safe_float(df["High"].max()), 2) if not df["High"].dropna().empty else None,
        "periodLow": round(_safe_float(df["Low"].min()), 2) if not df["Low"].dropna().empty else None,
        "latestVolume": latest_volume,
        "avgVolume20Bars": int(round(avg_vol_20)) if avg_vol_20 is not None else None,
        "volumeZScore": vol_z_score,
        "annualizedVolatilityPct": annualized_vol_pct,
        "empiricalReturns": empirical_returns,
        "continuityCheck": {
            "totalBars": int(len(df)),
            "missingCloseBars": int(df["Close"].isna().sum()),
            "zeroVolumeBars": int((df["Volume"].fillna(0) == 0).sum()),
        },
    }


def get_historical_prices(raw_symbol: str, period: str = "1mo", interval: str = "1d") -> dict[str, Any]:
    symbol = normalize_indian_symbol(raw_symbol)
    if period not in VALID_PERIODS:
        raise MarketProviderError(400, f"Unsupported period '{period}'. Allowed: {sorted(VALID_PERIODS)}", "INVALID_PERIOD")
    if interval not in VALID_INTERVALS:
        raise MarketProviderError(400, f"Unsupported interval '{interval}'. Allowed: {sorted(VALID_INTERVALS)}", "INVALID_INTERVAL")

    cache_key = f"history:{symbol}:{period}:{interval}"
    with _cache_lock:
        if cache_key in _market_cache:
            cached_payload = dict(_market_cache[cache_key])
            cached_payload["metadata"] = {**cached_payload["metadata"], "cached": True}
            return cached_payload

    try:
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval, auto_adjust=False)
    except Exception as exc:
        raise _translate_yfinance_error(exc, symbol) from exc

    if df is None or df.empty:
        raise MarketProviderError(
            404,
            f"No historical bars returned for {symbol} (period={period}, interval={interval}). The symbol may be invalid or the market has no data in this window.",
            "DATA_UNAVAILABLE",
        )

    df_clean = df.dropna(subset=["Close"]).copy()
    if df_clean.empty:
        raise MarketProviderError(404, f"All price rows were empty for {symbol}.", "DATA_UNAVAILABLE")

    df_clean.reset_index(inplace=True)
    ts_col = "Datetime" if "Datetime" in df_clean.columns else "Date"

    bars = []
    for _, row in df_clean.iterrows():
        raw_ts = row[ts_col]
        ts_str = raw_ts.isoformat() if hasattr(raw_ts, "isoformat") else str(raw_ts)
        label = raw_ts.strftime("%d %b %H:%M") if interval == "1h" and hasattr(raw_ts, "strftime") else (
            raw_ts.strftime("%d %b") if hasattr(raw_ts, "strftime") else ts_str[:10]
        )
        bars.append(
            {
                "timestamp": ts_str,
                "label": label,
                "open": round(_safe_float(row.get("Open")) or 0.0, 2),
                "high": round(_safe_float(row.get("High")) or 0.0, 2),
                "low": round(_safe_float(row.get("Low")) or 0.0, 2),
                "close": round(_safe_float(row.get("Close")) or 0.0, 2),
                "volume": _safe_int(row.get("Volume")) or 0,
            }
        )

    summary = _compute_empirical_stats(df_clean, interval)
    payload = {
        "symbol": symbol,
        "period": period,
        "interval": interval,
        "count": len(bars),
        "latestBarTimestamp": bars[-1]["timestamp"] if bars else None,
        "summary": summary,
        "bars": bars,
        "metadata": _build_metadata(f"https://finance.yahoo.com/quote/{symbol}/history", cached=False),
    }

    with _cache_lock:
        _market_cache[cache_key] = payload
    return payload


def get_company_info(raw_symbol: str) -> dict[str, Any]:
    symbol = normalize_indian_symbol(raw_symbol)
    cache_key = f"info:{symbol}"
    with _cache_lock:
        if cache_key in _market_cache:
            cached_payload = dict(_market_cache[cache_key])
            cached_payload["metadata"] = {**cached_payload["metadata"], "cached": True}
            return cached_payload

    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info or {}
    except Exception as exc:
        raise _translate_yfinance_error(exc, symbol) from exc

    if not info or (not info.get("shortName") and not info.get("longName") and info.get("regularMarketPrice") is None):
        raise MarketProviderError(
            404,
            f"Company profile unavailable for {symbol}. Verify the NSE (.NS) or BSE (.BO) symbol.",
            "INFO_UNAVAILABLE",
        )

    payload = {
        "symbol": symbol,
        "shortName": info.get("shortName"),
        "longName": info.get("longName"),
        "exchange": info.get("exchange") or ("NSI" if symbol.endswith(".NS") else "BSE"),
        "currency": info.get("currency") or "INR",
        "sector": info.get("sector"),
        "industry": info.get("industry"),
        "website": info.get("website"),
        "longBusinessSummary": info.get("longBusinessSummary"),
        "currentPrice": _safe_float(info.get("currentPrice") or info.get("regularMarketPrice")),
        "previousClose": _safe_float(info.get("previousClose") or info.get("regularMarketPreviousClose")),
        "marketCap": _safe_int(info.get("marketCap")),
        "fiftyTwoWeekHigh": _safe_float(info.get("fiftyTwoWeekHigh")),
        "fiftyTwoWeekLow": _safe_float(info.get("fiftyTwoWeekLow")),
        "trailingPE": _safe_float(info.get("trailingPE")),
        "volume": _safe_int(info.get("volume") or info.get("regularMarketVolume")),
        "averageVolume": _safe_int(info.get("averageVolume")),
        "metadata": _build_metadata(f"https://finance.yahoo.com/quote/{symbol}", cached=False),
    }

    with _cache_lock:
        _market_cache[cache_key] = payload
    return payload


def _extract_news_item(raw_item: dict[str, Any], index: int, retrieved_at: str) -> dict[str, Any] | None:
    content = raw_item.get("content") if isinstance(raw_item.get("content"), dict) else raw_item
    title = content.get("title") or raw_item.get("title")
    if not title:
        return None

    provider_obj = content.get("provider") if isinstance(content.get("provider"), dict) else {}
    publisher = provider_obj.get("displayName") or raw_item.get("publisher") or "Yahoo Finance Feed"

    canonical = content.get("canonicalUrl") if isinstance(content.get("canonicalUrl"), dict) else {}
    click_through = content.get("clickThroughUrl") if isinstance(content.get("clickThroughUrl"), dict) else {}
    source_url = canonical.get("url") or click_through.get("url") or raw_item.get("link") or ""

    pub_raw = content.get("pubDate") or raw_item.get("providerPublishTime")
    if isinstance(pub_raw, (int, float)):
        published_at = datetime.fromtimestamp(pub_raw, tz=timezone.utc).isoformat().replace("+00:00", "Z")
    else:
        published_at = str(pub_raw) if pub_raw else None

    summary = content.get("summary") or content.get("description") or ""
    return {
        "id": str(raw_item.get("id") or content.get("id") or f"news-{index + 1}"),
        "title": str(title).strip(),
        "publisher": str(publisher).strip(),
        "summary": str(summary).strip(),
        "sourceUrl": str(source_url).strip(),
        "publishedAt": published_at,
        "retrievedAt": retrieved_at,
    }


def get_market_news(raw_symbol: str, limit: int = 8) -> dict[str, Any]:
    symbol = normalize_indian_symbol(raw_symbol)
    bounded_limit = max(1, min(limit, 20))
    cache_key = f"news:{symbol}:{bounded_limit}"
    with _cache_lock:
        if cache_key in _news_cache:
            cached_payload = dict(_news_cache[cache_key])
            cached_payload["metadata"] = {**cached_payload["metadata"], "cached": True}
            return cached_payload

    try:
        ticker = yf.Ticker(symbol)
        raw_news = ticker.get_news(count=bounded_limit) if hasattr(ticker, "get_news") else (ticker.news or [])
    except Exception as exc:
        raise _translate_yfinance_error(exc, symbol) from exc

    retrieved_at = utc_now_iso()
    articles = []
    for idx, entry in enumerate(raw_news or []):
        if not isinstance(entry, dict):
            continue
        parsed = _extract_news_item(entry, idx, retrieved_at)
        if parsed:
            articles.append(parsed)
        if len(articles) >= bounded_limit:
            break

    payload = {
        "symbol": symbol,
        "count": len(articles),
        "articles": articles,
        "metadata": _build_metadata(f"https://finance.yahoo.com/quote/{symbol}/news", cached=False),
    }

    with _cache_lock:
        _news_cache[cache_key] = payload
    return payload


def build_evidence_packet(raw_symbol: str) -> dict[str, Any]:
    """Builds a structured, cited evidence packet for Evidence Explorer and future Gemini agents."""
    symbol = normalize_indian_symbol(raw_symbol)
    info = get_company_info(symbol)
    history = get_historical_prices(symbol, period="1mo", interval="1d")
    news = get_market_news(symbol, limit=8)

    retrieved_at = utc_now_iso()
    evidence_items = []

    if info.get("longBusinessSummary"):
        evidence_items.append(
            {
                "evidenceId": "EV-PROFILE-01",
                "sourceType": "Company Profile",
                "title": f"{info.get('longName') or symbol} — Business Overview & Exchange Profile",
                "publisher": "Yahoo Finance Quote Profile",
                "excerpt": info["longBusinessSummary"],
                "sourceUrl": info["metadata"]["sourceUrl"],
                "publishedAt": info["metadata"]["retrievedAt"],
                "retrievedAt": retrieved_at,
                "isDelayed": True,
            }
        )

    summary = history.get("summary") or {}
    evidence_items.append(
        {
            "evidenceId": "EV-MARKET-01",
            "sourceType": "Historical Price & Volume",
            "title": f"{symbol} 1-Month Daily OHLCV & Volatility Summary",
            "publisher": "Yahoo Finance Historical Series",
            "excerpt": (
                f"Latest close: {summary.get('latestClose')} {info.get('currency') or 'INR'} | "
                f"1M change: {summary.get('periodChangePct')}% | "
                f"Latest volume: {summary.get('latestVolume')} (20-bar avg: {summary.get('avgVolume20Bars')}, "
                f"Z-score: {summary.get('volumeZScore')}) | "
                f"Observed annualized volatility: {summary.get('annualizedVolatilityPct')}%."
            ),
            "sourceUrl": history["metadata"]["sourceUrl"],
            "publishedAt": history.get("latestBarTimestamp"),
            "retrievedAt": retrieved_at,
            "isDelayed": True,
        }
    )

    for idx, article in enumerate(news.get("articles", []), start=1):
        evidence_items.append(
            {
                "evidenceId": f"EV-NEWS-{idx:02d}",
                "sourceType": "Market News",
                "title": article["title"],
                "publisher": article["publisher"],
                "excerpt": article["summary"] or article["title"],
                "sourceUrl": article["sourceUrl"] or news["metadata"]["sourceUrl"],
                "publishedAt": article["publishedAt"],
                "retrievedAt": article["retrievedAt"],
                "isDelayed": True,
            }
        )

    return {
        "symbol": symbol,
        "companyName": info.get("longName") or info.get("shortName") or symbol,
        "currency": info.get("currency") or "INR",
        "evidenceCount": len(evidence_items),
        "items": evidence_items,
        "geminiReadiness": {
            "status": "READY_FOR_PHASE_3",
            "note": "Grounded evidence packet formatted for Bull, Bear, Risk, and Judge Gemini prompts.",
        },
        "metadata": _build_metadata(f"https://finance.yahoo.com/quote/{symbol}", cached=False),
    }


def cache_diagnostics() -> dict[str, Any]:
    with _cache_lock:
        return {
            "marketCacheEntries": len(_market_cache),
            "marketCacheTtlSeconds": MARKET_CACHE_TTL,
            "newsCacheEntries": len(_news_cache),
            "newsCacheTtlSeconds": NEWS_CACHE_TTL,
        }
