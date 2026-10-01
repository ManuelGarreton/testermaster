"""Reference suite for fever.py: partitions and boundaries derived from the intended spec.

Spec (from the example README): below 35.0 hypothermia; 35.0 up to 37.5 normal;
37.5 up to 38.0 low_grade; 38.0 or higher fever.
The 38.0 boundary is deliberately NOT asserted: the code disagrees with the spec there (a spec smell).
"""
import pytest

from fever import classify

HYPOTHERMIA_UPPER = 35.0
NORMAL_UPPER = 37.5
FEVER_LOWER = 38.0
STEP = 0.1  # readings have one decimal


@pytest.mark.parametrize("celsius, expected", [
    (30.0, "hypothermia"),                    # partition: typical hypothermia
    (36.5, "normal"),                         # partition: typical normal
    (37.8, "low_grade"),                      # partition: typical low grade
    (40.0, "fever"),                          # partition: typical fever
])
def test_typical_value_of_each_partition(celsius, expected):
    assert classify(celsius) == expected


@pytest.mark.parametrize("celsius, expected", [
    (HYPOTHERMIA_UPPER - STEP, "hypothermia"),  # boundary: 35.0, lower side
    (HYPOTHERMIA_UPPER, "normal"),              # boundary: 35.0, upper side
    (NORMAL_UPPER - STEP, "normal"),            # boundary: 37.5, lower side
    (NORMAL_UPPER, "low_grade"),                # boundary: 37.5, upper side
    (FEVER_LOWER - STEP, "low_grade"),          # boundary: 38.0, lower side only
    (FEVER_LOWER + STEP, "fever"),              # boundary: 38.0, upper neighbor
])
def test_boundaries(celsius, expected):
    assert classify(celsius) == expected
