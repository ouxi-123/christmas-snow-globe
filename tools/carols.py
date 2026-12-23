"""Five instrumental arrangements. Scale degrees 1–7, +/- octave, :length in pulses.

Chord names are relative to C. Spaces separate harmonies, a slash marks the bass.
The player ships with the rendered recordings, so it never needs Python.
"""
from dataclasses import dataclass


@dataclass(frozen=True)
class Tune:
    file: str
    title: str
    tonic: int
    pulse: int
    meter: int
    brightness: float
    bars: list


# Jingle Bells. Start right on the familiar refrain, then a softer verse
# in the middle register. The final eight bars bring back the treble comb.
JINGLE = [
    ("C", "3 3 3:2"), ("C/E", "3 3 3:2"),
    ("C", "3 5 1 2"), ("C7", "3:4"),
    ("F", "4 4 4 4"), ("C/E", "4 3 3 3:.5 3:.5"),
    ("Dm G", "3 2 2 3"), ("G7", "2:3 5"),
    ("C", "3 3 3:2"), ("Am", "3 3 3:2"),
    ("C/E", "3 5 1 2"), ("C7", "3:4"),
    ("F", "4 4 4 4"), ("C/E", "4 3 3 3:.5 3:.5"),
    ("G7", "5 5 4 2"), ("C", "1:4"),
]
SLEIGH = [
    ("C", "5- 3 2 1"), ("C/E", "5-:4"),
    ("C", "5- 3 2 1"), ("F", "6-:4"),
    ("Dm", "6- 4 3 2"), ("G7", "7-:4"),
    ("G7", "5 5 4 2"), ("C", "3:4"),
    ("C", "5- 3 2 1"), ("C/E", "5-:4"),
    ("C7", "5- 3 2 1"), ("F", "6-:4"),
    ("Dm", "6- 4 3 2"), ("C/G", "5 5 5 5"),
    ("D7 G7", "6 5 4 2"), ("C G7", "1:2 5:2"),
]

# Silent Night. Six eighth notes to a bar, in two gentle rocking groups.
NIGHT = [
    ("C", "5:1.5 6:.5 5 3:3"), ("C/E", "5:1.5 6:.5 5 3:3"),
    ("G7", "2+:2 2+ 7:3"), ("C", "1+:2 1+ 5:3"),
    ("F", "6:2 6 1+:1.5 7:.5 6"), ("C/E", "5:1.5 6:.5 5 3:3"),
    ("F", "6:2 6 1+:1.5 7:.5 6"), ("C", "5:1.5 6:.5 5 3:3"),
    ("G7", "2+:2 2+ 4+:1.5 2+:.5 7"), ("C Am", "1+:3 3+:3"),
    ("C/G G7", "1+:1.5 5:.5 3 5:1.5 4:.5 2"), ("C", "1:6"),
]

# Deck the Halls. The short answers and the ascending middle phrase
# are offset against a skipping, two-beat accompaniment.
HOLLY = [
    ("C G7", "5:1.5 4:.5 3 2"), ("C", "1 2 3 1"),
    ("Dm C", "2:.5 3:.5 4:.5 2:.5 3:1.5 2:.5"), ("G7 C", "1 7- 1:2"),
]
HALLS = HOLLY + HOLLY + [
    ("G7", "2:1.5 3:.5 4 2"), ("C", "3:1.5 4:.5 5 2"),
    ("D7 G", "3:.5 #4:.5 5 6:.5 7:.5 1+"),
    ("D7 G", "7 6 5:2"),
    ("C G7", "5:1.5 4:.5 3 2"), ("C", "1 2 3 1"),
    ("F G7", "6:.5 6:.5 6:.5 6:.5 5:1.5 4:.5"), ("C/G G7 C", "3 2 1:2"),
]

# O Christmas Tree. The last beat of each phrase is the next pickup.
FIR = [
    ("C", "1:1.5 1:.5 1"), ("Dm", "2:1.5 3:.5 3:.75 3:.25"),
    ("Dm G7", "3:.5 2:.5 3:.5 4:.5 7-"), ("G7 C", "2 1 5-"),
]
TREE = FIR + FIR[:-1] + [
    ("G7 C", "2 1 5"), ("C", "5:.5 3:.5 6:1.5 5:.5"),
    ("C", "5:.5 4:.5 4 4"), ("G7", "4:.5 2:.5 5:1.5 4:.5"),
    ("C", "4:.5 3:.5 3 5-"),
] + FIR

# We Wish You a Merry Christmas. A short pickup leads into each stanza.
WISH = [
    ("C", "1 1:.5 2:.5 1:.5 7-:.5"), ("F", "6- 6- 6-"),
    ("D7", "2 2:.5 3:.5 2:.5 1:.5"), ("G", "7- 5- 5-"),
    ("E7", "3 3:.5 4:.5 3:.5 2:.5"), ("Am", "1 6- 5-:.5 5-:.5"),
    ("Dm G7", "6- 2 7-"), ("C", "1:2 5-"),
    ("C", "1 1 1"), ("G", "7-:2 7-"),
    ("Am", "1 7- 6-"), ("G", "5-:2 5-"),
    ("C", "3 2 1"), ("F", "5 5- 5-:.5 5-:.5"),
    ("Dm G7", "6- 2 7-"), ("C", "1:2 5-"),
]

TUNES = [
    Tune("jingle-bells", "Jingle Bells", 74, 119, 4, 1.07,
         JINGLE + SLEIGH + JINGLE[8:]),
    Tune("silent-night", "Silent Night", 67, 138, 6, .70, NIGHT * 2),
    Tune("deck-the-halls", "Deck the Halls", 72, 120, 4, 1.12, HALLS * 2),
    Tune("o-christmas-tree", "O Christmas Tree", 74, 92, 3, .82,
         [("", "5-")] + TREE + TREE[:-1] + [("G7 C", "2 1:2")]),
    Tune("we-wish-you", "We Wish You a Merry Christmas", 77, 105, 3, .96,
         [("", "5-")] + WISH + WISH[:-1] + [("C", "1:3")]),
]
