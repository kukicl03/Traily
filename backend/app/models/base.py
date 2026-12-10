"""Shared model helpers. Owners: Luka, Marko, Milan (agree on changes)."""
from datetime import datetime, timezone

from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


def enum_column(enum_cls, **kw):
    """VARCHAR(32) enum (no native PG enum), storing the enum *values*."""
    return db.Column(
        db.Enum(
            enum_cls,
            native_enum=False,
            values_callable=lambda e: [m.value for m in e],
            length=32,
            validate_strings=True,
        ),
        **kw,
    )


def iso(value):
    """date/datetime -> ISO 8601 string (or None)."""
    return value.isoformat() if value is not None else None


def enum_value(value):
    return value.value if value is not None and hasattr(value, "value") else value


class TimestampMixin:
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow,
                           server_default=db.func.now())
