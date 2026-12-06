import { paletteAt } from './palette.ts';
import { FRAGMENT, VERTEX } from './shader.ts';

export { STILL_TIME } from './shader.ts';

/**
 * Procedural recreation of the personality-test background: a flat colour cycling
 * through the palette, with a band of soft, translucent white zigzag waves drifting
 * sideways at different speeds and directions.
 *
 * The picture is blurry by nature, so it is rendered at a fraction of the screen
 * resolution and upscaled by the browser: cheap enough for 60 fps on modest laptops.
 */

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
  return shader;
}

/** Resolves on the next frame, so waiting never blocks the page. */
const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

/**
 * Sets up the renderer. Compiling the shader can take a while on slow devices, so where the
 * browser compiles in the background (KHR_parallel_shader_compile), this waits frame by frame
 * instead of blocking the page. Resolves to null when WebGL is unavailable, so callers can keep
 * their fallback.
 */
export async function createBackgroundRenderer(
  canvas: HTMLCanvasElement,
): Promise<BackgroundRenderer | null> {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);

  const parallel = gl.getExtension('KHR_parallel_shader_compile') as {
    COMPLETION_STATUS_KHR: number;
  } | null;
  if (parallel) {
    while (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await nextFrame();
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = [
      gl.getShaderInfoLog(vertex),
      gl.getShaderInfoLog(fragment),
      gl.getProgramInfoLog(program),
    ];
    throw new Error(`Shader setup failed: ${log.filter(Boolean).join(' ')}`);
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
