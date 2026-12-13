"""PUT/DELETE /api/trails/<id>/follow and GET /api/users/me/followed (API.md section 7)."""
from app.models import TrailFollow
from tests.factories import make_follow, make_trail


def _follow_count(db_session, user, trail):
    return db_session.query(TrailFollow).filter_by(user_id=user.id, trail_id=trail.id).count()


def test_follow_is_idempotent(client, db_session, user, author, auth_headers):
    trail = make_trail(author)
    db_session.commit()
    url = f"/api/trails/{trail.id}/follow"

    first = client.put(url, headers=auth_headers(user))
    second = client.put(url, headers=auth_headers(user))

    assert (first.status_code, second.status_code) == (204, 204)
    assert first.data == b"" and second.data == b""
    assert _follow_count(db_session, user, trail) == 1
    assert db_session.query(TrailFollow).count() == 1  # no duplicate row of any kind


def test_unfollow_is_idempotent(client, db_session, user, author, auth_headers):
    trail = make_trail(author)
    make_follow(trail, user)
    db_session.commit()
    url = f"/api/trails/{trail.id}/follow"

    first = client.delete(url, headers=auth_headers(user))
    second = client.delete(url, headers=auth_headers(user))

    assert (first.status_code, second.status_code) == (204, 204)
    assert _follow_count(db_session, user, trail) == 0


def test_unfollow_only_affects_the_caller(client, db_session, user, author, auth_headers):
    trail = make_trail(author)
    make_follow(trail, user)
    make_follow(trail, author)
    db_session.commit()

    client.delete(f"/api/trails/{trail.id}/follow", headers=auth_headers(user))

    assert _follow_count(db_session, author, trail) == 1


def test_follow_unknown_trail_is_404(client, user, auth_headers):
    for method in (client.put, client.delete):
        response = method("/api/trails/999999/follow", headers=auth_headers(user))
        assert response.status_code == 404
        assert response.json["error"]["code"] == "NOT_FOUND"


def test_follow_requires_login(client, db_session, author):
    trail = make_trail(author)
    db_session.commit()

    assert client.put(f"/api/trails/{trail.id}/follow").status_code == 401
    assert client.delete(f"/api/trails/{trail.id}/follow").status_code == 401
    assert client.get("/api/users/me/followed").status_code == 401


def test_my_followed_lists_followed_trails(client, db_session, user, author, auth_headers):
    followed_a, followed_b, other = make_trail(author), make_trail(author), make_trail(author)
    db_session.commit()
    for trail in (followed_a, followed_b):
        assert client.put(f"/api/trails/{trail.id}/follow",
                          headers=auth_headers(user)).status_code == 204

    response = client.get("/api/users/me/followed", headers=auth_headers(user))

    assert response.status_code == 200
    body = response.json
    assert body["total"] == 2
    assert (body["page"], body["per_page"]) == (1, 20)
    ids = [item["id"] for item in body["items"]]
    assert sorted(ids) == sorted([followed_a.id, followed_b.id])  # `other` is excluded
    assert len(ids) == len(set(ids))
    item = body["items"][0]
    assert {"id", "name", "mountain_range", "author", "difficulty"} <= set(item)


def test_my_followed_empty(client, user, auth_headers):
    response = client.get("/api/users/me/followed", headers=auth_headers(user))

    assert response.status_code == 200
    assert response.json["items"] == []
    assert response.json["total"] == 0
