import os
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import inspect

os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["ENVIRONMENT"] = "development"

from app.db.base import Base
from app.db.seed import seed_database
from app.db.session import AsyncSessionLocal, engine
from app.main import app
from app.providers import openai_client


@pytest.fixture(autouse=True)
async def setup_test_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as db:
        await seed_database(db)
    yield


@pytest.mark.asyncio
async def test_required_database_tables_exist():
    async with engine.connect() as conn:
        table_names = await conn.run_sync(lambda sync_conn: inspect(sync_conn).get_table_names())
    required = {
        "users",
        "sessions",
        "conversations",
        "speech_metrics",
        "feedback",
        "session_reports",
        "progress",
    }
    assert required.issubset(set(table_names)), f"Missing tables: {required - set(table_names)}"


@pytest.mark.asyncio
async def test_no_fake_ai_replies_when_openai_unconfigured(monkeypatch):
    monkeypatch.setattr(openai_client.openai_provider, "_client", None)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg = await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Neha Rao",
                "email": "neha@example.com",
                "password": "StrongPassword123!",
            },
        )
        headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}
        sess = await client.post(
            "/api/v1/sessions",
            headers=headers,
            json={"mode_slug": "daily_conversation", "topic": "AI Ethics"},
        )
        session_id = sess.json()["id"]

        res = await client.post(
            "/api/v1/conversations/messages",
            headers=headers,
            json={"session_id": session_id, "text": "Hello coach!", "auto_reply": True},
        )
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "openai_not_configured"


@pytest.mark.asyncio
async def test_full_backend_api_lifecycle(monkeypatch):
    # Inject a deterministic OpenAI transport stub strictly inside this test
    class _StubClient:
        pass

    async def _fake_stream(self, system_prompt, messages, temperature=0.7, max_tokens=160):
        yield "That is a clear perspective. "
        yield "What real-world example best supports your point?"

    monkeypatch.setattr(openai_client.openai_provider, "_client", _StubClient())
    monkeypatch.setattr(openai_client.OpenAIProvider, "stream_chat", _fake_stream)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Health + Security headers middleware
        r = await client.get("/api/v1/health")
        assert r.status_code == 200
        assert r.headers.get("x-content-type-options") == "nosniff"
        assert r.headers.get("x-frame-options") == "DENY"

        # 2. Protected route rejects unauthenticated access
        unauth = await client.get("/api/v1/dashboard/summary")
        assert unauth.status_code == 401

        # 3. Register + Login
        reg = await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Aarav Sharma",
                "email": "aarav@example.com",
                "password": "StrongPassword123!",
            },
        )
        assert reg.status_code == 201
        login_res = await client.post(
            "/api/v1/auth/login",
            json={"email": "aarav@example.com", "password": "StrongPassword123!"},
        )
        assert login_res.status_code == 200
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        # 4. User settings update
        settings_upd = await client.patch(
            "/api/v1/users/me/settings",
            headers=headers,
            json={"preferred_voice": "nova", "coaching_style": "direct", "speech_rate": 1.1},
        )
        assert settings_upd.status_code == 200
        assert settings_upd.json()["preferred_voice"] == "nova"

        # 5. Dashboard summary
        dash = await client.get("/api/v1/dashboard/summary", headers=headers)
        assert dash.status_code == 200
        assert len(dash.json()["practice_modes"]) == 6

        # 6. Practice session + Conversations + SpeechMetrics persistence
        sess = await client.post(
            "/api/v1/sessions",
            headers=headers,
            json={"mode_slug": "daily_conversation", "topic": "AI in Education"},
        )
        assert sess.status_code == 201
        session_id = sess.json()["id"]

        conv_post = await client.post(
            "/api/v1/conversations/messages",
            headers=headers,
            json={
                "session_id": session_id,
                "text": "I believe artificial intelligence creates a nuanced, um, measurable impact on personalized learning.",
                "duration_ms": 6000,
                "auto_reply": True,
            },
        )
        assert conv_post.status_code == 201
        assert "real-world example" in conv_post.json()["ai_message"]["content"]

        conv_get = await client.get(f"/api/v1/conversations/{session_id}", headers=headers)
        assert conv_get.status_code == 200
        assert len(conv_get.json()["messages"]) >= 3
        assert len(conv_get.json()["speech_metrics"]) == 1
        assert conv_get.json()["speech_metrics"][0]["filler_word_count"] == 1

        # 7. Group discussion REST API: controlled turn-taking -> dynamic -> 7 GD metrics
        gd_topics = await client.get("/api/v1/group-discussions/topics", headers=headers)
        assert gd_topics.status_code == 200
        gd = await client.post(
            "/api/v1/group-discussions",
            headers=headers,
            json={"gd_topic_id": gd_topics.json()[0]["id"]},
        )
        assert gd.status_code == 201
        gd_id = gd.json()["id"]

        # Turn 1 -> AI Opponent (controlled counterargument)
        t1 = await client.post(
            f"/api/v1/group-discussions/{gd_id}/turns",
            headers=headers,
            json={"text": "Artificial intelligence helps students learn faster because feedback is instant."},
        )
        assert t1.status_code == 200
        assert t1.json()["turn_state"]["speaker_key"] == "ai_opponent"
        assert t1.json()["turn_state"]["is_dynamic"] is False

        # Turn 2 -> AI Moderator (controlled synthesis & turn management)
        t2 = await client.post(
            f"/api/v1/group-discussions/{gd_id}/turns",
            headers=headers,
            json={"text": "However, human mentors remain crucial for empathy and ethical judgment."},
        )
        assert t2.status_code == 200
        assert t2.json()["turn_state"]["speaker_key"] == "ai_moderator"
        assert t2.json()["turn_state"]["is_dynamic"] is False

        # Turn 3 -> Dynamic context-aware routing
        t3 = await client.post(
            f"/api/v1/group-discussions/{gd_id}/turns",
            headers=headers,
            json={"text": "I disagree with the opponent concern because training programs can bridge the gap."},
        )
        assert t3.status_code == 200
        assert t3.json()["turn_state"]["is_dynamic"] is True

        gd_end = await client.post(
            f"/api/v1/group-discussions/{gd_id}/end",
            headers=headers,
            json={"actual_duration_sec": 360},
        )
        assert gd_end.status_code == 200
        gd_rep = await client.get(f"/api/v1/reports/{gd_id}", headers=headers)
        assert gd_rep.status_code == 200
        gd_metrics = gd_rep.json()["gd_metrics"]
        assert gd_metrics is not None
        for key in (
            "participation_score",
            "argument_quality_score",
            "clarity_score",
            "vocabulary_score",
            "fluency_score",
            "relevance_score",
            "response_quality_score",
        ):
            assert 45 <= gd_metrics[key] <= 100

        # 8. End session -> generates SessionReport + Feedback + Progress
        end_res = await client.post(
            f"/api/v1/sessions/{session_id}/end",
            headers=headers,
            json={"actual_duration_sec": 300},
        )
        assert end_res.status_code == 200
        assert end_res.json()["report_ready"] is True

        # 9. Retrieve Report & PDF (student info, explanations, personalized tips, honest pronunciation)
        rep = await client.get(f"/api/v1/reports/{session_id}", headers=headers)
        assert rep.status_code == 200
        rep_json = rep.json()
        assert rep_json["student_name"] == "Aarav Sharma"
        assert rep_json["student_email"] == "aarav@example.com"
        assert rep_json["is_incomplete"] is False
        assert rep_json["pronunciation_available"] is False
        assert "grammar" in rep_json["score_explanations"]
        assert len(rep_json["strengths"]) == 3
        assert len(rep_json["improvements"]) == 3
        assert len(rep_json["tips"]) == 3

        pdf = await client.get(f"/api/v1/reports/{session_id}/pdf", headers=headers)
        assert pdf.status_code == 200
        assert pdf.content[:4] == b"%PDF"

        # 10. Progress & Analysis overview (both GD + Voice session completed + comparison)
        prog = await client.get("/api/v1/progress/overview?range_days=7", headers=headers)
        assert prog.status_code == 200
        assert prog.json()["current_streak"] == 1
        assert prog.json()["total_sessions"] == 2
        assert len(prog.json()["performance_comparison"]) == 5

        analysis = await client.get("/api/v1/analysis/overview", headers=headers)
        assert analysis.status_code == 200
        assert analysis.json()["total_sessions_analyzed"] == 2


@pytest.mark.asyncio
async def test_communication_analysis_example_and_guardrails():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg = await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Kiran Patel",
                "email": "kiran@example.com",
                "password": "StrongPassword123!",
            },
        )
        headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

        # 1. Exact grammar example with NO audio confidence -> must NOT invent pronunciation score
        res = await client.post(
            "/api/v1/analysis/turn",
            headers=headers,
            json={
                "text": "AI help people and it make our work easy.",
                "topic": "AI in everyday work",
                "duration_ms": 4000,
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["corrected_sentence"] == "AI helps people and makes our work easier."
        assert body["did_well"]
        assert body["needs_improvement"]
        assert body["actionable_suggestion"]
        assert body["better_structure"]
        assert "transcript_analysis" in body and "audio_analysis" in body
        # Exact WPM: 9 words / (4000 / 60000) = 135.0 WPM
        assert body["audio_analysis"]["speaking_speed_wpm"] == 135.0
        # Honest guardrail: pronunciation must NOT be invented
        assert body["audio_analysis"]["pronunciation_assessment"]["available"] is False
        assert body["audio_analysis"]["pronunciation_assessment"]["score"] is None

        # 2. All 5 required filler phrases detected + real confidence surfaced when provided
        res2 = await client.post(
            "/api/v1/analysis/turn",
            headers=headers,
            json={
                "text": "Um uh actually basically you know teamwork matters for teamwork success.",
                "topic": "Teamwork",
                "duration_ms": 6000,
                "stt_confidence": 0.92,
                "pause_count": 2,
            },
        )
        assert res2.status_code == 200
        b2 = res2.json()
        fillers = b2["transcript_analysis"]["filler_words"]["breakdown"]
        for expected in ("um", "uh", "actually", "basically", "you know"):
            assert fillers.get(expected) == 1
        assert b2["transcript_analysis"]["repeated_words"].get("teamwork") == 2
        assert b2["audio_analysis"]["pronunciation_assessment"]["available"] is True
        assert b2["audio_analysis"]["pronunciation_assessment"]["score"] == 92


@pytest.mark.asyncio
async def test_incomplete_session_report_handled_gracefully():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        reg = await client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Riya Sen",
                "email": "riya@example.com",
                "password": "StrongPassword123!",
            },
        )
        headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}
        sess = await client.post(
            "/api/v1/sessions",
            headers=headers,
            json={"mode_slug": "daily_conversation", "topic": "Quick check"},
        )
        sid = sess.json()["id"]
        await client.post(f"/api/v1/sessions/{sid}/end", headers=headers, json={"actual_duration_sec": 15})
        rep = await client.get(f"/api/v1/reports/{sid}", headers=headers)
        assert rep.status_code == 200
        assert rep.json()["is_incomplete"] is True
        assert rep.json()["score_tier"] == "Incomplete Session"
        assert rep.json()["overall_score"] == 0
