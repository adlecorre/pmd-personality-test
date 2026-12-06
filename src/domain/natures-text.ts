import type { Nature } from './types.ts';

/**
 * Short portraits of each nature, written for this project (not taken from the games).
 * Plain ASCII punctuation only, so the pixel font renders every character.
 */
export const NATURE_TEXT: Readonly<Record<Nature, readonly string[]>> = {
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
};
