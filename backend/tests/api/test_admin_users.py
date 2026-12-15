"""Administrator search, pagination and account deletion."""

import pytest

from app.models.enums import Role, RoleRequestStatus
from app.models.trail import Trail
from app.models.trail_social import Favorite, Rating
from app.models.user import RoleDecisionEmail, RoleRequest, User
from app.services.cache_service import popular_trails_key, top_authors_key
from tests.factories import make_trail, make_user


@pytest.mark.parametrize("method,path", [("GET", "/api/admin/users"), ("DELETE", "/api/admin/users/1")])
def test_account_admin_routes_require_admin(client, user, author, auth_headers, method, path):
    assert client.open(path, method=method).status_code == 401
    assert client.open(path, method=method, headers=auth_headers(user)).status_code == 403
    assert client.open(path, method=method, headers=auth_headers(author)).status_code == 403


def test_admin_list_combines_role_search_and_pagination(client, admin, db_session, auth_headers):
    older = make_user(role=Role.AUTHOR, first_name="Ana", last_name="Petrovic")
    newer = make_user(role=Role.AUTHOR, first_name="Ana", last_name="Petrovic")
    make_user(first_name="Ana", last_name="Petrovic")
    db_session.commit()
    headers = auth_headers(admin)
    params = {"role": "author", "search": "  aNA Petro  ", "per_page": 1}

    first = client.get("/api/admin/users", headers=headers, query_string=params)
    assert first.status_code == 200
    assert first.json == {"items": [newer.to_dict()], "page": 1, "per_page": 1, "total": 2}
    assert "password_hash" not in first.json["items"][0]

    second = client.get("/api/admin/users", headers=headers, query_string={**params, "page": 2})
    assert second.status_code == 200
    assert second.json["items"] == [older.to_dict()]


def test_admin_search_treats_wildcards_as_text(client, admin, db_session, auth_headers):
    match = make_user(email="ana_%@example.test")
    make_user(email="anaxxa@example.test")
    db_session.commit()

    result = client.get("/api/admin/users", headers=auth_headers(admin),
                        query_string={"search": "ANA_%@"})
    assert result.status_code == 200
    assert result.json["items"] == [match.to_dict()]


@pytest.mark.parametrize("field,value", [("role", "missing"), ("search", "abc\x00")])
def test_admin_list_rejects_invalid_filter(client, admin, auth_headers, field, value):
    result = client.get("/api/admin/users", headers=auth_headers(admin), query_string={field: value})
    assert result.status_code == 400
    assert field in result.json["error"]["fields"]


def test_admin_cannot_delete_own_account(client, admin, auth_headers):
    headers = auth_headers(admin)
    assert client.delete(f"/api/admin/users/{admin.id}", headers=headers).status_code == 403
    assert client.get("/api/auth/me", headers=headers).status_code == 200


def test_delete_author_cascades_and_invalidates_caches(client, admin, author, user, db_session,
                                               auth_headers, redis_conn):
    trail = make_trail(author)
    role_request = RoleRequest(user_id=author.id, status=RoleRequestStatus.APPROVED)
    db_session.add(role_request)
    db_session.flush()
    db_session.add(RoleDecisionEmail(request_id=role_request.id))
    db_session.add(Rating(user_id=user.id, trail_id=trail.id, value=4))
    db_session.commit()
    author_id, trail_id, request_id, rater_id = author.id, trail.id, role_request.id, user.id
    admin_headers, old_token = auth_headers(admin), auth_headers(author)
    for key in (popular_trails_key(5), popular_trails_key(20), top_authors_key(5), "unrelated:key"):
        redis_conn.set(key, "cached")

    path = f"/api/admin/users/{author_id}"
    response = client.delete(path, headers=admin_headers)
    assert response.status_code == 204
    assert response.data == b""
    assert db_session.get(User, author_id) is None
    assert db_session.get(Trail, trail_id) is None
    assert db_session.get(Rating, (rater_id, trail_id)) is None
    assert db_session.get(RoleRequest, request_id) is None
    assert db_session.get(RoleDecisionEmail, request_id) is None
    assert db_session.get(User, rater_id) is not None
    assert client.get("/api/auth/me", headers=old_token).status_code == 401
    assert not redis_conn.exists(popular_trails_key(5), popular_trails_key(20), top_authors_key(5))
    assert redis_conn.get("unrelated:key") == "cached"

    redis_conn.set(popular_trails_key(5), "rebuilt")
    assert client.delete(path, headers=admin_headers).status_code == 404
    assert redis_conn.get(popular_trails_key(5)) == "rebuilt"


def test_delete_hiker_also_invalidates_rankings(client, admin, author, user, db_session,
                                                auth_headers, redis_conn):
    trail = make_trail(author)
    db_session.add_all([Rating(user_id=user.id, trail_id=trail.id, value=5),
                        Favorite(user_id=user.id, trail_id=trail.id)])
    db_session.commit()
    user_id, trail_id = user.id, trail.id
    redis_conn.set(popular_trails_key(5), "cached")
    redis_conn.set(top_authors_key(5), "cached")

    response = client.delete(f"/api/admin/users/{user_id}", headers=auth_headers(admin))
    assert response.status_code == 204
    assert db_session.get(Trail, trail_id) is not None
    assert db_session.get(Rating, (user_id, trail_id)) is None
    assert db_session.get(Favorite, (user_id, trail_id)) is None
    assert not redis_conn.exists(popular_trails_key(5), top_authors_key(5))


def test_delete_other_admin_preserves_decision_history(client, admin, user, db_session, auth_headers):
    reviewer = make_user(role=Role.ADMIN)
    role_request = RoleRequest(user_id=user.id, status=RoleRequestStatus.REJECTED,
                               rejection_reason="Potreban opis.", decided_by_id=reviewer.id)
    db_session.add(role_request)
    db_session.commit()
    request_id = role_request.id
    response = client.delete(f"/api/admin/users/{reviewer.id}", headers=auth_headers(admin))

    assert response.status_code == 204
    history = db_session.get(RoleRequest, request_id)
    assert history.status == RoleRequestStatus.REJECTED
    assert history.decided_by_id is None
