import re

import frappe
import requests


YOUTUBE_VIDEO_URL_RE = re.compile(
    r"(?:youtube\.com/(?:watch\?v=|shorts/|embed/)|youtu\.be/)([A-Za-z0-9_-]{11})"
)


def _extract_youtube_video_id(video_url: str) -> str | None:
    if not video_url:
        return None

    match = YOUTUBE_VIDEO_URL_RE.search(video_url)
    if match:
        return match.group(1)

    return None


def _format_youtube_duration(iso_duration: str) -> str:
    if not iso_duration:
        return ""

    match = re.fullmatch(
        r"PT(?:(?P<hours>\d+)H)?(?:(?P<minutes>\d+)M)?(?:(?P<seconds>\d+)S)?",
        iso_duration,
    )
    if not match:
        return iso_duration

    hours = int(match.group("hours") or 0)
    minutes = int(match.group("minutes") or 0)
    seconds = int(match.group("seconds") or 0)

    if hours:
        return f"{hours}:{minutes:02d}:{seconds:02d}"
    return f"{minutes}:{seconds:02d}"


def _format_view_count(view_count) -> str:
    try:
        return f"{int(view_count):,}"
    except (TypeError, ValueError):
        return ""


YOUTUBE_META_CACHE_PREFIX = "erpextra_website:yt_meta:"
YOUTUBE_META_TTL_SECONDS = 6 * 60 * 60


@frappe.whitelist(allow_guest=True)
def get_youtube_video_metadata(video_url=None, video_id=None):
    resolved_video_id = video_id or _extract_youtube_video_id(video_url)
    if not resolved_video_id:
        return {"ok": False, "error": "invalid_video_url"}

    cache_key = f"{YOUTUBE_META_CACHE_PREFIX}{resolved_video_id}"
    cached = frappe.cache.get_value(cache_key)
    if isinstance(cached, dict) and cached.get("ok"):
        return cached

    api_key = (
        getattr(frappe.conf, "youtube_data_api_key", None)
        or getattr(frappe.conf, "youtube_api_key", None)
    )
    if not api_key:
        return {"ok": False, "error": "missing_api_key"}

    response = requests.get(
        "https://www.googleapis.com/youtube/v3/videos",
        params={
            "part": "snippet,contentDetails,statistics",
            "id": resolved_video_id,
            "key": api_key,
        },
        timeout=10,
    )
    response.raise_for_status()

    payload = response.json()
    items = payload.get("items") or []
    if not items:
        return {"ok": False, "error": "video_not_found"}

    item = items[0]
    snippet = item.get("snippet") or {}
    statistics = item.get("statistics") or {}
    content_details = item.get("contentDetails") or {}

    result = {
        "ok": True,
        "video_id": resolved_video_id,
        "title": snippet.get("title"),
        "channel_title": snippet.get("channelTitle"),
        "views": _format_view_count(statistics.get("viewCount")),
        "duration": _format_youtube_duration(content_details.get("duration")),
    }
    frappe.cache.set_value(cache_key, result, expires_in_sec=YOUTUBE_META_TTL_SECONDS)
    return result

@frappe.whitelist(allow_guest=True)
def get_enabled_currencies():
    return frappe.get_all(
        "Currency",
        filters={"enabled": 1},
        fields=["name", "symbol"]
    )


FX_RATES_CACHE_KEY = "erpextra_website:fx_rates_usd"
FX_RATES_TTL_SECONDS = 6 * 60 * 60

# Fallback reference rates per 1 USD used only when the upstream FX feed is unreachable.
FALLBACK_USD_RATES = {
    "USD": 1.0,
    "BDT": 122.0,
    "EUR": 0.92,
    "GBP": 0.79,
    "AED": 3.67,
    "SAR": 3.75,
    "INR": 84.5,
    "SGD": 1.34,
    "MYR": 4.45,
    "AUD": 1.54,
    "CAD": 1.40,
    "CHF": 0.88,
    "CNY": 7.25,
    "JPY": 153.0,
}

CURRENCY_SYMBOL_FALLBACKS = {
    "USD": "$",
    "BDT": "৳",
    "EUR": "€",
    "GBP": "£",
    "AED": "د.إ",
    "SAR": "﷼",
    "INR": "₹",
    "SGD": "S$",
    "MYR": "RM",
    "AUD": "A$",
    "CAD": "C$",
    "CHF": "CHF",
    "CNY": "¥",
    "JPY": "¥",
}

PRIORITY_CURRENCIES = ["USD", "BDT", "EUR", "GBP", "AED", "INR", "AUD", "CHF", "CNY", "JPY"]


def get_usd_fx_snapshot() -> dict:
    """Return cached USD-based FX rates with safe offline fallback."""
    cached = frappe.cache.get_value(FX_RATES_CACHE_KEY)
    if isinstance(cached, dict) and isinstance(cached.get("rates"), dict):
        return cached

    rates = dict(FALLBACK_USD_RATES)
    source = "fallback"
    updated_at = ""

    if not getattr(frappe.flags, "in_test", False):
        try:
            resp = requests.get("https://open.er-api.com/v6/latest/USD", timeout=4)
            if resp.ok:
                payload = resp.json()
                raw_rates = payload.get("rates")
                if isinstance(raw_rates, dict) and raw_rates.get("USD"):
                    for code, val in raw_rates.items():
                        try:
                            num = float(val)
                            if num > 0:
                                rates[str(code).upper()] = num
                        except (TypeError, ValueError):
                            continue
                    rates["USD"] = 1.0
                    source = "live"
                    updated_at = str(payload.get("time_last_update_utc") or "")
        except Exception:
            pass

    snapshot = {
        "base": "USD",
        "source": source,
        "updated_at": updated_at,
        "rates": rates,
    }
    frappe.cache.set_value(FX_RATES_CACHE_KEY, snapshot, expires_in_sec=FX_RATES_TTL_SECONDS)
    return snapshot


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_currency_rates():
    """Return selectable currencies (enabled Frappe currencies + USD/BDT) and cached FX rates."""
    snapshot = get_usd_fx_snapshot()
    rates = snapshot["rates"]

    enabled = frappe.get_all("Currency", filters={"enabled": 1}, fields=["name", "symbol"])
    by_code = {}
    for row in enabled:
        code = str(row.name or "").upper()
        if code and code in rates:
            by_code[code] = {
                "name": code,
                "symbol": row.symbol or CURRENCY_SYMBOL_FALLBACKS.get(code, code),
            }

    for guaranteed in ("USD", "BDT"):
        if guaranteed not in by_code and guaranteed in rates:
            sym = frappe.db.get_value("Currency", guaranteed, "symbol")
            by_code[guaranteed] = {
                "name": guaranteed,
                "symbol": sym or CURRENCY_SYMBOL_FALLBACKS.get(guaranteed, guaranteed),
            }

    def sort_key(item):
        code = item["name"]
        try:
            idx = PRIORITY_CURRENCIES.index(code)
        except ValueError:
            idx = len(PRIORITY_CURRENCIES)
        return (idx, code)

    currencies = sorted(by_code.values(), key=sort_key)
    filtered_rates = {c["name"]: rates[c["name"]] for c in currencies if c["name"] in rates}
    filtered_rates["USD"] = 1.0

    return {
        "base": "USD",
        "source": snapshot["source"],
        "updated_at": snapshot["updated_at"],
        "currencies": currencies,
        "rates": filtered_rates,
    }