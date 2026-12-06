#!/usr/bin/env python3
"""Minimal engine for pmd_quiz.json: draw 8 questions, score, return the starter."""
import json, random
from collections import Counter

DATA = json.load(open("pmd_quiz.json", encoding="utf-8"))
QUESTIONS = {q["id"]: q for q in DATA["questions"]}


def draw(rng=random):
    """8 distinct questions, follow-ups excluded (they are reached via `next`)."""
    drawable = [q for q in DATA["questions"] if not q.get("followup")]
    return rng.sample(drawable, DATA["rules"]["questions_per_quiz"])


def play(choose, gender_choose, rng=random):
    """`choose(question) -> answer index`, `gender_choose() -> 'male'|'female'`."""
    score = Counter()
    for q in draw(rng):
        while q:
            a = q["answers"][choose(q)]
            score.update(a.get("pts", {}))
            q = QUESTIONS.get(a.get("next"))     # follow-up, if any
    best = max(score.values())
    nature = rng.choice([n for n, v in score.items() if v == best])
    gender = gender_choose()
    return nature, gender, DATA["results"][nature][gender], dict(score)


if __name__ == "__main__":
    # random player, plus a sanity check that every nature can win
    print(play(lambda q: random.randrange(len(q["answers"])),
               lambda: random.choice(["male", "female"])))
    seen = Counter(play(lambda q: random.randrange(len(q["answers"])),
                        lambda: "male")[0] for _ in range(20000))
    print(f"{len(seen)}/16 natures reached:", seen.most_common())
