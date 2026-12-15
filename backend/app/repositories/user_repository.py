"""Owner: Luka. Data access for `users` and `role_requests` (models/user.py).

To do: the
filtered user list for GET /admin/users?role=&search=, user counts per role for
/admin/stats, admin ids (for WebSocket/email), and the list for
GET /admin/role-requests?status=.
"""
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models.enums import RoleRequestStatus
from app.models.user import RoleRequest, User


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


def update_profile(user, fields):
    for name, value in fields.items():
        setattr(user, name, value)
    try:
        db.session.commit()
    except IntegrityError as exc:
        db.session.rollback()
        if getattr(exc.orig, "pgcode", None) == "23505" and (
            exc.orig.diag.constraint_name == "ix_users_email"
        ):
            return False
        raise
    return True


def replace_password(user_id, previous_hash, new_hash):
    updated_id = db.session.scalar(
        db.update(User).where(User.id == user_id, User.password_hash == previous_hash)
        .values(password_hash=new_hash).returning(User.id)
    )
    db.session.commit()
    return updated_id is not None


def create_role_request(user_id):
    """Return None when the partial unique index already covers this hiker."""
    stmt = insert(RoleRequest).values(
        user_id=user_id, status=RoleRequestStatus.PENDING,
    ).on_conflict_do_nothing(
        index_elements=[RoleRequest.user_id], index_where=db.text("status = 'pending'"),
    ).returning(RoleRequest)
    role_request = db.session.scalar(stmt)
    db.session.commit()
    return role_request


def list_role_requests(user_id):
    stmt = db.select(RoleRequest).where(RoleRequest.user_id == user_id).order_by(
        RoleRequest.created_at.desc(), RoleRequest.id.desc(),
    )
    return db.session.scalars(stmt).all()
