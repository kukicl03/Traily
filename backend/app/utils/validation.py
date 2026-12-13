"""Small server-side validation helpers, no external libraries.

    v = Validator(request.get_json(silent=True))
    name = v.string("name", max_len=200)
    email = v.email("email")
    difficulty = v.enum("difficulty", Difficulty)
    length = v.number("length_km", min_value=0, min_exclusive=True)
    date = v.date("date", not_future=True)
    image = v.string("image_url", required=False, max_len=500)
    v.raise_if_errors()   # -> 400 VALIDATION_ERROR with `fields`
"""
import math
import re
from datetime import date as date_cls

from app.utils.errors import validation_error

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class Validator:
    def __init__(self, data):
        self.data = data if isinstance(data, dict) else {}
        self.fields = {}

    def error(self, name, message):
        self.fields.setdefault(name, message)

    def _get(self, name, required):
        value = self.data.get(name)
        if isinstance(value, str):
            value = value.strip()
        if value is None or value == "":
            if required:
                self.error(name, "This field is required.")
            return None
        return value

    def required(self, name):
        return self._get(name, True)

    def string(self, name, required=True, min_len=None, max_len=None):
        value = self._get(name, required)
        if value is None:
            return None
        if not isinstance(value, str):
            self.error(name, "Must be a string.")
            return None
        if min_len is not None and len(value) < min_len:
            self.error(name, f"Must be at least {min_len} characters.")
        if max_len is not None and len(value) > max_len:
            self.error(name, f"Must be at most {max_len} characters.")
        return value

    def email(self, name, required=True):
        value = self.string(name, required=required, max_len=255)
        if value is not None and not EMAIL_RE.match(value):
            self.error(name, "Invalid email address.")
        return value.lower() if value else value

    def enum(self, name, enum_cls, required=True):
        value = self._get(name, required)
        if value is None:
            return None
        try:
            return enum_cls(value)
        except ValueError:
            allowed = ", ".join(m.value for m in enum_cls)
            self.error(name, f"Must be one of: {allowed}.")
            return None

    def number(self, name, required=True, integer=False, min_value=None, max_value=None,
               min_exclusive=False):
        value = self._get(name, required)
        if value is None:
            return None
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            self.error(name, "Must be a number.")
            return None
        if isinstance(value, float):
            if not math.isfinite(value):  # json.loads accepts NaN / Infinity
                self.error(name, "Must be a finite number.")
                return None
            if integer and not value.is_integer():
                self.error(name, "Must be a whole number.")
                return None
        else:
            # Python ints are unbounded (e.g. a 400-digit JSON number); reject ones that do
            # not even fit in a float instead of failing later with OverflowError.
            try:
                float(value)
            except OverflowError:
                self.error(name, "Number is too large.")
                return None
        if min_value is not None and (value <= min_value if min_exclusive else value < min_value):
            self.error(name, f"Must be {'greater than' if min_exclusive else 'at least'} {min_value}.")
        if max_value is not None and value > max_value:
            self.error(name, f"Must be at most {max_value}.")
        return int(value) if integer else value

    def date(self, name, required=True, not_future=False):
        value = self._get(name, required)
        if value is None:
            return None
        try:
            parsed = date_cls.fromisoformat(str(value))
        except ValueError:
            self.error(name, "Must be a date in YYYY-MM-DD format.")
            return None
        if not_future and parsed > date_cls.today():
            self.error(name, "Date cannot be in the future.")
        return parsed

    def boolean(self, name, default=False):
        value = self.data.get(name, default)
        if not isinstance(value, bool):
            self.error(name, "Must be true or false.")
            return default
        return value

    def raise_if_errors(self):
        if self.fields:
            raise validation_error(self.fields)
