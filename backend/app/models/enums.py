"""Enums from MODEL.md, section 4. Owners: Luka, Marko, Milan (agree on changes)."""
from enum import Enum


class Role(str, Enum):
    HIKER = "hiker"
    AUTHOR = "author"
    ADMIN = "admin"


class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"


class RoleRequestStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class TrailType(str, Enum):
    CIRCULAR = "circular"
    ONE_WAY = "one_way"
    SUMMIT = "summit"
    RIDGE = "ridge"
    RIVER = "river"


class Difficulty(str, Enum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"


class Season(str, Enum):
    SPRING = "spring"
    SUMMER = "summer"
    AUTUMN = "autumn"
    WINTER = "winter"
    ALL_YEAR = "all_year"


class TimeOfDay(str, Enum):
    EARLY_MORNING = "early_morning"
    MORNING = "morning"
    MIDDAY = "midday"
    AFTERNOON = "afternoon"


class WeatherCondition(str, Enum):
    SUNNY = "sunny"
    CLOUDY = "cloudy"
    RAIN = "rain"
    SNOW = "snow"
    FOG = "fog"


class NotificationType(str, Enum):
    NEW_TRANSIT = "new_transit"
    STORM_WARNING = "storm_warning"
    ROLE_DECISION = "role_decision"


class StormKind(str, Enum):
    """Used only inside notifications.data."""
    THUNDERSTORM = "thunderstorm"
    STRONG_WIND = "strong_wind"
    HEAVY_PRECIPITATION = "heavy_precipitation"
