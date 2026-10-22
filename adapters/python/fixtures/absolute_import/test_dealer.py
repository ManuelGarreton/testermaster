import pytest
from dealer import deal
def test_deal(): assert len(deal(2)) == 2
def test_neg():
    with pytest.raises(ValueError): deal(-1)
