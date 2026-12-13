"""notification_service: saving notifications (no commit) and emitting them after the commit."""
import logging

from app.models import Notification
from app.models.enums import NotificationType
from app.services.notification_service import NOTIFICATION_EVENT, notification_service
from tests.factories import make_trail, make_user


def _create(user_ids, **kw):
    return notification_service.create_for_users(
        user_ids, type=NotificationType.NEW_TRANSIT, title="Novi prelazak",
        message="Poruka", **kw)


def test_create_for_users_drops_duplicates_and_keeps_order(db_session):
    a, b = make_user(), make_user()
    trail = make_trail(make_user())

    rows = _create([b.id, a.id, b.id, a.id], trail_id=trail.id, data={"transit_id": 1})

    assert [n.user_id for n in rows] == [b.id, a.id]
    assert all(n.id is not None for n in rows)  # flushed
    assert rows[0].to_dict() == {
        "id": rows[0].id, "type": "new_transit", "title": "Novi prelazak", "message": "Poruka",
        "trail_id": trail.id, "data": {"transit_id": 1}, "is_read": False,
        "created_at": rows[0].created_at.isoformat(),
    }


def test_create_for_users_empty_list_returns_empty(db_session):
    assert _create([]) == []
    assert db_session.query(Notification).count() == 0


def test_create_for_users_does_not_commit(db_session):
    user = make_user()
    db_session.commit()

    _create([user.id])
    db_session.rollback()

    assert db_session.query(Notification).count() == 0


def test_emit_sends_each_notification_to_its_user(db_session, emitted):
    a, b = make_user(), make_user()
    rows = _create([a.id, b.id])
    db_session.commit()

    notification_service.emit(rows)

    assert [(c["user_id"], c["event"]) for c in emitted] == [(a.id, NOTIFICATION_EVENT),
                                                            (b.id, NOTIFICATION_EVENT)]
    assert emitted[0]["payload"] == rows[0].to_dict()


def test_emit_failure_is_logged_and_swallowed(db_session, monkeypatch, caplog):
    a, b = make_user(), make_user()
    rows = _create([a.id, b.id])
    db_session.commit()
    sent = []

    def flaky_emit(user_id, event, payload):
        if user_id == a.id:
            raise RuntimeError("socket down")
        sent.append(user_id)

    monkeypatch.setattr("app.services.notification_service.emit_to_user", flaky_emit)

    with caplog.at_level(logging.ERROR, logger="app.services.notification_service"):
        notification_service.emit(rows)  # must not raise

    assert sent == [b.id]  # the failure does not stop the remaining emits
    assert f"Failed to emit notification {rows[0].id}" in caplog.text
