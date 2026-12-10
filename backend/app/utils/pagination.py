"""Pagination helper (API.md: `?page=1&per_page=20`, max 100).

    stmt = db.select(Trail).order_by(Trail.created_at.desc())
    return paginate(stmt, lambda t: t.to_dict())
"""
from flask import request

from app.extensions import db

DEFAULT_PER_PAGE = 20
MAX_PER_PAGE = 100


def _int_arg(name, default):
    try:
        return int(request.args.get(name, default))
    except (TypeError, ValueError):
        return default


def paginate(select_stmt, serialize):
    page = max(_int_arg("page", 1), 1)
    per_page = min(max(_int_arg("per_page", DEFAULT_PER_PAGE), 1), MAX_PER_PAGE)
    result = db.paginate(select_stmt, page=page, per_page=per_page, error_out=False)
    return {
        "items": [serialize(item) for item in result.items],
        "page": page,
        "per_page": per_page,
        "total": result.total,
    }
