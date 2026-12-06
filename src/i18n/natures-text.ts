import type { Nature } from '../domain/types.ts';
import type { Locale } from './locale.ts';

/**
 * Short portraits of each nature, written for this project (not taken from the games),
 * in each language. Characters stay within the pixel font's coverage.
 */
export const NATURE_TEXT: Readonly<Record<Locale, Readonly<Record<Nature, readonly string[]>>>> = {
  en: {
    Hardy: [
      'You keep going when the path gets steep, and you rarely ask for a break.',
      'Others feel steadier just walking next to you.',
    ],
    Docile: [
      'You listen first and decide second. Peace matters to you more than being right.',
      'Your quiet kindness holds a team together more than you know.',
    ],
    Brave: [
      'When something goes wrong, you are already moving toward it.',
      'Fear shows up for you too, but it never gets the last word.',
    ],
    Jolly: [
      'You find the fun in almost anything, even a long, damp cave.',
      'Your laugh is the kind that spreads from one face to the next.',
    ],
    Impish: [
      'You love a good prank and a better comeback.',
      'Underneath the mischief is a sharp mind that notices everything.',
    ],
    Naive: [
      'You see the world with open eyes and assume the best of everyone.',
      'That trust can trip you up, but it also opens doors others never try.',
    ],
    Timid: [
      'You think things through before stepping forward, sometimes twice.',
      'When you finally act, it is with care that bolder folk often lack.',
    ],
    Hasty: [
      'Why wait when you could already be there? You move at full speed.',
      'Patience is not your strong point, but momentum certainly is.',
    ],
    Sassy: [
      'You say what you think, and you think quite a lot.',
      'Your confidence can sting, but nobody ever has to guess where you stand.',
    ],
    Calm: [
      'Storms come and go while you stay right where you are.',
      'Friends seek you out when they need a clear head and a soft voice.',
    ],
    Relaxed: [
      'You take life at your own pace and refuse to be rushed.',
      'Somehow things tend to work out for you anyway.',
    ],
    Lonely: [
      'You are happy in your own company and need little to feel at home.',
      'Few get close to you, but those who do find a loyal friend.',
    ],
    Quirky: [
      'You march to a rhythm only you can hear, and you like it that way.',
      'Your odd little ideas turn out to be right more often than not.',
    ],
    Bold: [
      'You walk into a room as if it already belongs to you.',
      'Rules are suggestions, and you have a few suggestions of your own.',
    ],
    Quiet: [
      'You speak rarely, so people lean in when you do.',
      'Still waters run deep, and yours go a very long way down.',
    ],
    Rash: [
      'You leap first and look somewhere around the middle of the fall.',
      'It gets you into trouble, and it gets you to places nobody else reaches.',
    ],
  },
  fr: {
    Hardy: [
      'Quand le chemin grimpe, vous continuez sans demander de pause.',
      'Rien qu’à marcher à vos côtés, les autres se sentent plus solides.',
    ],
    Docile: [
      'Vous écoutez d’abord, vous décidez ensuite. La paix compte plus pour vous que d’avoir raison.',
      'Votre gentillesse discrète soude une équipe bien plus que vous ne le pensez.',
    ],
    Brave: [
      'Quand quelque chose tourne mal, vous êtes déjà en route pour y faire face.',
      'La peur vous rend visite à vous aussi, mais elle n’a jamais le dernier mot.',
    ],
    Jolly: [
      'Vous trouvez le côté amusant de presque tout, même d’une longue grotte humide.',
      'Votre rire est de ceux qui passent d’un visage à l’autre.',
    ],
    Impish: [
      'Vous adorez les bonnes farces, et encore plus les répliques bien senties.',
      'Derrière l’espièglerie se cache un esprit vif à qui rien n’échappe.',
    ],
    Naive: [
      'Vous regardez le monde avec de grands yeux et prêtez à chacun les meilleures intentions.',
      'Cette confiance vous joue parfois des tours, mais elle ouvre des portes que d’autres n’osent pas pousser.',
    ],
    Timid: [
      'Vous réfléchissez avant de faire un pas, et parfois deux fois.',
      'Quand vous agissez enfin, c’est avec un soin qui manque souvent aux plus hardis.',
    ],
    Hasty: [
      'Pourquoi attendre quand on pourrait déjà y être ? Vous filez à toute allure.',
      'La patience n’est pas votre fort, mais l’élan, ça, vous connaissez.',
    ],
    Sassy: [
      'Vous dites ce que vous pensez, et vous pensez beaucoup.',
      'Votre aplomb peut piquer, mais personne n’a jamais à deviner de quel côté vous êtes.',
    ],
    Calm: [
      'Les tempêtes passent, et vous restez exactement là où vous êtes.',
      'Vos amis viennent vous trouver quand ils ont besoin d’une tête froide et d’une voix douce.',
    ],
    Relaxed: [
      'Vous vivez à votre rythme et refusez qu’on vous presse.',
      'Et pourtant, les choses finissent presque toujours par s’arranger pour vous.',
    ],
    Lonely: [
      'Votre propre compagnie vous suffit, et il vous faut peu pour vous sentir chez vous.',
      'Rares sont ceux qui vous approchent, mais ils trouvent en vous un ami fidèle.',
    ],
    Quirky: [
      'Vous avancez sur un rythme que vous seul entendez, et ça vous va très bien.',
      'Vos drôles de petites idées s’avèrent justes plus souvent qu’à leur tour.',
    ],
    Bold: [
      'Vous entrez dans une pièce comme si elle vous appartenait déjà.',
      'Les règles sont des suggestions, et vous avez quelques suggestions à faire.',
    ],
    Quiet: [
      'Vous parlez peu, alors on tend l’oreille quand vous le faites.',
      'Il n’est pire eau que l’eau qui dort, et la vôtre est très, très profonde.',
    ],
    Rash: [
      'Vous sautez d’abord et regardez quelque part au milieu de la chute.',
      'Cela vous attire des ennuis, et vous mène là où personne d’autre n’arrive.',
    ],
  },
};
