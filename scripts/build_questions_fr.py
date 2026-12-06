#!/usr/bin/env python3
"""Build the French question texts, src/i18n/questions.fr.json, from Pokébip's transcriptions.

Pokébip lists every question of each game in French with its answers and points. Questions are
matched to our ids by their points (French nature names are mapped to English ones by vote), not by
text, so the match does not depend on translation. Cases where Pokébip and our data disagree on
points were matched by meaning and are listed in MANUAL below; the few questions without a usable
French text get a translation of ours, marked as such. Typography is normalised (accented capitals,
French non-breaking spaces); wording is kept as transcribed apart from the typo fixes in FIXES.

Usage: python scripts/build_questions_fr.py   (needs network access)
"""
import html
import json
import os
import re
import sys
import urllib.request
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "pmd_quiz.json")
OUT = os.path.join(ROOT, "src", "i18n", "questions.fr.json")
BASE = "https://www.pokebip.com/page/jeux-video/"
PAGES = {  # page -> (game id in our data, URL, our points / Pokébip points)
    "EoS": (BASE + "pokemon-donjon-mystere-explorateurs-du-ciel/questions-starter", 2),
    "EoTD": (BASE + "pokemon-donjon-mystere-explorateurs-ombre-temps/quizz", 1),
    "RBRT": (BASE + "pokemon-donjon-mystere-equipe-de-secours-rouge-bleue/quizz", 2),
}
# Questions in both Explorers games take their text from the first page in PAGES (Explorers of Sky,
# whose transcription has the better typography).

# Pokébip question index (per page) -> our id, where points differ between the two sources.
MANUAL = {
    "EoTD": {6: "Q077", 8: "Q091", 9: "Q084", 23: "Q068", 25: "Q067", 26: "Q086", 35: "Q070",
             37: "Q100", 39: "Q098", 47: "Q107", 60: "Q083"},
    "EoS": {0: "Q138"},
    "RBRT": {4: "Q007", 24: "Q015", 43: "Q005", 51: "Q052"},
}
# Pokébip entries that are not a question of ours (EoTD #13 near-duplicates Q063).
SKIP = {"EoTD": {13}}
# Answer order differences: our answer index -> Pokébip answer index.
ANSWER_ORDER = {"Q052": [0, 2, 1]}
# Questions without a usable French text on Pokébip: our own translation.
TRANSLATIONS = {
    # Pokébip shows the answers but repeats the TV-zapping question as its text.
    "Q059": {"text": "Êtes-vous un rebelle dans l'âme ?", "answers": None},
    # Missing from Pokébip.
    "Q075": {"text": "Avez-vous déjà vexé un ami alors que vous vouliez juste plaisanter ?",
             "answers": ["Oui.", "Non."]},
    # Pokébip asks "Does it bother you?" while the points reward "Yes" for not being bothered
    # (Bold/Relaxed) and "Not at all!" for being bothered (Hasty/Lonely), as in the English
    # "Doesn't it bother you?". Rephrased so that "Oui !" means "I don't mind".
    "Q090": {"text": "Le bruit et l'agitation autour de vous, ça vous est égal ?",
             "answers": None},
    "Q168": {"text": "Un ami est un peu en retard. Ça vous est égal ?", "answers": None},
}
# Typos and transcription artefacts in Pokébip's text: (our id, wrong, right).
FIXES = [
    ("Q043", " (Répondre à la question ci-dessous)", ""),
    ("Q051", "TU NOUS A IMPRESSIONNES. C'ETAIT UN PLAISIR A VOIR. JOINS TOI A NOUS, ET ENSEMBLE DIRIGEONS LE MONDE",
     "TU NOUS AS IMPRESSIONNÉS. C'ÉTAIT UN PLAISIR À VOIR. JOINS-TOI À NOUS, ET ENSEMBLE DIRIGEONS LE MONDE."),
    ("Q101", "naivre", "navire"),
    ("Q170", " (", ""),
    ("Q055", "m'énèrve", "m'énerve"),
    ("Q031", "fatiguant", "fatigant"),
    ("Q039", "un peu", "Un peu"),
]

ANS = re.compile(r"^(.*?)\s*\(([^()]*\+\d[^()]*)\)\s*$")
ANS_NO_OPEN = re.compile(r"^(.*?[.…!?])\s+([^\s()][^()]*\+\d[^()]*)\)\s*$")
ALIASES = {"Naïve": "Naïf"}


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8")


def parse_points(raw):
    points = {}
    for part in re.split(r",\s*et\s+|\s+et\s+|,\s*", raw):
        m = re.match(r"^\(?(.+?)\s*\+(\d+)$", part.strip())
        if not m:
            raise ValueError(f"cannot read points {part!r}")
        points[ALIASES.get(m.group(1).strip(), m.group(1).strip())] = int(m.group(2))
    return points


def parse_page(source):
    """Questions in page order: [{'text', 'answers': [{'text', 'pts'}]}]."""
    body = re.sub(r"<script.*?</script>|<style.*?</style>", "", source, flags=re.S)
    text = html.unescape(re.sub(r"<[^>]+>", "\n", body))
    lines = [line.strip() for line in text.split("\n") if line.strip()]
    start = next(i for i, l in enumerate(lines) if l.startswith("Liste des questions"))
    end = next(i for i in range(start, len(lines)) if lines[i] == "Retour à l'accueil")
    questions, current = [], None
    for line in lines[start + 2:end]:
        if line.startswith("Questions à"):
            continue
        m = ANS.match(line) or ANS_NO_OPEN.match(line)
        if m and current is not None:
            current["answers"].append({"text": m.group(1).strip(), "pts": parse_points(m.group(2))})
        elif current is not None and len(current["answers"]) < 2 and not line.endswith("?"):
            current["answers"].append({"text": line, "pts": {}})  # branching answer
        else:
            current = {"text": line, "answers": []}
            questions.append(current)
    return questions


def signature(answers, scale=1):
    return tuple(tuple(sorted(v * scale for v in a.get("pts", {}).values())) for a in answers)


def match_page(game, french, ours, scale):
    """Our id for each Pokébip question index, plus the French -> English nature names."""
    candidates = {i: [q for q in ours if signature(q["answers"]) == signature(f["answers"], scale)]
                  for i, f in enumerate(french)}
    votes = defaultdict(Counter)
    for i, matches in candidates.items():
        for q in matches:
            for fa, ea in zip(french[i]["answers"], q["answers"]):
                for value in set(fa["pts"].values()):
                    fr_names = [k for k, v in fa["pts"].items() if v == value]
                    en_names = [k for k, v in ea.get("pts", {}).items() if v == value * scale]
                    if len(fr_names) == 1 and len(en_names) == 1:
                        votes[fr_names[0]][en_names[0]] += 1 / len(matches)
    names = {fr: c.most_common(1)[0][0] for fr, c in votes.items()}
    if len(set(names.values())) != len(names):
        raise SystemExit(f"{game}: nature names do not map one to one: {names}")

    def same(fa, ea):
        if not fa["pts"]:
            return "next" in ea
        return {names[k]: v * scale for k, v in fa["pts"].items()} == ea.get("pts", {})

    ids = dict(MANUAL.get(game, {}))
    for i, f in enumerate(french):
        if i in ids or i in SKIP.get(game, set()):
            continue
        exact = [q["id"] for q in ours if len(q["answers"]) == len(f["answers"])
                 and all(same(fa, ea) for fa, ea in zip(f["answers"], q["answers"]))]
        if len(exact) != 1:
            raise SystemExit(f"{game} #{i} {f['text']!r}: {len(exact)} matches {exact}")
        ids[i] = exact[0]
    return ids, names


def typography(s):
    s = s.replace("...", "…")
    s = re.sub(r"\bCa\b", "Ça", s)
    s = re.sub(r"\bEtes\b", "Êtes", s)
    s = re.sub(r"(^|[\s.!?…])A (?=[a-zà-ÿ])", r"\1À ", s)
    s = re.sub(r"\s+([?!:;»])", "\u00a0\\1", s)  # French spacing, never broken from the word
    s = re.sub(r"«\s*", "«\u00a0", s)
    return s.strip()


def main():
    data = json.load(open(DATA, encoding="utf-8"))
    by_id = {q["id"]: q for q in data["questions"]}
    result, origin = {}, {}
    for game, (url, scale) in PAGES.items():
        french = parse_page(fetch(url))
        ours = [q for q in data["questions"] if game in q["games"]]
        ids, names = match_page(game, french, ours, scale)
        print(f"{game}: {len(french)} on Pokébip, {len(ids)} matched; natures {names}")
        for i, qid in ids.items():
            if qid in result:
                continue
            f = french[i]
            order = ANSWER_ORDER.get(qid, range(len(by_id[qid]["answers"])))
            result[qid] = {"text": f["text"], "answers": [f["answers"][k]["text"] for k in order]}
            origin[qid] = game
    for qid, translation in TRANSLATIONS.items():
        entry = result.setdefault(qid, {"text": "", "answers": []})
        entry["text"] = translation["text"]
        if translation["answers"] is not None:
            entry["answers"] = translation["answers"]
        origin[qid] = "translation" if qid not in origin else origin[qid] + "+translation"
    for qid, wrong, right in FIXES:
        entry = result[qid]
        before = json.dumps(entry, ensure_ascii=False)
        entry["text"] = entry["text"].replace(wrong, right)
        entry["answers"] = [a.replace(wrong, right) for a in entry["answers"]]
        if json.dumps(entry, ensure_ascii=False) == before:
            raise SystemExit(f"fix {qid} {wrong!r} did not apply")
    for entry in result.values():
        entry["text"] = typography(entry["text"])
        entry["answers"] = [typography(a) for a in entry["answers"]]

    missing = [q["id"] for q in data["questions"] if q["id"] not in result]
    if missing:
        raise SystemExit(f"no French text for {missing}")
    for qid, entry in result.items():
        if len(entry["answers"]) != len(by_id[qid]["answers"]):
            raise SystemExit(f"{qid}: {len(entry['answers'])} answers, expected {len(by_id[qid]['answers'])}")

    out = {
        "source": {game: url for game, (url, _) in PAGES.items()},
        "generatedBy": "scripts/build_questions_fr.py",
        "origin": {qid: origin[qid] for qid in sorted(origin)},
        "questions": {qid: result[qid] for qid in sorted(result)},
    }
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Wrote {len(result)} questions to {os.path.relpath(OUT, ROOT)}")


if __name__ == "__main__":
    sys.exit(main())
