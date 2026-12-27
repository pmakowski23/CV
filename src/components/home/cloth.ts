import { fragmentShader } from "./cloth.frag";

const vertexShader = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const WEAVE_SECONDS = 2.4;
/** Space between the bright thread and the text under it. */
const THREAD_GAP = 34;
/** A full push would turn a face into a caricature. */
const PICTURE_POWER = 0.18;

const uniformNames = [
  "uSize", "uDpr", "uCell", "uTime", "uHem", "uShots", "uFringe",
  "uMark", "uSubject", "uPointer", "uDrag", "uRipple", "uYarn",
] as const;
type UniformName = (typeof uniformNames)[number];

const yarns = ["warp", "weft", "light", "dark", "mark"];

/** Reads the `--yarn-*` hex colors as the 0..1 triplets the shader wants. */
function readYarns(element: HTMLElement) {
  const style = getComputedStyle(element);
  return yarns.flatMap((name) => {
    const hex = parseInt(style.getPropertyValue(`--yarn-${name}`).trim().slice(1), 16);
    return [hex >> 16, (hex >> 8) & 255, hex & 255].map((channel) => channel / 255);
  });
}

function compile(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  return program;
}

/** The picture to weave: an image file, or a word drawn on the fly. */
async function loadMap(canvas: HTMLCanvasElement): Promise<TexImageSource | null> {
  const { map, word } = canvas.dataset;
  if (map) {
    const image = new Image();
    image.src = map;
    await image.decode();
    return image;
  }
  return word ? drawWord(word) : null;
}

function drawWord(word: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = "#000";
  ctx.fillRect(1024, 0, 1024, 512);
  ctx.fillStyle = "#fff";
  ctx.font = `800 340px "Archivo Variable", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(word, 1536, 390, 880);
  return canvas;
}

export async function hangCloth(canvas: HTMLCanvasElement) {
  const host = canvas.parentElement;
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true });
  const program = gl && compile(gl);
  if (!host) return;
  if (!gl || !program) {
    host.dataset.flat = "";
    return;
  }

  await document.fonts.ready;
  const map = await loadMap(canvas).catch(() => null);
  if (map) {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, map);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const at = Object.fromEntries(
    uniformNames.map((name) => [name, gl.getUniformLocation(program, name)])
  ) as Record<UniformName, WebGLUniformLocation | null>;

  gl.uniform3fv(at.uYarn, readYarns(canvas));

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, power: 0, toX: 0, toY: 0, toPower: 0 };
  const ripple = { x: 0, y: 0, start: -Infinity };
  const size = { width: 0, height: 0, hem: 0, cell: 5 };
  let visible = false;
  let frame = 0;
  let started = 0;

  function measure() {
    if (!host || !gl) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const box = canvas.getBoundingClientRect();
    size.width = box.width;
    size.height = box.height;
    size.hem = host.getBoundingClientRect().height;
    size.cell = Math.round((box.width < 700 ? 3 : 4) * dpr) / dpr;
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    const subject = map && host.querySelector("[data-subject]")?.getBoundingClientRect();
    if (subject)
      gl.uniform4f(at.uSubject, subject.left - box.left, subject.top - box.top, subject.width, subject.height);
    gl.uniform2f(at.uSize, size.width, size.height);
    gl.uniform1f(at.uDpr, dpr);
    gl.uniform1f(at.uCell, size.cell);
    gl.uniform1f(at.uFringe, size.height - size.hem);

    const below = host.querySelector("[data-under-thread]")?.getBoundingClientRect();
    const mark = below ? below.top - box.top - THREAD_GAP : -100;
    gl.uniform1f(at.uMark, Math.round(mark / size.cell));
  }

  function draw(now: number) {
    if (!gl || !host) return;
    const top = host.getBoundingClientRect().top;
    // Wait until the cloth is well in view, or nobody sees it being woven.
    if (!started && top < innerHeight / 2) started = now;
    const time = still.matches ? 0 : now / 1000;
    const seconds = started ? (now - started) / 1000 : 0;
    const t = still.matches ? 1 : Math.min(seconds / WEAVE_SECONDS, 1);
    const woven = 1 - (1 - t) ** 3;

    // Scrolling away pulls the horizontal threads back out.
    const scrolled = still.matches ? 0 : Math.max(0, -top / size.hem);
    const unpicked = canvas.dataset.unpick === undefined ? 0 : scrolled * 0.75;

    pointer.x += (pointer.toX - pointer.x) * 0.14;
    pointer.y += (pointer.toY - pointer.y) * 0.14;
    pointer.power += (pointer.toPower - pointer.power) * 0.08;

    gl.uniform1f(at.uTime, time);
    gl.uniform1f(at.uHem, size.hem * woven * (1 - unpicked));
    gl.uniform1f(at.uShots, 40 * (1 - woven));
    gl.uniform3f(at.uPointer, pointer.x, pointer.y, pointer.power);
    gl.uniform2f(at.uDrag, (pointer.toX - pointer.x) * 0.25, (pointer.toY - pointer.y) * 0.25);
    gl.uniform3f(at.uRipple, ripple.x, ripple.y, Math.min((now - ripple.start) / 1000, 100));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function loop(now: number) {
    draw(now);
    frame = visible && !still.matches ? requestAnimationFrame(loop) : 0;
  }

  function isOverPicture({ clientX, clientY }: PointerEvent) {
    const box = canvas.dataset.map && host?.querySelector("[data-subject]")?.getBoundingClientRect();
    return !!box && clientX > box.left && clientX < box.right && clientY > box.top && clientY < box.bottom;
  }

  function wake() {
    if (!frame) frame = requestAnimationFrame(loop);
  }

  new ResizeObserver(() => {
    measure();
    if (visible) wake();
  }).observe(host);

  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    if (visible) wake();
  }).observe(canvas);

  host.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    pointer.toX = event.clientX - box.left;
    pointer.toY = event.clientY - box.top;
    if (pointer.power < 0.02) {
      pointer.x = pointer.toX;
      pointer.y = pointer.toY;
    }
    pointer.toPower = isOverPicture(event) ? PICTURE_POWER : 1;
  });
  host.addEventListener("pointerleave", () => (pointer.toPower = 0));
  host.addEventListener("pointerdown", (event) => {
    const box = canvas.getBoundingClientRect();
    ripple.x = event.clientX - box.left;
    ripple.y = event.clientY - box.top;
    ripple.start = performance.now();
  });

  still.addEventListener("change", wake);
}
