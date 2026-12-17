import asyncio
import os
import shutil
import sys
import time
from pathlib import Path

from dotenv import load_dotenv
import httpx

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")
load_dotenv(BACKEND_DIR.parent / ".env")

sys.path.insert(0, str(BACKEND_DIR))
from app.ai.llm_provider import DEFAULT_MODELS, LLMProviderManager  # noqa: E402


async def diagnose_ollama() -> dict:
    t0 = time.perf_counter()
    installed = shutil.which("ollama") is not None
    base = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
    info = {
        "provider": "ollama",
        "installed": installed,
        "configured": True,
        "connected": False,
        "models": [],
        "inference_ok": False,
        "latency_ms": 0,
        "error": None,
        "action": None,
    }
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            r = await client.get(f"{base}/api/tags")
            r.raise_for_status()
            models = [m.get("name") for m in r.json().get("models", [])]
            info["connected"] = True
            info["models"] = models
            if not models:
                info["error"] = "Ollama service is running, but no models are downloaded."
                info["action"] = "Run: ollama pull llama3.2"
            else:
                mgr = LLMProviderManager(timeout_seconds=20.0)
                res = await mgr.generate_json("ollama", models[0], 'Return JSON: {"status": "ok"}')
                info["inference_ok"] = bool(res)
    except Exception as exc:
        if not installed:
            info["error"] = "Ollama is not installed."
            info["action"] = "Install Ollama from https://ollama.com/download"
        else:
            info["error"] = f"Ollama service unavailable at {base} ({type(exc).__name__})."
            info["action"] = "Start Ollama app or run: ollama serve"
    info["latency_ms"] = int((time.perf_counter() - t0) * 1000)
    return info


async def diagnose_cloud(provider: str, env_var: str) -> dict:
    t0 = time.perf_counter()
    key = os.getenv(env_var, "").strip()
    info = {
        "provider": provider,
        "installed": True,
        "configured": bool(key),
        "connected": False,
        "models": [DEFAULT_MODELS[provider]],
        "inference_ok": False,
        "latency_ms": 0,
        "error": None,
        "action": None,
    }
    if not key:
        info["error"] = f"{env_var} is not set."
        info["action"] = f"Add {env_var}=<your_key> to IncidentIQ_AI/backend/.env"
    else:
        mgr = LLMProviderManager(timeout_seconds=15.0)
        res = await mgr.test_connectivity(provider, DEFAULT_MODELS[provider])
        info["connected"] = bool(res["connected"])
        info["inference_ok"] = bool(res["connected"])
        if not res["connected"]:
            info["error"] = str(res["message"])
            info["action"] = f"Verify {env_var} validity and quota."
    info["latency_ms"] = int((time.perf_counter() - t0) * 1000)
    return info


async def main() -> None:
    results = await asyncio.gather(
        diagnose_ollama(),
        diagnose_cloud("gemini", "GEMINI_API_KEY"),
        diagnose_cloud("groq", "GROQ_API_KEY"),
    )
    for r in results:
        print(
            f"[{r['provider'].upper()}] installed={r['installed']} configured={r['configured']} "
            f"connected={r['connected']} inference_ok={r['inference_ok']} "
            f"models={r['models']} latency={r['latency_ms']}ms "
            f"error={r['error']} action={r['action']}"
        )


if __name__ == "__main__":
    asyncio.run(main())
