"""Turning a saved review into what the letter may be written from."""
from __future__ import annotations

from app.services.content import Content, letter_request, mood
from tests.conftest import CONTENT, line


def make(**over):
    return letter_request("Ada", 2026, Content(**{**CONTENT, **over}))


def test_lines_go_where_the_letter_expects_them():
    r = make()
    assert r.word == "Stubborn" and r.best_month == "July" and r.lowest_month == "September"
    assert r.wins[0].startswith("A rewrite. In February") and r.wins[2] == "A post took off. One of my posts reached 22,000 readers in a week"
    assert r.hard == ["Tired. I was tired for most of the autumn and said no to a lot of things."]
    assert r.people == ["My brother. Called me every Sunday."]
    assert r.lessons == ["Small steps counted more than big plans."]
    assert r.ahead == ["Rest. Next year I want to write less and publish more."]
    assert r.extras == ["Coding hours: 1,204 hours"]


def test_what_someone_would_rather_not_say_is_never_passed_on():
    r = make(lines=[line("hard", "Rather not say"), line("done", "A move")])
    assert r.hard == [] and "Rather" not in r.model_dump_json()


def test_numbers_from_a_fitness_file_are_left_out_but_typed_ones_are_not():
    moves = {"type": "moves", "title": "On foot", "items": [{"t": "Distance", "v": "612 km"}]}
    assert make(addons=[{**moves, "from_file": True}]).extras == []
    assert make(addons=[moves]).extras == ["On foot: Distance 612 km"]


def test_nothing_to_write_from_gives_nothing():
    assert make(lines=[], addons=[]) is None


def test_equal_months_name_no_best_or_lowest():
    r = make(months=[5] * 12)
    assert r.best_month is None and r.lowest_month is None


def test_the_mood_matches_the_one_on_the_site():
    # the same cases as tools/test-cards.mjs
    assert mood(None) == "hopeful"
    assert mood([3, 3, 2, 4, 3, 4, 3, 3, 4, 3, 3, 4]) == "tender"
    assert mood([3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8]) == "driven"
    assert mood([9, 2, 9, 2, 9, 2, 9, 2, 9, 2, 9, 2]) == "restless"
    assert mood([7, 7, 7, 8, 7, 7, 7, 7, 7, 7, 7, 7]) == "hopeful"
