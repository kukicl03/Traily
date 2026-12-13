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
