/**
 * Background colour cycle, sampled from the reference footage every 0.5 s over one
 * full loop (about 8.5 s): pale lavender and pink, then saturated red, yellow, green,
 * cyan and blue.
 */
export const PALETTE: readonly (readonly [number, number, number])[] = [
  [255, 174, 255],
  [255, 100, 140],
  [255, 34, 57],
  [254, 26, 1],
  [255, 91, 1],
  [255, 142, 2],
  [255, 189, 35],
  [255, 232, 67],
  [172, 247, 49],
  [82, 255, 25],
  [1, 255, 25],
  [2, 254, 140],
  [1, 254, 255],
  [26, 222, 255],
  [59, 173, 255],
  [116, 157, 255],
  [198, 166, 254],
];

export const CYCLE_SECONDS = 8.5;

/** Background colour at time `t` (seconds), as RGB in [0, 1]. Linear blend between samples. */
export function paletteAt(t: number): [number, number, number] {
  const n = PALETTE.length;
  const position = ((((t / CYCLE_SECONDS) % 1) + 1) % 1) * n;
  const i = Math.floor(position);
  const f = position - i;
  const a = PALETTE[i % n] ?? PALETTE[0];
  const b = PALETTE[(i + 1) % n] ?? PALETTE[0];
  if (!a || !b) return [0, 0, 0];
  return [0, 1, 2].map((k) => ((a[k] ?? 0) * (1 - f) + (b[k] ?? 0) * f) / 255) as [
    number,
    number,
    number,
  ];
}
