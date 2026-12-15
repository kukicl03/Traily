"""Authenticated image uploads with the external storage call mocked."""

from io import BytesIO
from unittest.mock import Mock

import pytest
from cloudinary.exceptions import Error
from PIL import Image
from werkzeug.datastructures import FileStorage
from werkzeug.test import stream_encode_multipart

from app.services.image_service import MAX_IMAGE_BYTES

IMAGE_URL = "https://res.cloudinary.com/test/image/upload/profile.png"


def image_data(fmt="PNG"):
    stream = BytesIO()
    Image.new("RGB", (4, 4), "green").save(stream, format=fmt)
    stream.seek(0)
    return stream


@pytest.fixture
def storage(app, monkeypatch):
    monkeypatch.setitem(app.config, "CLOUDINARY_URL", "cloudinary://key:secret@test")
    upload = Mock(return_value={"secure_url": IMAGE_URL})
    monkeypatch.setattr("cloudinary.uploader.upload", upload)
    return upload


@pytest.mark.parametrize("fmt,extension", [("JPEG", "jpg"), ("PNG", "png"), ("WEBP", "webp")])
def test_upload_supported_image(client, user, auth_headers, storage, fmt, extension):
    response = client.post("/api/uploads/images", headers=auth_headers(user),
                           data={"file": (image_data(fmt), "misleading.txt")})
    assert response.status_code == 201
    assert response.json == {"url": IMAGE_URL}
    storage.assert_called_once()
    assert storage.call_args.kwargs["filename"] == f"image.{extension}"
    assert storage.call_args.kwargs["cloud_name"] == "test"
    assert storage.call_args.args[0].getvalue() == image_data(fmt).getvalue()


def test_upload_requires_login(client, storage):
    assert client.post("/api/uploads/images", data={"file": (image_data(), "image.png")}).status_code == 401
    storage.assert_not_called()


def test_upload_requires_file(client, user, auth_headers, storage):
    response = client.post("/api/uploads/images", headers=auth_headers(user))
    assert response.status_code == 400
    assert "file" in response.json["error"]["fields"]
    storage.assert_not_called()


@pytest.mark.parametrize("kind", ["text", "gif", "truncated"])
def test_invalid_image_is_rejected(client, user, auth_headers, storage, kind):
    contents = {
        "text": b"not a picture",
        "gif": image_data("GIF").getvalue(),
        "truncated": image_data("JPEG").getvalue()[:-6],
    }
    response = client.post("/api/uploads/images", headers=auth_headers(user),
                           data={"file": (BytesIO(contents[kind]), "image.png")})
    assert response.status_code == 400
    assert "file" in response.json["error"]["fields"]
    storage.assert_not_called()


def test_file_limit_excludes_multipart_overhead(client, user, auth_headers, storage):
    headers = auth_headers(user)
    raw = image_data().getvalue()
    at_limit = raw.ljust(MAX_IMAGE_BYTES, b"\0")

    def post_file(data):
        stream, length, boundary = stream_encode_multipart(
            {"file": FileStorage(BytesIO(data), filename="image.png")}, use_tempfile=False,
        )
        with stream:
            return client.post("/api/uploads/images", headers=headers, input_stream=stream,
                               content_length=length, content_type=f"multipart/form-data; boundary={boundary}")

    assert post_file(at_limit).status_code == 201
    response = post_file(at_limit + b"\0")
    assert response.status_code == 413
    assert "file" in response.json["error"]["fields"]
    storage.assert_called_once()


def test_pixel_limit_is_checked_before_upload(client, user, auth_headers, storage, monkeypatch):
    monkeypatch.setattr("app.services.image_service.MAX_IMAGE_PIXELS", 15)
    response = client.post("/api/uploads/images", headers=auth_headers(user),
                           data={"file": (image_data(), "image.png")})
    assert response.status_code == 400
    assert "file" in response.json["error"]["fields"]
    storage.assert_not_called()


@pytest.mark.parametrize("provider_error", [True, False])
def test_storage_failure_returns_service_unavailable(client, user, auth_headers, storage, provider_error):
    if provider_error:
        storage.side_effect = Error("unavailable")
    else:
        storage.return_value = {}
    response = client.post("/api/uploads/images", headers=auth_headers(user),
                           data={"file": (image_data(), "image.png")})
    assert response.status_code == 503
    assert response.json["error"]["code"] == "SERVICE_UNAVAILABLE"


def test_storage_requires_configuration(app, client, user, auth_headers, storage, monkeypatch):
    monkeypatch.setitem(app.config, "CLOUDINARY_URL", "")
    response = client.post("/api/uploads/images", headers=auth_headers(user),
                           data={"file": (image_data(), "image.png")})
    assert response.status_code == 503
    storage.assert_not_called()
