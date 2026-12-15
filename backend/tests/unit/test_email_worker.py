"""Durable email jobs and the SMTP boundary."""

from datetime import timedelta
from smtplib import SMTPServerDisconnected
from unittest.mock import MagicMock

import pytest

from app.models.base import utcnow
from app.models.user import RoleDecisionEmail, RoleRequest
from app.workers.email_worker import process_one


@pytest.fixture
def smtp(app, monkeypatch):
    config = {"MAIL_SERVER": "smtp.example.test", "MAIL_PORT": 587, "MAIL_FROM": "traily@example.test",
              "MAIL_USE_TLS": True, "MAIL_USERNAME": "worker", "MAIL_PASSWORD": "test-password"}
    for key, value in config.items():
        monkeypatch.setitem(app.config, key, value)
    factory = MagicMock()
    monkeypatch.setattr("app.services.email_service.smtplib.SMTP", factory)
    return factory


@pytest.mark.parametrize("decision,body,expected", [
    ("approve", None, "odobren"),
    ("reject", {"reason": "Potreban je opis."}, "Potreban je opis."),
])
def test_decision_queues_email_for_worker(client, db_session, admin, user, auth_headers, smtp,
                                          decision, body, expected):
    role_request = RoleRequest(user_id=user.id)
    db_session.add(role_request)
    db_session.commit()
    request_id = role_request.id
    response = client.post(f"/api/admin/role-requests/{request_id}/{decision}",
                           headers=auth_headers(admin), json=body)
    assert response.status_code == 200
    smtp.assert_not_called()
    assert db_session.get(RoleDecisionEmail, request_id) is not None

    assert process_one() is True
    assert process_one() is False
    smtp.assert_called_once_with("smtp.example.test", 587, timeout=10)
    connection = smtp.return_value.__enter__.return_value
    connection.starttls.assert_called_once()
    connection.login.assert_called_once_with("worker", "test-password")
    connection.send_message.assert_called_once()
    message = connection.send_message.call_args.args[0]
    assert message["To"] == user.email
    assert expected in message.get_content()
    assert db_session.get(RoleDecisionEmail, request_id) is None


def test_failed_smtp_delivery_is_rescheduled(client, db_session, admin, user, auth_headers, smtp):
    role_request = RoleRequest(user_id=user.id)
    db_session.add(role_request)
    db_session.commit()
    request_id = role_request.id
    response = client.post(f"/api/admin/role-requests/{request_id}/approve", headers=auth_headers(admin))
    assert response.status_code == 200
    send_message = smtp.return_value.__enter__.return_value.send_message
    send_message.side_effect = SMTPServerDisconnected("mail server disconnected")

    assert process_one() is True
    job = db_session.get(RoleDecisionEmail, request_id)
    assert job.next_attempt_at > utcnow()
    assert process_one() is False
    send_message.assert_called_once()

    job.next_attempt_at = utcnow() - timedelta(seconds=1)
    db_session.commit()
    send_message.side_effect = None
    assert process_one() is True
    assert send_message.call_count == 2
    assert db_session.get(RoleDecisionEmail, request_id) is None
