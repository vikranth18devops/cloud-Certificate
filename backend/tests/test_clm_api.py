import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.seed import seed_database


@pytest.fixture()
def client(tmp_path):
    db_path = tmp_path / "test_clm.db"
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    seed_database(db)
    db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_health_and_overview(client: TestClient):
    assert client.get("/health").status_code == 200
    res = client.get("/api/v1/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["total_certificates"] >= 14
    assert data["expired_certificates"] >= 1
    assert data["expiring_in_30_days"] >= 3
    assert len(data["provider_distribution"]) >= 4
    assert len(data["critical_alerts"]) >= 1


def test_certificate_inventory_and_detail(client: TestClient):
    res = client.get("/api/v1/certificates?provider=Azure")
    assert res.status_code == 200
    certs = res.json()
    assert len(certs) >= 3
    assert all(c["cloud_provider"] == "Azure" for c in certs)

    detail = client.get(f"/api/v1/certificates/{certs[0]['id']}")
    assert detail.status_code == 200
    d = detail.json()
    assert "private_key_storage_ref" in d
    assert "BEGIN PRIVATE KEY" not in str(d)
    assert len(d["deployments"]) >= 1


def test_register_and_validate_certificate(client: TestClient):
    payload = {
        "name": "api-new-service",
        "common_name": "new.cloudsecops.com",
        "sans": ["new.cloudsecops.com", "alt.cloudsecops.com"],
        "cloud_provider": "AWS",
        "environment": "Prod",
        "days_valid": 180,
    }
    created = client.post("/api/v1/certificates", json=payload)
    assert created.status_code == 201
    cert_id = created.json()["id"]

    val = client.post(f"/api/v1/certificates/{cert_id}/validate")
    assert val.status_code == 200
    assert val.json()["status"] == "validated"


def test_renewal_workflow_execute_and_rollback(client: TestClient):
    certs = client.get("/api/v1/certificates").json()
    target = next(c for c in certs if c["days_remaining"] < 30)

    init_res = client.post(
        "/api/v1/renewals",
        json={
            "certificate_id": target["id"],
            "requested_by": "test-sre@cloudsecops360.io",
            "requires_human_approval": True,
        },
    )
    assert init_res.status_code == 201
    renewal = init_res.json()
    assert renewal["stage"] == "pending_approval"

    exec_res = client.post(
        f"/api/v1/renewals/{renewal['id']}/approve-execute",
        json={"actor": "test-approver@cloudsecops360.io"},
    )
    assert exec_res.status_code == 200
    completed = exec_res.json()
    assert completed["stage"] == "completed"
    assert completed["new_thumbprint"] is not None
    assert completed["verified_targets"] >= 1

    rb_res = client.post(
        f"/api/v1/renewals/{renewal['id']}/rollback",
        json={"actor": "test-approver@cloudsecops360.io"},
    )
    assert rb_res.status_code == 200
    assert rb_res.json()["stage"] == "rolled_back"


def test_operations_endpoints(client: TestClient):
    assert client.get("/api/v1/alerts").status_code == 200
    assert client.get("/api/v1/alerts/thresholds").status_code == 200
    assert client.get("/api/v1/security/findings").status_code == 200
    assert client.get("/api/v1/discovery/accounts").status_code == 200
    assert client.post("/api/v1/discovery/sync", json={"provider": "Azure"}).status_code == 200
    assert client.get("/api/v1/applications").status_code == 200
    assert client.get("/api/v1/issuers").status_code == 200
    policies = client.get("/api/v1/policies").json()
    assert len(policies) == 8
    assert client.patch(f"/api/v1/policies/{policies[0]['id']}", json={"enabled": False}).status_code == 200
    assert client.get("/api/v1/audit-logs").status_code == 200


def test_mock_data_toggle_and_azure_auth_validation(client: TestClient):
    cfg = client.get("/api/v1/settings").json()
    assert cfg["mock_data_enabled"] is True
    assert cfg["azure_auth_enabled"] is False

    # Disable mock data -> inventory becomes 0 until live discovery/auth runs
    res_off = client.patch("/api/v1/settings/mock-data", json={"enabled": False})
    assert res_off.status_code == 200
    assert res_off.json()["mock_data_enabled"] is False
    ov_off = client.get("/api/v1/overview").json()
    assert ov_off["total_certificates"] == 0
    assert len(client.get("/api/v1/certificates").json()) == 0

    # Re-enable mock data -> seeded certificates return
    res_on = client.patch("/api/v1/settings/mock-data", json={"enabled": True})
    assert res_on.status_code == 200
    assert client.get("/api/v1/overview").json()["total_certificates"] >= 14

    # Missing service principal credentials should cleanly return 400
    bad_auth = client.post(
        "/api/v1/azure/authenticate",
        json={"auth_method": "service_principal", "tenant_id": "t1"},
    )
    assert bad_auth.status_code == 400

    # Missing email/password credentials should cleanly return 400
    bad_pw = client.post(
        "/api/v1/azure/authenticate",
        json={"auth_method": "email_password", "email": "user@contoso.com"},
    )
    assert bad_pw.status_code == 400


def test_eight_automations_pipeline(client: TestClient):
    rules = client.get("/api/v1/automations/rules").json()
    assert len(rules) == 8
    caps = {r["capability"] for r in rules}
    assert caps == {
        "discover_ssl",
        "monitor_expiry",
        "identify_invalid",
        "track_issuer_validity",
        "send_notifications",
        "create_tickets",
        "automate_approved_renewals",
        "verify_post_renewal",
    }

    # Toggle a rule off & back on
    toggled = client.patch(f"/api/v1/automations/rules/{rules[0]['id']}", json={"enabled": False})
    assert toggled.status_code == 200
    assert toggled.json()["enabled"] is False
    client.patch(f"/api/v1/automations/rules/{rules[0]['id']}", json={"enabled": True})

    # Run all 8 automations end-to-end
    runs = client.post("/api/v1/automations/run-all")
    assert runs.status_code == 200
    assert len(runs.json()) == 8

    # Verify tickets, notifications, issuer-validity, and run history populated
    assert len(client.get("/api/v1/automations/tickets").json()) >= 1
    assert len(client.get("/api/v1/automations/notifications").json()) >= 1
    assert len(client.get("/api/v1/automations/issuer-validity").json()) >= 14
    assert len(client.get("/api/v1/automations/runs").json()) >= 8


