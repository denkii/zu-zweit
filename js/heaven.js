// The living sky behind the whole app, drawn on the graphics chip: two skies side by side, and two drops of liquid glass that bend them.
// iPhones cannot bend a page behind glass with CSS, so the drops are part of the picture itself.
// How the glass bends light at its rim follows GlassSurface from React Bits (reactbits.dev), written anew for this sky.
import { rgb } from './looks.js'
const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform float uScale, uT, uJoin, uLow, uHouse;
uniform vec3 uSky[6], uHill[2];
uniform vec4 uSun[2], uAir[2], uTouch[2], uShoot;
uniform float uNight[2], uLamp[2]; uniform vec3 uLight, uMagic[2]; // magic: northern lights, petals instead of snow, milky way
uniform vec3 uGift[24]; uniform int uGifts; uniform sampler2D uNoise; // ready-made noise: one look instead of a long sum
out vec4 color;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return textureLod(uNoise, (i + f + .5) / 256., 0.).r; }
float fbm(vec2 p) { float v; v = .5 * noise(p) + .25 * noise(p * 2.03 + 17.1) + .125 * noise(p * 4.12 + 51.8) + .0625 * noise(p * 8.37 + 122.); return v; }

#ifdef MAGIC
#define FLAKE mix(vec3(1.), vec3(1., .7, .82), uMagic[w].y)
#else
#define FLAKE vec3(1.)
#endif
vec3 pane(vec2 p, int w) {
  float h = clamp(p.y / uLow, 0., 1.2);
  vec3 low = uSky[w * 3 + 2], c = mix(mix(uSky[w * 3], uSky[w * 3 + 1], smoothstep(0., .62, h)), low, smoothstep(.45, 1.02, h));
  vec4 air = uAir[w], sun = uSun[w];
  c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(.86, .93, 1.1), clamp(air.x * .5 + air.y * .12, 0., .62));
  float clear = 1. - .8 * air.x;
  // stars
  if (uNight[w] > .01) {
    vec2 g = p / 34., id = floor(g), f = fract(g) - .5; float r = hash(id + float(w) * 7.);
    if (r > .52) { vec2 o = (vec2(hash(id + 3.1), hash(id + 8.7)) - .5) * .7; float d = length(f - o) * 34., tw = .62 + .38 * sin(uT * (.6 + r * 1.7) + r * 60.);
      c += vec3(.95, .96, 1.) * smoothstep(.55 + r * .95, 0., d - .25) * tw * uNight[w] * clear * smoothstep(1., .55, h) * (r - .4) * 1.7; }
    float way = fbm(vec2(p.x * .006 + p.y * .009, p.y * .004 - p.x * .003) + 4.); c += vec3(.24, .2, .5) * pow(way, 3.) * uNight[w] * clear;
  }
  // sun or moon; behind cards only the glow of the sun is left, a dimmed disc would look like a grey plate
  vec2 at = vec2((float(w) + sun.x) * .5 * uSize.x, sun.y * uLow); float d = length(p - at);
  if (sun.z > .5) c += (vec3(1., .82, .52) * exp(-d / 46.) * .62 + vec3(1., .7, .45) * exp(-d / 170.) * .3 + vec3(1., .93, .74) * smoothstep(19., 15.5, d) * smoothstep(.26, 0., sun.w)) * (.25 + .75 * clear);
  else { float cut = smoothstep(-1.2, 1.2, length(p - at - vec2(9., -6.)) - 14.5), m = smoothstep(17., 15.6, d) * cut;
    c = mix(c, vec3(1., .97, .86) - .12 * noise(p * .22), m * (.3 + .7 * clear)); c += vec3(.62, .68, 1.) * exp(-d / 58.) * .2; }
#ifdef MAGIC
  if (uMagic[w].z > .01) { float b = dot(p - vec2(uSize.x * .5, uLow * .42), vec2(.55, .835)) / (uSize.y * .12); c += mix(vec3(.5, .34, .95), vec3(1., .58, .78), noise(p * .011)) * exp(-b * b) * smoothstep(.2, .8, fbm(p * .013 + 4.)) * .62 * uMagic[w].z; }
  if (uMagic[w].x > .01) for (int i = 0; i < 2; i++) { float k = float(i), n = noise(vec2(p.x * .0058 + k * 7. + uT * .03, uT * .045 + k * 3.)), up = (uLow * (.42 + .36 * n + .12 * k) - p.y) / (uLow * .5), ray = .4 + .6 * noise(vec2(p.x * .07 + n * 5., uT * .22 + k));
    c += mix(vec3(.16, .95, .6), vec3(.5, .3, 1.), clamp(up * 1.25, 0., 1.)) * smoothstep(-.14, .02, up) * exp(-max(up, 0.) * 2.5) * ray * (.62 - .2 * k) * uMagic[w].x; }
#endif
  // clouds, two layers at different speeds
  if (air.x > .01) { float a = fbm(vec2(p.x * .0062 - uT * .011, p.y * .013 + float(w) * 9.)), b = fbm(vec2(p.x * .012 - uT * .021, p.y * .024 + 30.));
    float m = smoothstep(.62 - air.x * .3, .86, a * .72 + b * .4) * smoothstep(1.12, .35, h); vec3 lit = mix(low, vec3(1.), .42) * mix(1., .62, uNight[w]);
    c = mix(c, mix(lit * .74, lit, smoothstep(.35, .8, b)), m * .84 * min(1., air.x + .2)); }
  if (air.w > .01) c = mix(c, mix(low, vec3(.8, .84, .92), .5), air.w * .62 * smoothstep(.25, 1., h + .22 * fbm(p * .011 + vec2(uT * .03, 0.))));
  // rain and snow, near and far
  for (int i = 0; i < 2; i++) { float k = float(i);
    if (air.y > .01) { vec2 q = p / vec2(11. + 9. * k, 128. + 50. * k); q.x += q.y * .9; float col = floor(q.x), r = hash(vec2(col, k)); q.y -= uT * (2.3 + r) + r * 9.;
      float s = fract(q.y), line = smoothstep(.09, .0, abs(fract(q.x) - .5)) * smoothstep(.0, .22, s) * smoothstep(.26, .22, s) * step(1. - .75 * air.y, hash(vec2(col, floor(q.y)))); c += vec3(.75, .86, 1.) * line * .34; }
    if (air.z > .01) { vec2 q = p / (25. + 17. * k); q.y -= uT * (.72 - .22 * k); q.x += sin(uT * .5 + floor(q.y) * 1.7) * .22; vec2 id = floor(q); float r = hash(id + k * 5.);
      if (r > .42) c = mix(c, FLAKE, smoothstep(.1 + r * .05, .03, length(fract(q) - vec2(.3 + r * .4, .3 + .4 * hash(id + 2.)))) * .86 * air.z); } }
  return c;
}
float ridge(float x, float n) { return uLow + (n - 1.) * uSize.y * .036 - (noise(vec2(x * .0075 + n * 13., n)) - .5) * uSize.y * (.095 - n * .016) + sin(x * .011 + n * 2.1) * 7.; }

vec3 scene(vec2 p) {
  float W = uSize.x, edge = W * .5 + sin(p.y / 88. + uT * .23) * 7. + sin(p.y / 35. - uT * .37) * 2.5, w = mix(2.5, W * .46, uJoin), k = smoothstep(-w, w, p.x - edge); vec3 c = vec3(0.);
  for (int i = 0; i < 2; i++) { float part = i == 0 ? 1. - k : k; if (part > .002) c += pane(p, i) * part; }
  float gap = abs(p.x - edge), thread = exp(-gap / 2.2) * .7 + exp(-gap / 20.) * .22; // the light between the two skies
  c += vec3(1., .86, .76) * thread * (1. - uJoin) * smoothstep(1.05, .4, p.y / uLow) * (.72 + .28 * sin(p.y * .028 - uT * 1.3));
  for (int i = 0; i < uGifts; i++) { vec2 d = p - uGift[i].xy; float l = length(d), s = uGift[i].z * (.8 + .2 * sin(uT * 1.6 + float(i) * 2.));
    if (l < 60.) c += vec3(1., .87, .6) * s * (exp(-l / 2.6) * 1.3 + exp(-l / 15.) * .26 + exp(-abs(d.x) / .8 - abs(d.y) / 7.) * .6 + exp(-abs(d.y) / .8 - abs(d.x) / 7.) * .6); }
  if (uShoot.z > 0.) { vec2 dir = normalize(vec2(1., .42)), q = p - uShoot.xy; float along = dot(q, dir), off = abs(dot(q, vec2(-dir.y, dir.x))); c += vec3(1.) * smoothstep(-130., 0., along) * step(along, 0.) * exp(-off / .95) * uShoot.z; }
  for (int i = 0; i < 2; i++) if (uTouch[i].z > .01) { float l = length(p - uTouch[i].xy), r = uTouch[i].w; c += mix(vec3(1., .62, .68), vec3(1., .86, .6), float(i)) * uTouch[i].z * (exp(-l / 26.) * .8 + exp(-abs(l - 22. - r * 46.) / 3.) * (1. - r) * .6); }
  float hk = smoothstep(-W * .16, W * .16, p.x - W * .5); vec3 hill = mix(uHill[0], uHill[1], hk), haze = mix(uSky[2], uSky[5], hk);
  float y0 = ridge(p.x, 0.), y1 = ridge(p.x, 1.), y2 = ridge(p.x, 2.), H = uSize.y * .42;
  #define LAYER(top, tone) c = mix(c, (mix(hill, haze, tone) + haze * .1 * exp(-max(p.y - top, 0.) / 15.)) * mix(1., .6, smoothstep(0., H, p.y - top)), smoothstep(-.8, .8, p.y - top));
  LAYER(y0, .34); LAYER(y1, .19);
  if (p.y > uLow - uSize.y * .16) { float s = p.x < W * .5 ? -1. : 1.; int i = p.x < W * .5 ? 0 : 1; float x = W * .5 + s * uHouse, by = ridge(x, 1.) + 5.; vec2 q = p - vec2(x, by); // the two houses
    float body = max(abs(q.x) - 11., max(-q.y - 17., q.y - 4.)), roof = max(abs(q.x) * .74 - (q.y + 31.) * .92, q.y + 16.), chim = max(abs(q.x - s * 6.) - 2., max(-q.y - 31., q.y + 18.));
    c = mix(c, hill * .55, smoothstep(.7, -.7, min(min(body, roof), chim)));
    vec2 v = abs(q - vec2(0., -7.)) - vec2(4., 4.6); float bar = min(abs(q.x), abs(q.y + 7.)), on = uLamp[i], l = length(q - vec2(0., -7.));
    c = mix(c, mix(hill * 1.5 + .05, uLight, on), smoothstep(.6, -.6, max(v.x, v.y)) * smoothstep(.2, .9, bar)); c += uLight * uLight * on * (exp(-l / 15.) * .42 + exp(-l / 60.) * .17) * smoothstep(0., 34., abs(p.x - W * .5) + 34. * uJoin); }
  LAYER(y2, .04);
  return c;
}
void main() { color = vec4(clamp(scene(vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale), 0., 1.), 1.); }`
// Second pass: the finished picture of the sky, seen through the drops. Only this one has to be razor sharp.
const GLASS = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform float uScale, uT, uDim, uBlend; uniform vec4 uDrop[2], uTint[2]; uniform sampler2D uPlate; // tint: the light of a mood inside the drop
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 scene(vec2 p) { return texture(uPlate, vec2(p.x / uSize.x, 1. - p.y / uSize.y)).rgb; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float drops(vec2 p) {
  float a = length(p - uDrop[0].xy) - uDrop[0].z, b = length(p - uDrop[1].xy) - uDrop[1].z;
  float wob = sin(p.x * .034 + uT * .9) * sin(p.y * .041 - uT * .7) * 1.6; return smin(a, b, uBlend) + wob;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale; vec3 c; float d = uDrop[0].z > 4. ? drops(p) : 1e3;
  if (d < .8) {
    vec2 e = vec2(1.2, 0.), n = normalize(vec2(drops(p + e.xy) - drops(p - e.xy), drops(p + e.yx) - drops(p - e.yx)) + 1e-5);
    float R = max(uDrop[0].z, uDrop[1].z), inside = max(-d, 0.), u = 1. - clamp(inside / (R * .52), 0., 1.), bend = (1. - sqrt(max(1. - u * u, 0.))) * R * .95;
    vec2 mid = p.x < (uDrop[0].x + uDrop[1].x) * .5 ? uDrop[0].xy : uDrop[1].xy, q = mix(p, mid + (p - mid) * .8, 1. - u) - n * bend, s = n * bend * .085; // a lens: larger in the middle, bent at the rim, colours apart
    vec3 g = vec3(scene(q + s).r, scene(q).g, scene(q - s).b);
    float l = dot(g, vec3(.3, .59, .11)); g = mix(vec3(l), g, 1.25) * mix(.62, .95, u * u);
    float key = dot(n, normalize(vec2(-.62, -.78))), rim = smoothstep(5.5, 0., inside), fine = smoothstep(1.7, .2, abs(inside - 1.1));
    g += vec3(1., .98, .95) * (fine * (.2 + .75 * pow(max(key, 0.), 2.) + .5 * pow(max(-key, 0.), 3.)) + rim * .28 * pow(max(key, 0.), 2.) + rim * .16 * pow(max(-key, 0.), 2.));
    vec2 hi = (p - mid - vec2(-.34, -.6) * R) / (R * vec2(.34, .15)); g += .13 * exp(-dot(hi, hi) * 1.5);
    float hold = p.x < uSize.x * .5 ? uDrop[0].w : uDrop[1].w; g += vec3(1., .62, .55) * hold * .3 * (1. - u);
    vec4 mood = mix(uTint[0], uTint[1], smoothstep(-R * .5, R * .5, p.x - (uDrop[0].x + uDrop[1].x) * .5)); g += mood.rgb * mood.a * (u * u * u * .42 + rim * .3 + .05 * smoothstep(-R, R, p.y - mid.y));
    c = d > -.8 ? mix(g, scene(p), smoothstep(-.8, .8, d)) : g;
  } else { c = scene(p); if (d < 60.) { float sh = drops(p - vec2(0., 14.)); c *= 1. - .26 * smoothstep(26., -14., sh); } }
  c *= 1. - uDim; c += (hash(p + fract(uT)) - .5) / 255. * 1.6; // the grain keeps soft gradients free of stripes
  color = vec4(c, 1.);
}`

export const LOOKS = {
  night: { sky: ['#060a28', '#1a2163', '#4d4f9f'], hill: '#0c1031', night: 1 },
  dawn: { sky: ['#33509f', '#b57fae', '#ffbf94'], hill: '#33284f', night: .12 },
  day: { sky: ['#124fae', '#3f8bdc', '#a9d5f6'], hill: '#113455', night: 0 },
  dusk: { sky: ['#1b1a55', '#84397f', '#ff8f68'], hill: '#28163e', night: .4 },
  gold: { sky: ['#6d3436', '#c96f3d', '#ffd27a'], hill: '#3a1d1c', night: 0 },
  aurora: { sky: ['#03081f', '#0a1f45', '#1c5563'], hill: '#071a26', night: 1, magic: [1, 0, 0] },
  galaxy: { sky: ['#05031a', '#24104f', '#6b2f7f'], hill: '#0d0724', night: 1, magic: [0, 0, 1] },
  blossom: { sky: ['#52397d', '#ab5f98', '#f4b3c2'], hill: '#3a2148', night: .1, magic: [0, 1, 0], kind: 'petals' },
  lavender: { sky: ['#2b2560', '#6a56ab', '#c9a9e0'], hill: '#221a47', night: .4 },
  ocean: { sky: ['#043a5c', '#0e7286', '#8fd6c9'], hill: '#06303f', night: 0 },
  forest: { sky: ['#0b2f2e', '#2f6b55', '#c5d99a'], hill: '#0a231f', night: 0 },
  winter: { sky: ['#1b2f5e', '#4d72aa', '#cfdff2'], hill: '#23365a', night: .15, kind: 'snow' },
  rain: { sky: ['#141d33', '#33455f', '#6b7f93'], hill: '#101a2a', night: .3, kind: 'rain' },
}
const AIR = { clear: [0, 0, 0, 0], cloud: [.75, 0, 0, 0], rain: [.9, .8, 0, .1], storm: [1, 1, 0, .2], snow: [.8, 0, 1, .15], petals: [0, 0, .85, 0], fog: [.5, 0, 0, 1] }
const blank = () => ({ sky: LOOKS.night.sky.flatMap(rgb), hill: rgb(LOOKS.night.hill), night: 1, sun: [.5, .3, 0, 0], air: [0, 0, 0, 0], magic: [0, 0, 0] })
export const picture = ({ look, x, y, moon, kind }) => ({ sky: LOOKS[look].sky.flatMap(rgb), hill: rgb(LOOKS[look].hill), night: LOOKS[look].night, sun: [x / 100, y / 100, moon ? 0 : 1, 0], air: AIR[kind] ?? AIR.clear, magic: LOOKS[look].magic ?? [0, 0, 0] })

// Where things stand on a screen of this size. join: 0 far apart, 1 together. Used by the picture and by the text on it.
export function layout(W, H, join) {
  const r = Math.min(W * .208, H * .118, 104), far = Math.min(W * .247, 200), near = r * .93
  return { r, low: H * .5, y: H * .245, half: far + (near - far) * join, house: (Math.min(W * .27, 230)) * (1 - join) + 21 * join }
}

export function heaven(canvas, still) {
  const now = { a: blank(), b: blank(), join: 0, dim: 0, show: 0, low: .5, lampA: .25, lampB: 0, lift: 0, light: rgb('#ffd08a'), tintA: [1, 1, 1, 0], tintB: [1, 1, 1, 0] }, want = structuredClone(now)
  const touch = [{ x: 0, y: 0, on: 0, want: 0, age: 1 }, { x: 0, y: 0, on: 0, want: 0, age: 1 }], press = [0, 0], shoot = { x: 0, y: 0, z: 0 }
  let gl = null, at = [], progs = [], magic = null, plate, noise, frameBuffer, ready = false, gifts = [], W = 1, H = 1, scale = 1, last = 0, t = 40, slow = 0, dirty = true, first = true, nextShoot = 6
  const listeners = new Set()
  // Compiled without waiting, so opening the app never stutters; until then the page shows its plain evening colours.
  function program(src) {
    const p = gl.createProgram()
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, src]]) { const x = gl.createShader(type); gl.shaderSource(x, text); gl.compileShader(x); gl.attachShader(p, x) }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p)
    return p
  }
  const names = p => { const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = gl.getUniformLocation(p, name) } return u }
  // Northern lights, petals and the milky way are a bigger program, made only for somebody who chose such a sky. Until it is ready the sky shows its colours.
  function conjure() {
    const mine = gl, soon = gl.getExtension('KHR_parallel_shader_compile'), p = program(FRAG.replace('\n', '\n#define MAGIC\n'))
    magic = { p, at: null }
    const check = () => {
      if (gl !== mine) return
      if (soon && !gl.getProgramParameter(p, soon.COMPLETION_STATUS_KHR)) return setTimeout(check, 50)
      if (gl.getProgramParameter(p, gl.LINK_STATUS)) { magic.at = names(p); dirty = true; document.documentElement.classList.add('gl-magic') } else console.warn('sky', gl.getAttachedShaders(p).map(x => gl.getShaderInfoLog(x)).join(''))
    }
    check()
  }
  function build() {
    ready = false
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })
    if (!gl) return false
    const soon = gl.getExtension('KHR_parallel_shader_compile')
    progs = [program(FRAG), program(GLASS)]; magic = null
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    plate = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, plate)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    const dots = new Uint8Array(256 * 256); for (let i = 0; i < dots.length; i++) dots[i] = (Math.sin(i * 12.9898 + 4.1) * 43758.5453 % 1 + 1) % 1 * 256
    noise = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, dots)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    gl.activeTexture(gl.TEXTURE0)
    frameBuffer = gl.createFramebuffer()
    const mine = gl
    const check = () => {
      if (gl !== mine) return
      if (soon && !progs.every(p => gl.getProgramParameter(p, soon.COMPLETION_STATUS_KHR))) return setTimeout(check, 50)
      if (!progs.every(p => gl.getProgramParameter(p, gl.LINK_STATUS))) { console.warn('sky', progs.map(p => gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(x => gl.getShaderInfoLog(x)).join('')).join()); gl = null; return plain() }
      at = progs.map(names)
      ready = dirty = true; resize(); document.documentElement.classList.add('gl')
    }
    check()
    return true
  }
  const plain = () => document.documentElement.classList.remove('gl')
  function resize() {
    W = innerWidth; H = innerHeight
    const s = Math.min(devicePixelRatio || 1, scale === 1 ? 2 : scale)
    canvas.width = Math.round(W * s); canvas.height = Math.round(H * s); canvas.s = s; dirty = true
    canvas.soft = Math.min(s, 1.15); canvas.pw = Math.round(W * canvas.soft); canvas.ph = Math.round(H * canvas.soft)
    if (gl) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.pw, canvas.ph, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  }
  const near = (from, to, k) => { let d = 0; for (const key in to) { if (typeof to[key] === 'object') d = Math.max(d, near(from[key], to[key], k)); else { const g = to[key] - from[key]; from[key] += g * k; d = Math.max(d, Math.abs(g)) } } return d }
  function place() {
    const l = layout(W, H, now.join), sway = still() ? 0 : 1, r = l.r * now.show, low = H * now.low
    const spot = (s, i) => [W / 2 + s * l.half + Math.sin(t * .43 + i * 2) * 3 * sway, l.y - now.lift + Math.sin(t * .61 + i * 1.7) * 4 * sway, r * (1 + press[i] * .05)]
    return { ...l, low, left: spot(-1, 0), right: spot(1, 1), shown: now.show }
  }
  function draw() {
    const p = place(), both = (a, b) => [...a, ...b]; const wants = [...now.a.magic, ...now.b.magic].some(v => v > .01)
    if (wants && !magic) conjure()
    const big = wants && magic.at; let u = big || at[0]
    gl.useProgram(big ? magic.p : progs[0]); gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, plate, 0); gl.viewport(0, 0, canvas.pw, canvas.ph)
    gl.uniform1i(u.uNoise, 1); gl.uniform2f(u.uSize, W, H); gl.uniform1f(u.uScale, canvas.soft); gl.uniform1f(u.uT, t); gl.uniform1f(u.uJoin, now.join); gl.uniform1f(u.uLow, p.low); gl.uniform1f(u.uHouse, p.house)
    gl.uniform3fv(u.uSky, both(now.a.sky, now.b.sky)); gl.uniform3fv(u.uHill, both(now.a.hill, now.b.hill)); gl.uniform4fv(u.uSun, both([...now.a.sun.slice(0, 3), now.dim], [...now.b.sun.slice(0, 3), now.dim])); gl.uniform4fv(u.uAir, both(now.a.air, now.b.air))
    gl.uniform1fv(u.uNight, [now.a.night, now.b.night]); gl.uniform1fv(u.uLamp, [now.lampA, now.lampB]); gl.uniform3fv(u.uLight, now.light); if (big) gl.uniform3fv(u.uMagic, both(now.a.magic, now.b.magic))
    gl.uniform4fv(u.uTouch, touch.flatMap(f => [f.x * W, f.y * H, f.on, f.age])); gl.uniform4f(u.uShoot, shoot.x, shoot.y, shoot.z, 0)
    gl.uniform1i(u.uGifts, gifts.length); if (gifts.length) gl.uniform3fv(u.uGift, gifts.flatMap(g => [g.x * W, g.y * p.low, g.on]))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    u = at[1]; gl.useProgram(progs[1]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(u.uSize, W, H); gl.uniform1f(u.uScale, canvas.s); gl.uniform1f(u.uT, t); gl.uniform1f(u.uDim, now.dim); gl.uniform4fv(u.uTint, both(now.tintA, now.tintB)); gl.uniform1f(u.uBlend, 14 + 66 * now.join); gl.uniform4fv(u.uDrop, both([...p.left, press[0]], [...p.right, press[1]]))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  function frame(ms) {
    requestAnimationFrame(frame)
    if (document.hidden) { last = ms; return }
    const gone = ms - last
    if (gone < (now.dim > .5 ? 60 : 30)) return
    last = ms
    const dt = Math.min(gone / 1000, .1), k = first || still() ? 1 : 1 - Math.exp(-dt * 2.6), kFast = still() ? 1 : 1 - Math.exp(-dt * 9)
    first = false
    const { dim, lift, ...calm } = want
    let moved = near(now, calm, k); now.dim = dim; now.lift = lift // scrolling is followed at once
    for (const f of touch) { f.on += (f.want - f.on) * kFast; f.age = f.want ? (f.age + dt * .7) % 1 : Math.min(1, f.age + dt); moved = Math.max(moved, f.on) }
    for (const g of gifts) { g.on += (1 - g.on) * k; moved = Math.max(moved, 1 - g.on) }
    if (!still()) {
      t += dt
      if ((nextShoot -= dt) < 0) { nextShoot = 9 + Math.random() * 16; const s = [now.a, now.b].findIndex((x, i) => x.night > .6 && x.air[0] < .5 && (i || Math.random() < .6)); if (s >= 0) Object.assign(shoot, { x: W * (s * .5 + Math.random() * .2), y: H * (.04 + Math.random() * .16), z: 1 }) }
      if (shoot.z > 0) { shoot.x += dt * 520; shoot.y += dt * 218; shoot.z -= dt * 1.5 }
    } else if (moved < .002 && !dirty) return
    dirty = false
    if (gl && ready) draw()
    for (const f of listeners) f(place())
    slow = gone > 55 && gone < 400 ? slow + 1 : Math.max(0, slow - 1) // too much for this phone: draw it a little coarser
    if (slow > 40 && canvas.s > 1) { scale = Math.max(1, canvas.s * .72) === 1 ? 1.0001 : Math.max(1, canvas.s * .72); slow = 0; resize() }
  }
  build()
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; plain() })
  canvas.addEventListener('webglcontextrestored', () => { build() })
  addEventListener('resize', resize); resize(); requestAnimationFrame(frame)
  return {
    skies(a, b) { want.a = a; want.b = b; dirty = true },
    set(v) { Object.assign(want, v); dirty = true },
    press(i, v) { press[i] = v; dirty = true },
    gifts(list) { gifts = list.slice(0, 24).map(g => ({ ...g, on: gifts.find(o => o.id === g.id)?.on ?? 0 })); dirty = true },
    finger(i, spot) { const f = touch[i]; if (spot) { if (!f.want) f.age = 0; f.x = spot.x; f.y = spot.y; f.want = 1 } else f.want = 0; dirty = true },
    follow(f) { listeners.add(f); f(place()); return () => listeners.delete(f) },
    place,
  }
}
