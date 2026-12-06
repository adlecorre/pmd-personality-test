import { paletteAt } from './palette.ts';

/**
 * Procedural recreation of the personality-test background: a flat colour cycling
 * through the palette, with a band of soft, translucent white zigzag waves drifting
 * sideways at different speeds and directions.
 *
 * The picture is blurry by nature, so it is rendered at a fraction of the screen
 * resolution and upscaled by the browser: cheap enough for 60 fps on modest laptops.
 */

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

// Each layer: a zigzag curve y = center + amp * (tri(x / wavelength + speed * t + phase) - 0.5),
// drawn as a thick stripe with soft edges. Layers are screened together over the flat colour.
const FRAGMENT = `
precision mediump float;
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
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.50, 0.20, 0.36, 0.110, 0.00, 0.090, 0.050, 0.80));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.40, 0.20, 0.36, 0.125, 0.03, 0.070, 0.045, 0.45));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.60, 0.20, 0.36, 0.095, 0.02, 0.070, 0.045, 0.45));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.30, 0.20, 0.36, 0.135, 0.05, 0.060, 0.040, 0.30));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.70, 0.20, 0.36, 0.085, 0.04, 0.060, 0.040, 0.30));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.21, 0.20, 0.36, 0.145, 0.07, 0.050, 0.040, 0.18));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.79, 0.20, 0.36, 0.075, 0.06, 0.050, 0.040, 0.18));
  // Soft glow along the middle of the band.
  float core = exp(-pow((uv.y - 0.5) / 0.14, 2.0)) * 0.30;
  light = 1.0 - (1.0 - light) * (1.0 - core);
  vec3 white = mix(vec3(1.0), base, 0.12);
  gl_FragColor = vec4(mix(base, white, light), 1.0);
}
`;

export interface BackgroundRenderer {
  /** Draws one frame at time `t` (seconds). */
  draw(t: number): void;
  /** Matches the drawing buffer to the canvas' displayed size. */
  resize(): void;
  destroy(): void;
}

/** Fraction of the CSS pixel size rendered; the soft image hides the upscaling. */
const RENDER_SCALE = 0.5;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Cannot create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(`Shader compilation failed: ${gl.getShaderInfoLog(shader) ?? ''}`);
  }
  return shader;
}

/** Returns null when WebGL is unavailable, so callers can fall back to a flat colour. */
export function createBackgroundRenderer(canvas: HTMLCanvasElement): BackgroundRenderer | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Program link failed: ${gl.getProgramInfoLog(program) ?? ''}`);
  }
  gl.useProgram(program);

  // One triangle covering the whole screen.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uResolution = gl.getUniformLocation(program, 'resolution');
  const uTime = gl.getUniformLocation(program, 'time');
  const uBase = gl.getUniformLocation(program, 'base');

  const resize = () => {
    const width = Math.max(1, Math.round(canvas.clientWidth * RENDER_SCALE));
    const height = Math.max(1, Math.round(canvas.clientHeight * RENDER_SCALE));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(uResolution, width, height);
  };
  resize();

  return {
    draw(t) {
      gl.uniform1f(uTime, t);
      gl.uniform3f(uBase, ...paletteAt(t));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize,
    destroy() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
