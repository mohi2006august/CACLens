from __future__ import annotations

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from api.config import get_settings

QUERY = {"metrics": ["nope"]}  # rejected after auth (400, or 503 without a warehouse)


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.setenv("CACLENS_API_KEY", "s3cret")
    get_settings.cache_clear()
    from api.main import app

    yield TestClient(app)
    get_settings.cache_clear()


def test_api_key_is_required_when_configured(client: TestClient) -> None:
    missing = client.post("/v1/metrics/query", json=QUERY)
    assert missing.status_code == 401
    assert missing.headers["www-authenticate"] == "Bearer"
    wrong = client.post("/v1/metrics/query", json=QUERY, headers={"Authorization": "Bearer nope"})
    assert wrong.status_code == 401

    for headers in ({"Authorization": "Bearer s3cret"}, {"X-API-Key": "s3cret"}):
        assert client.post("/v1/metrics/query", json=QUERY, headers=headers).status_code != 401


def test_health_and_cors_preflight_stay_open(client: TestClient) -> None:
    health = client.get("/v1/health")
    assert health.status_code == 200
    preflight = client.options("/v1/overview", headers={
        "Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"})
    assert preflight.status_code == 200
    rejected = client.get("/v1/overview", headers={"Origin": "http://localhost:3000"})
    assert rejected.status_code == 401
    assert rejected.headers["access-control-allow-origin"] == "http://localhost:3000"


def test_api_is_open_without_a_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("CACLENS_API_KEY", raising=False)
    get_settings.cache_clear()
    try:
        from api.main import app

        assert TestClient(app).post("/v1/metrics/query", json=QUERY).status_code != 401
    finally:
        get_settings.cache_clear()
