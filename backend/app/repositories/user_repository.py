"""Owner: Luka. Data access for `users` and `role_requests` (models/user.py).

To do: user counts per role for /admin/stats and admin ids (for WebSocket/email).
"""
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models.enums import RoleRequestStatus
from app.models.user import RoleDecisionEmail, RoleRequest, User


def by_email(email):
    return db.session.scalar(db.select(User).where(User.email == email))


def select_users(role, search):
    stmt = db.select(User).order_by(User.created_at.desc(), User.id.desc())
    if role is not None:
        stmt = stmt.where(User.role == role)
    if search:
        full_name = db.func.concat(User.first_name, " ", User.last_name)
        stmt = stmt.where(db.or_(
            full_name.icontains(search, autoescape=True),
            User.email.icontains(search, autoescape=True),
        ))
    return stmt


def delete_user(user_id):
    """Delete in one statement so PostgreSQL applies its foreign-key actions."""
    stmt = db.delete(User).where(User.id == user_id).returning(User.id)
    return db.session.scalar(stmt) is not None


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
    return db.session.scalar(stmt)


def list_role_requests(user_id):
    stmt = db.select(RoleRequest).where(RoleRequest.user_id == user_id).order_by(
        RoleRequest.created_at.desc(), RoleRequest.id.desc(),
    )
    return db.session.scalars(stmt).all()


def role_requests_by_status(status):
    return (db.select(RoleRequest).options(joinedload(RoleRequest.user))
            .where(RoleRequest.status == status)
            .order_by(RoleRequest.created_at.desc(), RoleRequest.id.desc()))


def lock_user_role(user_id):
    return db.session.scalar(db.select(User.role).where(User.id == user_id).with_for_update())


def role_request_for_decision(request_id):
    # Lock the applicant first, just as submission does. Then read the request in a
    # fresh statement so a second administrator sees the first committed decision.
    applicant_id = db.session.scalar(
        db.select(User.id).join(RoleRequest, RoleRequest.user_id == User.id)
        .where(RoleRequest.id == request_id).with_for_update(of=User)
    )
    if applicant_id is None:
        return None
    return db.session.get(RoleRequest, request_id, populate_existing=True)


def enqueue_role_decision_email(request_id):
    db.session.add(RoleDecisionEmail(request_id=request_id))


def next_role_decision_email():
    return db.session.scalar(
        db.select(RoleDecisionEmail).where(RoleDecisionEmail.next_attempt_at <= db.func.now())
        .order_by(RoleDecisionEmail.next_attempt_at, RoleDecisionEmail.request_id)
        .limit(1).with_for_update(skip_locked=True)
    )


def complete_role_decision_email(job):
    db.session.delete(job)
