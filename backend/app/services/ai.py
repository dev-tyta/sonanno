"""Cloudflare Workers AI over its REST API.

POST https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model}
with {"messages": [...], "response_format": {"type": "json_schema", ...}}.
The answer is {"result": {"response": ...}, "success": true}; some models answer in the OpenAI shape
({"result": {"choices": [{"message": {"content": ...}}]}}), so both are read.
"""
from __future__ import annotations

import json
import logging
from typing import Protocol

import httpx

log = logging.getLogger("sonanno.ai")


class AIError(Exception):
    pass


class AIClient(Protocol):
    model: str

    def generate(self, messages: list[dict], schema: dict | None = None, max_tokens: int = 900, temperature: float = 0.6) -> str: ...


class CloudflareAI:
    def __init__(
        self,
        account_id: str,
        api_token: str,
        model: str,
        timeout: float = 30.0,
        transport: httpx.BaseTransport | None = None,
        api_base: str = "https://api.cloudflare.com/client/v4",
    ):
        self.model = model
        self._url = f"{api_base.rstrip('/')}/accounts/{account_id}/ai/run/{model}"
        self._token = api_token
        self._client = httpx.Client(transport=transport, timeout=timeout)

    def generate(self, messages: list[dict], schema: dict | None = None, max_tokens: int = 900, temperature: float = 0.6) -> str:
        """schema switches on JSON mode. Plain text is used for the letter and sorting: in JSON mode the models drop quotation marks."""
        payload = {"messages": messages, "max_tokens": max_tokens, "temperature": temperature}
        if "gpt-oss" in self.model:  # these think before writing; on "low" they leave room in max_tokens for the answer
            payload["reasoning_effort"] = "low"
        if schema:
            payload["response_format"] = {"type": "json_schema", "json_schema": schema}
        try:
            r = self._client.post(self._url, headers={"Authorization": f"Bearer {self._token}"}, json=payload)
        except httpx.HTTPError as e:
            raise AIError("Workers AI unreachable") from e
        if r.status_code >= 300:
            # never log the body: it can echo the prompt
            log.error("Workers AI answered %s", r.status_code)
            raise AIError(f"Workers AI answered {r.status_code}")
        try:
            data = r.json()
        except ValueError as e:
            raise AIError("Workers AI sent something that is not JSON") from e
        if not isinstance(data, dict) or data.get("success") is False:
            raise AIError("Workers AI reported a failure")
        return _extract(data.get("result"))


def _extract(result) -> str:
    if not isinstance(result, dict):
        raise AIError("Workers AI answer had no result")
    resp = result.get("response")
    if resp is None:
        choices = result.get("choices")
        if isinstance(choices, list) and choices and isinstance(choices[0], dict):
            resp = (choices[0].get("message") or {}).get("content")
    if isinstance(resp, (dict, list)):  # JSON mode can hand back the parsed object
        return json.dumps(resp, ensure_ascii=False)
    if isinstance(resp, str) and resp.strip():
        return resp
    raise AIError("Workers AI answer was empty")
