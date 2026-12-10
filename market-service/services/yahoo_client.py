"""SignalGuard AI Yahoo Finance market-data wrapper."""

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

_market_cache: TTLCache[str, Any] = TTLCache(
    maxsize=256,
    ttl=MARKET_CACHE_TTL
)

_news_cache: TTLCache[str, Any] = TTLCache(
    maxsize=128,
    ttl=NEWS_CACHE_TTL
)

_cache_lock = Lock()


# ==========================================
# STRUCTURED ERROR HANDLING
# ==========================================

class MarketProviderError(Exception):

    def __init__(
        self,
        status_code: int,
        message: str,
        code: str = "PROVIDER_ERROR"
    ):
        super().__init__(message)
        self.status_code = status_code
        self.message = message
        self.code = code


# ==========================================
# TIMESTAMP AND MARKET STATUS
# ==========================================

def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace(
        "+00:00", "Z"
    )


def get_indian_market_status() -> dict[str, Any]:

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

    elif current_t >= close_t:
        state = "CLOSED"
        reason = "After-hours (regular session closed 15:30 IST)"

    else:
        state = "OPEN"
        reason = (
            "Regular cash session (09:15-15:30 IST); "
            "provider feed remains delayed"
        )

    return {
        "exchangeGroup": "NSE/BSE",
        "state": state,
        "reason": reason,
        "istTimestamp": now_ist.isoformat(),
        "note": (
            "Exchange calendar holidays are not automatically "
            "detected; closed sessions return latest available bars."
        ),
    }


# ==========================================
# SYMBOL VALIDATION
# ==========================================

def normalize_indian_symbol(raw_symbol: str) -> str:

    cleaned = raw_symbol.strip().upper()

    if not cleaned or not SYMBOL_RE.fullmatch(cleaned):
        raise MarketProviderError(
            400,
            "Invalid ticker symbol format.",
            "INVALID_SYMBOL"
        )

    if "." not in cleaned and not cleaned.startswith("^"):
        return f"{cleaned}.NS"

    return cleaned


# ==========================================
# YAHOO FINANCE ERROR TRANSLATION
# ==========================================

def _translate_yfinance_error(
    exc: Exception,
    symbol: str = ""
) -> MarketProviderError:

    msg = str(exc) or "Unknown Yahoo Finance error"
    lowered = msg.lower()

    if (
        "429" in lowered
        or "too many requests" in lowered
        or "rate limit" in lowered
    ):
        return MarketProviderError(
            429,
            "Yahoo Finance rate limit reached. Please retry shortly.",
            "RATE_LIMITED",
        )

    if (
        "timed out" in lowered
        or "connection" in lowered
        or "name resolution" in lowered
    ):
        return MarketProviderError(
            503,
            "Unable to reach Yahoo Finance upstream.",
            "NETWORK_UNAVAILABLE",
        )

    if "not found" in lowered or "404" in lowered:
        return MarketProviderError(
            404,
            f"No market record found for {symbol or 'requested symbol'}.",
            "SYMBOL_NOT_FOUND",
        )

    return MarketProviderError(
        502,
        f"Market data retrieval failed for {symbol or 'requested symbol'}.",
        "UPSTREAM_FAILURE",
    )


# ==========================================
# SAFE NUMERIC CONVERSION
# ==========================================

def _safe_float(value: Any) -> float | None:

    if value is None:
        return None

    try:
        num = float(value)

        if math.isnan(num) or math.isinf(num):
            return None

        return num

    except (TypeError, ValueError, OverflowError):
        return None


def _safe_int(value: Any) -> int | None:

    num = _safe_float(value)

    return int(round(num)) if num is not None else None


def _safe_round(value: Any, digits: int = 2) -> float | None:

    num = _safe_float(value)

    return round(num, digits) if num is not None else None


# ==========================================
# SOURCE METADATA
# ==========================================

def _build_metadata(
    source_url: str,
    cached: bool = False
) -> dict[str, Any]:

    return {
        "provider": "Yahoo Finance (via yfinance Apache 2.0)",
        "providerUsageScope": (
            "Personal, educational, and non-commercial research use only"
        ),
        "sourceUrl": source_url,
        "retrievedAt": utc_now_iso(),
        "isDelayed": True,
        "freshness": "Delayed or end-of-day; not real-time",
        "cached": cached,
        "marketStatus": get_indian_market_status(),
    }


# ==========================================
# COMPANY SEARCH
# ==========================================

def search_indian_equities(
    query: str,
    indian_only: bool = True,
    limit: int = 10
) -> dict[str, Any]:

    cleaned = query.strip()

    if not cleaned:
        raise MarketProviderError(
            400,
            "Search query parameter 'q' is required.",
            "EMPTY_QUERY"
        )

    cache_key = f"search:{cleaned.lower()}:{indian_only}:{limit}"

    with _cache_lock:

        if cache_key in _market_cache:

            cached_payload = dict(_market_cache[cache_key])

            cached_payload["metadata"] = {
                **cached_payload["metadata"],
                "cached": True
            }

            return cached_payload

    try:

        search = yf.Search(
            cleaned,
            max_results=20,
            news_count=0
        )

        raw_quotes = getattr(search, "quotes", None) or []

    except Exception as exc:
        raise _translate_yfinance_error(exc) from exc

    results = []

    for item in raw_quotes:

        symbol = str(
            item.get("symbol") or ""
        ).strip().upper()

        exchange = str(
            item.get("exchange") or ""
        ).strip().upper()

        if not symbol:
            continue

        is_indian = (
            symbol.endswith(".NS")
            or symbol.endswith(".BO")
            or exchange in INDIAN_EXCHANGE_CODES
        )

        if indian_only and not is_indian:
            continue

        results.append({
            "symbol": symbol,
            "name": (
                item.get("shortname")
                or item.get("longname")
                or symbol
            ),
            "exchange": (
                item.get("exchDisp")
                or exchange
                or "Unknown"
            ),
            "exchangeCode": exchange,
            "quoteType": item.get("quoteType") or "EQUITY",
            "sourceUrl": (
                f"https://finance.yahoo.com/quote/{symbol}"
            ),
        })

        if len(results) >= limit:
            break

    payload = {
        "query": cleaned,
        "indianOnly": indian_only,
        "count": len(results),
        "results": results,
        "metadata": _build_metadata(
            f"https://finance.yahoo.com/lookup?s={cleaned}"
        ),
    }

    with _cache_lock:
        _market_cache[cache_key] = payload

    return payload


# ==========================================
# HISTORICAL STATISTICS
# ==========================================

def _compute_empirical_stats(
    df: pd.DataFrame,
    interval: str
) -> dict[str, Any]:

    closes = df["Close"].dropna()
    volumes = df["Volume"].dropna()

    latest_close = (
        _safe_float(closes.iloc[-1])
        if len(closes) >= 1 else None
    )

    previous_close = (
        _safe_float(closes.iloc[-2])
        if len(closes) >= 2 else None
    )

    first_close = (
        _safe_float(closes.iloc[0])
        if len(closes) >= 1 else None
    )

    period_change_pct = None

    if (
        first_close is not None
        and latest_close is not None
        and first_close > 0
    ):
        period_change_pct = round(
            ((latest_close - first_close) / first_close) * 100,
            2
        )

    day_change_pct = None

    if (
        previous_close is not None
        and latest_close is not None
        and previous_close > 0
    ):
        day_change_pct = round(
            ((latest_close - previous_close) / previous_close) * 100,
            2
        )

    returns_pct = (
        closes.pct_change()
        .replace([float("inf"), float("-inf")], float("nan"))
        .dropna() * 100
    )

    empirical_returns = None

    if len(returns_pct) >= 2:

        empirical_returns = {
            "sampleSize": int(len(returns_pct)),
            "minPct": _safe_round(returns_pct.min()),
            "p10Pct": _safe_round(returns_pct.quantile(0.10)),
            "p50Pct": _safe_round(returns_pct.quantile(0.50)),
            "p90Pct": _safe_round(returns_pct.quantile(0.90)),
            "maxPct": _safe_round(returns_pct.max()),
            "meanPct": _safe_round(returns_pct.mean()),
            "stdPct": _safe_round(returns_pct.std(ddof=1)),
            "disclaimer": (
                "Historical bar-to-bar return distribution only; "
                "not a forward prediction."
            ),
        }

    annualized_vol_pct = None

    if interval == "1d" and len(returns_pct) >= 5:

        daily_std = _safe_float(returns_pct.std(ddof=1))

        if daily_std is not None:
            annualized_vol_pct = _safe_round(
                daily_std * math.sqrt(252)
            )

    latest_volume = (
        _safe_int(volumes.iloc[-1])
        if len(volumes) >= 1 else None
    )

    trailing_window = (
        volumes.iloc[:-1].tail(20)
        if len(volumes) > 1 else volumes
    )

    avg_vol_20 = (
        _safe_float(trailing_window.mean())
        if len(trailing_window) >= 1 else None
    )

    vol_std_20 = (
        _safe_float(trailing_window.std(ddof=1))
        if len(trailing_window) >= 2 else None
    )

    vol_z_score = None

    if (
        latest_volume is not None
        and avg_vol_20 is not None
        and vol_std_20 is not None
        and vol_std_20 > 0
    ):
        vol_z_score = _safe_round(
            (latest_volume - avg_vol_20) / vol_std_20
        )

    return {
        "latestClose": _safe_round(latest_close),
        "previousClose": _safe_round(previous_close),
        "dayChangePct": day_change_pct,
        "periodChangePct": period_change_pct,
        "periodHigh": _safe_round(df["High"].max()),
        "periodLow": _safe_round(df["Low"].min()),
        "latestVolume": latest_volume,
        "avgVolume20Bars": _safe_int(avg_vol_20),
        "volumeZScore": vol_z_score,
        "annualizedVolatilityPct": annualized_vol_pct,
        "empiricalReturns": empirical_returns,
        "continuityCheck": {
            "totalBars": int(len(df)),
            "missingCloseBars": int(df["Close"].isna().sum()),
            "zeroVolumeBars": int((df["Volume"] == 0).sum()),
        },
    }


# ==========================================
# HISTORICAL MARKET DATA
# ==========================================

def get_historical_prices(
    raw_symbol: str,
    period: str = "1mo",
    interval: str = "1d"
) -> dict[str, Any]:

    symbol = normalize_indian_symbol(raw_symbol)

    if period not in VALID_PERIODS:
        raise MarketProviderError(
            400,
            f"Unsupported period '{period}'.",
            "INVALID_PERIOD"
        )

    if interval not in VALID_INTERVALS:
        raise MarketProviderError(
            400,
            f"Unsupported interval '{interval}'.",
            "INVALID_INTERVAL"
        )

    cache_key = f"history:{symbol}:{period}:{interval}"

    with _cache_lock:

        if cache_key in _market_cache:

            cached_payload = dict(_market_cache[cache_key])

            cached_payload["metadata"] = {
                **cached_payload["metadata"],
                "cached": True
            }

            return cached_payload

    try:

        ticker = yf.Ticker(symbol)

        df = ticker.history(
            period=period,
            interval=interval,
            auto_adjust=False
        )

    except Exception as exc:
        raise _translate_yfinance_error(exc, symbol) from exc

    if df is None or df.empty:

        raise MarketProviderError(
            404,
            f"No historical bars returned for {symbol}.",
            "DATA_UNAVAILABLE",
        )

    required_columns = {
        "Open", "High", "Low", "Close", "Volume"
    }

    if not required_columns.issubset(df.columns):

        raise MarketProviderError(
            502,
            "Historical data has missing required columns.",
            "INCOMPLETE_DATA",
        )

    df_clean = df.dropna(subset=["Close"]).copy()

    if df_clean.empty:

        raise MarketProviderError(
            404,
            f"All price rows were empty for {symbol}.",
            "DATA_UNAVAILABLE"
        )

    summary = _compute_empirical_stats(
        df_clean,
        interval
    )

    df_clean.reset_index(inplace=True)

    ts_col = (
        "Datetime"
        if "Datetime" in df_clean.columns
        else "Date"
    )

    if ts_col not in df_clean.columns:
        ts_col = df_clean.columns[0]

    bars = []

    for _, row in df_clean.iterrows():

        raw_ts = row[ts_col]

        ts_str = (
            raw_ts.isoformat()
            if hasattr(raw_ts, "isoformat")
            else str(raw_ts)
        )

        if hasattr(raw_ts, "strftime"):

            label = (
                raw_ts.strftime("%d %b %H:%M")
                if interval == "1h"
                else raw_ts.strftime("%d %b")
            )

        else:
            label = ts_str[:10]

        bars.append({
            "timestamp": ts_str,
            "label": label,
            "open": _safe_round(row.get("Open")),
            "high": _safe_round(row.get("High")),
            "low": _safe_round(row.get("Low")),
            "close": _safe_round(row.get("Close")),
            "volume": _safe_int(row.get("Volume")),
        })

    payload = {
        "symbol": symbol,
        "period": period,
        "interval": interval,
        "count": len(bars),
        "latestBarTimestamp": (
            bars[-1]["timestamp"] if bars else None
        ),
        "summary": summary,
        "bars": bars,
        "metadata": _build_metadata(
            f"https://finance.yahoo.com/quote/{symbol}/history"
        ),
    }

    with _cache_lock:
        _market_cache[cache_key] = payload

    return payload


# ==========================================
# COMPANY PROFILE
# ==========================================

def get_company_info(
    raw_symbol: str
) -> dict[str, Any]:

    symbol = normalize_indian_symbol(raw_symbol)

    cache_key = f"info:{symbol}"

    with _cache_lock:

        if cache_key in _market_cache:

            cached_payload = dict(_market_cache[cache_key])

            cached_payload["metadata"] = {
                **cached_payload["metadata"],
                "cached": True
            }

            return cached_payload

    try:

        ticker = yf.Ticker(symbol)
        info = ticker.info or {}

    except Exception as exc:
        raise _translate_yfinance_error(exc, symbol) from exc

    if not info or (
        not info.get("shortName")
        and not info.get("longName")
        and info.get("regularMarketPrice") is None
    ):

        raise MarketProviderError(
            404,
            f"Company profile unavailable for {symbol}.",
            "INFO_UNAVAILABLE",
        )

    exchange = info.get("exchange")

    if not exchange:

        if symbol.endswith(".NS"):
            exchange = "NSI"

        elif symbol.endswith(".BO"):
            exchange = "BSE"

        else:
            exchange = "Unknown"

    currency = info.get("currency")

    if not currency and symbol.endswith((".NS", ".BO")):
        currency = "INR"

    payload = {
        "symbol": symbol,
        "shortName": info.get("shortName"),
        "longName": info.get("longName"),
        "exchange": exchange,
        "currency": currency or "Unknown",
        "sector": info.get("sector"),
        "industry": info.get("industry"),
        "website": info.get("website"),
        "longBusinessSummary": info.get("longBusinessSummary"),
        "currentPrice": _safe_float(
            info.get("currentPrice")
            or info.get("regularMarketPrice")
        ),
        "previousClose": _safe_float(
            info.get("previousClose")
            or info.get("regularMarketPreviousClose")
        ),
        "marketCap": _safe_int(info.get("marketCap")),
        "fiftyTwoWeekHigh": _safe_float(
            info.get("fiftyTwoWeekHigh")
        ),
        "fiftyTwoWeekLow": _safe_float(
            info.get("fiftyTwoWeekLow")
        ),
        "trailingPE": _safe_float(info.get("trailingPE")),
        "volume": _safe_int(
            info.get("volume")
            or info.get("regularMarketVolume")
        ),
        "averageVolume": _safe_int(
            info.get("averageVolume")
        ),
        "metadata": _build_metadata(
            f"https://finance.yahoo.com/quote/{symbol}"
        ),
    }

    with _cache_lock:
        _market_cache[cache_key] = payload

    return payload


# ==========================================
# NEWS PARSER
# ==========================================

def _extract_news_item(
    raw_item: dict[str, Any],
    index: int,
    retrieved_at: str
) -> dict[str, Any] | None:

    content = (
        raw_item.get("content")
        if isinstance(raw_item.get("content"), dict)
        else raw_item
    )

    title = content.get("title") or raw_item.get("title")

    if not title:
        return None

    provider_obj = (
        content.get("provider")
        if isinstance(content.get("provider"), dict)
        else {}
    )

    publisher = (
        provider_obj.get("displayName")
        or raw_item.get("publisher")
        or "Yahoo Finance Feed"
    )

    canonical = (
        content.get("canonicalUrl")
        if isinstance(content.get("canonicalUrl"), dict)
        else {}
    )

    click_through = (
        content.get("clickThroughUrl")
        if isinstance(content.get("clickThroughUrl"), dict)
        else {}
    )

    source_url = (
        canonical.get("url")
        or click_through.get("url")
        or raw_item.get("link")
        or ""
    )

    pub_raw = (
        content.get("pubDate")
        or raw_item.get("providerPublishTime")
    )

    if isinstance(pub_raw, (int, float)):

        try:

            published_at = datetime.fromtimestamp(
                pub_raw,
                tz=timezone.utc
            ).isoformat().replace("+00:00", "Z")

        except (ValueError, OverflowError, OSError):
            published_at = None

    else:
        published_at = str(pub_raw) if pub_raw else None

    summary = (
        content.get("summary")
        or content.get("description")
        or ""
    )

    return {
        "id": str(
            raw_item.get("id")
            or content.get("id")
            or f"news-{index + 1}"
        ),
        "title": str(title).strip(),
        "publisher": str(publisher).strip(),
        "summary": str(summary).strip(),
        "sourceUrl": str(source_url).strip(),
        "publishedAt": published_at,
        "retrievedAt": retrieved_at,
    }


# ==========================================
# MARKET NEWS
# ==========================================

def get_market_news(
    raw_symbol: str,
    limit: int = 8
) -> dict[str, Any]:

    symbol = normalize_indian_symbol(raw_symbol)

    bounded_limit = max(1, min(limit, 20))

    cache_key = f"news:{symbol}:{bounded_limit}"

    with _cache_lock:

        if cache_key in _news_cache:

            cached_payload = dict(_news_cache[cache_key])

            cached_payload["metadata"] = {
                **cached_payload["metadata"],
                "cached": True
            }

            return cached_payload

    try:

        ticker = yf.Ticker(symbol)

        raw_news = (
            ticker.get_news(count=bounded_limit)
            if hasattr(ticker, "get_news")
            else (ticker.news or [])
        )

    except Exception as exc:
        raise _translate_yfinance_error(exc, symbol) from exc

    retrieved_at = utc_now_iso()

    articles = []

    for idx, entry in enumerate(raw_news or []):

        if not isinstance(entry, dict):
            continue

        parsed = _extract_news_item(
            entry,
            idx,
            retrieved_at
        )

        if parsed:
            articles.append(parsed)

        if len(articles) >= bounded_limit:
            break

    payload = {
        "symbol": symbol,
        "count": len(articles),
        "articles": articles,
        "metadata": _build_metadata(
            f"https://finance.yahoo.com/quote/{symbol}/news"
        ),
    }

    with _cache_lock:
        _news_cache[cache_key] = payload

    return payload


# ==========================================
# RESILIENT AI EVIDENCE RETRIEVAL
# ==========================================

def build_evidence_packet(
    raw_symbol: str
) -> dict[str, Any]:

    """
    Builds cited evidence for SignalGuard AI.

    Supports partial data retrieval when company
    profiles, historical prices or news are unavailable.

    Compatible with the existing frontend and
    Gnani AI multi-agent research pipeline.
    """

    symbol = normalize_indian_symbol(raw_symbol)

    retrieved_at = utc_now_iso()

    evidence_items = []
    warnings = []

    info = {}
    history = {}
    news = {}

    # --------------------------------------
    # Retrieve company profile independently
    # --------------------------------------

    try:

        info = get_company_info(symbol)

    except MarketProviderError as err:

        warnings.append({
            "source": "Company Profile",
            "code": err.code,
            "message": err.message,
        })

    # --------------------------------------
    # Retrieve historical data independently
    # --------------------------------------

    try:

        history = get_historical_prices(
            symbol,
            period="1mo",
            interval="1d"
        )

    except MarketProviderError as err:

        warnings.append({
            "source": "Historical Market Data",
            "code": err.code,
            "message": err.message,
        })

    # --------------------------------------
    # Retrieve news independently
    # --------------------------------------

    try:

        news = get_market_news(
            symbol,
            limit=8
        )

        if not news.get("articles"):

            warnings.append({
                "source": "Market News",
                "code": "NEWS_UNAVAILABLE",
                "message": "No news articles returned.",
            })

    except MarketProviderError as err:

        warnings.append({
            "source": "Market News",
            "code": err.code,
            "message": err.message,
        })

    # --------------------------------------
    # Determine currency
    # --------------------------------------

    currency = info.get("currency")

    if (
        not currency
        and symbol.endswith((".NS", ".BO"))
    ):
        currency = "INR"

    currency = currency or "Unknown"

    # --------------------------------------
    # Company profile evidence
    # --------------------------------------

    if info.get("longBusinessSummary"):

        evidence_items.append({
            "evidenceId": "EV-PROFILE-01",
            "sourceType": "Company Profile",
            "title": (
                f"{info.get('longName') or symbol}"
                " — Business Overview & Exchange Profile"
            ),
            "publisher": "Yahoo Finance Quote Profile",
            "excerpt": info["longBusinessSummary"],
            "sourceUrl": info["metadata"]["sourceUrl"],
            "publishedAt": None,
            "retrievedAt": info["metadata"]["retrievedAt"],
            "isDelayed": True,
        })

    elif info:

        warnings.append({
            "source": "Company Profile",
            "code": "PROFILE_SUMMARY_UNAVAILABLE",
            "message": "Company business summary is unavailable.",
        })

    # --------------------------------------
    # Historical price and volume evidence
    # --------------------------------------

    if history and history.get("count", 0) > 0:

        summary = history.get("summary") or {}

        metrics = [
            (
                "Latest close",
                summary.get("latestClose"),
                currency
            ),
            (
                "1M change",
                summary.get("periodChangePct"),
                "%"
            ),
            (
                "Latest volume",
                summary.get("latestVolume"),
                ""
            ),
            (
                "Average volume (up to 20 prior bars)",
                summary.get("avgVolume20Bars"),
                ""
            ),
            (
                "Volume Z-score",
                summary.get("volumeZScore"),
                ""
            ),
            (
                "Annualized historical volatility",
                summary.get("annualizedVolatilityPct"),
                "%"
            ),
        ]

        excerpt_parts = []

        for label, value, unit in metrics:

            if value is not None:

                excerpt_parts.append(
                    f"{label}: {value} {unit}".strip()
                )

        if excerpt_parts:

            evidence_items.append({
                "evidenceId": "EV-MARKET-01",
                "sourceType": "Historical Price & Volume",
                "title": (
                    f"{symbol} 1-Month Daily "
                    "OHLCV & Volatility Summary"
                ),
                "publisher": "Yahoo Finance Historical Series",
                "excerpt": " | ".join(excerpt_parts),
                "sourceUrl": history["metadata"]["sourceUrl"],
                "publishedAt": history.get("latestBarTimestamp"),
                "retrievedAt": history["metadata"]["retrievedAt"],
                "isDelayed": True,
            })

    # --------------------------------------
    # News evidence with source URLs
    # --------------------------------------

    valid_news_count = 0

    for article in news.get("articles", []):

        source_url = article.get("sourceUrl") or ""

        if not source_url.startswith(
            ("https://", "http://")
        ):
            continue

        valid_news_count += 1

        evidence_items.append({
            "evidenceId": f"EV-NEWS-{valid_news_count:02d}",
            "sourceType": "Market News",
            "title": article["title"],
            "publisher": article["publisher"],
            "excerpt": (
                article.get("summary")
                or article["title"]
            ),
            "sourceUrl": source_url,
            "publishedAt": article.get("publishedAt"),
            "retrievedAt": (
                article.get("retrievedAt")
                or retrieved_at
            ),
            "isDelayed": True,
        })

    if valid_news_count < len(news.get("articles", [])):

        warnings.append({
            "source": "Market News",
            "code": "NEWS_SOURCE_URL_MISSING",
            "message": (
                "Articles without usable source URLs "
                "were excluded from the evidence packet."
            ),
        })

    # --------------------------------------
    # Reject completely empty evidence
    # --------------------------------------

    if not evidence_items:

        raise MarketProviderError(
            503,
            (
                "No usable market evidence is currently available. "
                "Please retry later or select another symbol."
            ),
            "EVIDENCE_UNAVAILABLE",
        )

    # --------------------------------------
    # Final AI-compatible evidence packet
    # --------------------------------------

    return {
        "symbol": symbol,

        "companyName": (
            info.get("longName")
            or info.get("shortName")
            or symbol
        ),

        "currency": currency,

        "evidenceCount": len(evidence_items),

        "items": evidence_items,

        "dataQuality": {
            "status": "PARTIAL" if warnings else "AVAILABLE",
            "profileAvailable": bool(info),
            "historyAvailable": bool(history),
            "newsAvailable": valid_news_count > 0,
            "warnings": warnings,
        },

        "geminiReadiness": {
            "status": "READY_FOR_PHASE_3",
            "note": (
                "Evidence packet prepared for Bull, Bear, "
                "Risk and Judge AI agents. "
                "Missing data and uncertainty must be "
                "acknowledged in research reports."
            ),
        },

        "metadata": _build_metadata(
            f"https://finance.yahoo.com/quote/{symbol}"
        ),
    }


# ==========================================
# CACHE DIAGNOSTICS
# ==========================================

def cache_diagnostics() -> dict[str, Any]:

    with _cache_lock:

        return {
            "marketCacheEntries": len(_market_cache),
            "marketCacheTtlSeconds": MARKET_CACHE_TTL,
            "newsCacheEntries": len(_news_cache),
            "newsCacheTtlSeconds": NEWS_CACHE_TTL,
        }