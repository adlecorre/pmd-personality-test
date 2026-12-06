#!/usr/bin/env python3
"""Generate parity fixtures from the reference engine, data/quiz_engine.py (left untouched).

For each seed, plays one game with random answers and records what the TypeScript
engine must reproduce from the same drawn questions and answers: the final score
(in first-scored order), the tied leaders, and the resolved nature and Pokemon.

Usage: python scripts/make_parity_fixtures.py  ->  tests/fixtures/parity.json
"""
import json
import os
import random
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data")
OUT = os.path.join(ROOT, "tests", "fixtures", "parity.json")
GAMES = 300

# quiz_engine opens "pmd_quiz.json" relative to the working directory.
os.chdir(DATA_DIR)
sys.dont_write_bytecode = True  # keep data/ free of __pycache__
sys.path.insert(0, DATA_DIR)
import quiz_engine  # noqa: E402


def play_one(seed):
    rng = random.Random(seed)            # drives the draw and tie-breaking, as in the engine
    answer_rng = random.Random(-seed - 1)  # the simulated player
    gender = "male" if seed % 2 == 0 else "female"
    drawn, steps = [], []

    def choose(question):
        if not question.get("followup"):
            drawn.append(question["id"])
        index = answer_rng.randrange(len(question["answers"]))
        steps.append([question["id"], index])
        return index

    nature, gender, pokemon, score = quiz_engine.play(choose, lambda: gender, rng)
    best = max(score.values())
    return {
        "seed": seed,
        "drawn": drawn,
        "steps": steps,
        "gender": gender,
        "score": [[n, v] for n, v in score.items()],
        "leaders": [n for n, v in score.items() if v == best],
        "nature": nature,
        "pokemon": pokemon,
    }


def main():
    games = [play_one(seed) for seed in range(GAMES)]
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        # One game per line: compact, yet readable in diffs.
        f.write('{"generator": "scripts/make_parity_fixtures.py", "games": [\n')
        f.write(",\n".join(json.dumps(g, separators=(",", ":")) for g in games))
        f.write("\n]}\n")
    ties = sum(len(g["leaders"]) > 1 for g in games)
    print(f"{len(games)} games written to {os.path.relpath(OUT, ROOT)} ({ties} with ties)")


if __name__ == "__main__":
    main()
