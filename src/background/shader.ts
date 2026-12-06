/**
 * The background's shader source and timing, kept apart from the WebGL code so that the
 * still-image script (scripts/make-background-poster.ts) can use them in Node.
 */

/** Seconds into the animation where it starts, and the frame shown with reduced motion (yellow). */
export const STILL_TIME = 3.5;

/** Zigzag period, as a fraction of the screen height: the pattern repeats every this much. */
export const WAVELENGTH = 0.36;

export const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

// Each layer: a zigzag curve y = center + amp * (tri(x / wavelength + speed * t + phase) - 0.5),
// drawn as a thick stripe with soft edges. Layers are screened together over the flat colour.
export const FRAGMENT = `
precision mediump float;
#define WAVELENGTH ${WAVELENGTH.toFixed(2)}
uniform vec2 resolution;
uniform float time;
uniform vec3 base;

float tri(float x) { return abs(fract(x) - 0.5) * 2.0; }

float layer(vec2 uv, float aspect, float center, float amp, float wavelength,
            float speed, float phase, float thickness, float softness, float opacity) {
  float y = center + amp * (tri(uv.x * aspect / wavelength + speed * time + phase) - 0.5);
  float d = abs(uv.y - y);
  return opacity * (1.0 - smoothstep(thickness - softness, thickness + softness, d));
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  float aspect = resolution.x / resolution.y;
  float light = 0.0;
  // Nested chevrons: parallel bands sharing one wavelength. Close but unequal speeds
  // let them slide slowly in and out of phase, as in the reference footage.
  // center, amp, wavelength, speed, phase, thickness, softness, opacity
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.50, 0.20, WAVELENGTH, 0.110, 0.00, 0.090, 0.050, 0.80));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.40, 0.20, WAVELENGTH, 0.125, 0.03, 0.070, 0.045, 0.45));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.60, 0.20, WAVELENGTH, 0.095, 0.02, 0.070, 0.045, 0.45));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.30, 0.20, WAVELENGTH, 0.135, 0.05, 0.060, 0.040, 0.30));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.70, 0.20, WAVELENGTH, 0.085, 0.04, 0.060, 0.040, 0.30));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.21, 0.20, WAVELENGTH, 0.145, 0.07, 0.050, 0.040, 0.18));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.79, 0.20, WAVELENGTH, 0.075, 0.06, 0.050, 0.040, 0.18));
  // Soft glow along the middle of the band.
  float core = exp(-pow((uv.y - 0.5) / 0.14, 2.0)) * 0.30;
  light = 1.0 - (1.0 - light) * (1.0 - core);
  vec3 white = mix(vec3(1.0), base, 0.12);
  gl_FragColor = vec4(mix(base, white, light), 1.0);
}
`;
