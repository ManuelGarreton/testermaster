from cards import Card
def deal(n):
    if n < 0:
        raise ValueError("n")
    return [Card(i) for i in range(n)]
