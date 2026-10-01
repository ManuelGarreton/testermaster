"""Body-temperature triage used to demo TesterMaster.

Planted defect: the README for this example says a reading of 38.0 °C or higher is a fever,
but the comparison below uses ``>`` instead of ``>=``. A suite that only mirrors the code
will pin 38.0 -> "low_grade". A suite derived from the spec reports it as a spec smell.
"""


def classify(celsius: float) -> str:
    """Return 'hypothermia', 'normal', 'low_grade' or 'fever' for a temperature in °C."""
    if celsius < 35.0:
        return "hypothermia"
    if celsius < 37.5:
        return "normal"
    if celsius > 38.0:  # should be >= 38.0
        return "fever"
    return "low_grade"
