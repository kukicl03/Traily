"""Plain test factories (no factory_boy).

Each one adds the object to db.session and flushes; the caller decides whether to commit.
"""
import itertools
from datetime import date, timedelta

from werkzeug.security import generate_password_hash

from app.extensions import db
from app.models import MountainRange, Trail, TrailFollow, Transit
from app.models import User
from app.models.enums import (Difficulty, Gender, Role, Season, TimeOfDay, TrailType,
                              WeatherCondition)

TEST_PASSWORD = "Lozinka123!"
_PASSWORD_HASH = generate_password_hash(TEST_PASSWORD)  # hash once, hashing is slow
_seq = itertools.count(1)


def make_user(role=Role.HIKER, **kw):
    n = next(_seq)
    fields = {
        "first_name": "Pera",
        "last_name": f"Perić{n}",
        "email": f"user{n}@example.test",
        "password_hash": _PASSWORD_HASH,
        "birth_date": date(1995, 5, 17),
        "gender": Gender.MALE,
        "country": "Srbija",
        "street": "Bulevar oslobođenja",
        "street_number": str(n),
        "role": role,
    }
    fields.update(kw)
    user = User(**fields)
    db.session.add(user)
    db.session.flush()
    return user


def make_mountain_range(**kw):
    fields = {"name": f"Planina {next(_seq)}"}
    fields.update(kw)
    mountain_range = MountainRange(**fields)
    db.session.add(mountain_range)
    db.session.flush()
    return mountain_range


def make_trail(author, **kw):
    """Trail with valid defaults for every non-null column (satisfies all check constraints)."""
    if "mountain_range" not in kw and "mountain_range_id" not in kw:
        kw["mountain_range"] = make_mountain_range()
    fields = {
        "author": author,
        "name": f"Staza {next(_seq)}",
        "trail_type": TrailType.SUMMIT,
        "difficulty": Difficulty.MEDIUM,
        "length_km": 12.5,
        "total_ascent_m": 900,
        "highest_point_m": 2169,
        "peak_latitude": 43.2878,
        "peak_longitude": 22.6964,
        "recommended_season": Season.SUMMER,
        "recommended_start_time": TimeOfDay.MORNING,
        "estimated_duration_min": 360,
        "group_size_min": 1,
        "group_size_max": 10,
        "equipment": "Planinarske cipele, voda",
    }
    fields.update(kw)
    trail = Trail(**fields)
    db.session.add(trail)
    db.session.flush()
    return trail


def make_transit(trail, user, **kw):
    fields = {
        "trail": trail,
        "user": user,
        "date": date.today() - timedelta(days=7),
        "duration_minutes": 300,
        "distance_km": 12.5,
        "weather": WeatherCondition.SUNNY,
    }
    fields.update(kw)
    transit = Transit(**fields)
    db.session.add(transit)
    db.session.flush()
    return transit


def make_follow(trail, user):
    follow = TrailFollow(trail_id=trail.id, user_id=user.id)
    db.session.add(follow)
    db.session.flush()
    return follow


def open_meteo_payload(days=4, hours=24):
    """A minimal valid Open-Meteo /v1/forecast response (current + daily + hourly)."""
    start = date(2026, 12, 10)
    dates = [(start + timedelta(days=i)).isoformat() for i in range(days)]
    hourly_times = [f"2026-12-10T{h:02d}:00" for h in range(hours)]
    return {
        "latitude": 43.29,
        "longitude": 22.7,
        "current": {
            "time": "2026-12-10T20:00",
            "temperature_2m": -3.4,
            "wind_speed_10m": 41.0,
            "precipitation": 0.2,
            "visibility": 8000,
        },
        "daily": {
            "time": dates,
            "temperature_2m_min": [-9.0 + i for i in range(days)],
            "temperature_2m_max": [-2.0 + i for i in range(days)],
            "precipitation_sum": [1.0 * i for i in range(days)],
            "wind_speed_10m_max": [40.0 + i for i in range(days)],
            "weather_code": [71 + i for i in range(days)],
        },
        "hourly": {
            "time": hourly_times,
            "weather_code": [3] * hours,
            "wind_speed_10m": [20.0] * hours,
            "wind_gusts_10m": [35.0] * hours,
            "precipitation": [0.0] * hours,
        },
    }
