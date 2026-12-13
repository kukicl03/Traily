"""Registration, login throttling and JWT revocation."""

from flask import current_app
from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import redis_client
from app.models.enums import Gender, Role
from app.repositories import user_repository
from app.utils.auth import BLOCKLIST_KEY
from app.utils.errors import ApiError, conflict
from app.utils.validation import Validator


def _credentials(v):
    for name, value in v.data.items():
        if isinstance(value, str) and "\x00" in value:
            v.error(name, "Nedozvoljen znak.")
    email = v.email("email")
    # Password whitespace is significant, unlike other form fields.
    password = v.data.get("password")
    if not isinstance(password, str) or not password:
        v.error("password", "Unesite lozinku.")
    return email, password


def register(data):
    v = Validator(data)
    email, password = _credentials(v)
    if isinstance(password, str) and (
        len(password) < 8 or not any(c.isalpha() for c in password)
        or not any(c.isdigit() for c in password)
    ):
        v.error("password", "Lozinka mora imati najmanje 8 znakova, slovo i cifru.")

    fields = {
        "first_name": v.string("first_name", max_len=80),
        "last_name": v.string("last_name", max_len=80),
        "gender": v.enum("gender", Gender),
        "country": v.string("country", max_len=80),
        "street": v.string("street", max_len=120),
        "street_number": v.string("street_number", max_len=20),
    }
    birth_date = v.date("birth_date", not_future=True)
    if birth_date and birth_date.isoformat() != v.data["birth_date"]:
        v.error("birth_date", "Koristite format YYYY-MM-DD.")
    v.raise_if_errors()

    user = user_repository.create_user(
        **fields, birth_date=birth_date, email=email, role=Role.HIKER,
        password_hash=generate_password_hash(password),
    )
    if user is None:
        message = "Ova imejl adresa je već registrovana."
        raise conflict(message, fields={"email": message})
    return user


# Serialize concurrent results across workers. Failures expire after inactivity
# and reset on success or lockout. An active lock expires only by TTL.
_RECORD_LOGIN = """
local ttl = redis.call('TTL', KEYS[2])
if ttl >= 0 then return {1, math.max(ttl, 1)} end
if ARGV[1] == '1' then
    redis.call('DEL', KEYS[1])
    return {0, 0}
end
local remaining = tonumber(ARGV[2]) - redis.call('INCR', KEYS[1])
if remaining <= 0 then
    redis.call('SET', KEYS[2], '1', 'EX', ARGV[3])
    redis.call('DEL', KEYS[1])
    return {1, tonumber(ARGV[3])}
end
redis.call('EXPIRE', KEYS[1], ARGV[3])
return {0, remaining}
"""


def _locked(seconds):
    return ApiError(423, "ACCOUNT_LOCKED", "Prijava je privremeno blokirana.",
                    retry_after_seconds=max(1, seconds))


def login(data):
    v = Validator(data)
    email, password = _credentials(v)
    v.raise_if_errors()
    lock_key = f"login:lock:{email}"
    ttl = redis_client.ttl(lock_key)
    if ttl >= 0:
        raise _locked(ttl)

    user = user_repository.by_email(email)
    valid = user is not None and check_password_hash(user.password_hash, password)
    config = current_app.config
    locked, remaining = redis_client.eval(
        _RECORD_LOGIN, 2, f"login:fail:{email}", lock_key, int(valid),
        config["LOGIN_MAX_ATTEMPTS"], config["LOGIN_LOCK_SECONDS"],
    )
    if locked:
        raise _locked(remaining)
    if not valid:
        raise ApiError(401, "INVALID_CREDENTIALS", "Pogrešan imejl ili lozinka.",
                       remaining_attempts=remaining)
    return user


def logout(token):
    redis_client.set(BLOCKLIST_KEY.format(jti=token["jti"]), "1", exat=token["exp"])
