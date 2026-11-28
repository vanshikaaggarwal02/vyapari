from fastapi.testclient import TestClient
from app import app
import pytest

client = TestClient(app)


@pytest.fixture(autouse=True)
def restore_seed_data():
    client.post("/api/demo/reset")


def test_health_shows_demo_mode_without_keys():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["ok"] is True


def test_snapshot_has_seeded_business_data():
    response = client.get("/api/snapshot")
    assert response.status_code == 200
    data = response.json()
    assert data["business"]["name"] == "Fix & Go Mobile Care"
    assert {"Amit Sharma", "Rahul Verma", "Priya Nair"}.issubset({c["name"] for c in data["customers"]})


def test_enquiry_creates_customer_and_booking_request():
    response = client.post("/api/enquiries", json={"name": "Test Guest", "phone": "+91 90000 11122", "service": "Screen repair", "description": "Cracked phone screen", "location": "12th Main, near Metro station"})
    assert response.status_code == 200
    assert "snapshot" not in response.json()
    snap = client.get("/api/snapshot").json()
    assert any(j["customer"] == "Test Guest" and j["status"] == "Booking requested" for j in snap["jobs"])


def test_customer_creation_is_persisted():
    response = client.post("/api/customers", json={"name": "New Customer", "phone": "+91 91111 22222", "area": "Jayanagar"})
    assert response.status_code == 200
    assert any(c["name"] == "New Customer" for c in response.json()["snapshot"]["customers"])


def test_followup_can_be_created_and_completed():
    response = client.post("/api/followups", json={"customer": "Amit Sharma", "message": "Call about repair warranty", "due": "2026-11-29"})
    assert response.status_code == 200
    item = next(f for f in response.json()["snapshot"]["followups"] if f["message"] == "Call about repair warranty")
    done = client.post(f"/api/followups/{item['id']}/done")
    assert done.status_code == 200
    assert next(f for f in done.json()["snapshot"]["followups"] if f["id"] == item["id"])["done"] is True


def test_followup_voice_action_requires_confirmation():
    preview = client.post("/api/assistant", json={"text": "Priya ko kal payment ke liye reminder bhejna"})
    assert preview.status_code == 200
    action = preview.json()["action"]
    assert action["intent"] == "create_followup"
    assert preview.json()["needs_confirmation"] is True
    done = client.post("/api/assistant", json={"text": "Confirm this reminder", "confirm": True, "pending_action": action})
    assert done.status_code == 200
    assert any(f["customer"] == "Priya Nair" and "reminder bhejna" in f["message"] for f in done.json()["snapshot"]["followups"])


def test_unknown_booking_customer_is_clarified():
    response = client.post("/api/assistant", json={"text": "Kal electrician ka appointment laga do"})
    assert response.status_code == 200
    assert response.json()["action"]["intent"] == "clarify"
    assert response.json().get("needs_confirmation") is not True


def test_owner_command_requires_confirmation_then_updates_records():
    preview = client.post("/api/assistant", json={"text": "Amit phone repair complete ho gaya aur 1500 rupees paid"})
    assert preview.status_code == 200
    data = preview.json()
    assert data["needs_confirmation"] is True
    assert data["action"]["intent"] == "complete_job"
    result = client.post("/api/assistant", json={"text": "Confirm this action", "confirm": True, "pending_action": data["action"]})
    assert result.status_code == 200
    updated = next(j for j in result.json()["snapshot"]["jobs"] if j["id"] == data["action"]["job_id"])
    assert updated["status"] == "Completed"
    assert updated["paid"] == 3500


def test_hinglish_payment_amount_is_parsed():
    preview = client.post("/api/assistant", json={"text": "Amit ka kaam complete hua, 500 rupaye mil gaye"})
    assert preview.status_code == 200
    assert preview.json()["action"]["amount"] == 500


def test_invalid_job_status_is_rejected():
    snap = client.get("/api/snapshot").json()
    response = client.post(f"/api/jobs/{snap['jobs'][0]['id']}/status", json={"status": "magically done"})
    assert response.status_code == 422


def test_partial_payment_is_recorded_against_selected_job():
    snap = client.get("/api/snapshot").json()
    amit_job = next(j for j in snap["jobs"] if j["customer"] == "Amit Sharma")
    response = client.post(f"/api/jobs/{amit_job['id']}/payment", json={"amount": 500})
    assert response.status_code == 200
    updated = next(j for j in response.json()["snapshot"]["jobs"] if j["id"] == amit_job["id"])
    assert updated["paid"] == amit_job["paid"] + 500
    assert updated["pending"] == amit_job["pending"] - 500


def test_payment_cannot_exceed_selected_jobs_balance():
    snap = client.get("/api/snapshot").json()
    amit_job = next(j for j in snap["jobs"] if j["customer"] == "Amit Sharma")
    response = client.post(f"/api/jobs/{amit_job['id']}/payment", json={"amount": amit_job["pending"] + 1})
    assert response.status_code == 422


def test_owner_data_requires_access_code_when_configured(monkeypatch):
    import uuid
    monkeypatch.setenv("OWNER_ACCESS_CODE", "a-long-test-access-code")
    assert client.get("/api/snapshot").status_code == 401
    email = f"admin-{uuid.uuid4()}@example.com"
    registered = client.post("/api/auth/register", json={"email": email, "password": "a-strong-test-password", "setup_code": "a-long-test-access-code"})
    assert registered.status_code == 200
    login = client.post("/api/auth/login", json={"email": email, "password": "a-strong-test-password"})
    assert login.status_code == 200
    assert client.get("/api/snapshot", headers={"Authorization": f"Bearer {login.json()['access_token']}"}).status_code == 200


def test_customer_enquiries_remain_public_when_owner_access_is_enabled(monkeypatch):
    monkeypatch.setenv("OWNER_ACCESS_CODE", "a-long-test-access-code")
    response = client.post("/api/enquiries", json={"name": "Public Guest", "phone": "+91 90000 11122", "service": "Screen repair", "description": "Cracked phone screen", "location": "12th Main, near Metro station"})
    assert response.status_code == 200
    assert "snapshot" not in response.json()
