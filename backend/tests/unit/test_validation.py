"""Validator.number(): non-finite values (json.loads accepts NaN / Infinity) are rejected."""
import pytest

from app.utils.errors import ApiError
from app.utils.validation import Validator


@pytest.mark.parametrize("value", [float("nan"), float("inf"), float("-inf")])
def test_number_rejects_non_finite(value):
    v = Validator({"x": value})

    assert v.number("x", min_value=0, min_exclusive=True) is None
    assert v.fields == {"x": "Must be a finite number."}
    with pytest.raises(ApiError) as exc:
        v.raise_if_errors()
    assert exc.value.status == 400


def test_number_accepts_finite():
    v = Validator({"x": 14.2})

    assert v.number("x", min_value=0, min_exclusive=True) == 14.2
    assert v.fields == {}


HUGE = 10 ** 400  # does not fit in a float


@pytest.mark.parametrize("integer", [False, True])
def test_number_rejects_huge_int(integer):
    v = Validator({"x": HUGE})

    assert v.number("x", integer=integer, min_value=0, min_exclusive=True) is None
    assert v.fields == {"x": "Number is too large."}


@pytest.mark.parametrize("value, expected", [(5, 5), (5.0, 5), (10 ** 20, 10 ** 20)])
def test_number_integer_accepts_whole_numbers(value, expected):
    v = Validator({"x": value})

    assert v.number("x", integer=True, min_value=0, min_exclusive=True) == expected
    assert v.fields == {}


@pytest.mark.parametrize("value, message", [
    (2.5, "Must be a whole number."),
    (0, "Must be greater than 0."),
    (-(10 ** 20), "Must be greater than 0."),
    (101, "Must be at most 100."),
])
def test_number_integer_bounds_still_checked(value, message):
    v = Validator({"x": value})

    v.number("x", integer=True, min_value=0, min_exclusive=True, max_value=100)
    assert v.fields == {"x": message}
