"""CLI commands. `flask seed` is idempotent (safe to run many times).

Later, each person adds their own demo data for the project defense (Luka: users,
Marko: trails/ratings/comments, Milan: transits and follows), here or as `flask seed --demo`.
"""
import click
from flask import current_app
from werkzeug.security import generate_password_hash

from app.extensions import db
from app.models import MountainRange, User
from app.models.enums import Gender, Role

MOUNTAIN_RANGES = [
    "Stara planina", "Kopaonik", "Tara", "Zlatibor", "Šar planina", "Prokletije",
    "Suva planina", "Rtanj", "Fruška gora", "Divčibare (Maljen)", "Golija", "Zlatar",
]


def _seed_admin():
    email = current_app.config["ADMIN_EMAIL"].strip().lower()
    password = current_app.config["ADMIN_PASSWORD"]
    if not password:
        raise click.ClickException("ADMIN_PASSWORD is not set in the environment.")
    if db.session.scalar(db.select(User).filter_by(email=email)):
        click.echo(f"Admin {email} already exists.")
        return
    from datetime import date

    db.session.add(User(
        first_name="Admin", last_name="Admin", email=email,
        password_hash=generate_password_hash(password),
        birth_date=date(1990, 1, 1), gender=Gender.OTHER,
        country="Srbija", street="-", street_number="-", role=Role.ADMIN,
    ))
    click.echo(f"Created admin {email}.")


def _seed_mountain_ranges():
    existing = set(db.session.scalars(db.select(MountainRange.name)))
    missing = [name for name in MOUNTAIN_RANGES if name not in existing]
    db.session.add_all(MountainRange(name=name) for name in missing)
    click.echo(f"Mountain ranges: {len(missing)} added, {len(existing)} already present.")


def register_cli(app):
    @app.cli.command("seed")
    def seed():
        """Create the admin account and the mountain ranges."""
        _seed_admin()
        _seed_mountain_ranges()
        db.session.commit()
        click.echo("Seed done.")
