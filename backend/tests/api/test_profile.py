"""Authenticated profile and password endpoints."""

import pytest

from tests.factories import TEST_PASSWORD


@pytest.fixture
def profile_data(user):
    fields = ("first_name", "last_name", "email", "gender", "birth_date", "country",
              "street", "street_number")
    existing = user.to_dict()
    return {field: existing[field] for field in fields}


@pytest.mark.parametrize("method,path", [
    ("GET", "/api/users/me"),
    ("PUT", "/api/users/me"),
    ("PUT", "/api/users/me/password"),
])
def test_profile_requires_authentication(client, method, path):
    assert client.open(path, method=method).status_code == 401


def test_read_own_profile(client, user, auth_headers):
    response = client.get("/api/users/me", headers=auth_headers(user))
    assert response.status_code == 200
    assert response.json == user.to_dict()
    assert "password_hash" not in response.json


def test_edit_profile_and_remove_image(client, user, auth_headers, profile_data):
    headers = auth_headers(user)
    image_url = "https://example.test/profile.png"
    profile_data.update(first_name="Ana", email=" ANA@EXAMPLE.TEST ", role="admin",
                        profile_image_url=image_url)
    response = client.put("/api/users/me", json=profile_data, headers=headers)
    assert response.status_code == 200
    assert response.json["first_name"] == "Ana"
    assert response.json["email"] == "ana@example.test"
    assert response.json["role"] == "hiker"
    assert response.json["profile_image_url"] == image_url

    del profile_data["profile_image_url"]
    response = client.put("/api/users/me", json=profile_data, headers=headers)
    assert response.json["profile_image_url"] == image_url

    profile_data["profile_image_url"] = None
    response = client.put("/api/users/me", json=profile_data, headers=headers)
    assert response.json["profile_image_url"] is None


def test_duplicate_email_does_not_change_profile(client, user, author, auth_headers, profile_data):
    headers = auth_headers(user)
    profile_data.update(email=author.email.upper(), first_name="Ana")
    response = client.put("/api/users/me", json=profile_data, headers=headers)
    assert response.status_code == 409
    assert "email" in response.json["error"]["fields"]
    assert client.get("/api/users/me", headers=headers).json["first_name"] == "Pera"


@pytest.mark.parametrize("field,value", [
    ("birth_date", "19950517"),
    ("street", "Ulica\x00"),
    ("profile_image_url", "javascript:alert(1)"),
])
def test_reject_invalid_profile_data(client, user, auth_headers, profile_data, field, value):
    profile_data[field] = value
    response = client.put("/api/users/me", json=profile_data, headers=auth_headers(user))
    assert response.status_code == 400
    assert field in response.json["error"]["fields"]


def test_change_password_and_log_in(client, user, auth_headers):
    new_password = " NovaLozinka456! "
    response = client.put("/api/users/me/password", headers=auth_headers(user), json={
        "current_password": TEST_PASSWORD,
        "new_password": new_password,
    })
    assert response.status_code == 204
    assert client.post("/api/auth/login", json={
        "email": user.email, "password": TEST_PASSWORD,
    }).status_code == 401
    assert client.post("/api/auth/login", json={
        "email": user.email, "password": new_password,
    }).status_code == 200


@pytest.mark.parametrize("current,new,field", [
    ("pogrešna", "NovaLozinka456!", "current_password"),
    (TEST_PASSWORD, "preslaba", "new_password"),
])
def test_reject_invalid_password_change(client, user, auth_headers, current, new, field):
    response = client.put("/api/users/me/password", headers=auth_headers(user), json={
        "current_password": current, "new_password": new,
    })
    assert response.status_code == 400
    assert field in response.json["error"]["fields"]
