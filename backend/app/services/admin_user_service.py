"""Account lookup and deletion for administrators."""

from app.extensions import db
from app.models.enums import Role
from app.repositories import user_repository
from app.services.cache_service import invalidate_trail_lists
from app.utils.errors import forbidden, not_found
from app.utils.pagination import paginate
from app.utils.validation import Validator


def list_users(role, search):
    validator = Validator({"role": role, "search": search})
    role_filter = validator.enum("role", Role, required=False)
    search_term = validator.string("search", required=False)
    if search_term and "\x00" in search_term:
        validator.error("search", "Pretraga sadrži nedozvoljen znak.")
    validator.raise_if_errors()
    return paginate(user_repository.select_users(role_filter, search_term), lambda user: user.to_dict())


def delete_user(admin_id, user_id):
    if admin_id == user_id:
        raise forbidden("Ne možete obrisati sopstveni nalog.")
    if not user_repository.delete_user(user_id):
        raise not_found("Korisnik nije pronađen.")

    db.session.commit()
    # Cascades can remove trails, ratings or favorites, all of which affect the lists.
    invalidate_trail_lists()
