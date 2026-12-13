"""Owner: Luka. Data access for `users` and `role_requests` (models/user.py).

To do: the
filtered user list for GET /admin/users?role=&search=, user counts per role for
/admin/stats, admin ids (for WebSocket/email), whether a user has a pending role request,
a user's own role requests (newest first), the list for GET /admin/role-requests?status=.
"""
from sqlalchemy.dialects.postgresql import insert

from app.extensions import db
from app.models.user import User


def by_email(email):
    return db.session.scalar(db.select(User).where(User.email == email))


def create_user(**fields):
    """Return None if another registration already claimed this email."""
    stmt = insert(User).values(**fields).on_conflict_do_nothing(
        index_elements=[User.email]
    ).returning(User)
    user = db.session.scalar(stmt)
    db.session.commit()
    return user
