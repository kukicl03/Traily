"""Validate image uploads and store them outside the application container."""

import logging
from contextlib import closing
from io import BytesIO
from urllib.parse import unquote, urlsplit

from flask import current_app
from PIL import Image

from app.utils.errors import ApiError, validation_error

logger = logging.getLogger(__name__)

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000
SUPPORTED_FORMATS = ("JPEG", "PNG", "WEBP")


def upload_image(file):
    if file is None or not file.filename:
        raise validation_error({"file": "Izaberite sliku za otpremanje."})

    with closing(file):
        data = file.stream.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise ApiError(413, "VALIDATION_ERROR", "Slika je prevelika.",
                       fields={"file": "Slika može imati najviše 5 MB."})

    stream = BytesIO(data)
    try:
        with Image.open(stream, formats=SUPPORTED_FORMATS) as image:
            if image.width * image.height > MAX_IMAGE_PIXELS:
                raise validation_error({"file": "Slika može imati najviše 25 miliona piksela."})
            image_format = image.format
            image.verify()
        stream.seek(0)
        with Image.open(stream, formats=SUPPORTED_FORMATS) as image:
            image.load()
    except (OSError, SyntaxError, ValueError, Image.DecompressionBombError):
        raise validation_error({"file": "Pošaljite ispravnu JPG, PNG ili WEBP sliku."}) from None

    stream.seek(0)
    return _store_image(stream, image_format)


def _store_image(stream, image_format):
    unavailable = ApiError(503, "SERVICE_UNAVAILABLE", "Otpremanje slika trenutno nije dostupno.")
    try:
        config = urlsplit(current_app.config["CLOUDINARY_URL"])
        if config.scheme != "cloudinary" or not all((config.hostname, config.username, config.password)):
            raise unavailable
        from cloudinary import uploader
        from cloudinary.exceptions import Error
    except ValueError:
        raise unavailable from None

    extension = "jpg" if image_format == "JPEG" else image_format.lower()
    try:
        result = uploader.upload(
            stream, filename=f"image.{extension}", resource_type="image",
            allowed_formats=["jpg", "png", "webp"], overwrite=False, timeout=10,
            cloud_name=config.hostname, api_key=unquote(config.username),
            api_secret=unquote(config.password),
        )
    except Error as exc:
        logger.warning("Cloudinary upload failed (%s)", type(exc).__name__)
        raise unavailable from None

    url = result.get("secure_url")
    if not isinstance(url, str) or not url.startswith("https://") or len(url) > 500:
        logger.warning("Cloudinary returned an unusable image URL")
        raise unavailable
    return url
