"""Author-role submission, history and real-time delivery."""

import pytest
from redis.exceptions import ConnectionError

from app.extensions import socketio
from app.models.enums import RoleRequestStatus
from app.models.user import RoleRequest
from app.utils.auth import issue_token


@pytest.mark.parametrize("method,path", [
    ("POST", "/api/role-requests"),
    ("GET", "/api/role-requests/me"),
])
def test_role_requests_require_login(client, method, path):
    assert client.open(path, method=method).status_code == 401


@pytest.mark.parametrize("account", ["author", "admin"])
def test_only_hikers_can_submit(client, request, account, auth_headers):
    response = client.post("/api/role-requests", headers=auth_headers(request.getfixturevalue(account)))
    assert response.status_code == 403


def test_submission_emits_to_admins_once(app, client, user, admin, auth_headers):
    headers = auth_headers(user)
    user_id = user.id
    admin_token, hiker_token = issue_token(admin), issue_token(user)
    admin_socket = socketio.test_client(app, auth={"token": admin_token})
    hiker_socket = socketio.test_client(app, auth={"token": hiker_token})
    try:
        response = client.post("/api/role-requests", headers=headers)
        assert response.status_code == 201
        payload = response.json
        assert payload["user"]["id"] == user_id
        assert payload["status"] == "pending"
        assert payload["decided_at"] is None
        assert payload["rejection_reason"] is None
        event, = admin_socket.get_received()
        assert event["name"] == "role_request:created"
        assert event["args"] == [payload]
        assert hiker_socket.get_received() == []

        assert client.post("/api/role-requests", headers=headers).status_code == 409
        assert admin_socket.get_received() == []
        assert client.get("/api/role-requests/me", headers=headers).json == [payload]
    finally:
        admin_socket.disconnect()
        hiker_socket.disconnect()


def test_history_is_private_and_newest_first(client, user, author, db_session, auth_headers):
    older = RoleRequest(user_id=user.id, status=RoleRequestStatus.REJECTED, rejection_reason="Razlog")
    other = RoleRequest(user_id=author.id, status=RoleRequestStatus.REJECTED, rejection_reason="Drugi")
    db_session.add_all([older, other])
    db_session.commit()
    older_id = older.id
    headers = auth_headers(user)

    submitted = client.post("/api/role-requests", headers=headers)
    assert submitted.status_code == 201
    history = client.get("/api/role-requests/me", headers=headers)
    assert history.status_code == 200
    assert [row["id"] for row in history.json] == [submitted.json["id"], older_id]
    assert history.json[1]["rejection_reason"] == "Razlog"


def test_socket_failure_does_not_undo_request(client, user, auth_headers, monkeypatch):
    def unavailable(*args):
        raise ConnectionError("Redis pub/sub unavailable")

    monkeypatch.setattr("app.services.role_request_service.emit_to_admins", unavailable)
    headers = auth_headers(user)
    submitted = client.post("/api/role-requests", headers=headers)
    assert submitted.status_code == 201
    assert client.get("/api/role-requests/me", headers=headers).json == [submitted.json]
