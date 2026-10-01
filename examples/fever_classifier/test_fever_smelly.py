"""A deliberately smelly suite: run `adapters/python/smells.py` on it to see the mechanical findings."""
import time

from fever import classify


def test_everything():
    for temp in [30.0, 36.0, 37.7]:
        if temp < 35:
            assert classify(temp) == "hypothermia"
        assert classify(temp) in ("normal", "low_grade", "hypothermia")
    assert classify(36.6) == "normal"
    assert classify(36.6) == "normal"
    time.sleep(0.01)


def test_nothing_checked():
    classify(40.0)
