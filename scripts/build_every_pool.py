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

It also writes what the app needs: the pool data, the portraits and their credits.

Sources: PokéAPI (GraphQL), PMDCollab/SpriteCollab (tracker, portraits, credits).
Usage: python scripts/build_every_pool.py
  -> docs/every-pokemon/pool.csv          review table
  -> src/domain/every-pool.json           data read by the app
  -> public/portraits/every/<slug>.png    "Normal" portraits (downloaded once)
  -> public/portraits/every/CREDITS.md    portrait credits
"""
import csv
import json
import math
import os
import statistics
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "every-pokemon", "pool.csv")
OUT_JSON = os.path.join(ROOT, "src", "domain", "every-pool.json")
PORTRAITS = os.path.join(ROOT, "public", "portraits", "every")
SPRITECOLLAB = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master"
PNG_SIGNATURE = bytes([0x89]) + b"PNG"
POKEAPI = "https://graphql.pokeapi.co/v1beta2"
TRACKER = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/tracker.json"
USER_AGENT = "pmd-personality-test-data-script"

# Rarity weight, from official data only (docs/every-pokemon-mode.md, section 5):
# R = (capture_rate / 255) ** 0.5 * min(1, 20 / egg_cycles) ** 0.5
def rarity(capture_rate, egg_cycles):
    return (capture_rate / 255) ** 0.5 * min(1, 20 / egg_cycles) ** 0.5


# Tiers: share of the pool in each tier, from the most common to the rarest. The pool is ranked by
# rarity weight (rarest first), ties broken by the base stat total of the line's strongest evolution.
TIER_SHARES = [("Commun", 25), ("Peu commun", 25), ("Rare", 20), ("Épique", 15), ("Légendaire", 10),
               ("Mythique", 5)]


def assign_tiers(pool):
    ranked = sorted(pool, key=lambda s: (s["rarity"], -s["final_bst"], s["id"]))
    start, cumulative = 0, 0
    for name, share in reversed(TIER_SHARES):
        cumulative += share
        end = round(len(pool) * cumulative / 100)
        for s in ranked[start:end]:
            s["tier"] = name
        start = end


# The quiz's balanced draw gives each of the 16 natures about the same share of players; the three
# neutral natures (Hardy, Docile, Quirky) all lead to the "balanced" Pokémon.
PLAYER_NATURES_PER_GROUP = {"Équilibré": 3}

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
  id name evolution_chain_id capture_rate hatch_counter gender_rate is_baby is_legendary is_mythical generation_id evolves_from_species_id
  names: pokemonspeciesnames(where: {language_id: {_eq: 5}}) { name }
  names_en: pokemonspeciesnames(where: {language_id: {_eq: 9}}) { name }
  pokemons(where: {is_default: {_eq: true}}) {
    pokemonstats { base_stat stat { name } }
    pokemontypes(order_by: {slot: asc}) { type { name } }
  } } }"""


def fetch(url, data=None, raw=False, timeout=120):
    headers = {"User-Agent": USER_AGENT}
    if data is not None:
        headers["Content-Type"] = "application/json"
    for attempt in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, headers), timeout=timeout) as r:
                return r.read() if raw else json.load(r)
        except urllib.error.HTTPError as error:
            if error.code != 429:
                raise
        except (TimeoutError, urllib.error.URLError):
            pass
        time.sleep(min(20, timeout) * (attempt + 1))  # rate limited or timed out: back off and retry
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

    # Strongest evolution of each line: the highest base stat total in the evolution chain.
    chain_bst = {}
    for sp in species:
        if sp["pokemons"]:
            bst = sum(st["base_stat"] for st in sp["pokemons"][0]["pokemonstats"])
            chain_bst[sp["evolution_chain_id"]] = max(chain_bst.get(sp["evolution_chain_id"], 0), bst)
    for s in pool:
        s["rarity"] = rarity(s["capture_rate"], s["hatch_counter"])
        s["final_bst"] = chain_bst[s["evolution_chain_id"]]
        s["group"] = "Équilibré" if s["affinity"][0][0] < NEUTRAL_BELOW else NATURE_FR[s["affinity"][0][1]]
        s["gender"] = gender(s["gender_rate"])
    assign_tiers(pool)

    # Share of players: a player of the matching nature and gender gets one of the candidates at random.
    for s in pool:
        share = 0.0
        for index in (1, 2):  # boy, girl: half of the players each
            if s["gender"][index]:
                candidates = sum(1 for o in pool if o["group"] == s["group"] and o["gender"][index])
                share += 0.5 * PLAYER_NATURES_PER_GROUP.get(s["group"], 1) / 16 / candidates
        s["share"] = share

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8-sig", newline="") as f:
        out = csv.writer(f, lineterminator="\n")
        out.writerow(["N°", "Nom", "Name", "Gén.", "Type 1", "Type 2",
                      *(STAT_FR[k] for k in ["hp", *STATS]), "Total",
                      "Nature 1", "Affinité 1", "Nature 2", "Affinité 2",
                      "Genre", "Garçon", "Fille",
                      "Taux de capture", "Cycles d'éclosion", "Score de rareté", "Évolution finale (total)", "Palier",
                      "Part des joueurs (1 sur N)",
                      "Catégorie", "Portrait PMD"])
        for s in pool:
            (a1, n1), (a2, n2) = s["affinity"][:2]
            neutral = a1 < NEUTRAL_BELOW
            label, boy, girl = s["gender"]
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
                s["capture_rate"], s["hatch_counter"], f"{s['rarity']:.3f}", s["final_bst"], s["tier"],
                round(1 / s["share"]),
                category, "oui" if portrait else "non",
            ])

    print(f"{len(pool)} species written to {os.path.relpath(OUT, ROOT)}")
    print("balanced:", sum(1 for s in pool if s["affinity"][0][0] < NEUTRAL_BELOW))
    print("top nature counts:", sorted(
        ((sum(1 for s in pool if s["affinity"][0][0] >= NEUTRAL_BELOW and s["affinity"][0][1] == n), n)
         for n in NATURES), reverse=True))
    print("no portrait:", [s["name"] for s in pool if not has_portrait(tracker, s["id"])])
    print("form-only check:", [n for n in FORM_ONLY_EVOLUTION if n not in {s["name"] for s in species}])
    tiers = [name for name, _ in TIER_SHARES]
    print("tier sizes:", {t: sum(1 for s in pool if s["tier"] == t) for t in tiers})
    print("players per tier:", {t: f"{100 * sum(s['share'] for s in pool if s['tier'] == t):.1f}%" for t in tiers})

    write_app_data(pool)
    write_portraits(pool)


# Keys used by the app: English nature names, "balanced" for the neutral group, tier ids.
NATURE_KEY = {fr: en for en, fr in NATURE_FR.items()}
TIER_KEY = {"Commun": "common", "Peu commun": "uncommon", "Rare": "rare", "Épique": "epic",
            "Légendaire": "legendary", "Mythique": "mythical"}


def write_app_data(pool):
    entries = [{
        "dex": s["id"],
        "slug": s["name"],
        "name": {"en": s["names_en"][0]["name"], "fr": s["names"][0]["name"]},
        "group": NATURE_KEY.get(s["group"], "balanced"),
        "boy": s["gender"][1],
        "girl": s["gender"][2],
        "tier": TIER_KEY[s["tier"]],
    } for s in pool]
    NL = "\n"
    with open(OUT_JSON, "w", encoding="utf-8", newline=NL) as f:
        f.write('{"generatedBy": "scripts/build_every_pool.py", "source": "PokéAPI", "pokemon": [' + NL)
        f.write(("," + NL).join(json.dumps(e, ensure_ascii=False, separators=(",", ":")) for e in entries))
        f.write(NL + "]}" + NL)
    print(f"{len(entries)} entries written to {os.path.relpath(OUT_JSON, ROOT)}")


def credit_names():
    """Discord id -> display name, from SpriteCollab's credit_names.txt."""
    lines = fetch(f"{SPRITECOLLAB}/credit_names.txt", raw=True).decode("utf-8").splitlines()[1:]
    names = {}
    for line in lines:
        cells = line.split("\t")
        if len(cells) >= 2:
            names[cells[1]] = cells[0]
    return names


def portrait_authors(dex, names):
    """Current and earlier authors of the "Normal" portrait, from the species' credits.txt."""
    text = fetch(f"{SPRITECOLLAB}/portrait/{dex:04d}/credits.txt", raw=True, timeout=15).decode("utf-8")
    current, earlier = [], []
    for line in text.splitlines():
        cells = line.split("\t")
        if len(cells) < 5 or "Normal" not in cells[4].split(","):
            continue
        who = names.get(cells[1]) or "unnamed contributor (Discord " + cells[1].strip("<@!>") + ")"
        who = "Spike Chunsoft" if who == "CHUNSOFT" else who
        target = current if cells[2] == "CUR" else earlier
        if who not in target:
            target.append(who)
    earlier = [w for w in earlier if w not in current]
    return current, earlier


def write_portraits(pool):
    os.makedirs(PORTRAITS, exist_ok=True)
    names = credit_names()

    def one(s):
        path = os.path.join(PORTRAITS, f"{s['name']}.png")
        if not os.path.exists(path):  # downloaded once; delete a file to fetch it again
            data = fetch(f"{SPRITECOLLAB}/portrait/{s['id']:04d}/Normal.png", raw=True, timeout=15)
            if not data.startswith(PNG_SIGNATURE):
                raise RuntimeError(f"{s['name']}: not a PNG")
            with open(path + ".part", "wb") as f:
                f.write(data)
            os.replace(path + ".part", path)
        current, earlier = portrait_authors(s["id"], names)
        credit = ", ".join(current) + (f"; earlier: {', '.join(earlier)}" if earlier else "")
        return f"{s['name']}.png", f"{s['id']:04d}", credit

    with ThreadPoolExecutor(max_workers=8) as executor:
        rows = list(executor.map(one, pool))
    width = [max(len(r[i]) for r in rows) for i in range(3)]
    header = ("File", "Dex", "Authors of the Normal portrait")
    width = [max(w, len(h)) for w, h in zip(width, header)]
    lines = [
        "# Portrait credits: Every Pokémon mode",
        "",
        "Source: [PMD Sprite Repository](https://sprites.pmdcollab.org/) "
        "([PMDCollab/SpriteCollab](https://github.com/PMDCollab/SpriteCollab)),",
        "licensed [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Files are the unmodified",
        "`portrait/<dex>/Normal.png` (40×40), renamed after the Pokémon. Authors come from each species'",
        "`credits.txt`; Spike Chunsoft portraits are original artwork from the Pokémon Mystery Dungeon",
        "games (© Nintendo, Creatures, GAME FREAK, Spike Chunsoft). Generated by",
        "`scripts/build_every_pool.py`.",
        "",
        "| " + " | ".join(h.ljust(w) for h, w in zip(header, width)) + " |",
        "| " + " | ".join("-" * w for w in width) + " |",
        *("| " + " | ".join(c.ljust(w) for c, w in zip(r, width)) + " |" for r in rows),
    ]
    with open(os.path.join(PORTRAITS, "CREDITS.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    print(f"{len(rows)} portraits and credits in {os.path.relpath(PORTRAITS, ROOT)}")


if __name__ == "__main__":
    main()
