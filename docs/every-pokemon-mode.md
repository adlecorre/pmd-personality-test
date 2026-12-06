# Every Pokémon mode: weighting and calculations

> **Status: draft.** This document specifies how the mode picks a Pokémon. Every parameter marked
> _(to calibrate)_ gets its final value from simulation, and this document is updated with it.

## Goals

1. **Explainable**: every result can be justified in one sentence from the player's answers.
2. **Grounded in official data**: natures, base stats, types, gender ratios and capture rates come from
   the main series games, through [PokéAPI](https://pokeapi.co/).
3. **Balanced**: every Pokémon of the pool can come out; the only intended inequality is rarity.
4. **Reproducible**: the same answers and the same seed always give the same Pokémon.

## 1. Pool

Base-stage species (no `evolves_from_species`), excluding:

| Excluded                                  | Count | Why                                    |
| ----------------------------------------- | ----- | -------------------------------------- |
| Legendary and mythical Pokémon            | 94    | Not "someone you could be"             |
| Ultra Beasts (Nihilego … Blacephalon)     | 10    | Legendary-like, not flagged by PokéAPI |
| Paradox Pokémon (Great Tusk … Iron Crown) | 20    | Legendary-like, not flagged by PokéAPI |

**Pool: 423 species**, including 19 baby Pokémon (Pichu, Togepi, …). Counts as of PokéAPI, December 2026. _Open question: keep the babies?_ Dropping them removes Pichu without bringing Pikachu in.

## 2. Inputs

| Symbol | What                                                        | Source                                  |
| ------ | ----------------------------------------------------------- | --------------------------------------- |
| `N`    | Score of each of the 16 natures (vector of 16 integers ≥ 0) | Existing quiz, unchanged                |
| `T`    | Score of each type family (vector of 8 integers ≥ 0)        | New type-affinity questions (section 4) |
| `g`    | Gender: boy or girl                                         | Existing final question                 |

## 3. Stat match

### 3.1 Nature modifiers

In the main series games, each nature raises one stat by 10 % and lowers another by 10 %. Matrix `M`
(16 natures × 5 stats: Atk, Def, SpA, SpD, Spe; HP is never affected):

| Nature  | +   | −   |     | Nature                | +       | −   |
| ------- | --- | --- | --- | --------------------- | ------- | --- |
| Brave   | Atk | Spe |     | Hasty                 | Spe     | Def |
| Lonely  | Atk | Def |     | Jolly                 | Spe     | SpA |
| Bold    | Def | Atk |     | Naive                 | Spe     | SpD |
| Relaxed | Def | Spe |     | Quiet                 | SpA     | Spe |
| Impish  | Def | SpA |     | Rash                  | SpA     | SpD |
| Timid   | Spe | Atk |     | Calm                  | SpD     | Atk |
| Sassy   | SpD | Spe |     | Hardy, Docile, Quirky | neutral |     |

`M[n][s] = +1` for the raised stat, `−1` for the lowered one, `0` otherwise.

### 3.2 Player stat profile

```
P_raw[s] = Σ_n  N[n] × M[n][s]
```

**Bias correction.** The 13 non-neutral natures do not cover the stats evenly: Speed is raised by 4
natures and lowered by 4, Special Attack is raised by only 2. Without correction, special attackers
would almost never come out. Each stat is standardised against its distribution over simulated games
(random answers, same draw as the quiz):

```
P[s] = (P_raw[s] − mean_sim[s]) / sd_sim[s]
```

**Neutral natures.** Hardy, Docile and Quirky add nothing to `P_raw`. A player dominated by them gets a
profile close to 0, which section 3.4 turns into a preference for balanced Pokémon.

### 3.3 Pokémon stat shape

Only the **shape** of the stats matters, not their total: a weak and a strong Pokémon with the same
spread are equally "defensive". For each Pokémon `p` and stat `s` among the 5:

```
shape[p][s] = base[p][s] / Σ_s' base[p][s']
S[p][s]     = (shape[p][s] − mean_pool[s]) / sd_pool[s]       (standardised across the pool)
```

### 3.4 Similarity

```
stat_match(p) = cos(P, S[p])                         ∈ [−1, 1]
```

If `‖P‖ < ε` (neutral player), `stat_match(p) = 1 − ‖S[p]‖ / max_q ‖S[q]‖`, which favours Pokémon whose
stats are closest to the pool average. `ε` _(to calibrate)_.

## 4. Type affinity

New questions, written for this mode in the same tone as the games' questions, stored apart from
`data/pmd_quiz.json`. Each answer gives points to **type families** rather than to the 18 types, which
would be too fine for a handful of questions:

| Family   | Types                    |
| -------- | ------------------------ |
| Water    | Water, Ice               |
| Nature   | Grass, Bug               |
| Fire     | Fire                     |
| Sky      | Flying, Fairy            |
| Earth    | Rock, Ground, Steel      |
| Mystery  | Dark, Ghost, Psychic     |
| Spark    | Electric                 |
| Strength | Normal, Fighting, Poison |

Dragon belongs to no family on purpose: Dragon Pokémon are matched on their other type or on stats.
_(Family list to review once the questions are written.)_

```
T̂[f]          = T[f] / Σ_f' T[f']                    (shares, summing to 1)
type_match(p)  = mean over p's types t of T̂[family(t)]   ∈ [0, 1]
```

Number of questions: 6 to 10 _(to decide)_.

## 5. Rarity

### 5.1 Source: capture rate

The official capture rate (3 to 255; lower is harder to catch) is the only rarity measure available
for every species. Its limits, measured on the pool:

- **It is coarse**: 28 distinct values for 423 species.
- **94 species share 45**, among them every starter, Eevee, the fossils and Dratini. Starters are
  "rare" only because the games give them away.
- **Beldum (3) is an outlier**: 8 times rarer than the next ones (25).

The 16 rarest species of the pool (then 94-way tie at 45):

| Rate | Pokémon                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------- |
| 3    | Beldum                                                                                            |
| 25   | Skarmory, Relicanth, Mantyke (baby), Basculin, Cryogonal, Dhelmise, Bombirdier, Orthworm, Dondozo |
| 30   | Murkrow, Absol, Chatot, Minior, Indeedee                                                          |
| 35   | Ditto                                                                                             |

### 5.2 Prior

```
R(p) = (capture_rate(p) / 255) ^ α
```

`α` sets how much rarity counts. Target share of players once calibrated (section 7):

| α       | Caterpie (255) | Pichu (190) | Bulbasaur (45) | Absol (30) | Beldum (3)  | Most / least |
| ------- | -------------- | ----------- | -------------- | ---------- | ----------- | ------------ |
| 0 (off) | 1 in 423       | 1 in 423    | 1 in 423       | 1 in 423   | 1 in 423    | 1×           |
| **0.5** | 1 in 310       | 1 in 359    | 1 in 738       | 1 in 904   | 1 in 2,857  | 9×           |
| 1 (raw) | 1 in 250       | 1 in 335    | 1 in 1,416     | 1 in 2,124 | 1 in 21,239 | 85×          |

**Proposal: α = 0.5.** Rare Pokémon feel rare without becoming unreachable.

## 6. Final score and pick

### 6.1 Gender filter

Species that only exist in the other gender are removed (PokéAPI `gender_rate`: 0 = male only,
8 = female only). Genderless species stay available to everyone.

### 6.2 Score

```
U(p) = a × stat_match(p) + b × type_match(p) + c × ln R(p) + β(p)
```

| Parameter | Role                               | Start value        |
| --------- | ---------------------------------- | ------------------ |
| `a`       | Weight of the stats                | 1 _(to calibrate)_ |
| `b`       | Weight of the type                 | 1 _(to calibrate)_ |
| `c`       | Weight of rarity (applies α)       | 1                  |
| `β(p)`    | Per-Pokémon correction (section 7) | 0                  |

### 6.3 Pick among the best

Always taking the best score would make the same few Pokémon come out. Instead, keep the `k` best and
draw one with a softmax, from the game's seeded RNG:

```
P(p) = exp(U(p) / τ) / Σ_q∈top-k exp(U(q) / τ)
```

`k = 8`, `τ` _(to calibrate)_: a small `τ` almost always picks the best, a large one picks evenly
among the `k`.

## 7. Calibration

Same method as the balanced question draw (`scripts/calibrate-weights.ts`):

1. Simulate games with random answers (≥ 200,000 per iteration).
2. Target share of each Pokémon: `R(p) / Σ R`. Rarity is the only intended inequality.
3. Update `β(p) ← β(p) + η × ln(target(p) / observed(p))`, clamped.
4. Repeat until the shares are close to the targets.

Checks, run as tests:

- **Reachability**: every Pokémon comes out in at least `X %` of its target share _(to set)_.
- **No hoarding**: no Pokémon above `Y ×` its target share _(to set)_.
- **Coherence**: hand-written cases, e.g. a strongly Bold + Relaxed + Water player must get a slow
  defensive Water Pokémon (Shellder, Slowpoke, …) among the top 3.

## 8. Displayed percentage

Each result can show how common it is: **"about 1 player in N gets this Pokémon"**.

- **Value**: the share of each Pokémon over 1,000,000 simulated games, computed offline after
  calibration and stored with the data. It describes players answering at random, which is the honest
  wording; real players will differ.
- **Real figures**, later: counting results with an analytics tool would give the actual shares.
- **Not to be confused with the match**: the reveal can also show why this Pokémon was chosen (the
  stats and the type it matched). That explanation is computed from the player's own answers.

## 9. Data pipeline

An offline script fetches from PokéAPI, for the pool: id, English and French names, types, base stats,
capture rate, gender rate, baby flag. It writes a versioned JSON file, so the site does not depend on
PokéAPI at runtime. Portraits come from the PMD Sprite Repository; coverage of the 423 species and the
per-species artist credits (CC BY-NC 4.0) are generated by the same script.

## Open questions

1. Keep the 19 baby Pokémon?
2. Number and wording of the type-affinity questions.
3. Final type families.
4. Rarity strength `α` (proposal: 0.5).
