/**
 * Draws woven cloth. Every cell is one crossing of a vertical thread (warp) and
 * a horizontal thread (weft); the shader decides which of the two is on top.
 */
export const fragmentShader = /* glsl */ `
precision highp float;

uniform vec2 uSize;      // canvas size in CSS px
uniform float uDpr;
uniform float uCell;     // thread width in CSS px
uniform float uTime;
uniform float uHem;      // y where the weave stops and loose threads start
uniform float uShots;    // rows still being woven at the hem
uniform float uFringe;   // length of the loose threads
uniform float uMark;     // row of the single bright thread
uniform vec4 uSubject;   // x, y, width, height of the woven picture
uniform vec3 uPointer;   // x, y, strength
uniform vec2 uDrag;
uniform vec3 uRipple;    // x, y, age in seconds
uniform vec3 uYarn[5];   // colors, in the order of the constants below
uniform sampler2D uMap;  // left half: tone, right half: mask

const float WARP = 0.0, GROUND = 1.0, LIGHT = 2.0, DARK = 3.0, MARK = 4.0;

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

// Which thread is on top at this crossing.
float top(vec2 cell) {
  // Plain cloth, with the bright thread running through it behind the picture.
  float plain = mod(cell.x + cell.y, 4.0) < 2.0 ? WARP : GROUND;
  if (cell.y == uMark || cell.y == uMark + 1.0)
    plain = mod(cell.x + cell.y * 2.0, 4.0) < 3.0 ? MARK : WARP;

  vec2 uv = ((cell + 0.5) * uCell - uSubject.xy) / uSubject.zw;
  if (uSubject.z <= 0.0 || uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0)
    return plain;

  float x = clamp(uv.x, 0.004, 0.996) * 0.5;
  float tone = texture2D(uMap, vec2(x, uv.y)).r;
  float mask = smoothstep(0.3, 0.75, texture2D(uMap, vec2(x + 0.5, uv.y)).r);
  mask *= smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x);
  // A picture that ends above the hem dissolves instead of being cut off.
  if (uSubject.y + uSubject.w < uSize.y - uFringe - 2.0) mask *= smoothstep(1.0, 0.78, uv.y);

  float limit = bayer8(cell);
  if (mask * 1.05 <= limit + 0.03) return plain;
  if (tone < 0.44) return (tone - 0.12) / 0.32 > limit ? WARP : DARK;
  return (tone - 0.44) / 0.36 > limit ? LIGHT : WARP;
}

vec3 dye(float thread) {
  if (thread == GROUND) return uYarn[1];
  if (thread == LIGHT) return uYarn[2];
  if (thread == DARK) return uYarn[3];
  if (thread == MARK) return uYarn[4];
  return uYarn[0];
}

bool isWoven(vec2 cell) {
  float left = uHem / uCell - cell.y;
  float across = (cell.x + 0.5) * uCell / uSize.x;
  if (mod(cell.y, 2.0) < 1.0) across = 1.0 - across;
  return left > 0.0 && across < left / max(uShots, 0.001);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 q = p;

  // Slow folds in the hanging cloth.
  float fold = sin(p.x * 0.0046 + sin(p.y * 0.0034 + uTime * 0.24) * 1.5 + uTime * 0.13);
  q.x += fold * 5.0;
  float light = 1.0 + fold * 0.12;

  // A hand pushing from behind.
  vec2 d = p - uPointer.xy;
  float push = exp(-dot(d, d) / 21000.0) * uPointer.z;
  q -= d * push * 0.46 + uDrag * push;
  light -= dot(d, vec2(0.6, 0.8)) * push * 0.0052;

  // A tap sends one wave outwards.
  vec2 r = p - uRipple.xy;
  float far = length(r) + 0.001;
  float ring = (far - uRipple.z * 480.0) / 58.0;
  float fade = exp(-uRipple.z * 1.2);
  float wave = exp(-ring * ring) * fade;
  q -= r / far * wave * 24.0;
  light += wave * 0.6 - exp(-(ring + 1.5) * (ring + 1.5)) * fade * 0.3;

  // Loose threads sway more the further they hang.
  float loose = max(0.0, p.y - uHem);
  float slack = min(loose / max(uFringe, 1.0), 1.0);
  q.x += sin(uTime * 1.1 + p.x * 0.011 + p.y * 0.012) * slack * slack * 9.0;

  vec2 cell = floor(q / uCell);
  vec2 f = fract(q / uCell);

  bool woven = isWoven(cell);
  float thread = woven ? top(cell) : WARP;
  bool vertical = thread == WARP;

  float across = vertical ? f.x : f.y;
  float along = vertical ? f.y : f.x;
  float body = 1.0 - pow(abs(across * 2.0 - 1.0), 2.4);

  // Darken a thread where it dives under its neighbour.
  float ends = 1.0;
  if (woven) {
    vec2 next = vertical ? vec2(0.0, 1.0) : vec2(1.0, 0.0);
    bool before = (top(cell - next) == WARP) != vertical;
    bool after = (top(cell + next) == WARP) != vertical;
    if (before) ends *= smoothstep(-0.25, 0.4, along);
    if (after) ends *= smoothstep(-0.25, 0.4, 1.0 - along);
  }

  vec3 color = dye(thread) * (0.56 + 0.5 * body) * (0.62 + 0.38 * ends) * light;
  float alpha = 1.0;
  if (!woven) {
    float end = uSize.y - hash(cell.x) * uFringe * 0.55;
    alpha = smoothstep(0.1, 0.5, body) * step(p.y, end);
    color *= 0.92;
  }
  gl_FragColor = vec4(color * alpha, alpha);
}
`;
