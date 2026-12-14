"""Lightweight FastAPI + LangGraph ReAct (Thought -> Action -> Observation) Agent for SAFARA."""

from __future__ import annotations

import json
import os
import re
import time
import unicodedata
from typing import Any, Literal, TypedDict

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from langgraph.graph import END, StateGraph
from pydantic import BaseModel, Field

SMART_PLANNING_API_URL = os.getenv("SMART_PLANNING_API_URL", "http://127.0.0.1:3001").rstrip("/")
SAFETY_CENTER_API_URL = os.getenv("SAFETY_CENTER_API_URL", "http://127.0.0.1:5176").rstrip("/")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
GOOGLE_CSE_API_KEY = os.getenv("GOOGLE_CSE_API_KEY", "").strip()
GOOGLE_CSE_CX = os.getenv("GOOGLE_CSE_CX", "").strip()
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "auto").strip().lower()
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434/api/chat").strip()
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:3b").strip()
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5177,http://localhost:5178",
    ).split(",")
    if origin.strip()
]

CITY_COORDS: dict[str, tuple[float, float]] = {
    "goa": (15.2993, 74.1240),
    "jaipur": (26.9124, 75.7873),
    "delhi": (28.6139, 77.2090),
    "manali": (32.2432, 77.1892),
    "shimla": (31.1048, 77.1734),
    "ladakh": (34.1526, 77.5771),
    "kashmir": (34.0837, 74.7973),
    "srinagar": (34.0837, 74.7973),
    "kerala": (10.8505, 76.2711),
    "mumbai": (19.0760, 72.8777),
    "bengaluru": (12.9716, 77.5946),
}

SOS_FAST_PHRASES = (
    "help safara",
    "safara help",
    "help help",
    "help me",
    "emergency",
    "sos",
    "save me",
    "bachao",
    "madad",
    "मदद",
    "बचाओ",
    "सफारा मदद",
)

app = FastAPI(
    title="SAFARA LangGraph ReAct AI Agent",
    version="1.2.0",
    description="FastAPI + LangGraph ReAct assistant with free live internet tools (Open-Meteo, Wikipedia, OSM), trip plan access, 60+ senior mode, and Voice SOS fast-path.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

_CHAT_BUCKETS: dict[str, list[float]] = {}
_CHAT_RATE_WINDOW = 60.0
_CHAT_RATE_LIMIT = 30


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


def _enforce_chat_rate_limit(http_request: Request) -> None:
    forwarded = http_request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    ip = forwarded or (http_request.client.host if http_request.client else "local")
    now = time.monotonic()
    if len(_CHAT_BUCKETS) >= 5000:
        expired = [k for k, ts in _CHAT_BUCKETS.items() if not any(t > now - _CHAT_RATE_WINDOW for t in ts)]
        for k in expired:
            _CHAT_BUCKETS.pop(k, None)
    recent = [t for t in _CHAT_BUCKETS.get(ip, []) if t > now - _CHAT_RATE_WINDOW]
    if len(recent) >= _CHAT_RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Too many requests. Please wait a minute before retrying.")
    recent.append(now)
    _CHAT_BUCKETS[ip] = recent


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    senior_mode: bool = True
    language: Literal["en-IN", "hi-IN", "mr-IN"] = "en-IN"
    traveler_profile: Literal["senior", "woman", "general"] = "senior"
    trip_context: dict[str, Any] | None = None
    history: list[dict[str, str]] = Field(default_factory=list)


class ReActStep(BaseModel):
    step: int
    thought: str
    action: str
    action_input: dict[str, Any] = Field(default_factory=dict)
    observation: str


class ChatResponse(BaseModel):
    ok: bool = True
    reply: str
    sos_triggered: bool = False
    quick_actions: list[dict[str, str]] = Field(default_factory=list)
    trace: list[ReActStep] = Field(default_factory=list)
    plan_update: dict[str, Any] | None = None
    engine: str


class AgentState(TypedDict, total=False):
    message: str
    senior_mode: bool
    language: str
    trip_context: dict[str, Any] | None
    history: list[dict[str, str]]
    sos_triggered: bool
    thought: str
    action: str
    action_input: dict[str, Any]
    observation: str
    reply: str
    quick_actions: list[dict[str, str]]
    plan_update: dict[str, Any] | None
    trace: list[dict[str, Any]]
    engine: str
    step_count: int


def normalize_text(value: str) -> str:
    cleaned = unicodedata.normalize("NFKC", value.lower())
    cleaned = re.sub(r"[^\w\s\u0900-\u097f]", " ", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def is_urgent_sos(message: str) -> bool:
    norm = normalize_text(message)
    if norm == "help":
        return True
    return any(phrase in norm for phrase in SOS_FAST_PHRASES)


async def fetch_json(url: str, params: dict[str, Any] | None = None, headers: dict[str, str] | None = None) -> dict[str, Any] | list[Any]:
    async with httpx.AsyncClient(timeout=6.0) as client:
        response = await client.get(url, params=params, headers=headers)
        response.raise_for_status()
        return response.json()


async def tool_get_emergency_helplines(country: str = "IN") -> str:
    try:
        payload = await fetch_json(f"{SAFETY_CENTER_API_URL}/api/emergency-services", {"country": country})
        services = payload.get("data", []) if isinstance(payload, dict) else []
        if not services:
            return "National Emergency: 112, Women Helpline: 181, Tourist Helpline: 1363."
        summary = "; ".join(f"{item['name']}: {item['phoneNumber']}" for item in services)
        return f"Verified emergency helplines ({country}): {summary}"
    except Exception:
        return "Fallback India helplines (24/7): National Emergency 112, Ambulance 112, Tourist Helpline 1363, Women Helpline 181."


async def tool_get_live_weather(destination: str = "Goa") -> str:
    key = destination.strip().lower()
    coords = CITY_COORDS.get(key)
    try:
        if not coords:
            geo = await fetch_json(
                "https://nominatim.openstreetmap.org/search",
                params={"format": "jsonv2", "limit": 1, "countrycodes": "in", "q": destination},
                headers={"User-Agent": "SAFARA-ReAct-Agent/1.2"},
            )
            if isinstance(geo, list) and geo:
                coords = (float(geo[0]["lat"]), float(geo[0]["lon"]))
        if not coords:
            coords = CITY_COORDS["goa"]
        weather = await fetch_json(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": coords[0],
                "longitude": coords[1],
                "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation",
                "timezone": "Asia/Kolkata",
            },
        )
        cur = weather.get("current", {}) if isinstance(weather, dict) else {}
        temp = cur.get("temperature_2m")
        hum = cur.get("relative_humidity_2m")
        wind = cur.get("wind_speed_10m")
        rain = cur.get("precipitation", 0)
        advisory = "Carry water & light cotton wear." if (temp or 0) >= 30 else "Carry a light layer for comfort."
        if rain and float(rain) > 0:
            advisory = "Rain detected — prefer covered transit and allow extra travel buffer."
        return f"Live weather in {destination} (Open-Meteo): {temp}°C, Humidity {hum}%, Wind {wind} km/h, Rain {rain} mm. {advisory}"
    except Exception:
        return f"Weather lookup for {destination} is temporarily unreachable; check the Safety Center live conditions strip."


async def tool_get_destination_wiki(destination: str = "Goa") -> str:
    slug = destination.strip().replace(" ", "_")
    try:
        data = await fetch_json(
            f"https://en.wikipedia.org/api/rest_v1/page/summary/{slug}",
            headers={"User-Agent": "SAFARA-ReAct-Agent/1.2"},
        )
        if isinstance(data, dict) and data.get("extract"):
            return f"Live Destination Guide ({data.get('title', destination)}): {str(data['extract'])[:420]}"
    except Exception:
        pass
    return f"{destination} travel overview is available in Smart Planning (/travel-planning) and Landing Page Explore India."


async def tool_find_nearby_places(query: str = "famous places", city: str = "Marine Drive, Mumbai") -> str:
    location_query = city if city.lower() in query.lower() else f"{query}"
    if "station" in query.lower() or "famous" in query.lower() or "place" in query.lower():
        try:
            payload = await fetch_json(
                f"{SMART_PLANNING_API_URL}/api/live/nearby",
                params={"q": city, "radiusKm": 5},
            )
            if isinstance(payload, dict) and payload.get("ok"):
                places = payload.get("famousPlaces") or []
                stations = payload.get("nearbyStations") or []
                guide = payload.get("stateGuide") or {}
                danger = payload.get("dangerZone") or {}
                place_text = ", ".join(f"{p['name']} ({p['distanceKm']} km, {p['travelEstimate']})" for p in places[:5]) or ", ".join(guide.get("famousPlaces", [])[:3])
                station_text = ", ".join(f"{s['name']} ({s['distanceKm']} km)" for s in stations[:4]) or "Check local transit on map"
                food_text = ", ".join(guide.get("famousFood", [])[:4]) or "Local cuisine"
                danger_note = f" ⚠️ {danger['recommendation']}" if danger.get("isDangerZone") else ""
                return (
                    f"Near {payload['center']['name']} ({guide.get('state', 'India')}): "
                    f"Famous places -> {place_text}. "
                    f"Nearest stations -> {station_text}. "
                    f"Famous food -> {food_text}.{danger_note}"
                )
        except Exception:
            pass
    try:
        data = await fetch_json(
            "https://nominatim.openstreetmap.org/search",
            params={"format": "jsonv2", "limit": 3, "countrycodes": "in", "q": f"{location_query} in {city}"},
            headers={"User-Agent": "SAFARA-ReAct-Agent/1.2"},
        )
        if isinstance(data, list) and data:
            places = [str(item.get("display_name", "")).split(",")[0:3] for item in data]
            formatted = "; ".join(", ".join(parts).strip() for parts in places)
            return f"Live nearby {query} results in {city} (OpenStreetMap): {formatted}"
    except Exception:
        pass
    return f"Open Safety Center Live Monitoring map or Smart Planning to search nearby {query} locations in {city}."


async def tool_tourism_search(query: str) -> str:
    norm = normalize_text(query)
    tourism_terms = (
        "travel", "trip", "tour", "tourism", "hotel", "stay", "resort", "flight", "train", "bus",
        "place", "visit", "landmark", "beach", "fort", "temple", "mountain", "food", "station",
        "safety", "sos", "helpline", "weather", "itinerary", "plan", "goa", "mumbai", "jaipur",
        "delhi", "kerala", "manali", "kashmir", "ladakh", "shimla", "marine drive", "makemytrip",
        "booking", "irctc", "pnr", "distance", "nearby", "compare", "cheapest", "india",
    )
    if not any(term in norm for term in tourism_terms):
        return (
            "SAFARA is specialized for **tourism, travel planning, hotels, local food, and traveler safety only**. "
            "Ask me about destinations, hotels, trains, nearby landmarks, weather, or safety!"
        )
    if GOOGLE_CSE_API_KEY and GOOGLE_CSE_CX:
        try:
            payload = await fetch_json(
                "https://www.googleapis.com/customsearch/v1",
                params={"key": GOOGLE_CSE_API_KEY, "cx": GOOGLE_CSE_CX, "q": f"{query} India tourism", "num": 4},
            )
            items = payload.get("items", []) if isinstance(payload, dict) else []
            if items:
                formatted = "; ".join(f"{it.get('title')}: {it.get('link')}" for it in items[:4])
                return f"Google Tourism Search results: {formatted}"
        except Exception:
            pass
    # Zero-cost fallback using Wikipedia Opensearch for tourism queries
    try:
        wiki = await fetch_json(
            "https://en.wikipedia.org/w/api.php",
            params={"action": "opensearch", "search": f"{query} tourism", "limit": 4, "namespace": 0, "format": "json"},
            headers={"User-Agent": "SAFARA-ReAct-Agent/1.2"},
        )
        if isinstance(wiki, list) and len(wiki) >= 4 and wiki[1]:
            titles = [f"{t} ({u})" for t, u in zip(wiki[1], wiki[3])]
            return f"Tourism Search (Wikipedia free index): {'; '.join(titles)}"
    except Exception:
        pass
    return "Explore destinations, hotels, and partner comparisons inside SAFARA Smart Planning (/booking/review)."


async def tool_compare_partners(service: str = "hotels", city: str = "Goa") -> str:
    service = service if service in {"hotels", "flights", "buses", "trains"} else "hotels"
    try:
        payload = await fetch_json(
            f"{SMART_PLANNING_API_URL}/api/compare/{service}",
            params={"city": city},
        )
        if isinstance(payload, dict) and payload.get("ok"):
            items = payload.get("comparisons") or []
            top = ", ".join(f"{p['name']}: ~₹{p['estimatedInr']}{' (Cheapest)' if p.get('isCheapest') else ''}" for p in items[:4])
            return f"Partner comparison for {service} in {city} (book directly on partner site, zero SAFARA liability): {top}. Open /booking/review to redirect."
    except Exception:
        pass
    return f"Open Smart Planning (/booking/review) to compare {service} across MakeMyTrip, Booking.com, Goibibo, redBus, and IRCTC and book directly on the partner site."
async def tool_search_travel(service: str = "trains", origin: str = "DEL", destination: str = "GOA") -> str:
    service = service if service in {"trains", "flights", "buses", "hotels"} else "trains"
    try:
        payload = await fetch_json(
            f"{SMART_PLANNING_API_URL}/api/{service}/search",
            {"from": origin, "to": destination},
        )
        items = payload.get("results") or payload.get("items") or payload.get("data") or [] if isinstance(payload, dict) else []
        if isinstance(items, list) and items:
            preview = items[:3]
            return f"Found {len(items)} {service} options from {origin} to {destination}. Sample: {json.dumps(preview, ensure_ascii=False)[:350]}"
        return f"Smart Planning {service} endpoint responded: {json.dumps(payload, ensure_ascii=False)[:300]}"
    except Exception:
        return f"Smart Planning search for {service} ({origin} -> {destination}) is ready in Smart Planning."


async def tool_check_pnr(pnr: str) -> str:
    if not re.fullmatch(r"\d{10}", pnr):
        return "A valid 10-digit PNR number is needed to check status."
    try:
        payload = await fetch_json(f"{SMART_PLANNING_API_URL}/api/pnr/status", {"pnr": pnr})
        return f"PNR {pnr} result: {json.dumps(payload, ensure_ascii=False)[:300]}"
    except Exception:
        return f"PNR lookup for {pnr} can be viewed on Smart Planning (/pnr-status)."


def summarize_trip_context(trip_context: dict[str, Any] | None) -> str:
    if not trip_context or not trip_context.get("plan"):
        return "No active saved trip plan was passed from Smart Planning yet. Open /travel-planning to create or view Goa Golden Trip."
    plan = trip_context["plan"]
    budget = trip_context.get("budget", 40000)
    expenses = trip_context.get("expenses") or []
    spent = sum(float(item.get("amount", 0) or 0) for item in expenses if isinstance(item, dict))
    days = trip_context.get("days") or []
    stops = sum(len(day.get("activities") or []) for day in days if isinstance(day, dict))
    return (
        f"Active Trip Plan: {plan.get('destination', 'Goa')} "
        f"({plan.get('startDate', '')} to {plan.get('endDate', '')}), "
        f"{plan.get('travellers', 2)} travellers, mode='{plan.get('mode', 'balanced')}', "
        f"{len(days)} days / {stops} stops, Budget ₹{int(budget):,} (Spent ₹{int(spent):,})."
    )


async def tool_update_trip_mode(trip_context: dict[str, Any] | None, mode: str) -> tuple[str, dict[str, Any]]:
    valid_mode = mode if mode in {"relaxed", "safety", "balanced", "packed"} else "relaxed"
    summary = summarize_trip_context(trip_context)
    return (
        f"Updated active trip mode to '{valid_mode}'. {summary}",
        {"mode": valid_mode},
    )


async def tool_senior_plan_guidance(destination: str = "Goa") -> str:
    return (
        f"Recommended relaxed & safety-first trip plan for {destination}: "
        "1) Travel during daytime transit windows; "
        "2) Enable Safety Center check-in reminders every 2 hours; "
        "3) Share live trip link with a verified family contact; "
        "4) Keep emergency numbers 112, 1363, and 181 pinned."
    )


def detect_destination(norm: str, trip_context: dict[str, Any] | None) -> str:
    for place in ("Marine Drive, Mumbai", "Marine Drive", "Mumbai", "Jaipur", "Delhi", "Kerala", "Manali", "Kashmir", "Ladakh", "Shimla", "Goa"):
        if place.lower() in norm:
            return "Marine Drive, Mumbai" if "marine drive" in place.lower() else place
    return str((trip_context or {}).get("plan", {}).get("destination", "Goa"))


async def ask_llm_react_step(
    message: str,
    history_text: str,
    senior_mode: bool,
    trip_context: dict[str, Any] | None,
    chat_history: list[dict[str, str]] | None = None,
) -> dict[str, Any] | None:
    """Call free-tier Gemini API or local Ollama (qwen2.5:3b) for natural LangGraph ReAct reasoning."""
    trip_summary = summarize_trip_context(trip_context)
    recent_chat = "\n".join(
        f"{m.get('role', 'user')}: {m.get('text', '')[:250]}"
        for m in (chat_history or [])[-6:]
    )
    system_prompt = (
        "You are SAFARA, a warm, empathetic, realistic travel & safety companion built especially for 60+ senior travelers and women travelers in India. "
        f"Current traveler trip context: {trip_summary}\n"
        "Use a natural, reassuring human tone (not robotic templates). "
        "Reply ONLY with valid JSON: "
        '{"thought":"...","action":"get_live_weather|get_destination_wiki|find_nearby_places|read_my_plan|update_trip_mode|get_emergency_helplines|search_travel|check_pnr|senior_plan_guidance|final","action_input":{...},"final_reply":"..."}. '
        f"When action is 'final', write final_reply as natural, caring advice ({'clear, calm, step-by-step for a 60+ senior' if senior_mode else 'concise and warm'})."
    )
    user_prompt = f"Recent conversation:\n{recent_chat or 'None'}\n\nUser request: {message}\nReAct steps so far:\n{history_text or 'None'}"

    use_gemini = bool(GEMINI_API_KEY) and LLM_PROVIDER in {"auto", "gemini"}
    if use_gemini:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
        body = {
            "contents": [{"role": "user", "parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}],
            "generationConfig": {"temperature": 0.35, "responseMimeType": "application/json"},
        }
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                res = await client.post(url, json=body)
                res.raise_for_status()
                text = res.json()["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(text)
        except Exception:
            pass

    if LLM_PROVIDER in {"auto", "ollama"}:
        body = {
            "model": OLLAMA_MODEL,
            "stream": False,
            "format": "json",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                res = await client.post(OLLAMA_URL, json=body)
                res.raise_for_status()
                text = res.json()["message"]["content"]
                return json.loads(text)
        except Exception:
            return None

    return None


def deterministic_react_plan(message: str, trip_context: dict[str, Any] | None) -> tuple[str, str, dict[str, Any], str]:
    norm = normalize_text(message)
    destination = detect_destination(norm, trip_context)
    pnr_match = re.search(r"\b\d{10}\b", message)
    if pnr_match:
        return (
            "The traveler asked about a 10-digit PNR number. I should check PNR status via Smart Planning.",
            "check_pnr",
            {"pnr": pnr_match.group(0)},
            "langgraph-deterministic",
        )
    if re.search(r"\b(weather|temperature|rain|climate|hot|cold)\b", norm):
        return (
            f"The traveler asked about live weather for {destination}. I will query Open-Meteo for real-time conditions.",
            "get_live_weather",
            {"destination": destination},
            "langgraph-deterministic",
        )
    if any(w in norm for w in ("hospital", "police", "station", "pharmacy", "nearest", "nearby", "famous", "places to visit", "distance", "food", "culture", "danger")):
        place_type = "hospital" if "hospital" in norm else ("police station" if "police" in norm else "famous places, stations and food")
        return (
            f"The traveler wants nearby {place_type}, cultural highlights, danger check, and distances around {destination}. I will query the location-aware nearby tool.",
            "find_nearby_places",
            {"query": place_type, "city": destination},
            "langgraph-deterministic",
        )
    if any(w in norm for w in ("about", "history", "wikipedia", "famous", "tell me")):
        return (
            f"The traveler wants live destination overview for {destination}. I will fetch the Wikipedia summary.",
            "get_destination_wiki",
            {"destination": destination},
            "langgraph-deterministic",
        )
    if any(w in norm for w in ("switch", "change", "set", "make")) and any(m in norm for m in ("relaxed", "safety", "balanced", "packed")):
        target_mode = "safety" if "safety" in norm else ("relaxed" if "relaxed" in norm else ("packed" if "packed" in norm else "balanced"))
        return (
            f"The traveler wants to update their trip pace/mode to '{target_mode}'.",
            "update_trip_mode",
            {"mode": target_mode},
            "langgraph-deterministic",
        )
    if any(w in norm for w in ("my plan", "my trip", "itinerary", "budget", "stops", "booked", "current plan", "goa golden")):
        return (
            "The traveler is asking about their current saved travel plan and budget.",
            "read_my_plan",
            {},
            "langgraph-deterministic",
        )
    if any(word in norm for word in ("women", "girl", "safety", "helpline", "unsafe", "sos", "night")):
        return (
            "The traveler needs immediate safety or helpline information. I should fetch verified emergency numbers.",
            "get_emergency_helplines",
            {"country": "IN"},
            "langgraph-deterministic",
        )
    if any(w in norm for w in ("search web", "google", "look up", "find info")):
        return (
            "The traveler requested a tourism-scoped search. I will run the tourism-only search tool.",
            "tourism_search",
            {"query": message},
            "langgraph-deterministic",
        )
    if any(w in norm for w in ("compare", "cheapest", "lowest", "makemytrip", "booking.com", "goibibo", "redbus", "affiliate")):
        service = "hotels"
        for candidate in ("flights", "flight", "buses", "bus", "trains", "train", "hotels", "hotel"):
            if candidate in norm:
                service = "buses" if candidate.startswith("bus") else f"{candidate.rstrip('s')}s"
                break
        return (
            f"The traveler wants to compare {service} across external partners (MakeMyTrip/Booking.com/IRCTC) to find the cheapest option.",
            "compare_partners",
            {"service": service, "city": destination},
            "langgraph-deterministic",
        )
    if any(word in norm for word in ("train", "flight", "bus", "hotel", "ticket", "book", "search")):
        service = "trains"
        for candidate in ("flights", "flight", "buses", "bus", "hotels", "hotel"):
            if candidate in norm:
                service = "buses" if candidate.startswith("bus") else f"{candidate.rstrip('s')}s"
                break
        return (
            f"The traveler wants to check {service}. I should query Smart Planning's {service} search tool.",
            "search_travel",
            {"service": service, "from": "DEL", "to": destination.upper()[:3] or "GOA"},
            "langgraph-deterministic",
        )
    return (
        f"The traveler wants accessible trip guidance for {destination}. I should assemble a relaxed, safety-first plan.",
        "senior_plan_guidance",
        {"destination": destination},
        "langgraph-deterministic",
    )


async def safety_check_node(state: AgentState) -> AgentState:
    if is_urgent_sos(state["message"]):
        helplines = await tool_get_emergency_helplines("IN")
        step = {
            "step": 1,
            "thought": "Urgent SOS / help keyword detected. Bypassing LLM loop to trigger immediate safety response.",
            "action": "safety_fast_path",
            "action_input": {"trigger": state["message"]},
            "observation": helplines,
        }
        return {
            "sos_triggered": True,
            "engine": "langgraph-safety-fast-path",
            "trace": [step],
            "reply": (
                "Emergency SOS mode activated! Stay calm.\n\n"
                "1. Emergency SOS alert is being triggered with your location.\n"
                "2. Tap **Call 112 (Emergency)** or **Call 181 (Women Helpline)** below.\n\n"
                f"{helplines}"
            ),
            "quick_actions": [
                {"label": "Call 112 (Emergency)", "href": "tel:112"},
                {"label": "Call 181 (Women Helpline)", "href": "tel:181"},
                {"label": "Call 1363 (Tourist Helpline)", "href": "tel:1363"},
            ],
        }
    return {"sos_triggered": False, "trace": [], "step_count": 0}


async def reason_node(state: AgentState) -> AgentState:
    step_num = state.get("step_count", 0) + 1
    history_text = "\n".join(
        f"Step {s['step']} Thought: {s['thought']}\nAction: {s['action']}\nObservation: {s['observation']}"
        for s in state.get("trace", [])
    )
    llm_decision = await ask_llm_react_step(
        state["message"],
        history_text,
        state.get("senior_mode", True),
        state.get("trip_context"),
        state.get("history"),
    )
    if llm_decision:
        engine = "langgraph-gemini" if GEMINI_API_KEY and LLM_PROVIDER in {"auto", "gemini"} else "langgraph-ollama"
        thought = str(llm_decision.get("thought") or "Analyzing request.")
        action = str(llm_decision.get("action") or "final")
        action_input = llm_decision.get("action_input") or {}
        if action == "final" and llm_decision.get("final_reply"):
            trace = list(state.get("trace", []))
            trace.append({
                "step": step_num,
                "thought": thought,
                "action": "final_answer",
                "action_input": {},
                "observation": "Ready to answer traveler.",
            })
            return {
                "step_count": step_num,
                "action": "final",
                "reply": str(llm_decision["final_reply"]),
                "trace": trace,
                "engine": engine,
            }
        return {"step_count": step_num, "thought": thought, "action": action, "action_input": action_input, "engine": engine}

    thought, action, action_input, engine = deterministic_react_plan(state["message"], state.get("trip_context"))
    return {"step_count": step_num, "thought": thought, "action": action, "action_input": action_input, "engine": engine}


async def action_node(state: AgentState) -> AgentState:
    action = state.get("action", "senior_plan_guidance")
    args = state.get("action_input") or {}
    plan_update = state.get("plan_update")

    if action == "get_live_weather":
        observation = await tool_get_live_weather(str(args.get("destination", "Goa")))
    elif action == "get_destination_wiki":
        observation = await tool_get_destination_wiki(str(args.get("destination", "Goa")))
    elif action == "find_nearby_places":
        observation = await tool_find_nearby_places(str(args.get("query", "hospital")), str(args.get("city", "Goa")))
    elif action == "read_my_plan":
        observation = summarize_trip_context(state.get("trip_context"))
    elif action == "update_trip_mode":
        observation, plan_update = await tool_update_trip_mode(state.get("trip_context"), str(args.get("mode", "relaxed")))
    elif action == "get_emergency_helplines":
        observation = await tool_get_emergency_helplines(str(args.get("country", "IN")))
    elif action == "tourism_search":
        observation = await tool_tourism_search(str(args.get("query", state["message"])))
    elif action == "compare_partners":
        observation = await tool_compare_partners(str(args.get("service", "hotels")), str(args.get("city", "Goa")))
    elif action == "search_travel":
        observation = await tool_search_travel(
            str(args.get("service", "trains")),
            str(args.get("from", "DEL")),
            str(args.get("to", "GOA")),
        )
    elif action == "check_pnr":
        observation = await tool_check_pnr(str(args.get("pnr", "")))
    else:
        observation = await tool_senior_plan_guidance(str(args.get("destination", "Goa")))

    trace = list(state.get("trace", []))
    trace.append({
        "step": state.get("step_count", 1),
        "thought": state.get("thought", ""),
        "action": action,
        "action_input": args,
        "observation": observation,
    })
    return {"observation": observation, "plan_update": plan_update, "trace": trace}


async def respond_node(state: AgentState) -> AgentState:
    if state.get("reply"):
        return {}
    observation = state.get("observation") or "How can I assist with your travel or safety today?"
    reply = (
        f"Here is what I found for you:\n\n• {observation}\n\nTap any quick button below if you want emergency help or a simpler step."
        if state.get("senior_mode", True)
        else observation
    )
    return {
        "reply": reply,
        "quick_actions": state.get("quick_actions")
        or [
            {"label": "Call 181 (Women Helpline)", "href": "tel:181"},
            {"label": "Call 112 (Emergency)", "href": "tel:112"},
        ],
    }


def route_after_safety(state: AgentState) -> str:
    return "end" if state.get("sos_triggered") else "reason"


def route_after_reason(state: AgentState) -> str:
    return "respond" if state.get("action") == "final" else "action"


def route_after_action(state: AgentState) -> str:
    if state.get("engine") == "langgraph-deterministic" or state.get("step_count", 0) >= 2:
        return "respond"
    return "reason"


workflow = StateGraph(AgentState)
workflow.add_node("safety_check", safety_check_node)
workflow.add_node("reason", reason_node)
workflow.add_node("action", action_node)
workflow.add_node("respond", respond_node)
workflow.set_entry_point("safety_check")
workflow.add_conditional_edges("safety_check", route_after_safety, {"end": END, "reason": "reason"})
workflow.add_conditional_edges("reason", route_after_reason, {"respond": "respond", "action": "action"})
workflow.add_conditional_edges("action", route_after_action, {"respond": "respond", "reason": "reason"})
workflow.add_edge("respond", END)
react_graph = workflow.compile()


@app.get("/api/agent/health")
async def health() -> dict[str, Any]:
    engine = "langgraph-gemini" if GEMINI_API_KEY and LLM_PROVIDER in {"auto", "gemini"} else ("langgraph-ollama" if LLM_PROVIDER == "ollama" else "langgraph-deterministic")
    return {
        "ok": True,
        "framework": "fastapi+langgraph",
        "pattern": "LangGraph StateGraph ReAct (Thought -> Action -> Observation)",
        "engine": engine,
        "live_tools": ["open-meteo-weather", "wikipedia-summary", "osm-nominatim", "smart-planning", "safety-center"],
        "voice_sos_fast_path": True,
    }


@app.post("/api/agent/chat", response_model=ChatResponse)
async def chat(request: ChatRequest, http_request: Request) -> ChatResponse:
    _enforce_chat_rate_limit(http_request)
    final_state = await react_graph.ainvoke(
        {
            "message": request.message,
            "senior_mode": request.senior_mode,
            "language": request.language,
            "trip_context": request.trip_context,
            "history": request.history,
        }
    )
    return ChatResponse(
        reply=final_state.get("reply", "How can I assist?"),
        sos_triggered=bool(final_state.get("sos_triggered", False)),
        quick_actions=final_state.get("quick_actions") or [],
        trace=[ReActStep(**item) for item in final_state.get("trace", [])],
        plan_update=final_state.get("plan_update"),
        engine=final_state.get("engine", "langgraph-deterministic"),
    )
