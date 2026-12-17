import json
import os
import httpx

DEFAULT_MODELS = {
    "gemini": "gemini-2.0-flash",
    "groq": "llama-3.3-70b-versatile",
    "ollama": "llama3.2",
}


class LLMProviderManager:
    """Configurable LLM provider manager for Gemini, Groq, and Ollama."""

    def __init__(self, timeout_seconds: float = 25.0):
        self.timeout_seconds = timeout_seconds

    def is_configured(self, provider: str) -> bool:
        if provider == "gemini":
            return bool(os.getenv("GEMINI_API_KEY", "").strip())
        if provider == "groq":
            return bool(os.getenv("GROQ_API_KEY", "").strip())
        if provider == "ollama":
            return True
        return False

    async def test_connectivity(self, provider: str, model: str | None = None) -> dict[str, str | bool]:
        chosen_model = model or DEFAULT_MODELS.get(provider, "")
        if not self.is_configured(provider):
            return {
                "provider": provider,
                "model": chosen_model,
                "connected": False,
                "message": f"{provider.upper()} API key is not configured in environment variables.",
            }
        try:
            if provider == "ollama":
                base = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
                async with httpx.AsyncClient(timeout=5.0) as client:
                    r = await client.get(f"{base}/api/tags")
                    r.raise_for_status()
                return {"provider": provider, "model": chosen_model, "connected": True, "message": "Ollama reachable."}

            result = await self.generate_json(
                provider=provider,
                model=chosen_model,
                prompt='Respond with valid JSON: {"status": "ok"}',
            )
            return {
                "provider": provider,
                "model": chosen_model,
                "connected": bool(result),
                "message": "Live LLM connectivity verified.",
            }
        except Exception as exc:
            return {
                "provider": provider,
                "model": chosen_model,
                "connected": False,
                "message": f"Connectivity check failed: {type(exc).__name__}",
            }

    async def generate_json(self, provider: str, model: str | None, prompt: str) -> dict:
        chosen_model = model or DEFAULT_MODELS.get(provider, "")
        if not self.is_configured(provider):
            raise RuntimeError(f"Provider '{provider}' is not configured.")

        if provider == "gemini":
            api_key = os.getenv("GEMINI_API_KEY", "").strip()
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{chosen_model}:generateContent?key={api_key}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
            }
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                r = await client.post(url, json=payload)
                r.raise_for_status()
                data = r.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)

        if provider == "groq":
            api_key = os.getenv("GROQ_API_KEY", "").strip()
            url = "https://api.groq.com/openai/v1/chat/completions"
            headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
            payload = {
                "model": chosen_model,
                "messages": [{"role": "user", "content": prompt}],
                "response_format": {"type": "json_object"},
                "temperature": 0.2,
            }
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                r = await client.post(url, headers=headers, json=payload)
                r.raise_for_status()
                data = r.json()
            text = data["choices"][0]["message"]["content"]
            return json.loads(text)

        if provider == "ollama":
            base = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
            payload = {
                "model": chosen_model,
                "messages": [{"role": "user", "content": prompt}],
                "format": "json",
                "stream": False,
            }
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                r = await client.post(f"{base}/api/chat", json=payload)
                r.raise_for_status()
                data = r.json()
            return json.loads(data["message"]["content"])

        raise ValueError(f"Unsupported provider: {provider}")
