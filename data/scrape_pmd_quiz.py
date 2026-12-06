#!/usr/bin/env python3
"""
Scrape the Pokémon Mystery Dungeon Personality Quiz (sections 2.1-2.3 of
https://pokemon.fandom.com/wiki/Personality_Quiz) and the nature -> starter
grid (https://pokemon.fandom.com/wiki/Pokémon_player_character), then build
ONE merged question pool + ONE result grid in a single JSON file.

Source = raw wikitext (?action=raw): no HTML to clean, stable markup.

Usage:
    python scrape_pmd_quiz.py                 # fetch online (needs `requests`)
    python scrape_pmd_quiz.py --offline raw/  # parse local .wiki copies
"""
import argparse, difflib, json, re, sys, unicodedata
from pathlib import Path

WIKI = "https://pokemon.fandom.com/wiki/{}?action=raw"
PAGES = {"quiz": "Personality_Quiz", "players": "Pokémon_player_character"}

# The 3 games of sections 2.1 / 2.2 / 2.3.
# `factor` puts every game on one integer scale: EoTD uses 2/4 points,
# RBRT and EoS use 1/2 (sometimes 3/4) -> RBRT and EoS are doubled.
GAMES = {
    "RBRT": {"name": "Red/Blue Rescue Team", "factor": 2},
    "EoTD": {"name": "Explorers of Time/Darkness", "factor": 1},
    "EoS":  {"name": "Explorers of Sky", "factor": 2},
}
# When the same question exists in several games, keep the version of the
# game listed first here (EoS = latest, consistent with the chosen grid).
PRIORITY = ["EoS", "EoTD", "RBRT"]

NATURES = ["Hardy", "Docile", "Brave", "Jolly", "Impish", "Naive", "Timid",
           "Hasty", "Sassy", "Calm", "Relaxed", "Lonely", "Quirky",
           "Bold", "Quiet", "Rash"]


# ---------------------------------------------------------------- fetching
def load(offline_dir):
    if offline_dir:
        d = Path(offline_dir)
        return {k: (d / f"{v}.wiki").read_text(encoding="utf-8")
                for k, v in PAGES.items()}
    import requests
    h = {"User-Agent": "pmd-quiz-scraper/1.0"}
    return {k: requests.get(WIKI.format(v), headers=h, timeout=30).text
            for k, v in PAGES.items()}


# ---------------------------------------------------------------- helpers
def norm_nature(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return s.strip().capitalize()

def key(text):
    """Comparison key: case/punctuation/spacing-insensitive."""
    return re.sub(r"[^a-z0-9]", "", text.lower())

def section(wikitext, game):
    """Body of the ==={{media|games|<game>...}}=== block (up to next ===)."""
    m = re.search(r"^===\{\{media\|games\|%s[|}].*?===\s*$" % game,
                  wikitext, re.M)
    if not m:
        raise ValueError(f"section {game} not found")
    nxt = re.search(r"^===[^=]", wikitext[m.end():], re.M)
    return wikitext[m.end(): m.end() + nxt.start() if nxt else None]


# ---------------------------------------------------------------- questions
Q_RE = re.compile(r"^'''(.+?)\s*'''\s*$")
A_RE = re.compile(r"^:\s*(.+?)\s*''\((.+?)\)''\s*$")
P_RE = re.compile(r"([A-Za-zÀ-ÿ]+)\s*:?\s*(\d+)")

def parse_questions(body, game):
    out = []
    for line in body.splitlines():
        line = line.strip()
        if m := Q_RE.match(line):
            out.append({"text": m.group(1), "answers": []})
        elif (m := A_RE.match(line)) and out:
            text, raw = m.groups()
            ans = {"text": text}
            if "next question" in raw.lower():
                ans["next"] = True          # resolved to an id later
            else:
                pts = {}
                for n, v in P_RE.findall(raw.replace(" and ", " ")):
                    n = norm_nature(n)
                    if n not in NATURES:
                        raise ValueError(f"unknown nature {n!r} in {line!r}")
                    pts[n] = int(v) * GAMES[game]["factor"]
                ans["pts"] = pts
            out[-1]["answers"].append(ans)
    return out


def build_pool(quiz_wiki):
    per_game = {g: parse_questions(section(quiz_wiki, g), g) for g in GAMES}
    merged, duplicates = {}, []
    for game in PRIORITY:
        for i, q in enumerate(per_game[game]):
            k = key(q["text"])
            # near-identical wording (e.g. "great bargain!" / "great bargain price!")
            k = next((m for m in merged if m == k or
                      difflib.SequenceMatcher(None, m, k).ratio() >= 0.9), k)
            if k in merged:
                merged[k]["games"].append(game)
                duplicates.append(q["text"])
                continue
            # a "go to next question" answer points to the following question,
            # which becomes a follow-up (never drawn on its own)
            for a in q["answers"]:
                if a.pop("next", False):
                    nxt = per_game[game][i + 1]
                    a["next_key"] = key(nxt["text"])
            merged[k] = {"games": [game], **q}

    pool = sorted(merged.values(), key=lambda q: (GAMES_ORDER[q["games"][-1]],
                                                  q["text"]))
    ids = {}
    for n, q in enumerate(pool, 1):
        q["id"] = f"Q{n:03d}"
        ids[key(q["text"])] = q["id"]
    for q in pool:
        q["games"].sort(key=GAMES_ORDER.get)
        for a in q["answers"]:
            if "next_key" in a:  # follow-up keys are unique, never fuzzily merged
                a["next"] = ids[a.pop("next_key")]
                next(p for p in pool if p["id"] == a["next"])["followup"] = True
    # reorder keys for readability
    pool = [{k: q[k] for k in ("id", "games", "followup", "text", "answers")
             if k in q} for q in pool]
    stats = {g: len(v) for g, v in per_game.items()}
    return pool, stats, duplicates

GAMES_ORDER = {g: i for i, g in enumerate(GAMES)}


# ---------------------------------------------------------------- results
def parse_grid(table):
    grid = {}
    for row in table.split("\n|-")[1:]:
        cells = [c.strip() for c in row.strip().split("\n|") if c.strip()]
        mon = re.search(r"'''\[\[(.+?)\]\]\*?'''", row)
        if not mon:
            continue
        # cells after the name: male, female, (egg move)
        idx = next(i for i, c in enumerate(cells) if mon.group(0) in c)
        male, female = cells[idx + 1], cells[idx + 2]
        for gender, nat in (("male", male), ("female", female)):
            nat = nat.strip(" -")
            if nat:
                grid.setdefault(norm_nature(nat), {})[gender] = mon.group(1)
    return grid

def build_grid(players_wiki):
    tables = {}
    for m in re.finditer(r"^===(.+?)===\s*\n(\{\|.*?\n\|\})", players_wiki,
                         re.M | re.S):
        head = m.group(1)
        g = ("EoS" if "Sky" in head else
             next((x for x in GAMES if f"games|{x}" in head), None))
        if g:
            tables[g] = parse_grid(m.group(2))
    # completeness = (nature/gender slots filled, distinct Pokémon), ties -> PRIORITY
    completeness = {g: (sum(len(v) for v in t.values()),
                        len({p for v in t.values() for p in v.values()}))
                    for g, t in tables.items()}
    best = max(completeness, key=lambda g: (completeness[g], -PRIORITY.index(g)))
    return best, tables[best], completeness


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", metavar="DIR")
    ap.add_argument("-o", "--out", default="pmd_quiz.json")
    args = ap.parse_args()

    src = load(args.offline)
    pool, stats, dups = build_pool(src["quiz"])
    grid_game, grid, completeness = build_grid(src["players"])

    missing = [(n, g) for n in NATURES for g in ("male", "female")
               if g not in grid.get(n, {})]
    data = {
        "meta": {
            "source": [WIKI.format(p).replace("?action=raw", "")
                       for p in PAGES.values()],
            "points_scale": "integer, EoTD scale (RBRT and EoS points x2)",
            "games": GAMES,
            "result_grid_from": grid_game,
        },
        "rules": {
            "questions_per_quiz": 8,
            "followups_count_toward_8": False,
            "followup_questions_are_never_drawn_directly": True,
            "final_question": {"text": "Are you a boy or a girl?",
                               "answers": ["male", "female"]},
            "result": "nature with the highest total; tie -> random among tied",
        },
        "natures": NATURES,
        "questions": pool,
        "results": {n: grid[n] for n in NATURES if n in grid},
    }
    Path(args.out).write_text(json.dumps(data, ensure_ascii=False, indent=1),
                              encoding="utf-8")

    print(f"questions per game : {stats}")
    print(f"duplicates merged  : {len(dups)}")
    print(f"pool size          : {len(pool)}")
    print(f"grid completeness  : {completeness} -> using {grid_game}")
    print(f"missing results    : {missing or 'none'}")
    print(f"written            : {args.out}")

if __name__ == "__main__":
    main()
