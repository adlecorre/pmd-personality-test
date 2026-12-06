# PMD Personality Test

A fan-made web version of the personality quiz that opens the **Pokémon Mystery Dungeon** games: answer a
few questions, get one of 16 natures, and find out which Pokémon you would be: one of the games' starters,
or any of 335 Pokémon in the _All-Stars_ mode.

Built with Vite, React 19 and strict TypeScript. The quiz logic is a pure, seedable, tested domain layer
that reproduces the reference Python engine game for game.

**Play it:** https://adlecorre.github.io/pmd-personality-test/

<p align="center">
  <img src="docs/screenshots/home.gif" alt="Home page: the title, a strip of Pokémon portraits scrolling by, the three modes and the shifting background" width="49%" />
  <img src="docs/screenshots/mythical-reveal.gif" alt="A Mythical reveal in the All-Stars mode: light gathers, a flash, then Dratini's card under a rainbow and confetti" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshots/result-epic.png" alt="An Epic result in the All-Stars mode: Lickitung's portrait card above the action bar" width="49%" />
  <img src="docs/screenshots/home-phone.png" alt="Home page on a phone" width="23%" />
</p>
<p align="center"><sub>Home page, a Mythical reveal and an Epic result on a desktop; home page on a phone (French interface).</sub></p>

## Tech stack

| Area          | Tools                                                                        |
| ------------- | ---------------------------------------------------------------------------- |
| Language      | TypeScript 6, strict mode (`noUncheckedIndexedAccess`, exact optional types) |
| UI            | React 19, CSS Modules, Motion (animations), Font Awesome (icons)             |
| Graphics      | WebGL fragment shader (procedural background)                                |
| Audio         | Web Audio API (music fades, synthesised sound effects)                       |
| Build         | Vite 8                                                                       |
| Tests         | Vitest, Testing Library, jsdom; Python reference engine for parity           |
| Code quality  | ESLint (typescript-eslint strict, React Hooks rules), Prettier               |
| CI / hosting  | GitHub Actions, GitHub Pages                                                 |
| Offline tools | Python (parity fixtures, French texts, web font), tsx (weight calibration)   |

## Features

- **Three modes**: _Classic_ (8 questions, like the games), _Full_ (24 questions, for a steadier result)
  and _All-Stars_ (24 questions, see [below](#all-stars-mode)), then the boy/girl question.
  Follow-up questions don't count toward the total.
- **Balanced draw**: question weights are calibrated by simulation so that every nature comes out about
  as often as the others (see [below](#a-balanced-draw)).
- **Game-like presentation**: typewriter dialogue (skippable), cursor menus, pixel font, an animated
  procedural background, music and sound effects.
- **Staged reveal**: flash, nature, a two-line portrait of the nature, then a result card with the
  Pokémon's portrait. A score chart shows the points per nature and explains ties. In the All-Stars
  mode the reveal grows with the Pokémon's rarity tier, from a plain card to a Mythical's suspense,
  shock waves, rainbow and confetti.
- **Sharing**: `?r=Hardy-male` (or `?r=Relaxed-female-slowpoke`) links open straight on the result; Web
  Share API with a copy-link fallback.
- **English and French**: the French questions use the games' own French wording where it is known.
- **Keyboard, mouse and touch**: arrow keys, Enter/Space, click or tap everywhere, laid out for phones
  down to 360×640. Screen readers get each question and the full result at once instead of the typing
  effect.
- **Preferences remembered**: language, sound, and whether to show which game a question comes from.

## Getting started

Requires Node.js 20 or later.

```sh
npm install
npm run dev        # http://localhost:5173
```

| Script                       | What it does                                                         |
| ---------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                | Development server                                                   |
| `npm run build`              | Type-check, then production build in `dist/`                         |
| `npm run preview`            | Serve the production build                                           |
| `npm test`                   | Unit and component tests (Vitest)                                    |
| `npm run lint` / `typecheck` | ESLint (type-aware, React compiler rules) / `tsc`                    |
| `npm run check`              | Everything CI runs: format, lint, types, tests, build                |
| `npm run calibrate`          | Recompute the draw weights in `src/domain/draw-weights.json` (~75 s) |

The background has a development page at `/lab/background/`, comparing the shader with a reference video
side by side.

## How it works

### Project layout

```
data/              Quiz data, reference engine and scraper (read-only, never edited)
docs/              All-Stars mode: method, calculations and the pool table
scripts/           Offline tools: parity fixtures, weight calibration, French text, web font, pool
src/domain/        Pure logic: parsing, RNG, draw, scoring, sharing. No React, no DOM.
src/state/         Quiz state machine (a reducer): home → quiz → gender → reveal
src/components/    Dialog box, cursor menu, typed text, toolbar, portrait, progress bar
src/screens/       Home, quiz, reveal and score chart
src/background/    WebGL background (shader + palette sampled from the games)
src/audio/         Web Audio engine: music fades and square-wave sound effects
src/i18n/          Locales, UI messages, nature and Pokémon names, French questions
tests/fixtures/    300 games played by the Python engine, replayed by the tests
```

### Data and parity

`data/pmd_quiz.json` holds the 171 questions with their points per nature, and `data/quiz_engine.py` is
the reference engine. The data is validated when the app loads (`src/domain/parse.ts`), so a broken file
fails loudly instead of producing wrong results.

To prove the TypeScript engine matches the Python one, `scripts/make_parity_fixtures.py` plays 300 games
with the Python engine. The tests replay the same questions and answers and check the score (in the same
order), the tied leaders, the nature and the Pokémon.

### A balanced draw

Drawing questions uniformly favours some natures heavily: some natures appear in many questions with
big points, others in few. With random answers, the most frequent nature came out **5.5×** more often
than the rarest with 8 questions, and **17.9×** with 24.

`scripts/calibrate-weights.ts` gives each question a weight, simulates thousands of games, and adjusts
the weights step by step until every nature lands near 1/16. Questions are then drawn with weighted
sampling without replacement (Efraimidis–Spirakis), from a seeded RNG (mulberry32). On fresh simulated
games, the max/min ratio drops to about **1.2**, and every nature stays above 5.7 % (6.25 % would be
perfect).

Everything random takes a seed, so any game can be replayed exactly in tests.

### All-Stars mode

The pool is the 335 base-stage Pokémon that evolve, legendary and mythical ones included. Each one gets
a nature from its base stats: every nature raises one stat and lowers another in the main games (Bold:
+Defense, −Attack), so a Pokémon belongs to the nature that best matches its stat shape, or to a
balanced group for flat stats. Species of a single gender only go to players of that gender.

At the end of the quiz, the player gets one Pokémon drawn at random, with equal chances, among those of
their nature's group that their gender allows. Rarity plays no part in the draw: it only sets the tier
shown on the card (Common to Mythical, 25/25/20/15/10/5 % of the pool), from a score combining capture
rate and egg cycles.

[`docs/every-pokemon-mode.md`](docs/every-pokemon-mode.md) details every step and formula, and
[`docs/every-pokemon/pool.csv`](docs/every-pokemon/pool.csv) lists the pool with its stats, groups and
tiers. `scripts/build_every_pool.py` builds both, along with the app's data and the portraits.

### Translations

The French questions come from the Pokébip transcriptions of the three games. They are matched to the
English questions by their points, not by position. `scripts/build_questions_fr.py` downloads them, then
applies documented fixes: typos, answer order, and four questions written for this project. Q059 and Q075
have no usable French text, and Q090 and Q168 are worded so that their answers match their points.
Nature and Pokémon names follow the French games.

### Data notes

`data/pmd_quiz.json` is kept as provided. One gap is filled when the data loads, in
[`src/domain/data-fixes.ts`](src/domain/data-fixes.ts): Q138 has a single answer ("Yes"), so the app adds
the "No" that Pokébip lists (Hardy +2). These other differences with other sources were found and left
as they are:

- Q084 gives Quirky 3 points; Pokébip says 4. 17 point values differ in total.
- Q052 lists its answers in a different order on Pokébip.

## Accessibility

- Every action works with the keyboard; menus use roving focus and arrow keys.
- Questions are exposed as labelled radio groups, the result actions as a menu, the score as a table.
- The typed text is hidden from assistive technology; the full text is available immediately.
- `prefers-reduced-motion` turns off the typing, transitions and the animated background.
- The page language follows the selected locale.

## Credits and licences

The code is released under the [MIT License](LICENSE). The assets below keep their own licences.

Fan project, not affiliated with Nintendo, Creatures, GAME FREAK, Spike Chunsoft or The Pokémon Company.
Pokémon and Pokémon Mystery Dungeon are trademarks of their respective owners.

- **Questions**: from the Pokémon Mystery Dungeon games, via the Pokémon Wiki (English) and
  [Pokébip](https://www.pokebip.com/) (French).
- **Portraits**: [PMD Sprite Repository](https://sprites.pmdcollab.org/), CC BY-NC 4.0. Details in
  [`public/portraits/CREDITS.md`](public/portraits/CREDITS.md), and per portrait for the All-Stars
  mode in [`public/portraits/every/CREDITS.md`](public/portraits/every/CREDITS.md).
- **Pokémon data** (All-Stars mode): [PokéAPI](https://pokeapi.co/).
- **Font**: PKMN Mystery Dungeon (Extended) by N0tHumqn, SIL Open Font License.
- **Icons**: [Font Awesome Free](https://fontawesome.com/), CC BY 4.0.

## How this was built

This project was built with [Claude Code](https://claude.com/claude-code), which co-signs the commits.
My part was the brief and the decisions: the requirements, the modes and question counts, the
data sources, keeping the data untouched, reviewing the anomalies found, and the visual direction.
Claude Code wrote most of the code, step by step, with tests and a build at every commit.

## Roadmap

**Version 1.0**: both quiz modes with a balanced draw, staged reveal and score chart, shareable
links, English and French, keyboard/touch/screen-reader support, music and sound effects, automatic
deployment.

**Version 1.1**: the All-Stars mode (335 Pokémon, rarity tiers and tier reveals), a result card with
an action bar and a score window, and a phone layout pass.

**Version 1.2** (current): faster first paint (Lighthouse mobile: performance 96, accessibility,
best practices and SEO 100), a title-screen home page, the Every Pokémon mode renamed All-Stars, the
missing answer of Q138 added at load time, a favicon and screenshots.

Next:

- [ ] End-to-end tests with Playwright, run in CI.
- [ ] Accessibility audit with axe.
- [ ] Sharing: a social preview image for links (Open Graph), and the result as a PNG (the portrait
      and the final dialog box).
- [ ] Partner choice, as in the games: after the result, pick a partner among the starters, not of
      your own type.
- [ ] All-Stars collection: the Pokémon you got, kept in the browser ("12 / 335"), with their tier.
- [ ] Rare shiny portraits in the All-Stars mode, where the Sprite Repository has them.
- [ ] Single-game test: questions from Rescue Team only, or Explorers only (each question already
      names its games).
- [ ] Music picker: the title theme of each game generation (Rescue Team, Explorers, and later
      ones), remembered between visits.
