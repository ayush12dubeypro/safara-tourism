"""Lightweight FastAPI + LangGraph ReAct (Thought -> Action -> Observation) Agent for SAFARA."""

from __future__ import annotations

import json
import os
import re
import unicodedata
from typing import Any, Literal, TypedDict

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from langgraph.graph import END, StateGraph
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
    title="SAFARA LangGraph ReAct AI Agent",
    version="1.1.0",
    description="FastAPI + LangGraph ReAct assistant with travel plan access, 60+ senior mode, and Voice SOS fast-path.",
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
    trip_context: dict[str, Any] | None = None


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


async def ask_llm_react_step(
    message: str,
    history_text: str,
    senior_mode: bool,
    trip_context: dict[str, Any] | None,
) -> dict[str, Any] | None:
    """Optionally call free-tier Gemini API or local Ollama for LangGraph ReAct decision JSON."""
    trip_summary = summarize_trip_context(trip_context)
    system_prompt = (
        "You are SAFARA's helpful travel & safety ReAct assistant for 60+ seniors and women travelers. "
        f"Current traveler trip context: {trip_summary}\n"
        "Reply ONLY with valid JSON: "
        '{"thought":"...","action":"read_my_plan|update_trip_mode|get_emergency_helplines|search_travel|check_pnr|senior_plan_guidance|final","action_input":{...},"final_reply":"..."}. '
        f"Keep final_reply very clear, calm, and concise ({'simple step-by-step guidance for a 60+ senior' if senior_mode else 'concise'})."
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


def deterministic_react_plan(message: str, trip_context: dict[str, Any] | None) -> tuple[str, str, dict[str, Any], str]:
    norm = normalize_text(message)
    pnr_match = re.search(r"\b\d{10}\b", message)
    if pnr_match:
        return (
            "The traveler asked about a 10-digit PNR number. I should check PNR status via Smart Planning.",
            "check_pnr",
            {"pnr": pnr_match.group(0)},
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
    if any(word in norm for word in ("women", "girl", "safety", "helpline", "police", "unsafe", "sos", "night")):
        return (
            "The traveler needs immediate safety or helpline information. I should fetch verified emergency numbers.",
            "get_emergency_helplines",
            {"country": "IN"},
            "langgraph-deterministic",
        )
    if any(word in norm for word in ("train", "flight", "bus", "hotel", "ticket", "book", "search")):
        service = "trains"
        for candidate in ("flights", "flight", "buses", "bus", "hotels", "hotel"):
            if candidate in norm:
                service = "buses" if candidate.startswith("bus") else f"{candidate.rstrip('s')}s"
                break
        dest = (trip_context or {}).get("plan", {}).get("destination", "GOA")
        return (
            f"The traveler wants to check {service}. I should query Smart Planning's {service} search tool.",
            "search_travel",
            {"service": service, "from": "DEL", "to": str(dest).upper()[:3] or "GOA"},
            "langgraph-deterministic",
        )
    destination = (trip_context or {}).get("plan", {}).get("destination", "Goa")
    for place in ("Jaipur", "Delhi", "Kerala", "Manali", "Kashmir", "Ladakh", "Goa"):
        if place.lower() in norm:
            destination = place
            break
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

    if action == "read_my_plan":
        observation = summarize_trip_context(state.get("trip_context"))
    elif action == "update_trip_mode":
        observation, plan_update = await tool_update_trip_mode(state.get("trip_context"), str(args.get("mode", "relaxed")))
    elif action == "get_emergency_helplines":
        observation = await tool_get_emergency_helplines(str(args.get("country", "IN")))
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
        "voice_sos_fast_path": True,
    }


@app.post("/api/agent/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    final_state = await react_graph.ainvoke(
        {
            "message": request.message,
            "senior_mode": request.senior_mode,
            "language": request.language,
            "trip_context": request.trip_context,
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
