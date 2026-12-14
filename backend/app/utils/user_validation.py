"""Validation shared by registration and profile editing."""

from app.models.enums import Gender


def reject_null_characters(validator):
    for name, value in validator.data.items():
        if isinstance(value, str) and "\x00" in value:
            validator.error(name, "Nedozvoljen znak.")


def profile_fields(validator):
    fields = {
        "first_name": validator.string("first_name", max_len=80),
        "last_name": validator.string("last_name", max_len=80),
        "email": validator.email("email"),
        "gender": validator.enum("gender", Gender),
        "country": validator.string("country", max_len=80),
        "street": validator.string("street", max_len=120),
        "street_number": validator.string("street_number", max_len=20),
        "birth_date": validator.date("birth_date", not_future=True),
    }
    birth_date = fields["birth_date"]
    if birth_date and birth_date.isoformat() != validator.data["birth_date"]:
        validator.error("birth_date", "Koristite format YYYY-MM-DD.")
    return fields


def read_password(validator, field):
    # Password whitespace is significant, unlike other form fields.
    password = validator.data.get(field)
    if not isinstance(password, str) or not password:
        validator.error(field, "Unesite lozinku.")
    return password


def enforce_password_policy(validator, field, password):
    if isinstance(password, str) and (
        len(password) < 8 or not any(c.isalpha() for c in password)
        or not any(c.isdigit() for c in password)
    ):
        validator.error(field, "Lozinka mora imati najmanje 8 znakova, slovo i cifru.")
