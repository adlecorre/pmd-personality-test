#!/usr/bin/env python3
"""Build the review table of the Every Pokémon mode pool.

Pool: base-stage species (no pre-evolution) that evolve into at least one species,
legendary and mythical included; Ultra Beasts and species that evolve only
through a regional or specific form excluded. See docs/every-pokemon-mode.md.

For each species, the table gives what the mode will use:
- base stats, and the natures whose stat changes fit the stat spread best;
- gender ratio, and which answer of the boy/girl question can lead to it;
- capture rate and egg cycles, and the share of players it would get from rarity alone;
- whether a PMD Sprite Repository portrait exists.

Sources: PokéAPI (GraphQL), PMDCollab/SpriteCollab tracker.json.
Usage: python scripts/build_every_pool.py  ->  docs/every-pokemon/pool.csv
"""
import csv
import json
import math
import os
import statistics
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "every-pokemon", "pool.csv")
POKEAPI = "https://graphql.pokeapi.co/v1beta2"
TRACKER = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/tracker.json"
USER_AGENT = "pmd-personality-test-data-script"

# Rarity weight, from official data only (docs/every-pokemon-mode.md, section 5):
# R = (capture_rate / 255) ** 0.5 * min(1, 20 / egg_cycles) ** 0.5
def rarity(capture_rate, egg_cycles):
    return (capture_rate / 255) ** 0.5 * min(1, 20 / egg_cycles) ** 0.5


# Tiers: legendary and mythical by their official status, the others by their rarity weight.
TIER_THRESHOLDS = [(0.33, "Épique"), (0.45, "Rare"), (0.80, "Peu commun")]


def tier(species, weight):
    if species["is_mythical"]:
        return "Mythique"
    if species["is_legendary"]:
        return "Légendaire"
    return next((name for limit, name in TIER_THRESHOLDS if weight < limit), "Commun")

# Below this affinity (in standard deviations), no nature stands out: the species is "balanced".
NEUTRAL_BELOW = 1.0

ULTRA_BEASTS = {"nihilego", "buzzwole", "pheromosa", "xurkitree", "celesteela", "kartana",
                "guzzlord", "poipole", "stakataka", "blacephalon"}
# Excluded: only a regional form or a single form evolves; the usual form does not.
FORM_ONLY_EVOLUTION = {
    "farfetchd": "Galar form only (Sirfetch'd)",
    "qwilfish": "Hisui form only (Overqwil)",
    "corsola": "Galar form only (Cursola)",
    "basculin": "White-Striped form only (Basculegion)",
}

STATS = ["attack", "defense", "special-attack", "special-defense", "speed"]  # natures never touch HP
STAT_FR = {"hp": "PV", "attack": "Atq", "defense": "Déf", "special-attack": "AtqSpé",
           "special-defense": "DéfSpé", "speed": "Vit"}
# Main series nature effects: (raised stat, lowered stat). Hardy, Docile and Quirky are neutral.
NATURES = {
    "Brave": ("attack", "speed"), "Lonely": ("attack", "defense"),
    "Bold": ("defense", "attack"), "Relaxed": ("defense", "speed"), "Impish": ("defense", "special-attack"),
    "Timid": ("speed", "attack"), "Hasty": ("speed", "defense"), "Jolly": ("speed", "special-attack"),
    "Naive": ("speed", "special-defense"), "Quiet": ("special-attack", "speed"),
    "Rash": ("special-attack", "special-defense"), "Calm": ("special-defense", "attack"),
    "Sassy": ("special-defense", "speed"),
}
NATURE_FR = {"Brave": "Courageux", "Lonely": "Solitaire", "Bold": "Audacieux", "Relaxed": "Relax",
             "Impish": "Espiègle", "Timid": "Timide", "Hasty": "Pressé", "Jolly": "Enjoué",
             "Naive": "Naïf", "Quiet": "Silencieux", "Rash": "Spontané", "Calm": "Calme",
             "Sassy": "Effronté"}
TYPE_FR = {"normal": "Normal", "fire": "Feu", "water": "Eau", "grass": "Plante", "electric": "Électrik",
           "ice": "Glace", "fighting": "Combat", "poison": "Poison", "ground": "Sol", "flying": "Vol",
           "psychic": "Psy", "bug": "Insecte", "rock": "Roche", "ghost": "Spectre", "dragon": "Dragon",
           "dark": "Ténèbres", "steel": "Acier", "fairy": "Fée"}

QUERY = """{ species: pokemonspecies(limit: 2000) {
  id name capture_rate hatch_counter gender_rate is_baby is_legendary is_mythical generation_id evolves_from_species_id
  names: pokemonspeciesnames(where: {language_id: {_eq: 5}}) { name }
  pokemons(where: {is_default: {_eq: true}}) {
    pokemonstats { base_stat stat { name } }
    pokemontypes(order_by: {slot: asc}) { type { name } }
  } } }"""


def fetch(url, data=None):
    headers = {"User-Agent": USER_AGENT}
    if data is not None:
        headers["Content-Type"] = "application/json"
    for attempt in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, headers), timeout=120) as r:
                return json.load(r)
        except urllib.error.HTTPError as error:
            if error.code != 429:
                raise
        except (TimeoutError, urllib.error.URLError):
            pass
        time.sleep(20 * (attempt + 1))  # rate limited or timed out: back off and retry
    raise RuntimeError(f"{url}: no answer after 6 attempts")


def gender(rate):
    """PokéAPI gender_rate: -1 genderless, else eighths of females."""
    if rate == -1:
        return "Asexué", True, True
    if rate in (0, 8):
        return ("♂ uniquement", True, False) if rate == 0 else ("♀ uniquement", False, True)
    female = rate / 8 * 100
    return f"♂ {100 - female:g} % / ♀ {female:g} %", True, True


def has_portrait(tracker, dex):
    """A "Normal" key means the file exists; its boolean value is the lock flag, not presence."""
    return "Normal" in tracker.get(f"{dex:04d}", {}).get("portrait_files", {})


def main():
    species = fetch(POKEAPI, json.dumps({"query": QUERY}).encode())["data"]["species"]
    tracker = fetch(TRACKER)
    parents = {s["evolves_from_species_id"] for s in species if s["evolves_from_species_id"]}
    pool = [s for s in species
            if not s["evolves_from_species_id"] and s["id"] in parents and s["name"] not in ULTRA_BEASTS | FORM_ONLY_EVOLUTION.keys()]
    pool.sort(key=lambda s: s["id"])

    for s in pool:
        form = s["pokemons"][0]
        s["base"] = {st["stat"]["name"]: st["base_stat"] for st in form["pokemonstats"]}
        s["types"] = [t["type"]["name"] for t in form["pokemontypes"]]
        total = sum(s["base"][k] for k in STATS)
        s["shape"] = {k: s["base"][k] / total for k in STATS}

    # Stat spread standardised across the pool, then one affinity per nature: raised minus lowered.
    mean = {k: statistics.mean(s["shape"][k] for s in pool) for k in STATS}
    sd = {k: statistics.pstdev(s["shape"][k] for s in pool) for k in STATS}
    for s in pool:
        z = {k: (s["shape"][k] - mean[k]) / sd[k] for k in STATS}
        s["affinity"] = sorted(((z[up] - z[down], n) for n, (up, down) in NATURES.items()), reverse=True)

    weights = {s["id"]: rarity(s["capture_rate"], s["hatch_counter"]) for s in pool}
    weight_sum = sum(weights.values())

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8-sig", newline="") as f:
        out = csv.writer(f, lineterminator="\n")
        out.writerow(["N°", "Nom", "Name", "Gén.", "Type 1", "Type 2",
                      *(STAT_FR[k] for k in ["hp", *STATS]), "Total",
                      "Nature 1", "Affinité 1", "Nature 2", "Affinité 2",
                      "Genre", "Garçon", "Fille",
                      "Taux de capture", "Cycles d'éclosion", "Rareté (1 sur N)", "Palier",
                      "Catégorie", "Portrait PMD"])
        for s in pool:
            (a1, n1), (a2, n2) = s["affinity"][:2]
            neutral = a1 < NEUTRAL_BELOW
            label, boy, girl = gender(s["gender_rate"])
            category = ("Légendaire" if s["is_legendary"] else "Fabuleux" if s["is_mythical"]
                        else "Bébé" if s["is_baby"] else "")
            portrait = has_portrait(tracker, s["id"])
            out.writerow([
                s["id"], s["names"][0]["name"] if s["names"] else s["name"], s["name"],
                s["generation_id"], *(TYPE_FR[t] for t in s["types"]), *([""] * (2 - len(s["types"]))),
                *(s["base"][k] for k in ["hp", *STATS]), sum(s["base"].values()),
                "Équilibré" if neutral else NATURE_FR[n1], f"{a1:.2f}",
                "" if neutral else NATURE_FR[n2], "" if neutral else f"{a2:.2f}",
                label, "oui" if boy else "non", "oui" if girl else "non",
                s["capture_rate"], s["hatch_counter"], round(weight_sum / weights[s["id"]]), tier(s, weights[s["id"]]),
                category, "oui" if portrait else "non",
            ])

    print(f"{len(pool)} species written to {os.path.relpath(OUT, ROOT)}")
    print("balanced:", sum(1 for s in pool if s["affinity"][0][0] < NEUTRAL_BELOW))
    print("top nature counts:", sorted(
        ((sum(1 for s in pool if s["affinity"][0][0] >= NEUTRAL_BELOW and s["affinity"][0][1] == n), n)
         for n in NATURES), reverse=True))
    print("no portrait:", [s["name"] for s in pool if not has_portrait(tracker, s["id"])])
    print("form-only check:", [n for n in FORM_ONLY_EVOLUTION if n not in {s["name"] for s in species}])
    print("max/min rarity:", round(max(weights.values()) / min(weights.values()), 1))


if __name__ == "__main__":
    main()
