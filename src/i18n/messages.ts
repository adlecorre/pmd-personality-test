import type { TextSegment } from '../components/TypedText.tsx';
import type { Tier } from '../domain/every-pool.ts';
import type { Gender } from '../domain/types.ts';
import type { Locale } from './locale.ts';

/** French typography: a non-breaking space before ! ? : ; and inside « ». */
const NB = '\u00a0';

export interface Messages {
  documentTitle: string;
  kicker: string;
  title: string;
  intro: (classic: number, full: number, pool: number) => string;
  modeClassic: (count: number) => string;
  modeFull: (count: number) => string;
  modeEvery: (count: number) => string;
  /** Rarity tier names, Every Pokémon mode. */
  tiers: Readonly<Record<Tier, string>>;
  tierLabel: (tier: string) => string;
  /** The player's nature on the result card. */
  natureLine: (nature: string) => string;
  sound: string;
  soundOn: string;
  soundOff: string;
  /** Visible text of the language switch: the language it switches to. */
  switchLanguage: string;
  switchLanguageLabel: string;
  /** Toggle for the game chips: an action, named after what it will do. */
  showGames: string;
  hideGames: string;
  gamesHint: string;
  restart: string;
  home: string;
  progress: string;
  progressText: (current: number, total: number) => string;
  fromGame: (game: string) => string;
  finalQuestion: string;
  genders: Readonly<Record<Gender, string>>;
  revealNature: (nature: string) => TextSegment[];
  revealPokemon: (pokemon: string) => TextSegment[];
  resultStatus: (nature: string) => string;
  scoreDetails: string;
  back: string;
  share: string;
  playAgain: string;
  changeMode: string;
  takeTest: string;
  linkCopied: string;
  shareFailed: string;
  shareTitle: string;
  shareText: (nature: string, pokemon: string) => string;
  chartCaption: string;
  chartTie: (count: number) => string;
  you: string;
  columnNature: string;
  columnPoints: string;
  creditsDisclaimer: string;
  creditsFont: string;
  creditsQuestions: string;
  creditsPortraits: string;
  creditsIcons: string;
  credits: string;
  actions: string;
}

const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

const en: Messages = {
  documentTitle: 'PMD Personality Test',
  kicker: 'Pokémon Mystery Dungeon',
  title: 'Personality Test',
  intro: (classic, full, pool) =>
    'Welcome! Before your adventure begins, answer a few questions honestly. ' +
    `The classic test asks ${classic} questions, like the games. ` +
    `The full test asks ${full}, for a more reliable result. ` +
    `The Every Pokémon test asks ${full} too, and can make you any of ${pool} Pokémon.`,
  modeClassic: (count) => `Classic (${count} questions)`,
  modeFull: (count) => `Full (${count} questions)`,
  modeEvery: (count) => `Every Pokémon (${count} questions)`,
  tiers: {
    common: 'Common',
    uncommon: 'Uncommon',
    rare: 'Rare',
    epic: 'Epic',
    legendary: 'Legendary',
    mythical: 'Mythical',
  },
  tierLabel: (tier) => `Rarity: ${tier}`,
  natureLine: (nature) => `${nature} nature`,
  sound: 'Sound',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  switchLanguage: 'FR',
  switchLanguageLabel: 'Passer en français',
  showGames: 'Show game',
  hideGames: 'Hide game',
  gamesHint: 'Which game each question comes from',
  restart: 'Restart',
  home: 'Home',
  progress: 'Progress',
  progressText: (current, total) => `Question ${current} of ${total}`,
  fromGame: (game) => `From ${game}`,
  finalQuestion: 'Are you a boy or a girl?',
  genders: { male: 'Boy.', female: 'Girl.' },
  revealNature: (nature) => [
    { text: 'You seem to be... the ' },
    { text: nature, em: true },
    { text: ' type.' },
  ],
  revealPokemon: (pokemon) => [
    { text: `...You will be ${article(pokemon)} ` },
    { text: pokemon, em: true },
    { text: '!' },
  ],
  resultStatus: (nature) => `Result: ${nature} nature.`,
  scoreDetails: 'Score details',
  back: 'Back',
  share: 'Share',
  playAgain: 'Play again',
  changeMode: 'Change mode',
  takeTest: 'Take the test',
  linkCopied: 'Link copied!',
  shareFailed: 'Could not share the link.',
  shareTitle: 'PMD Personality Test',
  shareText: (nature, pokemon) =>
    `I took the Pokémon Mystery Dungeon personality test: I'm the ${nature} type, so I'd be ${article(pokemon)} ${pokemon}!`,
  chartCaption: 'Points per nature',
  chartTie: (count) => `${count}-way tie at the top: your nature was picked at random among them.`,
  you: '(you)',
  columnNature: 'Nature',
  columnPoints: 'Points',
  creditsDisclaimer:
    'Fan project, not affiliated with Nintendo, Creatures, Game Freak, Spike Chunsoft or The Pokémon Company. Pokémon names are trademarks of their owners.',
  creditsFont: 'Font: PKMN Mystery Dungeon (Extended) by N0tHumqn, Open Font License.',
  creditsQuestions:
    'Questions from the Pokémon Mystery Dungeon games, via the Pokémon Wiki (English) and Pokébip (French).',
  creditsPortraits:
    'Portraits: PMD Sprite Repository (sprites.pmdcollab.org), CC BY-NC 4.0. Original art by Spike Chunsoft, with contributions by Emboarger, Emmuffin and Fearless-Quit. Every Pokémon mode: artists listed in portraits/every/CREDITS.md.',
  creditsIcons: 'Icons: Font Awesome Free, CC BY 4.0.',
  credits: 'Credits & legal',
  actions: 'What next?',
};

const fr: Messages = {
  documentTitle: 'Test de personnalité PDM',
  kicker: 'Pokémon Donjon Mystère',
  title: 'Test de personnalité',
  intro: (classic, full, pool) =>
    `Bienvenue${NB}! Avant que votre aventure ne commence, répondez sincèrement à quelques questions. ` +
    `Le test classique en compte ${classic}, comme dans les jeux. ` +
    `Le test complet en compte ${full}, pour un résultat plus fiable. ` +
    `Le test Tous les Pokémon en compte ${full} aussi, et peut faire de vous l’un des ${pool} Pokémon.`,
  modeClassic: (count) => `Classique (${count} questions)`,
  modeFull: (count) => `Complet (${count} questions)`,
  modeEvery: (count) => `Tous les Pokémon (${count} questions)`,
  tiers: {
    common: 'Commun',
    uncommon: 'Peu commun',
    rare: 'Rare',
    epic: 'Épique',
    legendary: 'Légendaire',
    mythical: 'Mythique',
  },
  tierLabel: (tier) => `Rareté${NB}: ${tier}`,
  natureLine: (nature) => `Type ${nature}`,
  sound: 'Son',
  soundOn: 'Son activé',
  soundOff: 'Son coupé',
  switchLanguage: 'EN',
  switchLanguageLabel: 'Switch to English',
  showGames: 'Afficher le jeu',
  hideGames: 'Masquer le jeu',
  gamesHint: 'Le jeu dont vient chaque question',
  restart: 'Recommencer',
  home: 'Accueil',
  progress: 'Progression',
  progressText: (current, total) => `Question ${current} sur ${total}`,
  fromGame: (game) => `Tirée de ${game}`,
  finalQuestion: `Êtes-vous un garçon ou une fille${NB}?`,
  genders: { male: 'Un garçon.', female: 'Une fille.' },
  revealNature: (nature) => [
    { text: 'Vous semblez être… du type ' },
    { text: nature, em: true },
    { text: '.' },
  ],
  revealPokemon: (pokemon) => [
    { text: '…Vous serez un ' },
    { text: pokemon, em: true },
    { text: `${NB}!` },
  ],
  resultStatus: (nature) => `Résultat${NB}: type ${nature}.`,
  scoreDetails: 'Détail du score',
  back: 'Retour',
  share: 'Partager',
  playAgain: 'Rejouer',
  changeMode: 'Changer de mode',
  takeTest: 'Faire le test',
  linkCopied: `Lien copié${NB}!`,
  shareFailed: 'Impossible de partager le lien.',
  shareTitle: 'Test de personnalité PDM',
  shareText: (nature, pokemon) =>
    `J’ai fait le test de personnalité de Pokémon Donjon Mystère${NB}: je suis du type ${nature}, je serais un ${pokemon}${NB}!`,
  chartCaption: 'Points par nature',
  chartTie: (count) =>
    `Égalité entre ${count} natures en tête${NB}: la vôtre a été tirée au sort parmi elles.`,
  you: '(vous)',
  columnNature: 'Nature',
  columnPoints: 'Points',
  creditsDisclaimer:
    'Projet de fan, sans lien avec Nintendo, Creatures, Game Freak, Spike Chunsoft ou The Pokémon Company. Les noms de Pokémon sont des marques de leurs propriétaires.',
  creditsFont: `Police${NB}: PKMN Mystery Dungeon (Extended) par N0tHumqn, Open Font License.`,
  creditsQuestions:
    'Questions issues des jeux Pokémon Donjon Mystère, via Pokébip (français) et le Pokémon Wiki (anglais).',
  creditsPortraits: `Portraits${NB}: PMD Sprite Repository (sprites.pmdcollab.org), CC BY-NC 4.0. Dessins originaux de Spike Chunsoft, avec des contributions d’Emboarger, Emmuffin et Fearless-Quit. Mode Tous les Pokémon${NB}: artistes listés dans portraits/every/CREDITS.md.`,
  creditsIcons: `Icônes${NB}: Font Awesome Free, CC BY 4.0.`,
  credits: 'Crédits et mentions légales',
  actions: `Et maintenant${NB}?`,
};

export const MESSAGES: Readonly<Record<Locale, Messages>> = { en, fr };
