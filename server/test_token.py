import logging

import pytest
from fastapi.testclient import TestClient
from google.genai import types

import app as app_module
from live_config import CONFIG_LADDER, LIVE_CONFIG, MODEL, load_system_instruction

FAKE_KEY = "FAKE-test-key-0000000000000000000"


class FakeToken:
    name = "auth_tokens/fake-token-abc123"


class FakeTokens:
    def __init__(self, behaviour):
        self.behaviour = behaviour
        self.calls = []

    def create(self, *, config):
        self.calls.append(config)
        if isinstance(self.behaviour, Exception):
            raise self.behaviour
        return FakeToken()


@pytest.fixture
def fake_client(monkeypatch):
    """Key present, genai.Client mocked. Returns the FakeTokens so tests can inspect calls."""
    monkeypatch.setenv("GEMINI_API_KEY", FAKE_KEY)
    app_module._hits.clear()
    holder = {"tokens": FakeTokens(None), "kwargs": None}

    def factory(**kwargs):
        holder["kwargs"] = kwargs
        return type("C", (), {"auth_tokens": holder["tokens"]})()

    monkeypatch.setattr(app_module.genai, "Client", factory)
    return holder


@pytest.fixture
def client():
    return TestClient(app_module.app)


def test_200_shape_and_locked_config(client, fake_client):
    r = client.post("/live/token")
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"token", "expiresAt", "model"}
    assert body["token"] == "auth_tokens/fake-token-abc123"
    assert body["model"] == MODEL == "gemini-4-live"
    assert body["expiresAt"].endswith("+00:00")
    assert fake_client["kwargs"]["http_options"] == {"api_version": "v1beta"}
    cfg = fake_client["tokens"].calls[0]
    assert cfg["uses"] == 1
    assert cfg["live_connect_constraints"] == {"model": MODEL, "config": LIVE_CONFIG}
    assert (cfg["expire_time"] - cfg["new_session_expire_time"]).total_seconds() == pytest.approx(14 * 60, abs=1)


def test_503_without_key(client, monkeypatch, tmp_path):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setenv("SURAKSHA_ENV_FILE", str(tmp_path / "does-not-exist.env"))
    r = client.post("/live/token")
    assert r.status_code == 503
    assert r.json() == {"error": "no_key"}
    assert client.get("/live/health").json() == {"ok": True, "hasKey": False}


def test_health_reports_bool_only(client, fake_client):
    r = client.get("/live/health")
    assert r.json() == {"ok": True, "hasKey": True}
    assert FAKE_KEY not in r.text


def test_429_after_burst(client, fake_client):
    codes = [client.post("/live/token").status_code for _ in range(8)]
    assert codes == [200] * 6 + [429] * 2


def test_502_on_sdk_exception(client, fake_client):
    fake_client["tokens"].behaviour = RuntimeError(f"boom {FAKE_KEY}")
    r = client.post("/live/token")
    assert r.status_code == 502
    assert r.json() == {"error": "upstream"}


def test_constraint_rejection_falls_back_to_next_config(client, fake_client):
    from pydantic import ValidationError
    err = ValidationError.from_exception_data("x", [])
    seen = []

    def create(*, config):
        seen.append(config["live_connect_constraints"]["config"])
        if len(seen) < 3:
            raise err
        return FakeToken()

    fake_client["tokens"].create = create
    assert client.post("/live/token").status_code == 200
    assert seen[0] is CONFIG_LADDER[0][1]
    assert "language_code" not in seen[1]["speech_config"]
    assert set(seen[2]) == {"response_modalities", "system_instruction"}


def test_key_never_in_response_or_logs(client, fake_client, caplog):
    caplog.set_level(logging.DEBUG)
    ok = client.post("/live/token")
    fake_client["tokens"].behaviour = RuntimeError(f"upstream said {FAKE_KEY}")
    bad = client.post("/live/token")
    health = client.get("/live/health")
    for r in (ok, bad, health):
        assert FAKE_KEY not in r.text
        assert FAKE_KEY not in str(dict(r.headers))
    assert caplog.records, "expected log records to inspect"
    for rec in caplog.records:
        assert FAKE_KEY not in rec.getMessage()
        assert FAKE_KEY not in str(rec.__dict__)
    assert "RuntimeError" in caplog.text


def test_live_config_validates_in_sdk():
    """Every ladder rung must construct cleanly as the SDK's own models (no network)."""
    for label, cfg in CONFIG_LADDER:
        parsed = types.CreateAuthTokenConfig.model_validate(
            {"uses": 1, "live_connect_constraints": {"model": MODEL, "config": cfg}}
        )
        assert parsed.live_connect_constraints.model == MODEL, label


def test_system_instruction_is_telugu_only():
    text = load_system_instruction()
    assert "MACHINE DRAFT" not in text and "ENGLISH GLOSS" not in text and "<!--" not in text
    assert "set_emotion" in text and "⟦card:" in text
    assert LIVE_CONFIG["system_instruction"] == text


def test_tool_declarations():
    decls = {d["name"]: d for d in LIVE_CONFIG["tools"][0]["function_declarations"]}
    assert set(decls) == {"set_emotion", "get_family_policies", "get_claim_checklist", "show_card", "open_page"}
    assert {n: d["behavior"] for n, d in decls.items()} == {
        "set_emotion": "NON_BLOCKING", "show_card": "NON_BLOCKING", "open_page": "NON_BLOCKING",
        "get_family_policies": "BLOCKING", "get_claim_checklist": "BLOCKING",
    }
    assert decls["set_emotion"]["parameters"]["properties"]["name"]["enum"] == [
        "neutral", "happy", "reassure", "think", "concern", "sorry", "listening"]
    assert decls["get_claim_checklist"]["parameters"]["properties"]["event"]["enum"] == [
        "crop_loss", "hospital", "death", "livestock"]
    assert decls["open_page"]["parameters"]["properties"]["page"]["enum"] == ["policies", "covered", "dates", "sos"]
    assert "parameters" not in decls["get_family_policies"]
