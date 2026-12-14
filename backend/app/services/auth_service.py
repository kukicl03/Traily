"""Registration, login throttling and JWT revocation."""

from flask import current_app
from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import redis_client
from app.models.enums import Role
from app.repositories import user_repository
from app.utils.auth import BLOCKLIST_KEY
from app.utils.errors import ApiError, conflict
from app.utils.user_validation import (enforce_password_policy, profile_fields, read_password,
                                       reject_null_characters)
from app.utils.validation import Validator


def register(data):
    v = Validator(data)
    reject_null_characters(v)
    password = read_password(v, "password")
    enforce_password_policy(v, "password", password)
    fields = profile_fields(v)
    v.raise_if_errors()

    user = user_repository.create_user(
        **fields, role=Role.HIKER,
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
    reject_null_characters(v)
    email = v.email("email")
    password = read_password(v, "password")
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
