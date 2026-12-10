"""Owner: Marko. Admin statistics and PDF report (API.md, section 5)."""
from flask import Blueprint

from app.models.enums import Role
from app.utils.auth import role_required
from app.utils.errors import not_implemented

bp = Blueprint("reports", __name__)


@bp.get("/admin/stats")
@role_required(Role.ADMIN)
def stats():
    """Response: {users_total, hikers, authors, trails_total}."""
    raise not_implemented()


@bp.post("/admin/reports")
@role_required(Role.ADMIN)
def create_report():
    """Response: 202 {report_id}.

    The PDF is generated in a separate process (workers/report_worker.py); status is kept in
    Redis `report:<id>:status` (TTL 1 h).
    """
    raise not_implemented()


@bp.get("/admin/reports/<report_id>")
@role_required(Role.ADMIN)
def report_status(report_id):
    """Response: {status: "pending" | "done" | "failed"}."""
    raise not_implemented()


@bp.get("/admin/reports/<report_id>/download")
@role_required(Role.ADMIN)
def download_report(report_id):
    """Response: application/pdf."""
    raise not_implemented()
