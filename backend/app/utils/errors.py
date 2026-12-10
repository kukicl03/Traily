"""Uniform error format (API.md, section 1).

Every error response is `{"error": {"code", "message", "fields", ...extra}}`.

Usage:
    raise ApiError(409, "CONFLICT", "Email is already taken.", fields={"email": "Email is already taken."})
    raise ApiError(423, "ACCOUNT_LOCKED", "Account is locked.", retry_after_seconds=812)
    raise not_found()
"""
import logging

from flask import jsonify
from werkzeug.exceptions import HTTPException

logger = logging.getLogger(__name__)


class ApiError(Exception):
    def __init__(self, status, code, message, fields=None, **extra):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message
        self.fields = fields or {}
        self.extra = extra

    def to_dict(self):
        body = {"code": self.code, "message": self.message, "fields": self.fields}
        body.update(self.extra)
        return {"error": body}


def validation_error(fields, message="Some fields are invalid."):
    return ApiError(400, "VALIDATION_ERROR", message, fields=fields)


def unauthorized(message="Authentication required."):
    return ApiError(401, "UNAUTHORIZED", message)


def forbidden(message="You are not allowed to do this."):
    return ApiError(403, "FORBIDDEN", message)


def not_found(message="Not found."):
    return ApiError(404, "NOT_FOUND", message)


def conflict(message="Conflict.", fields=None):
    return ApiError(409, "CONFLICT", message, fields=fields)


def not_implemented(message="Not implemented yet."):
    return ApiError(501, "NOT_IMPLEMENTED", message)


# HTTP status -> API.md error code
_HTTP_CODES = {
    400: "VALIDATION_ERROR",
    401: "UNAUTHORIZED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    405: "METHOD_NOT_ALLOWED",
    409: "CONFLICT",
    413: "VALIDATION_ERROR",
    415: "VALIDATION_ERROR",
    423: "ACCOUNT_LOCKED",
    501: "NOT_IMPLEMENTED",
}


def error_response(err: ApiError):
    return jsonify(err.to_dict()), err.status


def register_error_handlers(app):
    @app.errorhandler(ApiError)
    def _api_error(err):
        return error_response(err)

    @app.errorhandler(HTTPException)
    def _http_error(err):
        code = _HTTP_CODES.get(err.code, "INTERNAL_ERROR" if (err.code or 500) >= 500 else "ERROR")
        return error_response(ApiError(err.code, code, err.description or err.name))

    @app.errorhandler(Exception)
    def _unhandled(err):
        logger.exception("Unhandled exception")
        return error_response(ApiError(500, "INTERNAL_ERROR", "Internal server error."))
