"""Lightweight FastAPI ReAct (Thought -> Action -> Observation) Agent for SAFARA."""

from __future__ import annotations

import json
import os
import re
import unicodedata
from typing import Any, Literal

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

SMART_PLANNING_API_URL = os.getenv("SMART_PLANNING_API_URL", "http://127.0.0.1:3001").rstrip("/")
SAFETY_CENTER_API_URL = os.getenv("SAFETY_CENTER_API_URL", "http://127.0.0.1:5176").rstrip("/")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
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
    title="SAFARA ReAct AI Agent",
    version="1.0.0",
    description="Lightweight FastAPI ReAct assistant for 60+ senior travelers and one-tap women's safety.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    senior_mode: bool = True
    language: Literal["en-IN", "hi-IN", "mr-IN"] = "en-IN"
    traveler_profile: Literal["senior", "woman", "general"] = "senior"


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
    engine: str


def normalize_text(value: str) -> str:
    cleaned = unicodedata.normalize("NFKC", value.lower())
    cleaned = re.sub(r"[^\w\s\u0900-\u097f]", " ", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def is_urgent_sos(message: str) -> bool:
    norm = normalize_text(message)
    if norm == "help":
        return True
    return any(phrase in norm for phrase in SOS_FAST_PHRASES)


async def fetch_json(url: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=5.0) as client:
        response = await client.get(url, params=params)
        response.raise_for_status()
        return response.json()


async def tool_get_emergency_helplines(country: str = "IN") -> str:
    try:
        payload = await fetch_json(f"{SAFETY_CENTER_API_URL}/api/emergency-services", {"country": country})
        services = payload.get("data", [])
        if not services:
            return "National Emergency: 112, Women Helpline: 181, Tourist Helpline: 1363."
        summary = "; ".join(f"{item['name']}: {item['phoneNumber']}" for item in services)
        return f"Verified emergency helplines ({country}): {summary}"
    except Exception:
        return "Fallback India helplines (24/7): National Emergency 112, Ambulance 112, Tourist Helpline 1363, Women Helpline 181."


async def tool_search_travel(service: str = "trains", origin: str = "DEL", destination: str = "GOA") -> str:
    service = service if service in {"trains", "flights", "buses", "hotels"} else "trains"
    try:
        payload = await fetch_json(
            f"{SMART_PLANNING_API_URL}/api/{service}/search",
            {"from": origin, "to": destination},
        )
        items = payload.get("results") or payload.get("items") or payload.get("data") or []
        if isinstance(items, list) and items:
            preview = items[:3]
            return f"Found {len(items)} {service} options from {origin} to {destination}. Sample: {json.dumps(preview, ensure_ascii=False)[:350]}"
        return f"Smart Planning {service} endpoint responded: {json.dumps(payload, ensure_ascii=False)[:300]}"
    except Exception:
        return f"Smart Planning search for {service} ({origin} -> {destination}) is ready in the Smart Planning app (/trains/results or /travel-planning)."


async def tool_check_pnr(pnr: str) -> str:
    if not re.fullmatch(r"\d{10}", pnr):
        return "A valid 10-digit PNR number is needed to check status."
    try:
        payload = await fetch_json(f"{SMART_PLANNING_API_URL}/api/pnr/status", {"pnr": pnr})
        return f"PNR {pnr} result: {json.dumps(payload, ensure_ascii=False)[:300]}"
    except Exception:
        return f"PNR lookup for {pnr} can be viewed on Smart Planning (/pnr-status)."


async def tool_senior_plan_guidance(destination: str = "Goa") -> str:
    return (
        f"Recommended relaxed & safety-first trip plan for {destination}: "
        "1) Travel during daytime transit windows; "
        "2) Enable Safety Center check-in reminders every 2 hours; "
        "3) Share live trip link with a verified family contact; "
        "4) Keep emergency numbers 112, 1363, and 181 pinned."
    )


async def execute_tool(name: str, args: dict[str, Any]) -> str:
    if name == "get_emergency_helplines":
        return await tool_get_emergency_helplines(str(args.get("country", "IN")))
    if name == "search_travel":
        return await tool_search_travel(
            str(args.get("service", "trains")),
            str(args.get("from", "DEL")),
            str(args.get("to", "GOA")),
        )
    if name == "check_pnr":
        return await tool_check_pnr(str(args.get("pnr", "")))
    if name == "senior_plan_guidance":
        return await tool_senior_plan_guidance(str(args.get("destination", "Goa")))
    return f"Unknown tool: {name}"


async def ask_llm_react_step(message: str, history_text: str, senior_mode: bool) -> dict[str, Any] | None:
    """Optionally call free-tier Gemini API or local Ollama for ReAct decision JSON."""
    system_prompt = (
        "You are SAFARA's helpful travel & safety ReAct assistant for 60+ seniors and women travelers. "
        "Reply ONLY with valid JSON: "
        '{"thought":"...","action":"get_emergency_helplines|search_travel|check_pnr|senior_plan_guidance|final","action_input":{...},"final_reply":"..."}. '
        f"Keep final_reply very clear, calm, and concise ({'large-step simple guidance for a 60+ senior' if senior_mode else 'concise'})."
    )
    user_prompt = f"User request: {message}\nPrevious steps:\n{history_text or 'None'}"

    use_gemini = bool(GEMINI_API_KEY) and LLM_PROVIDER in {"auto", "gemini"}
    if use_gemini:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
        body = {
            "contents": [{"role": "user", "parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}],
            "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
        }
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                res = await client.post(url, json=body)
                res.raise_for_status()
                text = res.json()["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(text)
        except Exception:
            return None

    if LLM_PROVIDER == "ollama":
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
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(OLLAMA_URL, json=body)
                res.raise_for_status()
                text = res.json()["message"]["content"]
                return json.loads(text)
        except Exception:
            return None

    return None


def deterministic_react_plan(message: str) -> tuple[str, dict[str, Any], str]:
    """Zero-dependency fallback ReAct planner when no external LLM key is configured."""
    norm = normalize_text(message)
    pnr_match = re.search(r"\b\d{10}\b", message)
    if pnr_match:
        return (
            "The traveler asked about a 10-digit PNR number. I should check PNR status via Smart Planning.",
            {"action": "check_pnr", "action_input": {"pnr": pnr_match.group(0)}},
            "deterministic-react",
        )
    if any(word in norm for word in ("women", "girl", "safety", "helpline", "police", "unsafe", "sos", "night")):
        return (
            "The traveler needs immediate safety or helpline information. I should fetch verified emergency numbers.",
            {"action": "get_emergency_helplines", "action_input": {"country": "IN"}},
            "deterministic-react",
        )
    if any(word in norm for word in ("train", "flight", "bus", "hotel", "ticket", "book", "search")):
        service = "trains"
        for candidate in ("flights", "flight", "buses", "bus", "hotels", "hotel"):
            if candidate in norm:
                service = "buses" if candidate.startswith("bus") else f"{candidate.rstrip('s')}s"
                break
        return (
            f"The traveler wants to check {service}. I should query Smart Planning's {service} search tool.",
            {"action": "search_travel", "action_input": {"service": service, "from": "DEL", "to": "GOA"}},
            "deterministic-react",
        )
    destination = "Goa"
    for place in ("Jaipur", "Delhi", "Kerala", "Manali", "Kashmir", "Ladakh", "Goa"):
        if place.lower() in norm:
            destination = place
            break
    return (
        f"The traveler wants accessible trip guidance for {destination}. I should assemble a relaxed, safety-first plan.",
        {"action": "senior_plan_guidance", "action_input": {"destination": destination}},
        "deterministic-react",
    )


def format_senior_friendly_reply(observation: str, senior_mode: bool) -> str:
    if not senior_mode:
        return observation
    return f"Here is what I found for you:\n\n• {observation}\n\nTap any quick button below if you want emergency help or a simpler step."


@app.get("/api/agent/health")
async def health() -> dict[str, Any]:
    engine = "gemini" if GEMINI_API_KEY and LLM_PROVIDER in {"auto", "gemini"} else ("ollama" if LLM_PROVIDER == "ollama" else "deterministic-react")
    return {
        "ok": True,
        "framework": "fastapi",
        "pattern": "ReAct (Thought -> Action -> Observation)",
        "engine": engine,
        "voice_sos_fast_path": True,
    }


@app.post("/api/agent/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    # Fast-path bypass: never delay SOS on an LLM call
    if is_urgent_sos(request.message):
        helplines = await tool_get_emergency_helplines("IN")
        step = ReActStep(
            step=1,
            thought="Urgent SOS / help keyword detected. Bypassing LLM loop to trigger immediate safety response.",
            action="safety_fast_path",
            action_input={"trigger": request.message},
            observation=helplines,
        )
        return ChatResponse(
            reply=(
                "Emergency SOS mode activated! Stay calm.\n\n"
                "1. Emergency SOS alert is being triggered with your location.\n"
                "2. Tap **Call 112 (Emergency)** or **Call 181 (Women Helpline)** below.\n\n"
                f"{helplines}"
            ),
            sos_triggered=True,
            quick_actions=[
                {"label": "Call 112 (Emergency)", "href": "tel:112"},
                {"label": "Call 181 (Women Helpline)", "href": "tel:181"},
                {"label": "Call 1363 (Tourist Helpline)", "href": "tel:1363"},
            ],
            trace=[step],
            engine="safety-fast-path",
        )

    trace: list[ReActStep] = []
    engine = "deterministic-react"
    history_lines: list[str] = []

    for step_index in range(1, 3):
        llm_decision = await ask_llm_react_step(request.message, "\n".join(history_lines), request.senior_mode)
        if llm_decision:
            engine = "gemini" if GEMINI_API_KEY and LLM_PROVIDER in {"auto", "gemini"} else "ollama"
            thought = str(llm_decision.get("thought") or "Analyzing request.")
            action = str(llm_decision.get("action") or "final")
            action_input = llm_decision.get("action_input") or {}
            if action == "final" and llm_decision.get("final_reply"):
                trace.append(
                    ReActStep(
                        step=step_index,
                        thought=thought,
                        action="final_answer",
                        action_input={},
                        observation="Ready to answer traveler.",
                    )
                )
                return ChatResponse(
                    reply=str(llm_decision["final_reply"]),
                    quick_actions=[
                        {"label": "Call 181 (Women Helpline)", "href": "tel:181"},
                        {"label": "Call 112 (Emergency)", "href": "tel:112"},
                    ],
                    trace=trace,
                    engine=engine,
                )
        else:
            thought, plan, engine = deterministic_react_plan(request.message)
            action = plan["action"]
            action_input = plan["action_input"]

        observation = await execute_tool(action, action_input)
        trace.append(
            ReActStep(
                step=step_index,
                thought=thought,
                action=action,
                action_input=action_input,
                observation=observation,
            )
        )
        history_lines.append(f"Step {step_index} Thought: {thought}\nAction: {action}\nObservation: {observation}")

        # Deterministic mode completes cleanly in 1 tool observation
        if engine == "deterministic-react":
            break

    final_observation = trace[-1].observation if trace else "How can I assist with your travel or safety today?"
    return ChatResponse(
        reply=format_senior_friendly_reply(final_observation, request.senior_mode),
        quick_actions=[
            {"label": "Call 181 (Women Helpline)", "href": "tel:181"},
            {"label": "Call 112 (Emergency)", "href": "tel:112"},
        ],
        trace=trace,
        engine=engine,
    )
