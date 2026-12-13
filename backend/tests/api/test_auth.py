import time

import pytest
from flask_jwt_extended import decode_token
from werkzeug.security import check_password_hash

from app.repositories import user_repository

AUTH = "/api/auth"
ACCOUNT = {
    "first_name": "Ana", "last_name": "Ivić", "email": "Ana@example.org",
    "password": " Planina7 ", "birth_date": "2000-01-01", "gender": "female",
    "country": "Srbija", "street": "Glavna", "street_number": "12a",
}
LOGIN = {"email": "ana@example.org", "password": ACCOUNT["password"]}


def test_registration(client):
    response = client.post(f"{AUTH}/register", json={**ACCOUNT, "role": "admin"})
    assert response.status_code == 201
    assert response.json["role"] == "hiker"
    assert response.json["email"] == LOGIN["email"]
    assert not {"password", "password_hash"}.intersection(response.json)
    user = user_repository.by_email(LOGIN["email"])
    assert check_password_hash(user.password_hash, ACCOUNT["password"])
    duplicate = client.post(f"{AUTH}/register", json={**ACCOUNT, **LOGIN})
    assert duplicate.status_code == 409
    assert duplicate.json["error"]["code"] == "CONFLICT"


@pytest.mark.parametrize("field,value", [
    ("password", "abc1"), ("password", "abcdefgh"), ("password", "12345678"),
    ("password", 42), ("email", "ana"), ("gender", "unknown"),
    ("birth_date", "2999-01-01"), ("birth_date", 20000101), ("street", " "),
    ("country", "a" * 81), ("first_name", "A\x00B"),
])
def test_invalid_registration(client, field, value):
    response = client.post(f"{AUTH}/register", json={**ACCOUNT, field: value})
    assert response.status_code == 400
    assert field in response.json["error"]["fields"]


def test_login_logout(client, redis_conn):
    profile = client.post(f"{AUTH}/register", json=ACCOUNT).json
    wrong = {**LOGIN, "password": LOGIN["password"].strip()}
    assert client.post(f"{AUTH}/login", json=wrong).status_code == 401
    result = client.post(f"{AUTH}/login", json=LOGIN)
    assert result.status_code == 200
    assert result.json["user"] == profile
    assert not redis_conn.exists("login:fail:ana@example.org")
    token = result.json["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get(f"{AUTH}/me", headers=headers).json == profile
    assert client.post(f"{AUTH}/logout", headers=headers).status_code == 204
    claims = decode_token(token)
    ttl = redis_conn.ttl(f"jwt:blocklist:{claims['jti']}")
    assert abs(time.time() + ttl - claims["exp"]) <= 1
    assert client.get(f"{AUTH}/me", headers=headers).status_code == 401


@pytest.mark.parametrize("registered", [True, False])
def test_lockout(client, redis_conn, registered):
    if registered:
        client.post(f"{AUTH}/register", json=ACCOUNT)
    wrong = {"email": ACCOUNT["email"], "password": "wrong"}
    for remaining in (2, 1):
        response = client.post(f"{AUTH}/login", json=wrong)
        assert response.status_code == 401
        assert response.json["error"]["remaining_attempts"] == remaining
        assert redis_conn.ttl("login:fail:ana@example.org") > 0
    for credentials in (wrong, LOGIN):
        response = client.post(f"{AUTH}/login", json=credentials)
        assert response.status_code == 423
        assert response.json["error"]["retry_after_seconds"] > 0
    assert redis_conn.ttl("login:lock:ana@example.org") > 0
