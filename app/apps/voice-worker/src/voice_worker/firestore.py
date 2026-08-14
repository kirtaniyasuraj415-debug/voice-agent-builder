"""Firestore REST access with a service-account credential.

Uses only the standard library plus PyJWT and aiohttp, so the worker does not
need the google-cloud SDK. Field decoding and JWT building are pure functions
so they are unit-testable.
"""

from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass
from typing import Any

import aiohttp
import jwt

from . import config


def build_assertion(
    *,
    client_email: str,
    private_key: str,
    audience: str,
    scope: str,
    expires_in: int = 3600,
) -> tuple[str, int]:
    """Create a signed JWT assertion and its expiry timestamp."""
    now = int(time.time())
    claims = {
        "iss": client_email,
        "sub": client_email,
        "aud": audience,
        "iat": now,
        "exp": now + expires_in,
        "scope": scope,
    }
    token = jwt.encode(claims, private_key, algorithm="RS256")
    return token, now + expires_in


async def fetch_access_token(session: aiohttp.ClientSession) -> str:
    assertion, _ = build_assertion(
        client_email=config.settings.firebase_client_email,
        private_key=config.settings.firebase_private_key,
        audience="https://oauth2.googleapis.com/token",
        scope="https://www.googleapis.com/auth/datastore",
    )
    async with session.post(
        "https://oauth2.googleapis.com/token",
        data={
            "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
            "assertion": assertion,
        },
    ) as response:
        response.raise_for_status()
        body = await response.json()
    token: str = body["access_token"]
    return token


def decode_fields(fields: dict[str, Any] | None) -> dict[str, Any]:
    """Convert a Firestore REST document's .fields map to plain Python values."""
    if not fields:
        return {}
    result: dict[str, Any] = {}
    for key, value in fields.items():
        result[key] = _decode_value(value)
    return result


def _decode_value(value: dict[str, Any]) -> Any:
    if "stringValue" in value:
        return value["stringValue"]
    if "integerValue" in value:
        return int(value["integerValue"])
    if "doubleValue" in value:
        return float(value["doubleValue"])
    if "booleanValue" in value:
        return bool(value["booleanValue"])
    if "nullValue" in value:
        return None
    if "timestampValue" in value:
        return value["timestampValue"]
    if "arrayValue" in value:
        return [_decode_value(item) for item in (value["arrayValue"].get("values") or [])]
    if "mapValue" in value:
        return decode_fields(value["mapValue"].get("fields"))
    if "bytesValue" in value:
        return value["bytesValue"]
    return None


def _encode_value(value: Any) -> dict[str, Any]:
    if isinstance(value, bool):
        return {"booleanValue": value}
    if isinstance(value, int):
        return {"integerValue": str(value)}
    if isinstance(value, float):
        return {"doubleValue": value}
    if isinstance(value, str):
        return {"stringValue": value}
    if value is None:
        return {"nullValue": None}
    if isinstance(value, list):
        return {"arrayValue": {"values": [_encode_value(item) for item in value]}}
    if isinstance(value, dict):
        return {"mapValue": {"fields": {k: _encode_value(v) for k, v in value.items()}}}
    raise TypeError(f"Unsupported value type: {type(value)}")


class FirestoreClient:
    def __init__(self, session: aiohttp.ClientSession) -> None:
        self._session = session
        self._token: str | None = None
        self._token_expiry: float = 0.0

    @property
    def _base(self) -> str:
        project = config.settings.firebase_project_id
        return f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents"

    async def _headers(self) -> dict[str, str]:
        if not self._token or time.time() > self._token_expiry - 60:
            self._token = await fetch_access_token(self._session)
            self._token_expiry = time.time() + 3300
        return {"Authorization": f"Bearer {self._token}"}

    async def get_document(self, path: str) -> dict[str, Any] | None:
        async with self._session.get(
            f"{self._base}/{path}", headers=await self._headers()
        ) as response:
            if response.status == 404:
                return None
            response.raise_for_status()
            body = await response.json()
        doc: dict[str, Any] = body.get("fields") or {}
        return decode_fields(doc)

    async def list_documents(self, path: str, *, limit: int = 50) -> list[dict[str, Any]]:
        async with self._session.get(
            f"{self._base}/{path}?pageSize={limit}",
            headers=await self._headers(),
        ) as response:
            response.raise_for_status()
            body = await response.json()
        return [
            decode_fields(doc.get("fields") or {})
            for doc in body.get("documents", [])
        ]

    async def run_query(self, collection: str, field: str, op: str, value: Any) -> list[dict[str, Any]]:
        """Simple single-filter structured query (Firestore REST runQuery)."""
        query = {
            "structuredQuery": {
                "from": [{"collectionId": collection}],
                "where": {
                    "fieldFilter": {
                        "field": {"fieldPath": field},
                        "op": op,
                        "value": _encode_value(value),
                    }
                },
                "limit": 100,
            }
        }
        async with self._session.post(
            f"{self._base}:runQuery",
            headers=await self._headers(),
            json={"structuredQuery": query["structuredQuery"]},
        ) as response:
            response.raise_for_status()
            body = await response.json()
        results = []
        for result in body:
            doc = result.get("document") or {}
            results.append(decode_fields(doc.get("fields") or {}))
        return results
