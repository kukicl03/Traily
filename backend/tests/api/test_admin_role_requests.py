"""Administrator review and decisions for author-role requests."""

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest

from app.extensions import db, socketio
from app.models.enums import Role, RoleRequestStatus
from app.models.notification import Notification
from app.models.user import RoleDecisionEmail, RoleRequest
from app.utils.auth import issue_token
from tests.factories import make_user


@pytest.fixture
def pending(user, db_session):
    role_request = RoleRequest(user_id=user.id)
    db_session.add(role_request)
    db_session.commit()
    return role_request


@pytest.mark.parametrize("method,suffix", [
    ("GET", ""), ("POST", "/1/approve"), ("POST", "/1/reject"),
])
def test_role_review_requires_admin(client, user, auth_headers, method, suffix):
    path = f"/api/admin/role-requests{suffix}"
    assert client.open(path, method=method).status_code == 401
    assert client.open(path, method=method, headers=auth_headers(user)).status_code == 403


def test_admin_role_list_filters_and_paginates(client, admin, user, pending, db_session, auth_headers):
    other = make_user()
    newer = RoleRequest(user_id=other.id)
    rejected = RoleRequest(user_id=user.id, status=RoleRequestStatus.REJECTED, rejection_reason="Razlog")
    db_session.add_all([newer, rejected])
    db_session.commit()
    headers = auth_headers(admin)
    path = "/api/admin/role-requests"

    page = client.get(f"{path}?per_page=1", headers=headers)
    assert page.status_code == 200
    assert page.json == {"items": [newer.to_dict()], "page": 1, "per_page": 1, "total": 2}
    assert client.get(f"{path}?page=2&per_page=1", headers=headers).json["items"] == [pending.to_dict()]
    assert client.get(f"{path}?status=rejected", headers=headers).json["items"] == [rejected.to_dict()]
    invalid = client.get(f"{path}?status=other", headers=headers)
    assert invalid.status_code == 400
    assert "status" in invalid.json["error"]["fields"]


def test_approval_changes_role_and_publishes_saved_decision(app, client, admin, user, pending, auth_headers):
    user_id, admin_id, request_id = user.id, admin.id, pending.id
    admin_headers, user_headers = auth_headers(admin), auth_headers(user)
    admin_token, user_token = issue_token(admin), issue_token(user)
    admin_socket = socketio.test_client(app, auth={"token": admin_token})
    user_socket = socketio.test_client(app, auth={"token": user_token})
    try:
        response = client.post(f"/api/admin/role-requests/{request_id}/approve", headers=admin_headers)
        assert response.status_code == 200
        assert response.json["status"] == "approved"
        assert response.json["decided_at"]
        assert response.json["rejection_reason"] is None
        assert db.session.get(RoleRequest, request_id).decided_by_id == admin_id
        assert db.session.get(RoleDecisionEmail, request_id) is not None
        assert client.get("/api/auth/me", headers=user_headers).json["role"] == "author"
        assert client.post("/api/role-requests", headers=user_headers).status_code == 403

        notification = db.session.scalar(db.select(Notification).where(Notification.user_id == user_id))
        assert notification.data == {"status": "approved", "rejection_reason": None}
        admin_event, = admin_socket.get_received()
        user_event, = user_socket.get_received()
        assert (admin_event["name"], admin_event["args"]) == ("role_request:updated", [response.json])
        assert (user_event["name"], user_event["args"]) == ("notification", [notification.to_dict()])
    finally:
        admin_socket.disconnect()
        user_socket.disconnect()


@pytest.mark.parametrize("reason", [None, "   ", 42, "Neispravno\x00"])
def test_rejection_requires_valid_reason(client, admin, pending, auth_headers, reason):
    response = client.post(f"/api/admin/role-requests/{pending.id}/reject",
                           headers=auth_headers(admin), json={"reason": reason})
    assert response.status_code == 400
    assert "reason" in response.json["error"]["fields"]
    assert pending.status == RoleRequestStatus.PENDING
    assert db.session.get(RoleDecisionEmail, pending.id) is None


def test_rejection_saves_reason_and_preserves_hiker_role(client, admin, user, pending, auth_headers):
    headers = auth_headers(admin)
    base = f"/api/admin/role-requests/{pending.id}"
    response = client.post(f"{base}/reject", headers=headers, json={"reason": "  Potreban opis.  "})
    assert response.status_code == 200
    assert response.json["status"] == "rejected"
    assert response.json["rejection_reason"] == "Potreban opis."
    assert user.role == Role.HIKER
    notification = db.session.scalar(db.select(Notification).where(Notification.user_id == user.id))
    assert notification.data == {"status": "rejected", "rejection_reason": "Potreban opis."}
    assert db.session.get(RoleDecisionEmail, pending.id) is not None
    assert client.post(f"{base}/approve", headers=headers).status_code == 409
    assert client.post("/api/role-requests", headers=auth_headers(user)).status_code == 201


def test_missing_role_request_returns_not_found(client, admin, auth_headers):
    assert client.post("/api/admin/role-requests/1/approve", headers=auth_headers(admin)).status_code == 404


def test_only_one_concurrent_decision_commits(app, admin, pending, db_session, auth_headers):
    request_id = pending.id
    second_admin = make_user(role=Role.ADMIN)
    db_session.commit()
    first_headers, second_headers = auth_headers(admin), auth_headers(second_admin)
    start = Barrier(2)

    def decide(path, headers, body):
        start.wait(timeout=10)
        return app.test_client().post(f"/api/admin/role-requests/{request_id}/{path}",
                                      headers=headers, json=body).status_code

    with ThreadPoolExecutor(max_workers=2) as executor:
        approval = executor.submit(decide, "approve", first_headers, None)
        rejection = executor.submit(decide, "reject", second_headers, {"reason": "Potreban opis."})
        assert sorted((approval.result(), rejection.result())) == [200, 409]

    assert len(db_session.scalars(db.select(Notification)).all()) == 1
    assert len(db_session.scalars(db.select(RoleDecisionEmail)).all()) == 1
