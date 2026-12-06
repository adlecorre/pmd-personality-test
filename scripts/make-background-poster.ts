/// <reference lib="dom" />
/**
 * Renders the still frame of the animated background to public/background-tile.webp.
 *
 * The page shows this image first, while the WebGL background compiles, and keeps it when
 * WebGL is unavailable. The zigzag pattern repeats horizontally every WAVELENGTH x the
 * screen height, so one period, repeated in CSS, matches the shader at any screen size.
 *
 * Usage: npx tsx scripts/make-background-poster.ts   (after changing the shader or palette)
 */
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { paletteAt } from '../src/background/palette.ts';
import { FRAGMENT, STILL_TIME, VERTEX, WAVELENGTH } from '../src/background/shader.ts';

const HEIGHT = 700; // x WAVELENGTH (0.36) = 252 px: a whole number, so the tile repeats seamlessly
const WIDTH = Math.round(HEIGHT * WAVELENGTH);
const OUT = new URL('../public/background-tile.webp', import.meta.url);

const browser = await chromium.launch();
const page = await browser.newPage();
const dataUrl = await page.evaluate(
  ({ vertex, fragment, width, height, time, base }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
    if (!gl) throw new Error('No WebGL');
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('No shader');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, width, height);
    gl.uniform2f(gl.getUniformLocation(program, 'resolution'), width, height);
    gl.uniform1f(gl.getUniformLocation(program, 'time'), time);
    gl.uniform3f(gl.getUniformLocation(program, 'base'), base[0], base[1], base[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas.toDataURL('image/webp', 0.85);
  },
  {
    vertex: VERTEX,
    fragment: FRAGMENT,
    width: WIDTH,
    height: HEIGHT,
    time: STILL_TIME,
    base: paletteAt(STILL_TIME),
  },
);
await browser.close();

const bytes = Buffer.from(dataUrl.replace(/^data:image\/webp;base64,/, ''), 'base64');
writeFileSync(OUT, bytes);
console.log(`Wrote ${String(WIDTH)}x${String(HEIGHT)} tile, ${String(bytes.length)} bytes`);
