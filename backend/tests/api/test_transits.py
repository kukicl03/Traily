"""Transits (trail crossing log), API.md section 7."""
from datetime import date, timedelta

import pytest
from sqlalchemy import text

from app.extensions import db, socketio
from app.models import Notification, Transit
from tests.factories import make_follow, make_trail, make_transit, make_user

TOMORROW = object()  # sentinel: resolved to tomorrow's date inside the test, not at collection


def _past():
    return (date.today() - timedelta(days=3)).isoformat()
TRANSIT_KEYS = {"id", "trail_id", "trail_name", "user", "date", "duration_minutes",
                "distance_km", "weather", "image_url", "created_at"}


def _body(**kw):
    body = {"date": _past(), "duration_minutes": 315, "distance_km": 14.2, "weather": "sunny"}
    body.update(kw)
    return body


@pytest.fixture
def trail(db_session, author):
    t = make_trail(author)
    db_session.commit()
    return t


# --- GET /trails/<id>/transits ----------------------------------------------------------

def test_list_trail_transits_with_record(client, db_session, trail, user, author):
    slow = make_transit(trail, user, duration_minutes=400, date=date(2026, 6, 1))
    fast = make_transit(trail, author, duration_minutes=250, date=date(2026, 5, 1))
    tie_later = make_transit(trail, user, duration_minutes=250, date=date(2026, 7, 1))
    make_transit(make_trail(author), user, duration_minutes=10)  # other trail, ignored
    db_session.commit()

    response = client.get(f"/api/trails/{trail.id}/transits")

    assert response.status_code == 200
    body = response.json
    assert body["total"] == 3
    # Newest first.
    assert [t["id"] for t in body["items"]] == [tie_later.id, slow.id, fast.id]
    assert set(body["items"][0]) == TRANSIT_KEYS
    assert body["items"][0]["trail_name"] == trail.name
    assert body["items"][0]["user"]["id"] == user.id
    # Record = smallest duration, ties go to the earliest date.
    assert body["record"]["id"] == fast.id


def test_list_trail_transits_empty_has_null_record(client, trail):
    body = client.get(f"/api/trails/{trail.id}/transits").json

    assert body["items"] == []
    assert body["total"] == 0
    assert body["record"] is None


def test_list_trail_transits_pagination(client, db_session, trail, user):
    for day in range(1, 6):
        make_transit(trail, user, date=date(2026, 3, day))
    db_session.commit()

    body = client.get(f"/api/trails/{trail.id}/transits?page=2&per_page=2").json

    assert (body["page"], body["per_page"], body["total"]) == (2, 2, 5)
    assert [t["date"] for t in body["items"]] == ["2026-03-03", "2026-03-02"]


def test_list_trail_transits_unknown_trail_is_404(client):
    assert client.get("/api/trails/999999/transits").status_code == 404


# --- GET /users/me/transits -------------------------------------------------------------

def test_my_transits_only_mine(client, db_session, trail, user, author, auth_headers):
    mine = make_transit(trail, user)
    make_transit(trail, author)
    db_session.commit()

    response = client.get("/api/users/me/transits", headers=auth_headers(user))

    assert response.status_code == 200
    assert [t["id"] for t in response.json["items"]] == [mine.id]
    assert response.json["total"] == 1


def test_my_transits_requires_login(client):
    response = client.get("/api/users/me/transits")

    assert response.status_code == 401
    assert response.json["error"]["code"] == "UNAUTHORIZED"


# --- POST /trails/<id>/transits ---------------------------------------------------------

def test_create_transit(client, trail, user, auth_headers, emitted):
    past = _past()
    response = client.post(f"/api/trails/{trail.id}/transits", headers=auth_headers(user),
                           json=_body(date=past, image_url="https://img.test/a.jpg"))

    assert response.status_code == 201
    body = response.json
    assert set(body) == TRANSIT_KEYS
    assert body["trail_id"] == trail.id
    assert body["user"]["id"] == user.id
    assert (body["date"], body["duration_minutes"], body["distance_km"], body["weather"],
            body["image_url"]) == (past, 315, 14.2, "sunny", "https://img.test/a.jpg")
    assert db.session.get(Transit, body["id"]) is not None


def test_create_transit_today_is_allowed(client, trail, user, auth_headers, emitted):
    response = client.post(f"/api/trails/{trail.id}/transits", headers=auth_headers(user),
                           json=_body(date=date.today().isoformat()))

    assert response.status_code == 201


def test_create_transit_requires_login(client, trail):
    response = client.post(f"/api/trails/{trail.id}/transits", json=_body())

    assert response.status_code == 401


def test_create_transit_unknown_trail_is_404(client, user, auth_headers):
    response = client.post("/api/trails/999999/transits", headers=auth_headers(user),
                           json=_body())

    assert response.status_code == 404


@pytest.mark.parametrize("override, field", [
    ({"duration_minutes": 0}, "duration_minutes"),
    ({"duration_minutes": -5}, "duration_minutes"),
    ({"duration_minutes": 12.5}, "duration_minutes"),
    ({"duration_minutes": "315"}, "duration_minutes"),
    ({"distance_km": 0}, "distance_km"),
    ({"distance_km": -1.5}, "distance_km"),
    ({"distance_km": True}, "distance_km"),
    ({"weather": "windy"}, "weather"),
    ({"weather": None}, "weather"),
    ({"date": TOMORROW}, "date"),
    ({"date": "14.08.2026"}, "date"),
    ({"date": ""}, "date"),
    ({"image_url": "x" * 501}, "image_url"),
])
def test_create_transit_validation(client, trail, user, auth_headers, override, field):
    if override.get("date") is TOMORROW:
        override = {"date": (date.today() + timedelta(days=1)).isoformat()}
    response = client.post(f"/api/trails/{trail.id}/transits", headers=auth_headers(user),
                           json=_body(**override))

    assert response.status_code == 400
    error = response.json["error"]
    assert error["code"] == "VALIDATION_ERROR"
    assert set(error["fields"]) == {field}
    assert db.session.query(Transit).count() == 0


@pytest.mark.parametrize("raw", ["NaN", "Infinity", "-Infinity"])
def test_create_transit_rejects_non_finite_distance(client, trail, user, auth_headers, raw):
    response = client.post(
        f"/api/trails/{trail.id}/transits",
        headers={**auth_headers(user), "Content-Type": "application/json"},
        data=('{"date": "%s", "duration_minutes": 315, "distance_km": %s, "weather": "sunny"}'
              % (_past(), raw)))

    assert response.status_code == 400
    assert response.json["error"]["fields"] == {"distance_km": "Must be a finite number."}
    assert db.session.query(Transit).count() == 0


@pytest.mark.parametrize("field", ["distance_km", "duration_minutes"])
def test_create_transit_rejects_huge_integer(client, trail, user, auth_headers, field):
    body = {"date": _past(), "duration_minutes": "315", "distance_km": "14.2",
            "weather": '"sunny"'}
    body[field] = "9" * 400  # valid JSON, too large for a float
    raw = "{" + ", ".join(f'"{k}": {v}' if k != "date" else f'"{k}": "{v}"'
                          for k, v in body.items()) + "}"

    response = client.post(
        f"/api/trails/{trail.id}/transits",
        headers={**auth_headers(user), "Content-Type": "application/json"}, data=raw)

    assert response.status_code == 400
    assert response.json["error"]["fields"] == {field: "Number is too large."}
    assert db.session.query(Transit).count() == 0


def test_create_transit_rejects_duration_out_of_db_range(app, client, trail, user,
                                                         auth_headers):
    # Fits in a float but not in the Postgres INTEGER column: must be a 400, not a 500.
    response = client.post(f"/api/trails/{trail.id}/transits", headers=auth_headers(user),
                           json=_body(duration_minutes=10 ** 12))

    max_min = app.config["TRANSIT_MAX_DURATION_MIN"]
    assert response.status_code == 400
    assert response.json["error"]["fields"] == {"duration_minutes": f"Must be at most {max_min}."}
    assert db.session.query(Transit).count() == 0


def test_create_transit_duration_upper_bound(app, client, trail, user, auth_headers, emitted):
    max_min = app.config["TRANSIT_MAX_DURATION_MIN"]
    url = f"/api/trails/{trail.id}/transits"

    at_max = client.post(url, headers=auth_headers(user), json=_body(duration_minutes=max_min))
    over = client.post(url, headers=auth_headers(user), json=_body(duration_minutes=max_min + 1))

    assert at_max.status_code == 201
    assert at_max.json["duration_minutes"] == max_min
    assert over.status_code == 400
    assert over.json["error"]["fields"] == {"duration_minutes": f"Must be at most {max_min}."}
    assert db.session.query(Transit).count() == 1


def test_update_transit_duration_upper_bound(app, client, db_session, trail, user,
                                             auth_headers):
    transit = make_transit(trail, user)
    db_session.commit()
    max_min = app.config["TRANSIT_MAX_DURATION_MIN"]

    response = client.put(f"/api/transits/{transit.id}", headers=auth_headers(user),
                          json=_body(duration_minutes=max_min + 1))

    assert response.status_code == 400
    assert set(response.json["error"]["fields"]) == {"duration_minutes"}
    db_session.expire_all()
    assert db.session.get(Transit, transit.id).duration_minutes == 300


def test_create_transit_missing_body_lists_every_required_field(client, trail, user,
                                                                auth_headers):
    response = client.post(f"/api/trails/{trail.id}/transits", headers=auth_headers(user))

    assert response.status_code == 400
    assert set(response.json["error"]["fields"]) == {"date", "duration_minutes", "distance_km",
                                                     "weather"}


# --- notifications on a new transit -----------------------------------------------------

def test_new_transit_notifies_followers_except_its_author(client, db_session, trail, user,
                                                          auth_headers, emitted):
    follower_a, follower_b, stranger = make_user(), make_user(), make_user()
    for u in (follower_a, follower_b, user):  # `user` follows too, but logs the transit
        make_follow(trail, u)
    db_session.commit()

    response = client.post(f"/api/trails/{trail.id}/transits", headers=auth_headers(user),
                           json=_body())
    assert response.status_code == 201
    transit_id = response.json["id"]

    rows = db.session.query(Notification).all()
    by_user = {n.user_id: n for n in rows}
    # Followers only: not the user who logged it (also a follower), not the stranger.
    assert set(by_user) == {follower_a.id, follower_b.id}
    assert len(rows) == 2  # exactly one row per follower, no duplicates
    for n in rows:
        assert n.type.value == "new_transit"
        assert n.trail_id == trail.id
        assert n.is_read is False
        assert n.data == {"transit_id": transit_id, "user": user.to_summary()}
        assert trail.name in n.message

    assert sorted(c["user_id"] for c in emitted) == sorted(by_user)
    for call in emitted:
        assert call["event"] == "notification"
        assert call["payload"] == by_user[call["user_id"]].to_dict()


def test_new_transit_emits_only_after_commit(client, db_session, trail, user, author,
                                             auth_headers, monkeypatch):
    make_follow(trail, author)
    db_session.commit()
    visible_at_emit_time = []

    def checking_emit(user_id, event, payload):
        # A separate connection only sees committed rows.
        with db.engine.connect() as conn:
            visible_at_emit_time.append(conn.scalar(
                text("SELECT count(*) FROM notifications WHERE id = :id"),
                {"id": payload["id"]}))

    monkeypatch.setattr("app.services.notification_service.emit_to_user", checking_emit)

    response = client.post(f"/api/trails/{trail.id}/transits", headers=auth_headers(user),
                           json=_body())

    assert response.status_code == 201
    assert visible_at_emit_time == [1]


def test_new_transit_without_followers_creates_no_notifications(client, trail, user,
                                                                auth_headers, emitted):
    response = client.post(f"/api/trails/{trail.id}/transits", headers=auth_headers(user),
                           json=_body())

    assert response.status_code == 201
    assert db.session.query(Notification).count() == 0
    assert emitted == []


def test_emit_failure_does_not_break_the_request(client, db_session, trail, user, author,
                                                 auth_headers, monkeypatch):
    make_follow(trail, author)
    db_session.commit()

    def broken_emit(*args, **kwargs):
        raise RuntimeError("socket down")

    monkeypatch.setattr("app.services.notification_service.emit_to_user", broken_emit)

    response = client.post(f"/api/trails/{trail.id}/transits", headers=auth_headers(user),
                           json=_body())

    assert response.status_code == 201
    assert db.session.query(Notification).filter_by(user_id=author.id).count() == 1


def test_follower_receives_notification_over_socketio(app, client, db_session, trail, user,
                                                      author, auth_headers):
    """End to end through the real Socket.IO server (no message queue in tests)."""
    make_follow(trail, author)
    db_session.commit()
    # The connect handler calls db.session.remove(), which detaches the test's objects
    # (tests share the app context with it), so read everything needed first.
    url = f"/api/trails/{trail.id}/transits"
    logger_headers = auth_headers(user)
    token = auth_headers(author)["Authorization"].split()[1]
    sio = socketio.test_client(app, auth={"token": token})
    assert sio.is_connected()
    try:
        response = client.post(url, headers=logger_headers, json=_body())
        assert response.status_code == 201

        received = [m for m in sio.get_received() if m["name"] == "notification"]
        assert len(received) == 1
        payload = received[0]["args"][0]
        assert payload["type"] == "new_transit"
        assert payload["data"]["transit_id"] == response.json["id"]
    finally:
        sio.disconnect()


# --- PUT /transits/<id> -----------------------------------------------------------------

def test_owner_can_update(client, db_session, trail, user, auth_headers):
    transit = make_transit(trail, user)
    db_session.commit()

    response = client.put(f"/api/transits/{transit.id}", headers=auth_headers(user),
                          json=_body(duration_minutes=200, distance_km=10, weather="fog"))

    assert response.status_code == 200
    assert (response.json["duration_minutes"], response.json["distance_km"],
            response.json["weather"]) == (200, 10.0, "fog")
    db_session.expire_all()
    assert db.session.get(Transit, transit.id).duration_minutes == 200


def test_other_user_cannot_update(client, db_session, trail, user, author, auth_headers):
    transit = make_transit(trail, user)
    db_session.commit()

    response = client.put(f"/api/transits/{transit.id}", headers=auth_headers(author),
                          json=_body(duration_minutes=1))

    assert response.status_code == 403
    assert response.json["error"]["code"] == "FORBIDDEN"
    db_session.expire_all()
    assert db.session.get(Transit, transit.id).duration_minutes == 300


def test_admin_cannot_update_someone_elses_transit(client, db_session, trail, user, admin,
                                                    auth_headers):
    transit = make_transit(trail, user)
    db_session.commit()

    response = client.put(f"/api/transits/{transit.id}", headers=auth_headers(admin),
                          json=_body())

    assert response.status_code == 403


def test_update_validates_body(client, db_session, trail, user, auth_headers):
    transit = make_transit(trail, user)
    db_session.commit()

    response = client.put(f"/api/transits/{transit.id}", headers=auth_headers(user),
                          json=_body(distance_km=0))

    assert response.status_code == 400
    assert set(response.json["error"]["fields"]) == {"distance_km"}


def test_update_unknown_transit_is_404(client, user, auth_headers):
    response = client.put("/api/transits/999999", headers=auth_headers(user), json=_body())

    assert response.status_code == 404


def test_update_requires_login(client, db_session, trail, user):
    transit = make_transit(trail, user)
    db_session.commit()

    assert client.put(f"/api/transits/{transit.id}", json=_body()).status_code == 401


# --- DELETE /transits/<id> --------------------------------------------------------------

def test_owner_can_delete(client, db_session, trail, user, auth_headers):
    transit = make_transit(trail, user)
    db_session.commit()
    transit_id = transit.id

    response = client.delete(f"/api/transits/{transit_id}", headers=auth_headers(user))

    assert response.status_code == 204
    assert response.data == b""
    assert db.session.get(Transit, transit_id) is None


def test_other_user_cannot_delete(client, db_session, trail, user, author, auth_headers):
    transit = make_transit(trail, user)
    db_session.commit()

    response = client.delete(f"/api/transits/{transit.id}", headers=auth_headers(author))

    assert response.status_code == 403
    db_session.expire_all()
    assert db.session.get(Transit, transit.id) is not None


def test_delete_unknown_transit_is_404(client, user, auth_headers):
    assert client.delete("/api/transits/999999", headers=auth_headers(user)).status_code == 404


def test_delete_requires_login(client, db_session, trail, user):
    transit = make_transit(trail, user)
    db_session.commit()

    assert client.delete(f"/api/transits/{transit.id}").status_code == 401
