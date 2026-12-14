"""Profile edits and password changes for the signed-in user."""

from urllib.parse import urlsplit

from werkzeug.security import check_password_hash, generate_password_hash

from app.repositories import user_repository
from app.utils.errors import conflict, validation_error
from app.utils.user_validation import (enforce_password_policy, profile_fields, read_password,
                                       reject_null_characters)
from app.utils.validation import Validator


def update_profile(user, data):
    validator = Validator(data)
    reject_null_characters(validator)
    fields = profile_fields(validator)
    if "profile_image_url" in validator.data:
        image_url = validator.string("profile_image_url", required=False, max_len=500)
        if image_url is not None:
            try:
                parts = urlsplit(image_url)
                valid = (parts.scheme in {"http", "https"} and parts.hostname
                         and parts.username is None and not any(c.isspace() for c in image_url))
            except ValueError:
                valid = False
            if not valid:
                validator.error("profile_image_url", "Unesite ispravnu HTTP ili HTTPS adresu.")
        fields["profile_image_url"] = image_url
    validator.raise_if_errors()

    if not user_repository.update_profile(user, fields):
        message = "Ova imejl adresa je već registrovana."
        raise conflict(message, fields={"email": message})
    return user


def change_password(user, data):
    validator = Validator(data)
    reject_null_characters(validator)
    current_password = read_password(validator, "current_password")
    new_password = read_password(validator, "new_password")
    enforce_password_policy(validator, "new_password", new_password)
    validator.raise_if_errors()

    previous_hash = user.password_hash
    if not check_password_hash(previous_hash, current_password):
        raise validation_error({"current_password": "Trenutna lozinka nije ispravna."})
    new_hash = generate_password_hash(new_password)
    if not user_repository.replace_password(user.id, previous_hash, new_hash):
        raise conflict("Lozinka je već promijenjena. Pokušajte ponovo.")
