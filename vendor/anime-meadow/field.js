// Ported from andrewtdiz/anime-meadow (MIT), see LICENSE
window.createField=function(scene,assets,settings){const modules={three:THREE,clay:{scene,assets},settings:{settings},layout:{START:{x:0,z:0}}};
modules.air=(()=>{
const { Color, Vector3 }=modules.three;
function hex(web) {
    const c = new Color(web);
    return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
}
const SUN = new Vector3(-0.60, 0.70, 0.38).normalize();
const HAZE = new Color().setRGB(0.34, 0.60, 0.72);
const MIST = new Color().setRGB(0.62, 0.85, 0.95);
const air = {
    uSun: {
        value: SUN
    },
    uSunTint: {
        value: new Color().setRGB(1.06, 1.0, 0.90)
    },
    uShade: {
        value: new Color().setRGB(0.15, 0.27, 0.38)
    },
    uHaze: {
        value: HAZE
    },
    uMist: {
        value: MIST
    }
};
const AIR = `
uniform vec3 uSun;
uniform vec3 uSunTint;
uniform vec3 uShade;
uniform vec3 uHaze;
/** light: 0 full shade, 1 full sun. */
vec3 sunlit(vec3 paint, float light) { return paint * mix(uShade, uSunTint, light); }
/** Haze lies low, so far hills stand clear at the top and melt at the foot. */
vec3 inHaze(vec3 c, vec3 world) {
    vec3 ray = world - cameraPosition; float d = length(ray);
    float thick = 1.0 - exp(-pow(d / 150.0, 1.35) * mix(0.55, 1.25, exp(-max(0.0, world.y) / 26.0)));
    float glow = pow(max(0.0, dot(ray / max(d, 0.001), uSun)), 6.0);
    c = mix(c, uHaze + vec3(0.30, 0.22, 0.10) * glow, clamp(thick, 0.0, 1.0));
    // The last of the land melts into the mist on the horizon.
    return mix(c, vec3(${MIST.r}, ${MIST.g}, ${MIST.b}) + vec3(0.30, 0.22, 0.10) * glow, smoothstep(165.0, 228.0, length(world.xz)) * 0.9);
}
`;
const LAMPS = `
vec3 lamplight(vec3 at, vec3 n) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
        vec3 l = pointLights[i].position - at; float d = max(0.25, length(l)), far = max(0.01, pointLights[i].distance);
        float cut = clamp(1.0 - pow(d / far, 4.0), 0.0, 1.0);
        sum += pointLights[i].color * pow(d, -pointLights[i].decay) * cut * cut * (0.4 + 0.6 * max(0.0, dot(n, l / d)));
    }
    // By day a lamp only tints the ground; a strong one must not bleach it to neon.
    sum *= 0.13;
    return sum / (1.0 + 0.9 * max(sum.r, max(sum.g, sum.b)));
}
`;

return {hex,SUN,HAZE,MIST,air,AIR,LAMPS};})();
modules.plan=(()=>{
const GIRTH = [
    0.40,
    0.40,
    0.40,
    0.29,
    0.30,
    0.17
];
const trunkRadius = (t)=>(GIRTH[t.kind] + 0.06) * t.size;
const TREES = [
    {
        x: -12.6,
        z: -8.8,
        size: 1.05,
        turn: 0.4,
        kind: 0
    },
    {
        x: 12.4,
        z: -11.8,
        size: 1.15,
        turn: 2.1,
        kind: 1
    },
    {
        x: 2.6,
        z: -21.0,
        size: 0.95,
        turn: 4.0,
        kind: 2
    },
    {
        x: -16.8,
        z: 5.6,
        size: 1.12,
        turn: 1.2,
        kind: 4
    },
    {
        x: 17.0,
        z: 4.2,
        size: 1.00,
        turn: 5.2,
        kind: 0
    },
    {
        x: 13.2,
        z: 16.4,
        size: 1.10,
        turn: 3.3,
        kind: 5
    },
    {
        x: -11.4,
        z: 17.6,
        size: 1.00,
        turn: 0.9,
        kind: 0
    },
    {
        x: -8.2,
        z: -20.4,
        size: 0.86,
        turn: 2.7,
        kind: 3
    }
];
const ROCKS = [
    {
        x: 9.4,
        z: 8.2,
        r: 1.5,
        h: 0.75,
        turn: 0.5,
        kind: 0
    },
    {
        x: 11.9,
        z: 6.4,
        r: 1.9,
        h: 1.45,
        turn: 2.2,
        kind: 1
    },
    {
        x: -10.4,
        z: 0.6,
        r: 1.6,
        h: 0.90,
        turn: 4.1,
        kind: 0
    },
    {
        x: -14.6,
        z: -14.6,
        r: 2.3,
        h: 1.60,
        turn: 1.3,
        kind: 1
    },
    {
        x: 7.2,
        z: -13.6,
        r: 1.7,
        h: 1.05,
        turn: 3.0,
        kind: 0
    },
    {
        x: -5.6,
        z: 14.2,
        r: 1.4,
        h: 0.60,
        turn: 5.4,
        kind: 0
    }
];

return {GIRTH,trunkRadius,TREES,ROCKS};})();
modules.wave=(()=>{
const { Vector3 }=modules.three;
const { START }=modules.layout;
const wave = {
    uWave: {
        value: -1
    },
    uFrom: {
        value: new Vector3(START.x, 0, START.z)
    }
};
const SETTLED = 1000;
const SWEEP = 2.9;
const REACH = 26;
const NOISE = `
float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash1(i), hash1(i + vec2(1.0, 0.0)), f.x), mix(hash1(i + vec2(0.0, 1.0)), hash1(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm2(vec2 p) { return noise2(p) * 0.533 + noise2(p * 2.03 + 17.1) * 0.267 + noise2(p * 4.1 + 5.3) * 0.133 + noise2(p * 8.3 + 29.7) * 0.067; }
`;
const WAKE = `
uniform float uWave;
uniform vec3 uFrom;
/** Seconds since the wave passed this spot (world xz). Large once the field has settled, negative before it arrives. */
float wakeAge(vec2 at) {
    if (uWave > 60.0) return uWave;
    if (uWave < 0.0) return uWave - 1.0;
    vec2 d = at - uFrom.xz; float r = length(d), a = atan(d.y, d.x) + r * 0.055;
    float tongue = sin(a * 3.0 + 0.9) * 0.55 + sin(a * 7.0 + 2.1) * 0.28 + sin(a * 13.0) * 0.17;
    float rough = (noise2(at * 0.24 + 3.7) - 0.5) * 4.6 + (noise2(at * 0.95) - 0.5) * 1.5;
    float reach = max(0.0, r + (r * 0.17 * tongue + rough) * min(1.0, r / 3.0));
    return uWave - ${SWEEP.toFixed(2)} * (1.0 - exp(-reach / ${REACH.toFixed(1)}));
}
/** 0 to 1 with an overshoot, for things that spring out of the ground. */
float sprout(float t) { return t <= 0.0 ? 0.0 : t > 3.0 ? 1.0 : 1.0 - exp(-4.6 * t) * cos(7.6 * t); }
`;
let frames = 0;
function countFrames() {
    frames += 1;
}
function drawn() {
    return wave.uWave.value >= 0 || frames < 6;
}

return {wave,SETTLED,SWEEP,NOISE,WAKE,countFrames,drawn};})();
modules.soil=(()=>{
const SOIL = `
/** How much of something "size" metres large can still be seen. */
float seenAt(float size, float sees) { return 1.0 - smoothstep(0.35, 1.10, sees / size); }
/** Tongues of turf at the border, and islets of it a little way out on the sand. Added to "edge". */
float frayAt(vec2 p, float edge, float fleck, float fine, float sees) {
    float islet = noise2(p * 1.9 + vec2(61.0, 17.0));
    return (fine - 0.5) * 0.10 * seenAt(0.10, sees) - 0.24 * smoothstep(0.66, 0.80, islet + (fleck - 0.5) * 0.22) * (1.0 - smoothstep(0.62, 0.86, edge));
}

/** The outline of a small stone: below 1 inside. One corner is knocked off. */
float stoneAt(vec2 o, vec2 turn, float slim) {
    vec2 q = vec2(dot(o, turn), (o.y * turn.x - o.x * turn.y) * slim), a = abs(q);
    return max(pow(a.x * a.x * a.x + a.y * a.y * a.y + 0.000001, 0.33333), abs(q.x * 0.62 + q.y * 0.79) * 1.02);
}
/** Small stones, "s" places to a metre, on a grid turned by "way" so that no rows show. x: 0 on the shaded side to 1 on the lit one; y: the stone; z: the shade beside it; w: a number of its own. */
vec4 pebbleAt(vec2 p, float s, vec2 way, float seed, float some, float least, float most) {
    vec2 q = vec2(p.x * way.x - p.y * way.y, p.x * way.y + p.y * way.x) * s, cell = floor(q);
    float h = hash1(cell + vec2(seed, seed * 1.7));
    if (h > some) return vec4(0.0);
    vec2 r2 = hash2(cell + vec2(seed + 3.0, seed)), sun1 = vec2(-0.845 * way.x - 0.535 * way.y, 0.535 * way.x - 0.845 * way.y);
    float r = mix(least, most, fract(h * 57.3)), turn = h * 913.0;
    vec2 o = (fract(q) - 0.5 - (r2 - 0.5) * (1.0 - 3.0 * r * s)) / (s * r), t = vec2(cos(turn), sin(turn));
    float slim = 1.15 + 0.5 * r2.y, d = stoneAt(o, t, slim), side = clamp(0.5 + 0.62 * dot(o, sun1) * min(1.0, d), 0.0, 1.0);
    return vec4(side, 1.0 - smoothstep(0.84, 1.0, d), (1.0 - smoothstep(0.75, 1.35, stoneAt(o + sun1 * 0.42, t, slim))) * smoothstep(0.8, 1.0, d), r2.x);
}
vec3 pebbled(vec3 c, vec4 k, float fleck, float much) {
    c *= mix(vec3(1.0), vec3(0.60, 0.55, 0.52), k.z * 0.75 * much);
    vec3 body = k.w > 0.75 ? vec3(0.470, 0.500, 0.500) : mix(vec3(0.560, 0.535, 0.470), vec3(0.700, 0.590, 0.400), k.w);
    body *= mix(vec3(0.62, 0.62, 0.70), vec3(1.22, 1.17, 1.05), smoothstep(0.22, 0.80, k.x + (fleck - 0.5) * 0.15));
    return mix(c, body, k.y * much);
}

/** The sand: worn and damp patches, two faint ruts along the path, grain, and stones in drifts. "border" is above 0.5 on sand. */
vec3 sandPaint(vec3 c, vec2 p, float edge, float border, float fleck, float fine, float near, float sees) {
    if (near <= 0.0) return c;
    float worn = noise2(p * 0.75 + vec2(80.0, 3.0)) * 0.7 + fleck * 0.3 + (fine - 0.5) * 0.13 * seenAt(0.10, sees);
    vec3 was = c;
    c = mix(c, vec3(0.900, 0.785, 0.480), 0.42 * smoothstep(0.535, 0.580, worn));
    c *= mix(vec3(1.0), vec3(0.80, 0.77, 0.74), 0.55 * (1.0 - smoothstep(0.325, 0.380, worn)));
    float off = abs(p.x - pathX(p.y) + (noise2(vec2(p.y * 0.6, 7.0)) - 0.5) * 0.35), here = noise2(vec2(p.y * 0.33 + 9.0, p.x * 0.2)) + (fleck - 0.5) * 0.3, a = (off - 0.46) / 0.11, b = (off - 0.68) / 0.07;
    c *= mix(vec3(1.0), vec3(0.80, 0.77, 0.72), 0.75 * exp(-a * a) * smoothstep(0.25, 0.55, here));
    c *= 1.0 + 0.08 * exp(-b * b) * smoothstep(0.35, 0.60, here);
    c *= 1.0 + (noise2(p * 31.0) - 0.5) * 0.13 * seenAt(0.032, sees) + (fine - 0.5) * 0.10 * seenAt(0.10, sees);
    // Stones of three sizes, thickest beside the turf.
    float drift = 0.10 + 0.75 * smoothstep(0.42, 0.72, noise2(p * 0.38 + 50.0)) + 0.35 * (1.0 - smoothstep(0.60, 0.80, edge));
    float s1 = seenAt(0.022, sees), s2 = seenAt(0.054, sees), s3 = seenAt(0.128, sees);
    if (s1 > 0.0) c = pebbled(c, pebbleAt(p, 13.0, vec2(0.0044, -1.0), 11.0, 0.42 * drift, 0.006, 0.014), fleck, 0.65 * s1);
    if (s2 > 0.0) c = pebbled(c, pebbleAt(p, 5.2, vec2(-0.5328, -0.8462), 23.0, 0.40 * drift, 0.014, 0.034), fleck, 0.90 * s2);
    if (s3 > 0.0) c = pebbled(c, pebbleAt(p, 1.9, vec2(0.7654, -0.6435), 37.0, 0.24 * drift, 0.038, 0.080), fleck, s3);
    // Right beside the turf the sand lies in its shade.
    c *= mix(vec3(1.0), vec3(0.66, 0.70, 0.52), 0.70 * (1.0 - smoothstep(0.53, 0.60, border)));
    return mix(was, c, near);
}

/** The turf: dark clover, sunnier patches, larger ones on the hills, and a dark rim where it ends at sand ("rim"). */
vec3 turfPaint(vec3 c, vec2 p, float rim, float fleck, float fine, float near, float sees) {
    float clover = noise2(p * 0.30 + vec2(70.0, 12.0)) * 0.62 + noise2(p * 0.95 + vec2(5.0, 31.0)) * 0.38 + (fleck - 0.5) * 0.10 * near;
    c = mix(c, c * vec3(0.62, 0.80, 1.05), 0.75 * smoothstep(0.54, 0.60, clover));
    c = mix(c, c * vec3(1.22, 1.10, 0.90), 0.55 * (1.0 - smoothstep(0.33, 0.40, clover)));
    if (near < 1.0) {
        float broad = noise2(p * 0.075 + 31.0) * 0.6 + noise2(p * vec2(0.17, 0.21) + 9.0) * 0.4;
        c = mix(c, c * vec3(0.66, 0.84, 1.00), 0.60 * (1.0 - near) * smoothstep(0.53, 0.59, broad));
        c = mix(c, c * vec3(1.20, 1.10, 0.92), 0.50 * (1.0 - near) * (1.0 - smoothstep(0.38, 0.45, broad)));
    }
    c *= 1.0 + (fine - 0.5) * 0.34 * seenAt(0.10, sees);
    return c * mix(vec3(1.0), vec3(0.72, 0.84, 0.80), rim * 0.8);
}

/** Petals that have come down, most of them beside the turf. */
vec3 petalled(vec3 c, vec2 p, float edge, float much) {
    if (much <= 0.0) return c;
    vec2 q = p * 3.1, cell = floor(q); float h = hash1(cell + vec2(7.0, 91.0));
    if (h > 0.02 + 0.30 * (1.0 - smoothstep(0.60, 0.95, edge))) return c;
    vec2 r2 = hash2(cell + vec2(17.0, 5.0)), o = (fract(q) - 0.25 - 0.5 * r2) / 3.1; float turn = h * 431.0, wide = 0.017 + 0.012 * r2.y;
    o = vec2(o.x * cos(turn) + o.y * sin(turn), o.y * cos(turn) - o.x * sin(turn)) / wide;
    float k = abs(o.x), d = max(k, abs(o.y) / (0.62 * sqrt(max(0.02, 1.0 - k * k))));
    vec3 petal = r2.x > 0.95 ? vec3(0.44, 0.60, 0.88) : r2.x > 0.68 ? vec3(0.95, 0.70, 0.18) : vec3(0.93, 0.90, 0.80);
    return mix(c, petal * (0.86 + 0.20 * r2.y), (1.0 - smoothstep(0.8, 1.0, d)) * much);
}
`;

return {SOIL};})();
modules.land=(()=>{
const { BufferAttribute, BufferGeometry, FrontSide, Mesh, NoColorSpace, RepeatWrapping, ShaderMaterial, Texture }=modules.three;
const { assets, scene }=modules.clay;
const { AIR, LAMPS, air, hex }=modules.air;
const { SOIL }=modules.soil;
const { NOISE, WAKE, wave }=modules.wave;
function pathX(z) {
    return 2.6 * Math.sin(z * 0.11 + 0.9) + 0.9 * Math.sin(z * 0.27 + 2.0);
}
function rise(a, b, v) {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
}
function landHeight(x, z) {
    const r = Math.hypot(x, z);
    if (r < 25) {
        return 0;
    }
    const a = Math.atan2(z, x), near = rise(25, 52, r), far = rise(48, 135, r);
    const roll = 2.3 + 1.5 * Math.sin(x * 0.085 + 1.1) * Math.cos(z * 0.075 - 0.4) + 0.9 * Math.sin(x * 0.05 - z * 0.07 + 2.0);
    const vale = 0.22 + 0.78 * rise(4, 19, Math.abs(x - pathX(z)));
    return near * roll * vale + far * (9 + 5 * Math.sin(a * 3 + 0.8) + 3.5 * Math.sin(a * 5 + 2.0) + 2 * Math.sin(a * 11 + 0.3)) * (0.35 + 0.65 * vale);
}
const LAND = `
float pathX(float z) { return 2.6 * sin(z * 0.11 + 0.9) + 0.9 * sin(z * 0.27 + 2.0); }
float landHeight(vec2 p) {
    float r = length(p);
    if (r < 25.0) return 0.0;
    float a = atan(p.y, p.x), near = smoothstep(25.0, 52.0, r), far = smoothstep(48.0, 135.0, r);
    float roll = 2.3 + 1.5 * sin(p.x * 0.085 + 1.1) * cos(p.y * 0.075 - 0.4) + 0.9 * sin(p.x * 0.05 - p.y * 0.07 + 2.0);
    float vale = 0.22 + 0.78 * smoothstep(4.0, 19.0, abs(p.x - pathX(p.y)));
    return near * roll * vale + far * (9.0 + 5.0 * sin(a * 3.0 + 0.8) + 3.5 * sin(a * 5.0 + 2.0) + 2.0 * sin(a * 11.0 + 0.3)) * (0.35 + 0.65 * vale);
}
`;
function painted(texture) {
    texture.colorSpace = NoColorSpace;
    texture.flipY = false;
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    return texture;
}
const cover = {
    uCover: {
        value: painted(assets.texture("assets/textures/field/cover.png"))
    }
};
const COVER = `
uniform sampler2D uCover;
vec3 coverAt(vec2 p) {
    // Beyond the painted square the map fades into plain turf.
    float out1 = smoothstep(54.0, 63.0, max(abs(p.x), abs(p.y)));
    return mix(textureLod(uCover, p / 128.0 + 0.5, 0.0).rgb, vec3(0.0, 0.55, 0.7), out1);
}
vec3 greenAt(vec2 p, float tone) {
    vec3 c = mix(${hex("#6CAD42")}, ${hex("#AAD152")}, smoothstep(0.28, 0.72, tone));
    return c;
}
`;
const paint = new ShaderMaterial({
    uniforms: {
        uWave: wave.uWave,
        uFrom: wave.uFrom,
        uSun: air.uSun,
        uSunTint: air.uSunTint,
        uShade: air.uShade,
        uHaze: air.uHaze,
        uCover: cover.uCover
    },
    lights: true,
    side: FrontSide,
    vertexShader: `
#include <shadowmap_pars_vertex>
${NOISE}
${WAKE}
${LAND}
varying vec3 vWorld;
varying vec3 vUp;
varying vec3 vView;
void main() {
    vec2 p = position.xz; float grown = smoothstep(0.0, 1.0, wakeAge(p)), e = 0.6;
    vec3 up = normalize(vec3(landHeight(p - vec2(e, 0.0)) - landHeight(p + vec2(e, 0.0)), 2.0 * e, landHeight(p - vec2(0.0, e)) - landHeight(p + vec2(0.0, e))));
    // A hair below the graybox floor, so the two never fight while both are there.
    vWorld = vec3(p.x, landHeight(p) * grown - 0.012, p.y); vUp = up;
    vec3 transformedNormal = normalize((viewMatrix * vec4(up, 0.0)).xyz);
    vec4 mvPosition = viewMatrix * vec4(vWorld, 1.0);
    vView = mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
}`,
    fragmentShader: `
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${NOISE}
${WAKE}
${AIR}
${LAMPS}
${COVER}
${LAND}
${SOIL}
varying vec3 vWorld;
varying vec3 vUp;
varying vec3 vView;
void main() {
    if (uWave < 0.0) discard;
    // While the wave runs, the ground is laid square by square, each from its middle, at the moment the square of the graybox floor there lets go.
    // It is worked out for each spot: taken from the corners of these long triangles, the edge would be a row of spikes. Far off the squares would be single pixels, so there it is a plain edge.
    float age = uWave, hot = 0.0;
    if (uWave < 60.0) {
        vec2 square = floor(vWorld.xz * 2.0), q = abs(fract(vWorld.xz * 2.0) - 0.5); float side = max(q.x, q.y), plain = smoothstep(32.0, 46.0, length(vView));
        age = mix(wakeAge((square + 0.5) * 0.5) - hash1(square + 3.1) * 0.34, wakeAge(vWorld.xz), plain);
        if (age < 0.0 || (plain < 0.5 && side > 0.5 * smoothstep(-0.02, 0.13, age))) discard;
        hot = (1.0 - plain) * (0.34 * exp(-age * 9.0) + 0.95 * smoothstep(0.38, 0.49, side) * exp(-age * 6.0));
    }
    vec2 p = vWorld.xz; vec3 cover = coverAt(p);
    float near = 1.0 - smoothstep(25.0, 60.0, length(vView));
    // Dabs of a flat brush laid three ways, each way in its own patches. Turning the brush itself would wind the strokes into whorls.
    vec2 q0 = mat2(0.94, 0.34, -0.34, 0.94) * p, q1 = mat2(0.42, -0.91, 0.91, 0.42) * p;
    float lay = smoothstep(0.40, 0.60, noise2(p * 0.42 + 21.0));
    float dab = mix(noise2(q0 * vec2(0.9, 2.3)), noise2(q1 * vec2(0.9, 2.1) + 7.0), lay);
    float fleck = mix(noise2(q0 * vec2(3.0, 7.0) + 11.0), noise2(q1 * vec2(2.8, 6.4) + 3.0), lay), wide = noise2(p * 0.55 + 4.0);
    // The fine paint of soil.ts fades where it would be smaller than a pixel.
    float sees = 0.5 * max(length(dFdx(p)), length(dFdy(p))), fine = noise2(p * 9.0 + vec2(q0.x * 3.0, 0.0));
    vec3 green = greenAt(p, cover.y + (dab - 0.5) * 0.30 * near + (wide - 0.5) * 0.22);
    green *= 0.90 + 0.20 * fleck * near;
    float edge = cover.x + (wide - 0.5) * 0.20 + (dab - 0.5) * 0.26 + (fleck - 0.5) * 0.20 * near;
    float border = edge + frayAt(p, edge, fleck, fine, sees), soil = smoothstep(0.500, 0.545, border);
    vec3 earth = mix(${hex("#DAC388")}, ${hex("#ECDAA2")}, smoothstep(0.22, 0.68, wide * 0.50 + dab * 0.50));
    earth = mix(earth, ${hex("#F3E7BA")}, smoothstep(0.60, 0.85, fleck) * 0.40 * near);
    earth *= 1.0 - 0.13 * smoothstep(0.64, 0.80, noise2(q1 * vec2(1.6, 2.6) + 40.0)) * near;
    // Worn turf shows through at the rim, and flat pale stones sit in the soil.
    earth = mix(earth, vec3(0.420, 0.480, 0.130), (1.0 - smoothstep(0.58, 0.71, edge)) * 0.30);
    vec2 cell = floor(p * 0.85), spot = hash2(cell), out1 = fract(p * 0.85) - 0.25 - spot * 0.5;
    float size = 0.10 + 0.13 * hash1(cell + 19.0), lie = hash1(cell + 5.0) * 3.1416; vec2 off = mat2(cos(lie), sin(lie), -sin(lie), cos(lie)) * out1;
    float slab = pow(pow(abs(off.x), 2.6) + pow(abs(off.y) * 1.6, 2.6), 0.385) + (fleck - 0.5) * 0.05 - size + 0.18;
    // Stones lie in drifts, not everywhere.
    float has = step(0.93 - 0.34 * smoothstep(0.55, 0.75, noise2(p * 0.16 + 50.0)), hash1(cell + 7.0)) * smoothstep(0.38, 0.52, cover.x);
    float stone = has * smoothstep(0.19, 0.168, slab) * near;
    if (soil > 0.0) earth = sandPaint(earth, p, edge, border, fleck, fine, near, sees);
    if (soil < 1.0) green = turfPaint(green, p, smoothstep(0.44, 0.505, border) * (1.0 - soil), fleck, fine, near, sees);
    vec3 c = petalled(mix(green, earth, soil), p, edge, near * seenAt(0.05, sees));
    // The large stones: worn round at the rim, pale where that looks to the sun and dark where it looks away, with a crack or a stain here and there.
    float rim = smoothstep(0.075, 0.165, slab + (fleck - 0.5) * 0.03) * dot(out1 / max(length(out1), 0.001), vec2(-0.845, 0.535));
    vec3 pale = vec3(0.60, 0.62, 0.50) * (0.86 + 0.28 * dab) * (1.0 - 0.24 * smoothstep(0.62, 0.74, noise2(q1 * vec2(3.2, 9.0) + 60.0))) * (1.0 + (fine - 0.5) * 0.16);
    pale = mix(pale, rim > 0.0 ? vec3(0.830, 0.800, 0.640) : pale * vec3(0.52, 0.55, 0.64), min(1.0, abs(rim)) * 0.85);
    c = mix(c, pale, stone);
    c *= 1.0 - 0.28 * has * smoothstep(0.24, 0.19, slab) * (1.0 - stone) * near;
    vec3 up = normalize(vUp); float light = getShadowMask() * smoothstep(0.05, 0.62, dot(up, uSun));
    c = sunlit(c, light) + c * lamplight(vView, normalize((viewMatrix * vec4(up, 0.0)).xyz));
    // Colour floods in hot behind the wave.
    c += vec3(0.80, 0.92, 0.30) * exp(-age * 4.6) * 0.75 + vec3(1.00, 0.95, 0.34) * hot;
    gl_FragColor = vec4(inHaze(c, vWorld), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`
});
function disc() {
    const around = 144, radii = [];
    for(let r = 2; r < 25; r += 2.3){
        radii.push(r);
    }
    for(let r = 25; r < 230; r *= 1.055){
        radii.push(r);
    }
    const position = [
        0,
        0,
        0
    ], index = [];
    for (const r of radii){
        for(let i = 0; i < around; i++){
            const a = i / around * Math.PI * 2;
            position.push(Math.cos(a) * r, 0, Math.sin(a) * r);
        }
    }
    for(let i = 0; i < around; i++){
        index.push(0, 1 + (i + 1) % around, 1 + i);
    }
    for(let k = 0; k + 1 < radii.length; k++){
        const a = 1 + k * around, b = a + around;
        for(let i = 0; i < around; i++){
            const n = (i + 1) % around;
            index.push(a + i, a + n, b + i, b + i, a + n, b + n);
        }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    g.setIndex(index);
    return g;
}
const land = new Mesh(disc(), paint);
land.name = "Land";
land.frustumCulled = false;
land.receiveShadow = true;
scene.add(land);

return {pathX,landHeight,LAND,cover,COVER};})();
modules.grass=(()=>{
const { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedMesh, NoBlending, ShaderMaterial, Vector3 }=modules.three;
const { scene }=modules.clay;
const { settings }=modules.settings;
const { AIR, LAMPS, air, hex }=modules.air;
const { COVER, LAND, cover }=modules.land;
const { NOISE, WAKE, wave }=modules.wave;
const shared = {
    uTime: {
        value: 0
    },
    uMid: {
        value: new Vector3()
    },
    uWalker: {
        value: new Vector3()
    },
    uWave: wave.uWave,
    uFrom: wave.uFrom,
    uSun: air.uSun,
    uSunTint: air.uSunTint,
    uShade: air.uShade,
    uHaze: air.uHaze,
    uCover: cover.uCover
};
const breeze = shared;
function tuft(blades, rows, wide) {
    const position = [], form = [], index = [];
    for(let b = 0; b < blades; b++){
        const a = b * 2.399 + 0.4, r = wide * Math.sqrt((b + 0.35) / blades), first = position.length / 3, seed = (b * 0.618 + 0.13) % 1;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        for(let i = 0; i <= rows; i++){
            const t = i / rows;
            for (const s of i === rows ? [
                0
            ] : [
                -1,
                1
            ]){
                position.push(s, t, 0);
                form.push(x, z, a * 1.7, seed);
            }
        }
        for(let i = 0; i < rows - 1; i++){
            const k = first + i * 2;
            index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
        }
        const k = first + (rows - 1) * 2;
        index.push(k, k + 1, k + 2);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    g.setAttribute("aBlade", new BufferAttribute(new Float32Array(form), 4));
    g.setIndex(index);
    return g;
}
const VERTEX = (span, inner, outer, thick, tall)=>`
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_vertex>
attribute vec4 aBlade;
attribute vec4 aTuft; // offset xz in the patch, turn, seed
uniform float uTime;
uniform vec3 uMid;
uniform vec3 uWalker;
${NOISE}
${WAKE}
${LAND}
${COVER}
${LAMPS}
varying float vUp;
varying vec3 vRoot;
varying vec3 vTip;
varying vec3 vWorld;
varying vec3 vMagic;
varying float vThin;
void main() {
    vUp = position.y; vRoot = vec3(0.0); vTip = vec3(0.0); vWorld = vec3(0.0); vMagic = vec3(0.0); vThin = 0.0;
    vec4 mvPosition = vec4(0.0); vec3 transformedNormal = vec3(0.0, 1.0, 0.0);
    vec4 gone = vec4(2.0, 2.0, 2.0, 1.0);
    vec2 mid = aTuft.xy + floor((uMid.xz - aTuft.xy) / ${span.toFixed(1)} + 0.5) * ${span.toFixed(1)};
    float c0 = cos(aTuft.z), s0 = sin(aTuft.z);
    vec2 at = mid + mat2(c0, s0, -s0, c0) * aBlade.xy;
    float seed = fract(aTuft.w + aBlade.w * 7.31), away = distance(cameraPosition.xz, at), border = max(abs(at.x - uMid.x), abs(at.y - uMid.z)) / ${(span / 2).toFixed(1)};
    float age = wakeAge(at) - seed * 0.28;
    vec3 cov = coverAt(at);
    // Sparse on soil, thick on turf. Heights fall away at the rim of the patch and of the soil.
    float grows = smoothstep(0.55, 0.42, cov.x + (seed - 0.5) * 0.16);
    float size = grows * sprout(age * 1.15) * smoothstep(1.0, 0.86, border) * smoothstep(${(inner * 0.72).toFixed(1)}, ${inner.toFixed(1)}, away + seed * 3.0) * (1.0 - smoothstep(${(outer * 0.8).toFixed(1)}, ${outer.toFixed(1)}, away + seed * 4.0));
    // Blades against the lens sink instead of filling the screen.
    size *= smoothstep(0.35, 1.5, distance(cameraPosition, vec3(at.x, 0.25, at.y)));
    if (size < 0.03 || age < 0.0) { gl_Position = gone; return; }
    float high = ${tall.toFixed(2)} * (0.30 + 0.62 * cov.z) * (0.72 + 0.56 * seed) * size;
    vec3 base = vec3(at.x, landHeight(at) * smoothstep(0.0, 1.5, age) - 0.02, at.y);

    // Long slow gusts roll across the field; each blade also trembles on its own.
    float roll = noise2(at * 0.085 - vec2(uTime * 0.62, uTime * 0.24)), gust = smoothstep(0.42, 0.86, roll);
    vec2 push = vec2(0.86, 0.34) * (0.10 + gust * 0.62) + vec2(sin(uTime * 2.3 + at.x * 1.3 + seed * 6.0), cos(uTime * 2.0 + at.y * 1.5 + seed * 5.0)) * (0.05 + 0.07 * gust);
    vec2 off = at - uWalker.xz; float step1 = length(off);
    push += off / max(step1, 0.05) * smoothstep(0.95, 0.10, step1) * 1.25 * smoothstep(0.7, 0.2, uWalker.y);
    // The wave itself lays the grass over as it runs through.
    vec2 out1 = at - uFrom.xz; push += out1 / max(length(out1), 0.1) * exp(-age * 2.4) * 1.1 * step(uWave, 60.0);
    float turn = aBlade.z + aTuft.z, t = position.y;
    vec3 side = vec3(cos(turn), 0.0, sin(turn)), front = vec3(-side.z, 0.0, side.x);
    push += front.xz * (0.16 + 0.34 * fract(seed * 5.7));
    float bent = length(push); push *= min(1.0, 1.25 / max(bent, 0.01)); bent = min(bent, 1.25);
    float width = ${thick.toFixed(4)} * (0.75 + 0.5 * fract(seed * 3.3)) * (1.0 - pow(t, 1.6));
    vec3 p = base + side * position.x * width + vec3(push.x, 0.0, push.y) * t * t * high + vec3(0.0, t * high * (1.0 - 0.36 * bent * bent * t), 0.0);

    // The whole blade takes the shadow at its foot, which keeps the field in clean painted masses.
    vec3 up = vec3(0.0, 1.0, 0.0);
    transformedNormal = normalize((viewMatrix * vec4(up, 0.0)).xyz);
    mvPosition = viewMatrix * vec4(base + vec3(0.0, 0.06, 0.0), 1.0);
    #include <shadowmap_vertex>
    vMagic = lamplight(mvPosition.xyz, transformedNormal);
    float wide = noise2(at * 0.55 + 4.0);
    vRoot = greenAt(at, cov.y + (wide - 0.5) * 0.22) * 0.90;
    vTip = mix(${hex("#95CE4D")}, ${hex("#C5EF65")}, clamp(cov.y * 0.7 + (seed - 0.5) * 0.7 + 0.12, 0.0, 1.0));
    // Bent blades show their pale side: this is what makes a gust visible.
    vTip = mix(vTip, vec3(0.780, 0.980, 0.330), clamp(gust * 0.50 + bent * 0.10, 0.0, 0.7) * (0.6 + 0.4 * seed));
    vMagic += vec3(0.95, 0.95, 0.28) * exp(-age * 3.8) * step(uWave, 60.0);
    vThin = smoothstep(18.0, 60.0, away);
    vWorld = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAGMENT = `
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${AIR}
varying float vUp;
varying vec3 vRoot;
varying vec3 vTip;
varying vec3 vWorld;
varying vec3 vMagic;
varying float vThin;
void main() {
    float up = clamp(vUp, 0.0, 1.0);
    vec3 paint = mix(vRoot, vTip, smoothstep(0.05, 0.95, up) * (1.0 - vThin * 0.55));
    float light = getShadowMask();
    // Sun shines through the tips, so looking toward it the field glows.
    float through = pow(max(0.0, dot(normalize(vWorld - cameraPosition), uSun)), 3.0) * up;
    vec3 c = sunlit(paint, light) + paint * vMagic * (0.5 + up) + vec3(0.42, 0.55, 0.06) * through * light;
    gl_FragColor = vec4(inHaze(c, vWorld), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`;
function patch(name, blade, count, span, inner, outer, thick, tall) {
    const place = new Float32Array(count * 4);
    const side = Math.ceil(Math.sqrt(count)), cell = span / side;
    for(let i = 0; i < count; i++){
        const k = i * 7919 % (side * side);
        place[i * 4] = (k % side + Math.random()) * cell;
        place[i * 4 + 1] = (Math.floor(k / side) + Math.random()) * cell;
        place[i * 4 + 2] = Math.random() * Math.PI * 2;
        place[i * 4 + 3] = Math.random();
    }
    blade.setAttribute("aTuft", new InstancedBufferAttribute(place, 4));
    const mesh = new InstancedMesh(blade, new ShaderMaterial({
        uniforms: shared,
        lights: true,
        side: DoubleSide,
        blending: NoBlending,
        vertexShader: VERTEX(span, inner, outer, thick, tall),
        fragmentShader: FRAGMENT
    }), count);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
}
const NEAR = 11000;
const FAR = 9000;
const near = patch("Grass near", tuft(7, 3, 0.17), NEAR, 34, 0, 19, 0.021, 0.62);
const far = patch("Grass far", tuft(6, 1, 0.42), FAR, 96, 13, 54, 0.060, 0.66);
const ahead = new Vector3();
function updateGrass(eye, look, walker, dt) {
    shared.uTime.value += dt;
    shared.uWalker.value.copy(walker);
    ahead.set(look.x, 0, look.z).normalize();
    shared.uMid.value.set(eye.x + ahead.x * 11, 0, eye.z + ahead.z * 11);
    const rich = settings.rich;
    near.count = rich ? NEAR : Math.round(NEAR * 0.5);
    far.count = rich ? FAR : Math.round(FAR * 0.5);
}

return {breeze,tuft,VERTEX,FRAGMENT,updateGrass};})();
modules.foliage=(()=>{
const { BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedMesh, NoBlending, NoColorSpace, ShaderMaterial, Vector3 }=modules.three;
const { assets, scene }=modules.clay;
const { settings }=modules.settings;
const { AIR, LAMPS, SUN, air }=modules.air;
const { breeze }=modules.grass;
const { NOISE, WAKE, wave, drawn }=modules.wave;
class Dice {
    seed;
    constructor(seed){
        this.seed = seed;
    }
    next() {
        const v = this.seed * 16807 + 11, r = v - Math.floor(v / 2147483647) * 2147483647;
        this.seed = r < 0 ? r + 2147483647 : r >= 2147483647 ? r - 2147483647 : r;
        return this.seed / 2147483647;
    }
    range(a, b) {
        return a + (b - a) * this.next();
    }
}
class Floats {
    data = new Float32Array(1 << 15);
    length = 0;
    room(more) {
        if (this.length + more <= this.data.length) {
            return;
        }
        const wide = new Float32Array(this.data.length * 2);
        wide.set(this.data);
        this.data = wide;
    }
    put3(a, b, c) {
        this.room(3);
        const d = this.data, n = this.length;
        d[n] = a;
        d[n + 1] = b;
        d[n + 2] = c;
        this.length = n + 3;
    }
    put4(a, b, c, e) {
        this.room(4);
        const d = this.data, n = this.length;
        d[n] = a;
        d[n + 1] = b;
        d[n + 2] = c;
        d[n + 3] = e;
        this.length = n + 4;
    }
    full() {
        return this.data.slice(0, this.length);
    }
}
const SWAY = `
vec2 windAt(vec2 at) {
    float gust = smoothstep(0.42, 0.86, noise2(at * 0.085 - vec2(uTime * 0.62, uTime * 0.24)));
    return vec2(0.86, 0.34) * (0.10 + gust * 0.62);
}
/** How far a point \`high\` metres up a plant is carried when the wind at its foot is \`wind\`. */
vec2 leaning(vec2 wind, float high, vec2 foot) {
    return (wind + vec2(sin(uTime * 0.9 + foot.x), cos(uTime * 0.7 + foot.y)) * 0.06) * high * high * 0.0046;
}
`;
const leaves = assets.texture("assets/textures/field/leaves.png");
leaves.colorSpace = NoColorSpace;
leaves.anisotropy = 4;
const fuller = {
    value: 1
};
const paint = new ShaderMaterial({
    uniforms: {
        uTime: breeze.uTime,
        uWalker: breeze.uWalker,
        uWave: wave.uWave,
        uFrom: wave.uFrom,
        uSun: air.uSun,
        uSunTint: air.uSunTint,
        uShade: air.uShade,
        uHaze: air.uHaze,
        uLeaves: {
            value: leaves
        },
        uFuller: fuller
    },
    lights: true,
    side: DoubleSide,
    blending: NoBlending,
    alphaToCoverage: true,
    vertexShader: `
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_vertex>
attribute vec4 aFoot;  // foot of the plant, and how far toward the sun to look for shadows cast by others
attribute vec4 aMass;  // middle of its mass from the foot, and seconds after the wave that it opens
attribute vec4 aSpray; // from the middle of the mass, and size
attribute vec4 aSkin;  // way the mass faces here, and how much sun gets through to it
attribute vec4 aPaint; // colour, seed
uniform float uTime;
uniform float uFuller;
uniform vec3 uWalker;
uniform vec3 uSun;
${NOISE}
${WAKE}
${SWAY}
${LAMPS}
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vPaint;
varying vec3 vMagic;
varying vec4 vLight; // sun on the mass, how near its outline, how far off, how newly opened
void main() {
    vUv = vec2(0.0); vWorld = vec3(0.0); vPaint = vec3(0.0); vMagic = vec3(0.0); vLight = vec4(0.0);
    vec4 mvPosition = vec4(0.0); vec3 transformedNormal = vec3(0.0, 1.0, 0.0);
    vec4 gone = vec4(2.0, 2.0, 2.0, 1.0);
    float seed = aPaint.w;
    vec3 mass = aMass.xyz, spray = aSpray.xyz, n = aSkin.xyz;
    float woke = wakeAge(aFoot.xz), age = woke - aMass.w, own = age - 0.05 - fract(seed * 7.31) * 0.24;
    vec3 foot = vec3(aFoot.x, aFoot.y * smoothstep(0.0, 1.5, woke), aFoot.z);
    // The sun's view has a flat projection. It draws every third spray, larger, and leaves holes that let flecks of light through.
    bool casting = projectionMatrix[3][3] > 0.5;
    if (own <= 0.0 || (casting && seed > 0.40)) { gl_Position = gone; return; }

    float swell = mix(smoothstep(0.0, 0.5, age), sprout(age * 1.15), 0.75), open = mix(1.0, sprout(own * 1.25), 0.85) * smoothstep(0.0, 0.12, own);
    vec3 local = mass * mix(vec3(0.35, 0.62, 0.35), vec3(1.0), swell) + spray * swell;
    vec2 wind = windAt(foot.xz + local.xz), toss = vec2(sin(uTime * 2.3 + seed * 41.0), cos(uTime * 1.9 + seed * 67.0));
    vec3 p = foot + local;
    p.xz += leaning(windAt(foot.xz), local.y, foot.xz);
    p.xz += wind * 0.13 + toss * (0.012 + 0.035 * length(wind));
    p.y -= dot(wind, n.xz) * 0.10 - toss.x * 0.012;
    float size = aSpray.w * open * uFuller * (casting ? 1.30 : 1.0);

    vec3 look = casting ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : normalize(cameraPosition - p);
    if (!casting) {
        // Leaves against the lens draw in instead of filling the picture.
        size *= smoothstep(0.55, 1.7, distance(cameraPosition, p) - size * 0.3);
        // Bushes part round whoever walks through them.
        vec2 off = p.xz - uWalker.xz; float brush = smoothstep(1.05, 0.25, length(off)) * smoothstep(1.7, 0.9, p.y - uWalker.y);
        p.xz += off / max(length(off), 0.05) * brush * 0.34; p.y -= brush * 0.10;
        if (size < 0.02) { gl_Position = gone; return; }
    }
    // Turn the card from the way its mass faces to the way it is looked at by the shortest road. It never spins as the view moves.
    vec3 from = normalize(n + (vec3(fract(seed * 13.7), fract(seed * 29.3), fract(seed * 53.9)) - 0.5) * 0.9), f = normalize(mix(from, look, 0.95) + look * 0.03);
    vec3 side = normalize(cross(from, vec3(0.36, 0.48, 0.80) + 0.001)), rise = cross(from, side), v = cross(from, f); float c = dot(from, f), k = 1.0 / max(1.0 + c, 0.06);
    side = side * c + cross(v, side) + v * dot(v, side) * k; rise = rise * c + cross(v, rise) + v * dot(v, rise) * k;
    float turn = seed * 91.0 + toss.y * (0.05 + 0.16 * length(wind)), c0 = cos(turn), s0 = sin(turn);
    vec3 out1 = (side * c0 + rise * s0) * position.x + (rise * c0 - side * s0) * position.y;

    // Each spray bulges a little of its own.
    vec3 facing = normalize(n + out1 * 0.32);
    vLight = vec4(smoothstep(-0.30, 0.92, dot(facing, uSun)) * aSkin.w, 1.0 - abs(dot(n, look)), casting ? -1.0 : smoothstep(14.0, 60.0, distance(cameraPosition, p)), exp(-own * 4.2) * step(uWave, 60.0));
    vPaint = aPaint.rgb;
    vec2 cell = vec2(floor(fract(seed * 17.3) * 2.0), floor(fract(seed * 31.7) * 2.0));
    vUv = (cell + position.xy * 0.5 + 0.5) * 0.5;
    vec3 anchor = p + n * 0.25 + uSun * aFoot.w * 1.9;
    p += out1 * size * 0.5;
    vWorld = p;
    transformedNormal = normalize((viewMatrix * vec4(uSun, 0.0)).xyz);
    mvPosition = viewMatrix * vec4(p, 1.0);
    vMagic = lamplight(mvPosition.xyz, normalize((viewMatrix * vec4(n, 0.0)).xyz));
    gl_Position = projectionMatrix * mvPosition;
    mvPosition = viewMatrix * vec4(anchor, 1.0);
    #include <shadowmap_vertex>
}`,
    fragmentShader: `
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${NOISE}
${AIR}
uniform sampler2D uLeaves;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vPaint;
varying vec3 vMagic;
varying vec4 vLight;
void main() {
    vec4 t = texture2D(uLeaves, vUv);
    float a = clamp((t.a - 0.45) / max(fwidth(t.a), 0.001) + 0.5, 0.0, 1.0);
    if (a < 0.2) discard;
    if (vLight.z < 0.0) {
        // Drawing the shadow map. Holes line up with the sun, so flecks of light find their way through the whole crown.
        vec2 q = vWorld.xz - uSun.xz / uSun.y * vWorld.y;
        if (noise2(q * 2.1 + 3.0) * 0.60 + noise2(q * 5.1) * 0.40 + (texture2D(uLeaves, q * 0.31).r - 0.5) * 1.1 > 0.655) discard;
        gl_FragColor = vec4(1.0);
        return;
    }
    float mass = clamp(vLight.x, 0.0, 1.0), shadow = getShadowMask(), lit = mass * shadow;
    // Single leaves stand out where the sun strikes and melt together in the shade.
    float leaf = (t.r - 0.5) * mix(0.35, 1.5, smoothstep(0.10, 0.75, lit)) * (1.0 - vLight.z * 0.6);
    float light = clamp(lit + leaf * 0.62, 0.0, 1.0);
    // Golden leaves stay warm in the shade; green ones cool toward teal.
    float gold = smoothstep(0.45, 1.3, vPaint.r / max(vPaint.g, 0.001));
    vec3 c = vPaint * mix(mix(vec3(0.42, 0.78, 1.05), vec3(0.90, 0.74, 0.60), gold), vec3(1.0), smoothstep(0.0, 0.35, light + leaf * 0.2));
    c = mix(c, vPaint * mix(vec3(2.30, 1.46, 0.90), vec3(1.62, 1.75, 1.30), gold), smoothstep(0.45, 1.0, light) * (0.72 + 0.5 * (t.g - 0.5)));
    c = mix(sunlit(c, light), c * mix(vec3(0.54, 0.44, 0.30), uSunTint, light), gold);
    // Looking toward the sun, the thin rim of the crown glows.
    float glow = pow(max(0.0, dot(normalize(vWorld - cameraPosition), uSun)), 3.0);
    c += vPaint * vec3(1.9, 1.5, 0.5) * glow * (0.10 + 0.90 * vLight.y * vLight.y) * (0.5 + t.r) * shadow * 0.7;
    c += vPaint * vMagic * 1.4 + (vPaint * 4.5 + vec3(0.42, 0.46, 0.08)) * vLight.w * (0.15 + 1.1 * t.r);
    gl_FragColor = vec4(inHaze(c, vWorld), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`
});
const n = new Vector3();
class Foliage {
    data = [
        new Floats(),
        new Floats(),
        new Floats(),
        new Floats(),
        new Floats()
    ];
    mesh = null;
    count = 0;
    add(p) {
        const all = p.masses.length, heavy = Math.min(all, p.heavy ?? all), near = [];
        const mx = new Float64Array(all), my = new Float64Array(all), mz = new Float64Array(all), wide1 = new Float64Array(all), high1 = new Float64Array(all);
        for(let j = 0; j < all; j++){
            const m = p.masses[j];
            mx[j] = m.x;
            my[j] = m.y;
            mz[j] = m.z;
            wide1[j] = 1 / m.r;
            high1[j] = 1 / m.h;
        }
        const dice = p.dice, area = p.masses.reduce((sum, m)=>sum + m.r * (m.r + m.h), 0);
        for(let own = 0; own < all; own++){
            const m = p.masses[own];
            near.length = 0;
            for(let j = 0; j < all; j++){
                const o = p.masses[j], dx = o.x - m.x, dy = o.y - m.y, dz = o.z - m.z, reach = (o.r + m.r) * 1.2;
                if (j !== own && dx * dx + dy * dy + dz * dz < reach * reach) {
                    near.push(j);
                }
            }
            const many = Math.round(p.count * m.r * (m.r + m.h) / area), turn = dice.range(0, 6.28);
            for(let i = 0; i < many; i++){
                const inner = i % 5 === 4, v = 1 - 2 * (i + dice.range(0.1, 0.9)) / many, a = turn + i * 2.39996 + dice.range(-0.25, 0.25), f = Math.sqrt(1 - v * v);
                const lump = 1 + 0.10 * Math.sin(a * 3 + turn) * f + 0.09 * Math.sin(a * 5 - v * 6 + turn * 2) * f, sprig = !inner && dice.next() < 0.10;
                const far = (inner ? dice.range(0.52, 0.72) : sprig ? dice.range(1.05, 1.16) : dice.range(0.82, 1.03)) * lump, dx = Math.cos(a) * f * m.r * far, dz = Math.sin(a) * f * m.r * far, dy = v * m.h * far;
                const x = m.x + dx, y = m.y + dy, z = m.z + dz;
                if (p.floor !== undefined && y < p.floor + p.spray * 0.18) {
                    continue;
                }
                let buried = false, sun = 0, open = 0;
                for (const j of near){
                    const a1 = (x - mx[j]) * wide1[j], b1 = (y - my[j]) * high1[j], c1 = (z - mz[j]) * wide1[j];
                    if (a1 * a1 + b1 * b1 + c1 * c1 < 0.5476) {
                        buried = true;
                        break;
                    }
                }
                if (buried) {
                    continue;
                }
                for(let j = 0; j < heavy; j++){
                    const w = wide1[j], h = high1[j], qx = (x - mx[j]) * w, qy = (y - my[j]) * h, qz = (z - mz[j]) * w, c1 = qx * qx + qy * qy + qz * qz - 0.90;
                    const ux = SUN.x * w, uy = SUN.y * h, uz = SUN.z * w, k1 = ux * ux + uy * uy + uz * uz, b1 = qx * ux + qy * uy + qz * uz, e1 = b1 * b1 - k1 * c1;
                    if (e1 > 0) {
                        const root = Math.sqrt(e1);
                        sun += (Math.max(0, root - b1) - Math.max(0, -root - b1)) / k1;
                    }
                    const b2 = qy * h, k2 = h * h, e2 = b2 * b2 - k2 * c1;
                    if (e2 > 0) {
                        const root = Math.sqrt(e2);
                        open += (Math.max(0, root - b2) - Math.max(0, -root - b2)) / k2;
                    }
                }
                n.set(dx / m.r, dy / m.h, dz / m.r).normalize().multiplyScalar(0.72);
                const ox = x - p.middle.x, oy = y - p.middle.y, oz = z - p.middle.z, wide = Math.sqrt(ox * ox + oy * oy + oz * oz) + 0.001;
                n.x += ox / wide * 0.38;
                n.y += oy / wide * 0.38 + 0.06;
                n.z += oz / wide * 0.38;
                n.normalize();
                const reach = p.clear, dim = 0.52 + 0.48 * Math.exp(-open * 0.9 / reach), low = p.floor === undefined ? 1 : 0.66 + 0.34 * Math.min(1, y / (p.clear * 0.55)), tone = dim * low * dice.range(0.90, 1.10);
                this.data[0].put4(p.x, p.y, p.z, reach);
                this.data[1].put4(m.x, m.y, m.z, p.wake(m.y) + dice.range(0, 0.05));
                this.data[2].put4(dx, dy, dz, p.spray * (inner ? 1.15 : sprig ? dice.range(0.55, 0.72) : dice.range(0.72, 1.16)));
                this.data[3].put4(n.x, n.y, n.z, Math.exp(-sun * 1.5 / reach));
                this.data[4].put4(p.tint.r * tone * dice.range(0.92, 1.08), p.tint.g * tone, p.tint.b * tone, dice.next());
            }
        }
    }
    get next() {
        return this.data[0].length / 4;
    }
    copy(other, from, to, x, y, z, size, tall, tint, share) {
        const [foot, mass, spray, skin, paint] = this.data, [foot0, mass0, spray0, skin0, paint0] = other.data, up = size * tall, wide = size / Math.sqrt(share);
        const m = mass0.data, d = spray0.data, n1 = skin0.data, c = paint0.data, r = tint.r, g = tint.g, b = tint.b, shift = x * 7.31 + 1000 - Math.floor(x * 7.31 + 1000);
        for(let j = from; j < to; j++){
            const i = j * 4, part = j * 0.618034;
            if (share < 1 && part - Math.floor(part) >= share) {
                continue;
            }
            const own = c[i + 3] + shift;
            foot.put4(x, y, z, foot0.data[i + 3] * size);
            mass.put4(m[i] * size, m[i + 1] * up, m[i + 2] * size, m[i + 3]);
            spray.put4(d[i] * size, d[i + 1] * up, d[i + 2] * size, d[i + 3] * wide);
            skin.put4(n1[i], n1[i + 1], n1[i + 2], n1[i + 3]);
            paint.put4(c[i] * r, c[i + 1] * g, c[i + 2] * b, own < 1 ? own : own - 1);
        }
    }
    build(name, casts) {
        const total = this.data[0].length / 4, card = new BufferGeometry(), dice = new Dice(5), order = [];
        for(let i = 0; i < total; i++){
            order.push(i);
        }
        for(let i = total - 1; i > 0; i--){
            const j = Math.floor(dice.next() * (i + 1)), k = order[i];
            order[i] = order[j];
            order[j] = k;
        }
        card.setAttribute("position", new BufferAttribute(new Float32Array([
            -1,
            -1,
            0,
            1,
            -1,
            0,
            1,
            1,
            0,
            -1,
            1,
            0
        ]), 3));
        card.setIndex([
            0,
            1,
            2,
            0,
            2,
            3
        ]);
        [
            "aFoot",
            "aMass",
            "aSpray",
            "aSkin",
            "aPaint"
        ].forEach((key, i)=>{
            const from = this.data[i].data, to = new Float32Array(total * 4);
            for(let j = 0; j < total; j++){
                const s = order[j] * 4, d = j * 4;
                to[d] = from[s];
                to[d + 1] = from[s + 1];
                to[d + 2] = from[s + 2];
                to[d + 3] = from[s + 3];
            }
            card.setAttribute(key, new InstancedBufferAttribute(to, 4));
            this.data[i] = new Floats();
        });
        const mesh = new InstancedMesh(card, paint, total);
        mesh.name = name;
        mesh.frustumCulled = false;
        mesh.castShadow = casts;
        mesh.receiveShadow = true;
        scene.add(mesh);
        this.mesh = mesh;
        this.count = total;
        return mesh;
    }
    thin() {
        const rich = settings.rich;
        if (this.mesh !== null) {
            this.mesh.count = rich ? this.count : Math.round(this.count * 0.5);
            this.mesh.visible = drawn();
        }
        fuller.value = rich ? 1 : 1.32;
    }
}

return {Dice,Floats,SWAY,Foliage};})();
modules.wood=(()=>{
const { BufferAttribute, BufferGeometry, FrontSide, MathUtils, Mesh, ShaderMaterial, Vector3 }=modules.three;
const { scene }=modules.clay;
const { AIR, LAMPS, air, hex }=modules.air;
const { Dice, Floats, Mass, SWAY }=modules.foliage;
const { breeze }=modules.grass;
const { NOISE, WAKE, wave }=modules.wave;
const TAU = Math.PI * 2;
const bend = new Vector3();
const away = new Vector3();
class Wood {
    position = new Floats();
    normal = new Floats();
    foot = new Floats();
    stem = new Floats();
    bark = new Floats();
    index = [];
    root = new Vector3();
    leaves = [];
    kind = 0;
    bare(p) {
        let least = 9;
        for (const m of this.leaves){
            const x = (p.x - m.x) / m.r, y = (p.y - m.y) / m.h, z = (p.z - m.z) / m.r;
            least = Math.min(least, x * x + y * y + z * z);
        }
        return MathUtils.smoothstep(Math.sqrt(least), 0.86, 1.30);
    }
    tube(line, radius, sides, from, to, shade, flare, dice, joint = null) {
        const first = this.position.length / 3, along = new Vector3(), side = new Vector3(1, 0, 0), over = new Vector3(), lobe = dice.range(0, TAU), grain = dice.range(0, 40);
        let run = grain;
        const wide = Math.max(0.55, radius[0] * 6.5);
        for(let i = 0; i < line.length; i++){
            along.copy(line[Math.min(line.length - 1, i + 1)]).sub(line[Math.max(0, i - 1)]).normalize();
            side.addScaledVector(along, -side.dot(along)).normalize();
            over.crossVectors(along, side);
            if (i > 0) {
                run += line[i].distanceTo(line[i - 1]);
            }
            const t = i / (line.length - 1), high = Math.max(0, line[i].y);
            const taper = (radius[Math.max(0, i - 1)] - radius[Math.min(line.length - 1, i + 1)]) / Math.max(0.05, line[Math.max(0, i - 1)].distanceTo(line[Math.min(line.length - 1, i + 1)]));
            const melt = joint === null ? 0 : 0.9 * (1 - MathUtils.smoothstep(run - grain, wide * 0.10, wide * 0.75));
            for(let k = 0; k <= sides; k++){
                const a = k / sides * TAU, root = flare * Math.exp(-high / 0.42), ridge = Math.cos(a * 5 + lobe) * 0.6 + Math.cos(a * 3 - lobe) * 0.4;
                const r = radius[i] * (1 + root * (0.62 + 0.55 * ridge) + flare * 0.055 * ridge), c = Math.cos(a), s = Math.sin(a);
                const x = side.x * c + over.x * s, y = side.y * c + over.y * s, z = side.z * c + over.z * s;
                this.position.put3(line[i].x + x * r, line[i].y + y * r, line[i].z + z * r);
                const lift = MathUtils.clamp(taper + root * 0.9, -0.6, 1.2), l = Math.hypot(1, lift);
                bend.set((x + along.x * lift) / l, (y + along.y * lift) / l, (z + along.z * lift) / l);
                if (joint !== null && melt > 0) {
                    away.set(line[i].x + x * r - joint.x, 0, line[i].z + z * r - joint.z).normalize();
                    bend.lerp(away, melt).normalize();
                }
                this.normal.put3(bend.x, bend.y, bend.z);
                this.foot.put4(this.root.x, this.root.y, this.root.z, this.kind);
                this.stem.put4(x * r, y * r, z * r, from + (to - from) * t);
                this.bark.put4(c * wide, s * wide, run, shade[i]);
                if (i > 0 && k > 0) {
                    const p = first + i * (sides + 1) + k, q = p - sides - 1;
                    this.index.push(q - 1, q, p - 1, p - 1, q, p);
                }
            }
        }
    }
    limb(a, b, c, d, steps, thick, thin, sides, from, to, collar, shade, dice) {
        const line = [], radius = [], dark = [];
        for(let i = -1; i <= steps; i++){
            const t = i < 0 ? 0 : i === 0 ? 0.05 : i / steps, u = 1 - t;
            const p = new Vector3().addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t);
            if (i > 0 && i < steps) {
                p.x += dice.range(-0.5, 0.5) * thick;
                p.y += dice.range(-0.4, 0.4) * thick;
                p.z += dice.range(-0.5, 0.5) * thick;
            }
            line.push(p);
            radius.push(i < 0 || i === steps ? 0.004 : MathUtils.lerp(thick, thin, Math.pow(t, 0.7)) * (1 + collar * Math.exp(-t * 7) * MathUtils.smoothstep(t, 0.03, 0.16)));
            dark.push(shade * (this.leaves.length > 0 ? this.bare(p) : 1 - MathUtils.smoothstep(t, 0.40, 0.85)));
        }
        this.tube(line, radius, sides, from, to, dark, 0, dice, collar > 0 ? a : null);
    }
    mark() {
        return [
            this.position.length / 3,
            this.index.length
        ];
    }
    copy(other, from, to, size, tall, girth) {
        const shift = this.position.length / 3 - from[0], up = size * tall, stout = size * girth;
        const p = other.position.data, n = other.normal.data, s = other.stem.data, k = other.bark.data;
        for(let i = from[0]; i < to[0]; i++){
            const a = i * 3, b = i * 4;
            const x = s[b], y = s[b + 1], z = s[b + 2];
            this.position.put3((p[a] - x) * size + x * stout, (p[a + 1] - y) * up + y * stout, (p[a + 2] - z) * size + z * stout);
            this.normal.put3(n[a], n[a + 1], n[a + 2]);
            this.foot.put4(this.root.x, this.root.y, this.root.z, this.kind);
            this.stem.put4(x * stout, y * stout, z * stout, s[b + 3]);
            this.bark.put4(k[b], k[b + 1], k[b + 2], k[b + 3]);
        }
        for(let i = from[1]; i < to[1]; i++){
            this.index.push(other.index[i] + shift);
        }
    }
    build() {
        const g = new BufferGeometry();
        const set = (key, from, size)=>{
            g.setAttribute(key, new BufferAttribute(from.full(), size));
        };
        set("position", this.position, 3);
        set("normal", this.normal, 3);
        set("aFoot", this.foot, 4);
        set("aStem", this.stem, 4);
        set("aBark", this.bark, 4);
        g.setIndex(this.index);
        const mesh = new Mesh(g, bark);
        mesh.name = "Field wood";
        mesh.frustumCulled = false;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        return mesh;
    }
}
const bark = new ShaderMaterial({
    uniforms: {
        uTime: breeze.uTime,
        uWave: wave.uWave,
        uFrom: wave.uFrom,
        uSun: air.uSun,
        uSunTint: air.uSunTint,
        uShade: air.uShade,
        uHaze: air.uHaze
    },
    lights: true,
    side: FrontSide,
    vertexShader: `
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_vertex>
attribute vec4 aFoot; // foot of the plant, kind of bark
attribute vec4 aStem;
attribute vec4 aBark;
uniform float uTime;
${NOISE}
${WAKE}
${SWAY}
${LAMPS}
varying vec3 vWorld;
varying vec3 vUp;
varying vec4 vBark;
varying vec3 vMagic;
varying vec2 vAge; // seconds since the wave, height
varying float vKind;
void main() {
    float woke = wakeAge(aFoot.xz), front = woke / 0.95 * 1.25 - aStem.w;
    vKind = aFoot.w; vBark = aBark; vAge = vec2(woke, position.y); vUp = normal; vWorld = vec3(0.0); vMagic = vec3(0.0);
    vec4 mvPosition = vec4(0.0); vec3 transformedNormal = vec3(0.0, 1.0, 0.0);
    if (woke <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    // The growing tip is thin and thickens behind it. Ahead of it the tube has no width yet, so nothing shows.
    float thick = smoothstep(0.0, 0.34, front), rise = mix(0.62, 1.0, smoothstep(0.0, 0.8, woke));
    vec3 p = position - aStem.xyz * (1.0 - thick);
    p *= vec3(mix(0.45, 1.0, rise), rise, mix(0.45, 1.0, rise));
    p.xz += leaning(windAt(aFoot.xz), max(0.0, p.y), aFoot.xz);
    vWorld = vec3(aFoot.x, aFoot.y * smoothstep(0.0, 1.5, woke), aFoot.z) + p;
    transformedNormal = normalize((viewMatrix * vec4(normal, 0.0)).xyz);
    mvPosition = viewMatrix * vec4(vWorld, 1.0);
    vMagic = lamplight(mvPosition.xyz, transformedNormal);
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
}`,
    fragmentShader: `
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${NOISE}
${AIR}
varying vec3 vWorld;
varying vec3 vUp;
varying vec4 vBark;
varying vec3 vMagic;
varying vec2 vAge;
varying float vKind;
void main() {
    float near = 1.0 - smoothstep(12.0, 40.0, distance(cameraPosition, vWorld));
    // Long strokes run up the wood, twisting a little. The pattern is read across the grain, so it closes round the trunk.
    vec2 q = vBark.xy + vec2(vBark.z * 0.17, vBark.z * -0.21) + 20.0; float high = vAge.y;
    float broken = smoothstep(0.30, 0.70, noise2(vec2(vBark.z * 1.1, (q.x + q.y) * 0.9)));
    float ridge = mix(noise2(q * 1.25), noise2(q * 1.55 + 7.0), broken), fine = mix(noise2(q * 4.2 - vBark.z * 0.7), noise2(q * 4.8 + 3.0 + vBark.z * 0.5), broken);
    vec3 up = normalize(vUp);
    float grey = step(0.5, vKind) * step(vKind, 1.5), pine = step(1.5, vKind) * step(vKind, 2.5), birch = step(2.5, vKind);
    vec3 dark = ${hex("#6E5A48")} + grey * vec3(0.040, 0.058, 0.060) + pine * vec3(0.010, -0.026, -0.022) + birch * vec3(0.385, 0.405, 0.375);
    vec3 pale = ${hex("#9E866B")} + grey * vec3(0.070, 0.110, 0.125) + pine * vec3(0.060, -0.045, -0.040) + birch * vec3(0.450, 0.520, 0.530);
    vec3 c = mix(dark, pale, smoothstep(0.22, 0.78, ridge + (fine - 0.5) * 0.34 * near));
    c = mix(c, vec3(0.070, 0.050, 0.044), smoothstep(0.36, 0.20, ridge) * 0.55 * near * (1.0 - birch));
    // Birch peels in short dark dashes that lie across the trunk.
    float dash = noise2(vec2((q.x - q.y) * 1.05, vBark.z * 9.0)) * 0.74 + noise2(vec2((q.x + q.y) * 0.80, vBark.z * 1.7 + 9.0)) * 0.40;
    c = mix(c, vec3(0.075, 0.062, 0.058), birch * smoothstep(0.70, 0.78, dash) * mix(0.55, 0.92, near));
    // Moss climbs a little way up from the roots, and lies along the tops of the limbs.
    float moss = smoothstep(0.62, 0.05, high + (ridge - 0.5) * 1.1) * 0.75 + smoothstep(0.45, 0.95, up.y) * 0.35 * step(1.0, high);
    c = mix(c, vec3(0.150, 0.260, 0.045), clamp(moss, 0.0, 0.8) * (1.0 - birch * 0.6) * (0.55 + 0.45 * fine));
    // Where a limb goes in among the leaves it takes their colour, so it melts into them.
    c = mix(vec3(0.030, 0.120, 0.055), c, smoothstep(0.0, 0.55, vBark.w));
    float light = getShadowMask() * smoothstep(-0.08, 0.70, dot(up, uSun) + (ridge - 0.5) * 0.30 * near) * (0.35 + 0.65 * vBark.w);
    // Shade is not flat: the sky lights it from above and the grass from below.
    float round1 = 0.80 + 0.34 * smoothstep(-0.7, 0.7, up.x * -0.5 + up.y * 0.6 + up.z * 0.3) + (ridge - 0.5) * 0.35;
    c = sunlit(c, light) * mix(mix(vec3(2.05, 1.20, 0.84), vec3(1.55, 1.10, 0.92), birch) * round1, vec3(1.0), light) + c * vMagic * 1.3;
    c += vec3(0.020, 0.034, 0.006) * smoothstep(1.8, 0.0, high) * (1.0 - light);
    c += vec3(0.85, 0.88, 0.32) * exp(-max(0.0, vAge.x) * 3.4) * 0.75;
    gl_FragColor = vec4(inHaze(c, vWorld), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`
});
const wood = new Wood();

return {Wood,wood};})();
modules.trees=(()=>{
const { Color, MathUtils, Vector3 }=modules.three;
const { Dice, Foliage, Mass }=modules.foliage;
const { landHeight, pathX }=modules.land;
const { GIRTH, TREES }=modules.plan;
const { Wood, wood }=modules.wood;
const TAU = Math.PI * 2;
const CROWNS = [
    [
        [
            0.1,
            5.7,
            0.0,
            2.0,
            1.55
        ],
        [
            2.35,
            4.85,
            0.35,
            1.55,
            1.08
        ],
        [
            1.0,
            4.70,
            2.15,
            1.50,
            1.00
        ],
        [
            -1.45,
            4.95,
            1.85,
            1.45,
            1.10
        ],
        [
            -2.50,
            4.75,
            -0.35,
            1.55,
            1.02
        ],
        [
            -0.95,
            5.00,
            -2.20,
            1.45,
            1.10
        ],
        [
            1.45,
            4.80,
            -1.90,
            1.50,
            1.05
        ],
        [
            1.20,
            6.55,
            0.95,
            1.35,
            1.10
        ],
        [
            -1.25,
            6.60,
            0.55,
            1.40,
            1.15
        ],
        [
            0.15,
            6.50,
            -1.30,
            1.35,
            1.05
        ],
        [
            0.05,
            7.35,
            0.05,
            1.30,
            0.95
        ]
    ],
    [
        [
            -0.3,
            6.1,
            0.1,
            1.90,
            1.70
        ],
        [
            1.75,
            5.35,
            0.75,
            1.50,
            1.10
        ],
        [
            0.25,
            5.10,
            1.95,
            1.45,
            1.05
        ],
        [
            -1.95,
            5.30,
            1.00,
            1.45,
            1.10
        ],
        [
            -1.70,
            5.05,
            -1.35,
            1.45,
            1.00
        ],
        [
            0.75,
            5.25,
            -1.80,
            1.50,
            1.10
        ],
        [
            3.15,
            4.55,
            -0.45,
            1.25,
            0.86
        ],
        [
            0.75,
            7.15,
            0.70,
            1.35,
            1.10
        ],
        [
            -1.15,
            7.30,
            -0.20,
            1.35,
            1.10
        ],
        [
            0.20,
            7.25,
            -1.00,
            1.25,
            1.00
        ],
        [
            -0.15,
            8.10,
            0.15,
            1.15,
            0.85
        ]
    ],
    [
        [
            0.8,
            5.5,
            0.1,
            1.85,
            1.45
        ],
        [
            2.70,
            5.25,
            0.55,
            1.50,
            1.10
        ],
        [
            3.90,
            4.75,
            -0.35,
            1.15,
            0.85
        ],
        [
            1.55,
            4.80,
            2.00,
            1.40,
            1.00
        ],
        [
            -0.75,
            4.80,
            1.55,
            1.40,
            0.95
        ],
        [
            -1.85,
            5.05,
            -0.25,
            1.35,
            1.00
        ],
        [
            0.05,
            4.85,
            -1.95,
            1.45,
            1.00
        ],
        [
            2.20,
            5.05,
            -1.65,
            1.35,
            1.00
        ],
        [
            1.75,
            6.50,
            0.45,
            1.40,
            1.10
        ],
        [
            -0.15,
            6.45,
            0.25,
            1.40,
            1.10
        ],
        [
            0.95,
            6.45,
            -1.05,
            1.25,
            0.95
        ],
        [
            0.75,
            7.20,
            0.05,
            1.10,
            0.80
        ]
    ],
    [
        [
            0.0,
            5.15,
            0.0,
            1.55,
            1.90
        ],
        [
            1.00,
            4.05,
            0.25,
            1.10,
            0.90
        ],
        [
            -0.20,
            4.10,
            1.05,
            1.10,
            0.88
        ],
        [
            -1.02,
            3.95,
            -0.15,
            1.12,
            0.90
        ],
        [
            0.15,
            4.15,
            -1.02,
            1.08,
            0.88
        ],
        [
            0.72,
            5.45,
            0.75,
            1.10,
            1.00
        ],
        [
            -0.78,
            5.60,
            0.62,
            1.08,
            1.02
        ],
        [
            -0.62,
            5.40,
            -0.80,
            1.10,
            1.00
        ],
        [
            0.80,
            5.65,
            -0.62,
            1.08,
            1.02
        ],
        [
            0.35,
            6.75,
            0.42,
            0.92,
            0.95
        ],
        [
            -0.45,
            6.90,
            -0.05,
            0.92,
            0.95
        ],
        [
            0.28,
            6.70,
            -0.48,
            0.90,
            0.95
        ],
        [
            0.02,
            7.85,
            0.0,
            0.66,
            0.90
        ]
    ],
    [],
    [
        [
            0.05,
            6.25,
            0.0,
            0.92,
            1.35
        ],
        [
            1.00,
            4.70,
            0.35,
            0.86,
            0.62
        ],
        [
            -0.80,
            5.05,
            0.70,
            0.88,
            0.66
        ],
        [
            0.10,
            5.25,
            -1.00,
            0.86,
            0.66
        ],
        [
            -1.20,
            4.10,
            -0.35,
            0.62,
            0.44
        ],
        [
            -0.80,
            6.20,
            -0.50,
            0.82,
            0.70
        ],
        [
            0.80,
            6.45,
            0.25,
            0.80,
            0.72
        ],
        [
            -0.10,
            7.10,
            0.60,
            0.78,
            0.72
        ],
        [
            0.05,
            8.20,
            0.0,
            0.64,
            0.88
        ]
    ]
];
const CONIFER = 4, TIERS = 7;
for(let i = 0; i < TIERS; i++){
    const t = i / (TIERS - 1);
    CROWNS[CONIFER].push([
        0,
        3.55 + 5.75 * Math.pow(t, 0.94),
        0,
        MathUtils.lerp(1.08, 0.24, t),
        MathUtils.lerp(0.48, 0.78, t)
    ]);
}
for(let i = 0; i < TIERS - 1; i++){
    const [, y, , wide] = CROWNS[CONIFER][i], many = i < 2 ? 7 : i < 4 ? 6 : 5;
    for(let k = 0; k < many; k++){
        const a = i * 1.9 + (k + 0.22 * Math.sin(i * 5 + k * 3.7)) / many * TAU, far = wide * (1.46 + 0.22 * Math.sin(k * 2.3 + i));
        CROWNS[CONIFER].push([
            Math.cos(a) * far,
            y - 0.38 - 0.10 * Math.sin(k * 4.1 + i * 2),
            Math.sin(a) * far,
            wide * 0.58,
            0.25
        ]);
    }
}
const FORKS = [
    [
        0.10,
        2.75,
        0.05
    ],
    [
        -0.10,
        2.95,
        0.0
    ],
    [
        0.42,
        2.60,
        0.05
    ],
    [
        0.04,
        2.40,
        0.0
    ],
    [
        0,
        9.2,
        0
    ],
    [
        0.12,
        3.35,
        0.05
    ]
];
const TINTS = [
    new Color("#569E40"),
    new Color("#4D9A49"),
    new Color("#61A33C"),
    new Color("#D1A724"),
    new Color("#2F7658"),
    new Color("#85AC2D")
];
const BARKS = [
    0,
    0,
    0,
    1,
    2,
    3
];
const GREENS = [
    new Color("#569E40"),
    new Color("#4D9A49"),
    new Color("#61A33C"),
    new Color("#3D8846"),
    new Color("#3F905B"),
    new Color("#6EAA3A")
];
const GOLDS = [
    new Color("#D1A724"),
    new Color("#D49D1F"),
    new Color("#CDB129")
];
const LIMES = [
    new Color("#89AB2A"),
    new Color("#7DAA30")
];
const PINES = [
    new Color("#2F7658"),
    new Color("#35714C"),
    new Color("#296E5E")
];
const crowns = new Foliage();
const groves = new Foliage();
const shapes = new Foliage();
const logs = new Wood();
function plant(into, wood, x, z, size, turn, kind, detail, count, spray, dice) {
    const y = landHeight(x, z), c = Math.cos(turn), s = Math.sin(turn), close = detail > 0.5;
    const at = (a, b, d)=>new Vector3((a * c + d * s) * size, b * size, (d * c - a * s) * size);
    const masses = CROWNS[kind].map((m)=>{
        const p = at(m[0], m[1], m[2]), k = size * dice.range(0.94, 1.06);
        return {
            x: p.x,
            y: p.y + (close ? 0 : -0.5 * size),
            z: p.z,
            r: m[3] * k,
            h: m[4] * k
        };
    });
    const leafy = masses.slice();
    if (close && kind !== CONIFER) {
        for (const m of masses){
            for(let i = 0; i < 3; i++){
                const a = dice.range(0, TAU), v = dice.range(-0.25, 0.85), f = Math.sqrt(1 - v * v) * 0.74, k = dice.range(0.40, 0.56);
                leafy.push({
                    x: m.x + Math.cos(a) * f * m.r,
                    y: m.y + v * 0.74 * m.h,
                    z: m.z + Math.sin(a) * f * m.r,
                    r: m.r * k,
                    h: m.h * k * 1.1
                });
            }
        }
    }
    const middle = new Vector3(0, masses[0].y - 0.4 * size, 0), tint = TINTS[kind].clone().multiplyScalar(dice.range(0.92, 1.10));
    for (const m of masses){
        middle.x += m.x / masses.length;
        middle.z += m.z / masses.length;
    }
    const crest = Math.max(...masses.map((m)=>m.y));
    into.add({
        x,
        y,
        z,
        clear: (kind > 2 ? 2.4 : 3.3) * size,
        masses: leafy,
        middle,
        tint,
        spray: spray * size,
        count,
        heavy: kind === CONIFER ? TIERS + 7 : masses.length,
        wake: (h)=>0.34 + 0.40 * h / crest,
        dice
    });
    wood.root.set(x, y, z);
    wood.kind = BARKS[kind];
    wood.leaves = close ? masses : [];
    if (kind === CONIFER) {
        conifer(wood, masses, size, close, dice);
        return;
    }
    const f = FORKS[kind], fork = at(f[0], f[1] - (close ? 0 : 0.5), f[2]), sway = at(dice.range(-0.12, 0.12), 0, dice.range(-0.12, 0.12)), heart = new Vector3(masses[0].x, masses[0].y, masses[0].z), thick = GIRTH[kind] * size;
    const line = [], radius = [], rings = close ? 9 : 4;
    for(let i = 0; i <= rings; i++){
        const t = i / rings, h = t * t * 0.35 + t * 0.65;
        const p = new Vector3().copy(fork).multiplyScalar(h);
        p.y = MathUtils.lerp(-0.45, fork.y, h);
        p.addScaledVector(sway, Math.sin(h * Math.PI) * 1.2);
        line.push(p);
        radius.push(thick * (1 - 0.26 * h));
    }
    const top = close ? 3 : 1;
    for(let i = 1; i <= top; i++){
        const t = i / top;
        line.push(fork.clone().lerp(heart, t * 0.9));
        radius.push(t === 1 ? 0.004 : thick * MathUtils.lerp(0.66, 0.20, t));
    }
    wood.tube(line, radius, close ? 15 : 6, 0, 0.72, line.map((p)=>close ? wood.bare(p) : 1 - MathUtils.smoothstep(p.y, fork.y + 0.3 * size, heart.y - 0.2 * size)), 0.85, dice);
    const limbs = close ? masses.length : 5;
    for(let i = 1; i < limbs; i++){
        const m = masses[i], low = m.y < heart.y, end = new Vector3(m.x, m.y - m.h * 0.15, m.z), flat = Math.hypot(end.x - fork.x, end.z - fork.z);
        const start = low ? fork.clone().multiplyScalar(dice.range(0.68, 1.0)) : fork.clone().lerp(heart, dice.range(0.25, 0.55));
        const out = new Vector3((end.x - start.x) / Math.max(0.1, flat), 0, (end.z - start.z) / Math.max(0.1, flat));
        const b = start.clone().addScaledVector(out, flat * 0.34);
        b.y += (end.y - start.y) * 0.22;
        const d = end.clone().addScaledVector(out, -flat * 0.30);
        d.y -= (end.y - start.y) * 0.30;
        const girth = thick * (low ? i % 2 === 0 ? dice.range(0.46, 0.58) : dice.range(0.28, 0.36) : 0.28), begins = low ? 0.42 : 0.55;
        wood.limb(start, b, d, end, close ? 7 : 3, girth, girth * 0.20, close ? 8 : 4, begins, begins + 0.34, 0.55, 1, dice);
        if (!close || !low) {
            continue;
        }
        for (const k of [
            -1,
            1
        ]){
            const t = dice.range(0.42, 0.68), u = 1 - t, from = new Vector3().addScaledVector(start, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(d, 3 * u * t * t).addScaledVector(end, t * t * t);
            const tip = new Vector3(m.x - out.z * k * m.r * 0.62, m.y + dice.range(-0.15, 0.35) * m.h, m.z + out.x * k * m.r * 0.62), half = from.clone().lerp(tip, 0.5);
            half.y -= 0.12 * size;
            wood.limb(from, half, half, tip, 3, girth * 0.34, girth * 0.10, 5, begins + 0.24, begins + 0.44, 0, 0.6, dice);
        }
    }
}
function conifer(wood, masses, size, close, dice) {
    const line = [], radius = [], shade = [], rings = close ? 10 : 4, high = 9.6 * size, lean = dice.range(-0.10, 0.10) * size;
    for(let i = 0; i <= rings; i++){
        const t = i / rings, y = MathUtils.lerp(-0.45, high, t);
        line.push(new Vector3(lean * Math.sin(t * Math.PI), y, 0));
        radius.push(i === rings ? 0.004 : GIRTH[CONIFER] * size * Math.pow(1 - t, 0.85));
        shade.push(1 - MathUtils.smoothstep(y, 2.6 * size, 4.2 * size) * 0.75);
    }
    wood.leaves = [];
    wood.tube(line, radius, close ? 12 : 6, 0, 0.85, shade, 0.65, dice);
    for(let i = TIERS; i < (close ? masses.length : TIERS + 4); i++){
        const m = masses[i], start = new Vector3(0, m.y + 0.34 * size, 0), end = new Vector3(m.x * 0.9, m.y, m.z * 0.9), bend = start.clone().lerp(end, 0.5);
        bend.y += 0.16 * size;
        wood.limb(start, bend, bend, end, close ? 3 : 2, 0.075 * size, 0.02 * size, close ? 5 : 3, 0.4 + 0.045 * m.y / size, 0.7 + 0.045 * m.y / size, 0, 0.7, dice);
    }
    for(let i = 0; i < (close ? 5 : 2); i++){
        const a = dice.range(0, TAU), y = dice.range(1.5, 3.0) * size, start = new Vector3(0, y, 0), end = new Vector3(Math.cos(a), 0.22, Math.sin(a)).multiplyScalar(dice.range(0.5, 0.95) * size);
        end.y += y;
        wood.limb(start, start.clone().lerp(end, 0.4), start.clone().lerp(end, 0.7), end, 2, 0.055 * size, 0.02 * size, close ? 5 : 3, 0.35, 0.5, 0, 1, dice);
    }
}
const dice = new Dice(4711);
const LEAFY = [
    [
        1500,
        1.20
    ],
    [
        1500,
        1.20
    ],
    [
        1500,
        1.20
    ],
    [
        1250,
        1.05
    ],
    [
        1500,
        0.92
    ],
    [
        900,
        0.92
    ]
];
for (const t of TREES){
    plant(crowns, wood, t.x, t.z, t.size, t.turn, t.kind, 1, LEAFY[t.kind][0], LEAFY[t.kind][1], dice);
}
const GROVES = [
    {
        x: -31,
        z: -20,
        wide: 5,
        trees: "OELOE"
    },
    {
        x: -24,
        z: -37,
        wide: 6,
        trees: "PPOPE"
    },
    {
        x: -43,
        z: -44,
        wide: 8,
        trees: "OOBEOLE"
    },
    {
        x: -30,
        z: -66,
        wide: 9,
        trees: "PPOEPLP"
    },
    {
        x: -62,
        z: -58,
        wide: 11,
        trees: "OOEGLOEE"
    },
    {
        x: 27,
        z: -27,
        wide: 5,
        trees: "OELOB"
    },
    {
        x: 36,
        z: -45,
        wide: 7,
        trees: "PEOPEPO"
    },
    {
        x: 24,
        z: -62,
        wide: 6,
        trees: "OEBE"
    },
    {
        x: 52,
        z: -62,
        wide: 10,
        trees: "OOGOEGOE"
    },
    {
        x: 36,
        z: -92,
        wide: 11,
        trees: "EOOEOLO"
    },
    {
        x: -38,
        z: -98,
        wide: 11,
        trees: "OELPOGL"
    },
    {
        x: 38,
        z: -4,
        wide: 6,
        trees: "GEgOG"
    },
    {
        x: 58,
        z: -22,
        wide: 9,
        trees: "OGEPOP"
    },
    {
        x: 35,
        z: 22,
        wide: 6,
        trees: "OBlEG"
    },
    {
        x: 56,
        z: 30,
        wide: 9,
        trees: "POGPOE"
    },
    {
        x: -38,
        z: 6,
        wide: 6,
        trees: "OLEGG"
    },
    {
        x: -60,
        z: -12,
        wide: 9,
        trees: "PLOOEP"
    },
    {
        x: -34,
        z: 28,
        wide: 6,
        trees: "BGBlB"
    },
    {
        x: -58,
        z: 38,
        wide: 9,
        trees: "OGELO"
    },
    {
        x: 14,
        z: 38,
        wide: 6,
        trees: "PEPO"
    },
    {
        x: -14,
        z: 42,
        wide: 7,
        trees: "OGEG"
    },
    {
        x: 40,
        z: 58,
        wide: 10,
        trees: "OEOGG"
    },
    {
        x: -30,
        z: 66,
        wide: 10,
        trees: "OOLEO"
    }
];
const SORTS = new Map([
    [
        "O",
        {
            kinds: [
                0,
                1,
                2
            ],
            barks: [
                0,
                0,
                1
            ],
            leaves: GREENS
        }
    ],
    [
        "E",
        {
            kinds: [
                3
            ],
            barks: [
                1,
                0
            ],
            leaves: GREENS
        }
    ],
    [
        "B",
        {
            kinds: [
                5
            ],
            barks: [
                3
            ],
            leaves: [
                GREENS[2],
                GREENS[5]
            ]
        }
    ],
    [
        "P",
        {
            kinds: [
                CONIFER
            ],
            barks: [
                2
            ],
            leaves: PINES
        }
    ],
    [
        "L",
        {
            kinds: [
                3,
                0
            ],
            barks: [
                1,
                0
            ],
            leaves: LIMES
        }
    ],
    [
        "l",
        {
            kinds: [
                5
            ],
            barks: [
                3
            ],
            leaves: LIMES
        }
    ],
    [
        "G",
        {
            kinds: [
                3,
                3,
                0
            ],
            barks: [
                1,
                0
            ],
            leaves: GOLDS
        }
    ],
    [
        "g",
        {
            kinds: [
                5
            ],
            barks: [
                3
            ],
            leaves: GOLDS
        }
    ]
]);
const pick = (of)=>of[Math.floor(dice.next() * of.length)];
const taken = [];
const patterns = new Map();
const ratio = new Color();
function hillTree(x, z, size, letter) {
    const sort = SORTS.get(letter);
    if (sort === undefined) {
        return;
    }
    const kind = sort.kinds[Math.floor(dice.next() * sort.kinds.length)], way = Math.floor(dice.next() * (kind < 3 ? 3 : 2)), key = kind * 4 + way;
    let like = patterns.get(key);
    if (like === undefined) {
        const first = shapes.next, start = logs.mark();
        plant(shapes, logs, 0, 0, 1, way * 2.1 + kind, kind, 0, kind === CONIFER ? 420 : kind === 5 ? 250 : 330, kind === CONIFER ? 1.35 : kind === 5 ? 1.35 : kind === 3 ? 1.65 : 2.0, dice);
        like = {
            leaves: [
                first,
                shapes.next
            ],
            wood: [
                start,
                logs.mark()
            ]
        };
        patterns.set(key, like);
    }
    const leaves = pick(sort.leaves), was = TINTS[kind], tone = dice.range(0.90, 1.10), tall = dice.range(0.88, 1.16), y = landHeight(x, z);
    ratio.setRGB(leaves.r / was.r * tone * dice.range(0.92, 1.08), leaves.g / was.g * tone, leaves.b / was.b * tone);
    groves.copy(shapes, like.leaves[0], like.leaves[1], x, y, z, size, tall, ratio, Math.hypot(x, z) < 50 ? 1 : 0.42);
    wood.root.set(x, y, z);
    wood.kind = sort.barks[Math.floor(dice.next() * sort.barks.length)];
    wood.copy(logs, like.wood[0], like.wood[1], size, tall, MathUtils.lerp(0.72, 1.15, (size - 0.6) / 0.9) * dice.range(0.85, 1.20));
    taken.push([
        x,
        z,
        size * (kind < 3 ? 2.4 : 1.6)
    ]);
}
for (const g of GROVES){
    const trees = g.trees;
    for(let i = 0; i < trees.length; i++){
        const old = 1 - i / (trees.length - 1), size = MathUtils.clamp(MathUtils.lerp(0.68, 1.28, old) + dice.range(-0.14, 0.20), 0.58, 1.5), room = size * ("OL".includes(trees[i]) ? 2.4 : 1.6);
        for(let attempt = 0; attempt < 14; attempt++){
            const a = dice.range(0, TAU), r = g.wide * Math.sqrt(dice.next()) * dice.range(0.6, 1.25), x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r;
            if (Math.hypot(x, z) < 31 || Math.abs(x - pathX(z)) < (z < 0 ? 13 : 8) || taken.some((t)=>Math.hypot(t[0] - x, t[1] - z) < (t[2] + room) * 0.86)) {
                continue;
            }
            hillTree(x, z, size, trees[i]);
            break;
        }
    }
}
const SINGLES = [
    {
        x: -9.5,
        z: -60,
        size: 0.62,
        sort: "G"
    },
    {
        x: -12.6,
        z: -65,
        size: 0.90,
        sort: "G"
    },
    {
        x: 13.6,
        z: -49,
        size: 0.60,
        sort: "P"
    },
    {
        x: 16.4,
        z: -53,
        size: 0.80,
        sort: "P"
    },
    {
        x: -20.5,
        z: -52,
        size: 1.05,
        sort: "P"
    },
    {
        x: -17.6,
        z: -49,
        size: 0.72,
        sort: "P"
    }
];
for (const t of SINGLES){
    hillTree(t.x, t.z, t.size, t.sort);
}
wood.kind = 0;
crowns.build("Crowns", true);
groves.build("Groves", true);
function updateTrees() {
    crowns.thin();
    groves.thin();
}

return {updateTrees};})();
modules.flowers=(()=>{
const { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedMesh, NoBlending, ShaderMaterial, Vector3 }=modules.three;
const { scene }=modules.clay;
const { settings }=modules.settings;
const { AIR, LAMPS }=modules.air;
const { breeze }=modules.grass;
const { COVER, LAND }=modules.land;
const { ROCKS, TREES }=modules.plan;
const { NOISE, WAKE }=modules.wave;
const SPIKE = 4;
const MIXES = [
    [
        0.44,
        0.34,
        0.20,
        0.00,
        0.02
    ],
    [
        0.82,
        0.10,
        0.08,
        0.00,
        0.00
    ],
    [
        0.14,
        0.78,
        0.08,
        0.00,
        0.00
    ],
    [
        0.20,
        0.06,
        0.74,
        0.00,
        0.00
    ],
    [
        0.00,
        0.00,
        0.00,
        0.00,
        1.00
    ],
    [
        0.16,
        0.00,
        0.16,
        0.66,
        0.02
    ]
];
const DRIFTS = [
    [
        -4.2,
        9.3,
        1.2,
        1.2,
        0.3,
        230,
        0
    ],
    [
        -4.0,
        6.0,
        1.3,
        0.7,
        -0.1,
        90,
        1
    ],
    [
        -5.4,
        7.0,
        0.7,
        0.8,
        0.3,
        50,
        3
    ],
    [
        -4.6,
        7.6,
        0.6,
        0.4,
        0.8,
        8,
        4
    ],
    [
        -4.2,
        11.8,
        1.3,
        1.0,
        0.2,
        120,
        2
    ],
    [
        -8.4,
        13.6,
        1.5,
        1.2,
        0.4,
        80,
        0
    ],
    [
        -3.0,
        17.4,
        1.5,
        1.8,
        0.0,
        90,
        1
    ],
    [
        5.0,
        7.6,
        1.0,
        1.4,
        -0.1,
        200,
        0
    ],
    [
        5.6,
        10.4,
        1.2,
        1.2,
        0.0,
        70,
        3
    ],
    [
        6.4,
        4.7,
        1.7,
        0.7,
        0.2,
        100,
        2
    ],
    [
        9.6,
        4.3,
        1.4,
        0.7,
        0.1,
        60,
        1
    ],
    [
        6.7,
        6.2,
        0.6,
        0.5,
        0.0,
        8,
        4
    ],
    [
        7.0,
        12.4,
        1.9,
        1.3,
        0.4,
        120,
        3
    ],
    [
        4.8,
        16.2,
        1.3,
        1.9,
        0.1,
        100,
        1
    ],
    [
        9.4,
        15.6,
        1.4,
        1.6,
        0.0,
        70,
        5
    ],
    [
        -8.2,
        -7.4,
        1.4,
        2.1,
        0.2,
        130,
        1
    ],
    [
        -11.6,
        -3.0,
        1.2,
        1.5,
        -0.3,
        110,
        0
    ],
    [
        -7.0,
        -10.7,
        1.0,
        1.2,
        0.0,
        60,
        2
    ],
    [
        -10.6,
        -5.6,
        0.8,
        0.8,
        0.0,
        9,
        4
    ],
    [
        -14.6,
        -3.4,
        1.8,
        1.4,
        0.4,
        90,
        5
    ],
    [
        -14.8,
        1.6,
        1.6,
        1.5,
        0.0,
        80,
        2
    ],
    [
        -14.0,
        9.4,
        1.7,
        2.0,
        0.2,
        90,
        0
    ],
    [
        6.6,
        -8.4,
        1.8,
        1.2,
        -0.5,
        130,
        0
    ],
    [
        9.9,
        -6.6,
        1.7,
        0.9,
        0.1,
        100,
        2
    ],
    [
        4.2,
        -12.4,
        1.2,
        1.7,
        0.5,
        90,
        3
    ],
    [
        9.0,
        -9.6,
        0.9,
        0.7,
        0.0,
        9,
        4
    ],
    [
        3.1,
        -16.8,
        1.7,
        1.4,
        0.0,
        90,
        1
    ],
    [
        10.4,
        -15.6,
        1.8,
        1.3,
        0.3,
        80,
        5
    ],
    [
        17.8,
        -1.9,
        2.0,
        0.9,
        0.0,
        80,
        0
    ],
    [
        19.6,
        6.6,
        1.5,
        1.9,
        0.2,
        80,
        5
    ],
    [
        -13.0,
        -17.8,
        1.9,
        1.3,
        0.3,
        80,
        0
    ],
    [
        -17.6,
        -9.4,
        1.6,
        2.0,
        0.0,
        80,
        5
    ],
    [
        4.6,
        -24.6,
        2.0,
        1.3,
        0.2,
        80,
        2
    ]
];
let state = 20241;
function chance() {
    state = state + 0x6d2b79f5 | 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function pick(mix) {
    let left = chance(), kind = 0;
    while(kind < 4 && left >= MIXES[mix][kind]){
        left -= MIXES[mix][kind];
        kind += 1;
    }
    return kind;
}
function blocked(x, z, room) {
    return ROCKS.some((r)=>Math.hypot(x - r.x, z - r.z) < r.r + room) || TREES.some((t)=>Math.hypot(x - t.x, z - t.z) < 0.75 * t.size + room);
}
for(let i = 0; i < 40; i++){
    const a = i * 2.39996 + 0.7, r = 21 + 25 * Math.sqrt((i + 0.5) / 40), x = Math.cos(a) * r, z = Math.sin(a) * r;
    DRIFTS.push([
        x,
        z,
        1.6 + 1.6 * chance(),
        1.1 + 1.2 * chance(),
        a,
        44 + Math.floor(34 * chance()),
        [
            5,
            0,
            2,
            5,
            1,
            3
        ][i % 6]
    ]);
}
const flowers = [];
const SOWN = 0.63;
for (const [cx, cz, rx, rz, turn, full, mix] of DRIFTS){
    const count = Math.round(full * SOWN);
    const c = Math.cos(turn), s = Math.sin(turn), first = flowers.length;
    let fx = 0, fz = 0, spread = 1, kin = 0;
    let left = 0;
    for(let i = 0; i < count; i++){
        if (left <= 0) {
            const a = chance() * Math.PI * 2, r = Math.sqrt(chance());
            fx = cx + Math.cos(a) * r * rx * c - Math.sin(a) * r * rz * s;
            fz = cz + Math.cos(a) * r * rx * s + Math.sin(a) * r * rz * c;
            left = 8 + Math.floor(16 * chance());
            spread = 0.11 * Math.sqrt(left) * (0.8 + 0.6 * chance());
            kin = pick(mix);
        }
        for(let tries = 0; tries < 6; tries++){
            const a = chance() * Math.PI * 2, r = Math.pow(chance(), 0.7) * (chance() < 0.12 ? 2.4 : 1) * spread * (1 + tries * 0.12), x = fx + Math.cos(a) * r, z = fz + Math.sin(a) * r;
            let near = blocked(x, z, 0.12);
            for(let k = first; k < flowers.length && !near; k++){
                const f = flowers[k];
                near = Math.abs(f.x - x) < 0.085 && Math.abs(f.z - z) < 0.085;
            }
            if (near) {
                continue;
            }
            const kind = chance() < 0.72 ? kin : pick(mix), big = [
                0.054,
                0.050,
                0.046,
                0.062,
                0.100
            ][kind];
            flowers.push({
                x,
                z,
                seed: chance(),
                kind,
                clear: kind === SPIKE ? 0.22 + 0.16 * chance() : 0.08 + 0.15 * chance(),
                size: big * (0.78 + 0.45 * chance()),
                turn: chance() * Math.PI * 2,
                hue: chance()
            });
            break;
        }
        left -= 1;
    }
}
for(let i = flowers.length - 1; i > 0; i--){
    const k = Math.floor(chance() * (i + 1)), f = flowers[i];
    flowers[i] = flowers[k];
    flowers[k] = f;
}
const TOTAL = flowers.length;
const roots = new Float32Array(TOTAL * 4), forms = new Float32Array(TOTAL * 4);
flowers.forEach((f, i)=>{
    roots.set([
        f.x,
        f.z,
        f.seed,
        f.kind
    ], i * 4);
    forms.set([
        f.clear,
        f.size,
        f.turn,
        f.hue
    ], i * 4);
});
function seatNear(x, z) {
    let best = 0, least = 1e9;
    for(let i = 0; i < TOTAL >> 1; i++){
        const f = flowers[i], d = Math.hypot(f.x - x, f.z - z);
        if (d < least && f.kind !== SPIKE) {
            least = d;
            best = i;
        }
    }
    const f = flowers[best];
    return {
        root: [
            f.x,
            f.z,
            f.seed,
            f.kind
        ],
        form: [
            f.clear,
            f.size,
            f.turn,
            f.hue
        ],
        x: f.x,
        z: f.z
    };
}
const BLOOM = `
uniform float uTime;
uniform vec3 uWalker;
/** False where no flower grows or the wave has not passed. \`lean\` is how far the head is pushed, per metre of stem. */
bool stand(vec4 root, vec4 form, out vec3 base, out vec2 lean, out float high, out float age, out vec3 cov) {
    vec2 at = root.xy; float seed = root.z;
    base = vec3(at.x, 0.0, at.y); lean = vec2(0.0); high = 0.0;
    age = wakeAge(at) - 0.18 - fract(seed * 5.3) * 0.75;
    cov = coverAt(at);
    float grows = smoothstep(0.43, 0.37, cov.x + (fract(seed * 9.1) - 0.5) * 0.05);
    if (age < 0.0 || grows < 0.05) return false;
    float turf = 0.62 * (0.30 + 0.62 * cov.z) * smoothstep(0.55, 0.34, cov.x);
    high = (turf * (1.08 + 0.24 * fract(seed * 3.3)) + form.x) * grows * sprout(age * 0.95);
    base.y = landHeight(at) * smoothstep(0.0, 1.5, age) - 0.01;
    float roll = noise2(at * 0.085 - vec2(uTime * 0.62, uTime * 0.24)), gust = smoothstep(0.42, 0.86, roll);
    lean = vec2(0.86, 0.34) * (0.08 + gust * 0.50) + vec2(sin(uTime * 2.3 + at.x * 1.3 + seed * 6.0), cos(uTime * 2.0 + at.y * 1.5 + seed * 5.0)) * (0.05 + 0.06 * gust);
    vec2 off = at - uWalker.xz; float d = length(off);
    lean += off / max(d, 0.05) * smoothstep(0.95, 0.10, d) * 1.3 * smoothstep(0.7, 0.2, uWalker.y);
    vec2 out1 = at - uFrom.xz; lean += out1 / max(length(out1), 0.1) * exp(-age * 2.4) * 0.9 * step(uWave, 60.0);
    // Each stem has a lean of its own.
    lean += vec2(cos(form.z), sin(form.z)) * (0.06 + 0.16 * fract(seed * 7.7));
    float b = length(lean); lean *= min(1.0, 1.2 / max(b, 0.01));
    return true;
}
/** A point on the stem: t is 0 at the root and 1 at the head. */
vec3 stemAt(vec3 base, vec2 lean, float high, float t) {
    return base + vec3(lean.x, 0.0, lean.y) * t * t * high + vec3(0.0, t * high * (1.0 - 0.36 * dot(lean, lean) * t), 0.0);
}
/** Flowers look toward the sun, each a little its own way, and nod with the wind. */
vec3 faceAt(vec4 root, vec4 form, vec2 lean) {
    float a = form.z * 3.0 + root.z * 9.0;
    return normalize(vec3(0.0, 0.62, 0.0) + uSun * 0.85 + vec3(cos(a), 0.0, sin(a)) * (0.20 + 0.45 * fract(root.z * 3.7)) + vec3(lean.x, 0.0, lean.y) * 0.45);
}
`;
const PAINT = `
void paints(float kind, float hue, out vec3 foot, out vec3 tip, out vec3 heart) {
    if (kind < 0.5) { foot = vec3(0.86, 0.94, 0.72); tip = mix(vec3(1.15, 1.15, 1.10), vec3(1.15, 1.09, 0.99), hue); heart = vec3(1.25, 0.66, 0.03); }
    else if (kind < 1.5) { foot = vec3(1.15, 0.66, 0.02); tip = mix(vec3(1.12, 0.84, 0.07), vec3(1.12, 0.94, 0.24), hue); heart = vec3(1.05, 0.58, 0.02); }
    else if (kind < 2.5) { foot = vec3(0.72, 0.90, 1.08); tip = mix(vec3(0.15, 0.46, 1.08), vec3(0.28, 0.64, 1.12), hue); heart = vec3(1.20, 0.90, 0.16); }
    else if (kind < 3.5) { foot = mix(vec3(1.10, 0.84, 0.26), vec3(1.10, 0.66, 0.17), hue); tip = mix(vec3(1.12, 1.02, 0.70), vec3(1.12, 0.88, 0.46), hue); heart = vec3(1.02, 0.56, 0.06); }
    else { foot = vec3(0.90, 0.07, 0.015); tip = mix(vec3(1.25, 0.28, 0.03), vec3(1.25, 0.46, 0.06), hue); heart = tip; }
}
`;
const CLOSE = 5.6;
const SPIKES_ON = 9;
const vertex = (close)=>`
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_vertex>
attribute vec2 aPart;
attribute vec4 aRoot;
attribute vec4 aForm;
uniform vec3 uSun;
${NOISE}
${WAKE}
${LAND}
${COVER}
${BLOOM}
${PAINT}
${LAMPS}
varying vec2 vAt;      // petal: across and along. disc: the flat of the flower
varying float vPart;   // 0 stem, 1 petal, 2 heart
varying float vKind;
varying float vLit;
varying float vBlur;
varying vec3 vFoot;
varying vec3 vTip;
varying vec3 vHeart;
varying vec3 vWorld;
varying vec3 vMagic;
void main() {
    vAt = position.xy; vPart = aPart.x; vKind = aRoot.w; vLit = 1.0; vBlur = 0.0;
    vFoot = vec3(0.0); vTip = vec3(0.0); vHeart = vec3(0.0); vWorld = vec3(0.0); vMagic = vec3(0.0);
    vec4 mvPosition = vec4(0.0), gone = vec4(2.0, 2.0, 2.0, 1.0); vec3 transformedNormal = vec3(0.0, 1.0, 0.0);
    vec4 root = aRoot; float seed = root.z;
    float kind = root.w, away = distance(cameraPosition.xz, root.xy), swap = ${CLOSE.toFixed(1)} + 1.2 * seed + ${SPIKES_ON.toFixed(1)} * step(3.5, kind);
    vKind = kind;
    if (away ${close ? ">" : "<="} swap) { gl_Position = gone; return; }
    vec3 base, cov; vec2 lean; float high, age;
    if (!stand(root, aForm, base, lean, high, age, cov)) { gl_Position = gone; return; }
    vec3 head = stemAt(base, lean, high, 1.0), n = faceAt(root, aForm, lean), p = head;
    // Buds open after the stem is up. Against the lens they shrink away; far off they are drawn a little large so drifts stay bright.
    float open = smoothstep(0.35, 1.35, age), size = aForm.y * smoothstep(0.02, 0.6, age) * smoothstep(0.30, 0.95, distance(cameraPosition, head)) * (1.0 + 0.55 * smoothstep(8.0, 34.0, away));
    if (size < 0.002) { gl_Position = gone; return; }
    paints(kind, aForm.w, vFoot, vTip, vHeart);
    vec3 look = normalize(cameraPosition - head), sideways = normalize(cross(vec3(0.0, 1.0, 0.0), look));
    bool spike = kind > 3.5;
    if (aPart.x < 0.5) {
        float t = position.y * (spike ? 0.98 : 1.0);
        p = stemAt(base, lean, high, t) + sideways * position.x * (${close ? "0.0034" : "0.0030 + 0.00032 * away"}) * (1.0 - 0.45 * t);
        vFoot = greenAt(root.xy, cov.y) * 0.85; vTip = vec3(0.30, 0.56, 0.09);
    } else {
${close ? `
        vec3 u = normalize(cross(n, vec3(0.31, 0.12, 0.94))), w = cross(n, u);
        if (aPart.x > 1.5) {
            // The heart is a low dome.
            float r = length(position.xy), wide = kind < 0.5 ? 0.30 : kind < 1.5 ? 0.21 : 0.17;
            if (spike) { gl_Position = gone; return; }
            p = head + size * (wide * (u * position.x + w * position.y) + n * (0.10 + 0.13 * (1.0 - r * r)) * wide * 3.0);
            vLit = 0.80 + 0.20 * dot(normalize(n + (u * position.x + w * position.y) * 0.8), uSun);
        } else {
            // Ten slips: ten petals for a daisy, five broad ones in two halves, or florets up a spike.
            float slip = aPart.y, v = position.y, s = position.x, count = 10.0, k = slip;
            bool halves = kind > 0.5 && !spike;
            if (halves) { k = floor(slip * 0.5); float right = slip - k * 2.0; s = right > 0.5 ? (s + 1.0) * 0.5 : (s - 1.0) * 0.5; count = 5.0; }
            float own = fract(seed * 13.7 + k * 0.618), a = (k + (own - 0.5) * 0.22) / count * 6.28318 + aForm.z, prof, wide, cup, rim = 0.0, start = 0.13;
            if (spike) {
                float up = k / 9.0, e = mix(0.45, 1.32, up) + (own - 0.5) * 0.3; a = k * 2.39996 + aForm.z;
                vec3 axis = normalize(vec3(lean.x, 1.1, lean.y)), d = normalize(cross(axis, vec3(cos(a), 0.0, sin(a)))), e2 = cross(axis, d);
                float long1 = size * mix(1.0, 0.72, up) * (0.85 + 0.3 * own) * open; prof = 0.42 * sin(3.1416 * pow(clamp(v, 0.0, 1.0) * 0.96 + 0.02, 0.72)) * (1.0 - 0.2 * v);
                float curl = e + 0.55 * v * v;
                vec3 dir = d * cos(curl) + axis * sin(curl), back = axis * cos(curl) - d * sin(curl);
                p = stemAt(base, lean, high, mix(0.60, 0.985, up)) + dir * v * long1 + e2 * s * prof * long1 * 0.55 + back * abs(s) * prof * long1 * 0.25;
                vLit = 0.78 + 0.22 * dot(normalize(back + d * 0.4), uSun);
                vAt = vec2(s, v);
            } else {
                if (kind < 0.5) { wide = 0.20; cup = 0.10 + (own - 0.5) * 0.35; prof = mix(0.45, 1.0, smoothstep(0.0, 0.55, v)) * (v > 0.95 ? 0.50 : 1.0); }
                else if (kind < 1.5) { wide = 0.50; cup = 0.62; prof = mix(0.20, 1.0, smoothstep(0.0, 0.62, v)) * (v > 0.95 ? 0.62 : 1.0); }
                else if (kind < 2.5) { wide = 0.49; cup = 0.16; prof = mix(0.24, 1.0, smoothstep(0.0, 0.62, v)) * (v > 0.95 ? 0.55 : 1.0); }
                else { wide = 0.46; cup = 0.30; prof = mix(0.16, 1.0, smoothstep(0.0, 0.70, v)) * (v > 0.95 ? 0.80 : 1.0); rim = -0.16; }
                // Round the end of a broad petal: the middle reaches farthest, or dips where the petal is notched.
                float reach = v * (1.0 + (halves ? (rim < 0.0 ? rim * (1.0 - abs(s)) * v : -0.10 * s * s * v) : 0.0)) * (0.90 + 0.20 * own);
                float r = start + reach * (1.0 - start), shut = 1.42 * (1.0 - open);
                vec3 d = u * cos(a) + w * sin(a), e2 = cross(n, d);
                float flat1 = r * cos(shut), tall = r * sin(shut) + cup * r * r * (1.0 - 0.35 * r) + s * s * prof * wide * 0.24 - (kind < 0.5 ? 0.10 * v * v : 0.0);
                p = head + size * (d * flat1 + n * tall + e2 * s * prof * wide * mix(0.45, 1.0, open));
                vec3 bent = normalize(n - d * (2.0 * cup * r) - e2 * s * 0.45);
                vLit = 0.70 + 0.30 * dot(bent, uSun);
                vAt = vec2(s, v);
            }
        }` : `
        if (spike) {
            float t = 0.79 + position.y * 0.22;
            p = stemAt(base, lean, high, t) + sideways * position.x * size * (0.40 - 0.10 * position.y);
        } else {
            // Turned part way to the lens, or a drift would vanish edge on.
            n = normalize(n + look * (0.15 + 0.55 * smoothstep(9.0, 26.0, away)));
            vec3 u = normalize(cross(n, vec3(0.31, 0.12, 0.94))), w = cross(n, u);
            p = head + size * open * (u * position.x + w * position.y);
        }
        vLit = 0.72 + 0.28 * dot(n, uSun);
        vBlur = smoothstep(13.0, 24.0, away);`}
    }
    // The whole flower takes the shade at its foot, as the grass does.
    transformedNormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    mvPosition = viewMatrix * vec4(base + vec3(0.0, 0.06, 0.0), 1.0);
    #include <shadowmap_vertex>
    vMagic = lamplight(mvPosition.xyz, transformedNormal);
    vMagic += vec3(1.25, 1.10, 0.45) * exp(-age * 2.4) * step(uWave, 60.0);
    vWorld = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const fragment = (close)=>`
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${AIR}
varying vec2 vAt;
varying float vPart;
varying float vKind;
varying float vLit;
varying float vBlur;
varying vec3 vFoot;
varying vec3 vTip;
varying vec3 vHeart;
varying vec3 vWorld;
varying vec3 vMagic;
void main() {
    vec3 paint; float v = clamp(vAt.y, 0.0, 1.0);
    if (vPart < 0.5) { paint = mix(vFoot, vTip, v); }
${close ? `
    else if (vPart < 1.5) {
        paint = mix(vFoot, vTip, smoothstep(0.0, vKind < 0.5 ? 0.45 : vKind > 1.5 && vKind < 2.5 ? 0.34 : 0.62, v));
        // Fine veins, a crease down the middle and a pale lip.
        float vein = abs(fract(vAt.x * 2.5 + 0.5) - 0.5) * 2.0;
        paint *= 1.0 - 0.10 * smoothstep(0.35, 0.0, vein) * (1.0 - v * 0.6) - 0.10 * smoothstep(0.16, 0.0, abs(vAt.x)) * (1.0 - v);
        paint = mix(paint, vec3(1.0, 0.98, 0.92), 0.16 * smoothstep(0.70, 1.0, v));
        if (vKind > 3.5) { paint = mix(paint, vec3(1.0, 0.66, 0.16), 0.55 * smoothstep(0.72, 1.0, v)); }
        // From behind, a petal is thinner in colour and greener at the foot.
        if (!gl_FrontFacing) { paint = mix(paint * 0.80, vec3(0.36, 0.52, 0.14), 0.45 * (1.0 - smoothstep(0.0, 0.45, v))); }
    } else {
        float r = length(vAt); paint = mix(vHeart * vec3(1.0, 1.12, 1.4), vHeart * 0.72, smoothstep(0.25, 1.0, r));
    }` : `
    else if (vKind > 3.5) {
        // Florets stand out on either side by turns.
        float y = clamp(vAt.y * 0.5 + 0.5, 0.0, 1.0), step1 = fract(y * 3.6 + step(0.0, vAt.x) * 0.5), w = (0.95 - 0.55 * y) * (0.42 + 0.58 * pow(max(0.0, sin(3.1416 * pow(step1, 1.6))), 0.8)) * smoothstep(1.0, 0.9, y);
        if (abs(vAt.x) > mix(w, 0.55, vBlur)) discard;
        paint = mix(vFoot, vTip, smoothstep(0.0, 0.55, y + abs(vAt.x) * 0.2)); paint = mix(paint, vec3(1.0, 0.66, 0.16), 0.4 * smoothstep(0.7, 1.0, y));
    } else {
        float r = length(vAt), a = atan(vAt.y, vAt.x), k = vKind < 0.5 ? 5.0 : 2.5, edge = 0.68 + 0.32 * pow(abs(cos(a * k)), 0.5);
        if (r > mix(edge, 0.92, vBlur)) discard;
        paint = mix(vFoot, vTip, smoothstep(0.15, vKind > 1.5 && vKind < 2.5 ? 0.42 : 0.55, r)) * mix(0.84 + 0.16 * edge, 0.93, vBlur);
        paint = mix(vHeart, paint, smoothstep(0.24, 0.32, r + vBlur * 0.06 - (vKind < 0.5 ? 0.04 : -0.06)));
    }`}
    // Petals are thin, so even in shade some light is left in them.
    float light = mix(vPart < 0.5 ? 0.0 : 0.20, 1.0, getShadowMask()) * clamp(vLit, 0.0, 1.0);
    // Light comes through petals held against the sun.
    float through = pow(max(0.0, dot(normalize(vWorld - cameraPosition), uSun)), 3.0) * getShadowMask() * step(0.5, vPart);
    vec3 c = sunlit(paint, light) + paint * vMagic + paint * through * 0.35;
    gl_FragColor = vec4(inHaze(c, vWorld), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`;
function shape(position, part, index) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    g.setAttribute("aPart", new BufferAttribute(new Float32Array(part), 2));
    g.setIndex(index);
    return g;
}
function closeShape() {
    const position = [], part = [], index = [];
    const strip = (rows, kind, which)=>{
        const first = position.length / 3;
        for (const t of rows){
            position.push(-1, t, 0, 1, t, 0);
            part.push(kind, which, kind, which);
        }
        for(let i = 0; i + 1 < rows.length; i++){
            const k = first + i * 2;
            index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
        }
    };
    strip([
        0,
        0.45,
        0.75,
        1
    ], 0, 0);
    for(let i = 0; i < 10; i++){
        strip([
            0,
            0.40,
            0.78,
            1
        ], 1, i);
    }
    const first = position.length / 3;
    position.push(0, 0, 0);
    part.push(2, 0);
    for(let i = 0; i < 6; i++){
        const a = i / 6 * Math.PI * 2;
        position.push(Math.cos(a), Math.sin(a), 0);
        part.push(2, 0);
        index.push(first, first + 1 + i, first + 1 + (i + 1) % 6);
    }
    return shape(position, part, index);
}
function farShape() {
    const position = [
        -1,
        0,
        0,
        1,
        0,
        0,
        0,
        1,
        0
    ], part = [
        0,
        0,
        0,
        0,
        0,
        0
    ], index = [
        0,
        1,
        2,
        3,
        4,
        5,
        3,
        5,
        6,
        3,
        6,
        7,
        3,
        7,
        8
    ];
    for(let i = 0; i < 6; i++){
        const a = (i + 0.5) / 6 * Math.PI * 2;
        position.push(Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0);
        part.push(1, 0);
    }
    return shape(position, part, index);
}
function sow(name, g, root, form, count, close) {
    g.setAttribute("aRoot", root);
    g.setAttribute("aForm", form);
    const mesh = new InstancedMesh(g, new ShaderMaterial({
        uniforms: breeze,
        lights: true,
        side: DoubleSide,
        blending: NoBlending,
        vertexShader: vertex(close),
        fragmentShader: fragment(close)
    }), count);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
}
const MOST = 700;
const nearRoot = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4), nearForm = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
const near = sow("Flowers near", closeShape(), nearRoot, nearForm, MOST, true);
const far = sow("Flowers far", farShape(), new InstancedBufferAttribute(roots, 4), new InstancedBufferAttribute(forms, 4), TOTAL, false);
const SLACK = 1.2;
const picked = new Vector3(1e6, 0, 0);
let wasRich = true;
function updateFlowers(eye) {
    const rich = settings.rich, dx = eye.x - picked.x, dz = eye.z - picked.z;
    if (rich === wasRich && dx * dx + dz * dz < SLACK * SLACK) {
        return;
    }
    wasRich = rich;
    picked.copy(eye);
    const count = rich ? TOTAL : TOTAL >> 1, most = CLOSE + 1.2 + SLACK;
    let n = 0;
    for(let i = 0; i < count && n < MOST; i++){
        const k = i * 4, x = roots[k] - eye.x, z = roots[k + 1] - eye.z;
        const reach = roots[k + 3] === SPIKE ? most + SPIKES_ON : most;
        if (x * x + z * z > reach * reach) {
            continue;
        }
        nearRoot.setXYZW(n, roots[k], roots[k + 1], roots[k + 2], roots[k + 3]);
        nearForm.setXYZW(n, forms[k], forms[k + 1], forms[k + 2], forms[k + 3]);
        n += 1;
    }
    nearRoot.needsUpdate = true;
    nearForm.needsUpdate = true;
    near.count = Math.max(1, n);
    far.count = count;
}

return {seatNear,BLOOM,updateFlowers};})();
modules.distance=(()=>{
const { BufferAttribute, BufferGeometry, DoubleSide, FrontSide, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, ShaderMaterial }=modules.three;
const { scene }=modules.clay;
const { settings }=modules.settings;
const { AIR, air }=modules.air;
const { breeze }=modules.grass;
const { landHeight }=modules.land;
const { NOISE, wave }=modules.wave;
const RAD = Math.PI / 180;
const RISES = 2.75;
const RISING = 0.65;
const RANGE_GAP = 0.13;
const MOUNTAINS_WAIT = 0.55;
const MOUNTAINS_STAND = RISES + MOUNTAINS_WAIT + RISING * 0.8;
function lateOf(range, az) {
    return RANGES.indexOf(range) * RANGE_GAP + round(az, 13, 40) * 0.10;
}
function hash(x, y) {
    const n = Math.imul(x * 374761393 + y * 668265263, 1274126177);
    return ((n ^ n >>> 15) >>> 0) / 4294967296;
}
function stir(x, y) {
    let n = Math.imul(x * 374761393 + y * 668265263, 1274126177);
    n = Math.imul(n ^ n >>> 13, 1103515245);
    n = Math.imul(n ^ n >>> 16, 1274126177);
    return ((n ^ n >>> 15) >>> 0) / 4294967296;
}
function smooth(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
    return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t;
}
function round(az, n, row) {
    const x = (az / 360 % 1 + 1) % 1 * n, i = Math.floor(x), u = x - i, s = u * u * (3 - 2 * u);
    return hash(i % n, row) * (1 - s) + hash((i + 1) % n, row) * s;
}
const position = [], normal = [], look = [], index = [];
function vertex(x, y, z, nx, ny, nz, kind, seed, late, sunk) {
    position.push(x, y, z);
    normal.push(nx, ny, nz);
    look.push(kind, seed, late, sunk);
}
const RANGES = [
    {
        r: 262,
        low: 14,
        high: 40,
        deep: 26,
        row: 1
    },
    {
        r: 306,
        low: 18,
        high: 60,
        deep: 28,
        row: 5
    },
    {
        r: 344,
        low: 20,
        high: 84,
        deep: 24,
        row: 9
    }
];
function crest(range, az) {
    const big = round(az, 9, range.row), mid = round(az, 23, range.row + 1), fine = round(az, 61, range.row + 2), tiny = round(az, 131, range.row + 3);
    const t = Math.min(1, Math.max(0, big * 1.25 - 0.14)) * 0.62 + mid * 0.26 + fine * 0.09 + tiny * 0.03;
    const off = Math.abs((az + 2 + 540) % 360 - 180), gap = Math.min(1, Math.max(0, (off - 3) / 13));
    return (range.low + (range.high - range.low) * t) * (0.34 + 0.66 * gap * gap * (3 - 2 * gap));
}
const ROWS = [
    -1.1,
    -1.0,
    -0.72,
    -0.46,
    -0.24,
    -0.08,
    0,
    0.12,
    0.4
];
function slope(range, az, t) {
    if (t < -1) {
        return {
            r: slope(range, az, -1).r,
            y: -36
        };
    }
    const spur = (round(az + t * 3, 47, range.row + 6) - 0.5) * 2, down = Math.abs(t), bend = (round(az, 17, range.row + 4) - 0.5) * 16;
    const rough = t === -1 || t >= 0 ? 0 : (smooth(az * 0.9 + range.row * 31, t * 4 + 50) - 0.5) * 7 * Math.sin(Math.PI * down);
    return {
        r: range.r + bend + t * range.deep * (1 + 0.35 * spur * Math.sin(Math.PI * Math.min(1, down))),
        y: -8 + (crest(range, az) + 8) * (t < 0 ? Math.pow(1 - down, 1.35) : 1 - down) + rough
    };
}
function ranges() {
    const around = 288, rows = ROWS;
    for (const range of RANGES){
        const first = position.length / 3, h = [], xs = [], zs = [];
        for(let i = 0; i < around; i++){
            const az = i / around * 360;
            for (const t of rows){
                const at = slope(range, az, t);
                xs.push(Math.sin(az * RAD) * at.r);
                zs.push(-Math.cos(az * RAD) * at.r);
                h.push(at.y);
            }
        }
        const n = rows.length;
        for(let i = 0; i < around; i++){
            for(let k = 0; k < n; k++){
                const at = (q, w)=>(q + around) % around * n + Math.min(n - 1, Math.max(0, w));
                const a = at(i - 1, k), b = at(i + 1, k), c = at(i, k - 1), d = at(i, k + 1), e = at(i, k);
                const ux = xs[b] - xs[a], uy = h[b] - h[a], uz = zs[b] - zs[a], vx = xs[c] - xs[d], vy = h[c] - h[d], vz = zs[c] - zs[d];
                let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
                const l = Math.hypot(nx, ny, nz) * (ny < 0 ? -1 : 1);
                nx /= l;
                ny /= l;
                nz /= l;
                vertex(xs[e], h[e], zs[e], nx, ny, nz, 0, range.row, lateOf(range, i / around * 360), h[e] + 14);
                if (k + 1 < n) {
                    const p = first + e, q = first + at(i + 1, k);
                    index.push(p, q, p + 1, q, q + 1, p + 1);
                }
            }
        }
    }
}
function groundAt(az, r) {
    let y = -8;
    for (const range of RANGES){
        const t = (r - range.r) / range.deep;
        if (t > -1 && t < 0.4) {
            y = Math.max(y, slope(range, az, t).y);
        }
    }
    return y;
}
const trees = [];
function block(b, seed, late, sunk) {
    for (const near of [
        -1,
        0,
        1
    ]){
        if (b.h < groundAt(b.az, b.r + near * b.d) + Math.max(12, b.w * 1.3)) {
            return;
        }
    }
    for (const range of RANGES){
        for (const side of [
            -1,
            0,
            1
        ]){
            if (range.r < b.r && (b.h - 3) / b.r < (crest(range, b.az + side * b.w / b.r / RAD) - 3) / range.r + 0.04) {
                return;
            }
        }
    }
    const sides = 13, levels = [
        0,
        0.20,
        0.42,
        0.63,
        0.82,
        0.945,
        1
    ], lean = [
        1.16,
        1.07,
        1.00,
        0.955,
        0.965,
        1.03,
        1.0
    ];
    const cx = Math.sin(b.az * RAD) * b.r, cz = -Math.cos(b.az * RAD) * b.r, ax = Math.cos(b.az * RAD), az = Math.sin(b.az * RAD);
    const px = [], py = [], pz = [];
    const turn = hash(seed, 3) * 6.283;
    for(let k = 0; k < levels.length; k++){
        const rx = [], ry = [], rz = [];
        for(let i = 0; i < sides; i++){
            const a = (i + (hash(i, seed) - 0.5) * 0.7) / sides * Math.PI * 2 + turn, cleft = (hash(i, seed + 7) - 0.5) * 0.34, wander = (hash(i * 7 + k, seed + 11) - 0.5) * 0.09;
            const s = lean[k] * (1 + cleft * (k < 5 ? 1 : 0.75) + wander), u = Math.cos(a) * b.w * s, v = Math.sin(a) * b.d * s;
            rx.push(cx + ax * u - az * v);
            rz.push(cz + az * u + ax * v);
            ry.push(-10 + (b.h + 10) * levels[k] + (k === 0 || k > 4 ? 0 : (hash(i * 5 + k, seed + 17) - 0.5) * b.h * 0.10) + (k > 4 ? (hash(i, seed + 23) - 0.5) * b.h * 0.055 : 0));
        }
        px.push(rx);
        py.push(ry);
        pz.push(rz);
    }
    const foot = [];
    for(let i = 0; i < sides; i++){
        const x = px[1][i], z = pz[1][i], r = Math.hypot(x, z), y = groundAt(Math.atan2(x, -z) / RAD, r);
        foot.push(y);
        if (r < b.r && hash(i, seed + 53) > 0.35) {
            trees.push({
                x: x * (1 - 3 / r),
                y: y - 0.8,
                z: z * (1 - 3 / r),
                size: 4.5 + 4 * hash(i, seed + 59),
                seed: hash(i, seed + 61),
                late,
                sunk
            });
        }
    }
    const rock = (i)=>10 + foot[i];
    const face = (x0, y0, z0, x1, y1, z1, x2, y2, z2, k0, k1, k2, id)=>{
        const ux = x1 - x0, uy = y1 - y0, uz = z1 - z0, vx = x2 - x0, vy = y2 - y0, vz = z2 - z0;
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.max(1e-6, Math.hypot(nx, ny, nz)), first = position.length / 3;
        vertex(x0, y0, z0, nx / l, ny / l, nz / l, k0, id, late, sunk);
        vertex(x1, y1, z1, nx / l, ny / l, nz / l, k1, id, late, sunk);
        vertex(x2, y2, z2, nx / l, ny / l, nz / l, k2, id, late, sunk);
        index.push(first, first + 1, first + 2);
    };
    for(let k = 0; k + 1 < levels.length; k++){
        for(let i = 0; i < sides; i++){
            const n = (i + 1) % sides, id = seed + i * 0.37;
            if (hash(i + k * 3, seed + 29) > 0.5) {
                face(px[k][i], py[k][i], pz[k][i], px[k + 1][i], py[k + 1][i], pz[k + 1][i], px[k][n], py[k][n], pz[k][n], rock(i), rock(i), rock(n), id);
                face(px[k][n], py[k][n], pz[k][n], px[k + 1][i], py[k + 1][i], pz[k + 1][i], px[k + 1][n], py[k + 1][n], pz[k + 1][n], rock(n), rock(i), rock(n), id);
            } else {
                face(px[k][i], py[k][i], pz[k][i], px[k + 1][i], py[k + 1][i], pz[k + 1][i], px[k + 1][n], py[k + 1][n], pz[k + 1][n], rock(i), rock(i), rock(n), id);
                face(px[k][i], py[k][i], pz[k][i], px[k + 1][n], py[k + 1][n], pz[k + 1][n], px[k][n], py[k][n], pz[k][n], rock(i), rock(n), rock(n), id);
            }
        }
    }
    const top = levels.length - 1, peak = b.h + 1.4;
    for(let i = 0; i < sides; i++){
        const n = (i + 1) % sides;
        face(px[top][i], py[top][i], pz[top][i], cx, peak, cz, px[top][n], py[top][n], pz[top][n], 0, 0, 0, seed);
        if (hash(i, seed + 31) > 0.42) {
            for(let j = 0; j < 2; j++){
                const t = hash(i * 3 + j, seed + 37), inn = 0.10 + 0.35 * hash(i * 3 + j, seed + 41), x = px[top][i] + (px[top][n] - px[top][i]) * t, z = pz[top][i] + (pz[top][n] - pz[top][i]) * t, y = py[top][i] + (py[top][n] - py[top][i]) * t;
                trees.push({
                    x: x + (cx - x) * inn,
                    y: y + (peak - y) * inn - 0.4,
                    z: z + (cz - z) * inn,
                    size: 3.4 + 4.2 * hash(i * 3 + j, seed + 43),
                    seed: hash(i * 3 + j, seed + 47),
                    late,
                    sunk
                });
            }
        }
    }
}
function mesa(az, r, wide, high, seed, side) {
    const late = MOUNTAINS_WAIT + 0.08 * hash(seed, 2), sunk = high + 24, step = wide / r / RAD * side;
    const put = (across, near, w, d, h, id)=>{
        block({
            az: az + step * across,
            r: r - wide * near,
            w: wide * w,
            d: wide * d,
            h: high * h
        }, seed + id, late, sunk);
    };
    put(-0.42, 0, 0.56, 0.50, 1.0, 0);
    put(0.16, 0.10, 0.46, 0.46, 0.90 + 0.05 * hash(seed, 5), 1);
    put(0.68, 0.02, 0.42, 0.44, 0.76 + 0.08 * hash(seed, 6), 2);
    put(1.14, 0.30, 0.30, 0.32, 0.55, 3);
    put(1.52, 0.42, 0.22, 0.24, 0.33, 4);
    put(-1.16, 0.16, 0.15, 0.17, 0.72 + 0.14 * hash(seed, 7), 5);
    put(-1.42, 0.30, 0.18, 0.20, 0.36, 6);
    put(-0.10, 0.62, 0.20, 0.18, 0.28, 7);
}
ranges();
mesa(13.5, 292, 36, 74, 100, 1);
mesa(-4.5, 352, 20, 38, 110, -1);
mesa(-41, 318, 32, 66, 120, 1);
mesa(47, 326, 26, 50, 130, -1);
mesa(81, 296, 32, 60, 140, 1);
mesa(108, 340, 44, 74, 150, -1);
mesa(164, 304, 30, 66, 160, -1);
mesa(196, 341, 32, 74, 170, 1);
mesa(-84, 300, 34, 66, 180, -1);
mesa(-112, 346, 28, 48, 190, 1);
mesa(-141, 322, 32, 58, 200, 1);
for(let i = 0; i < 44; i++){
    const range = RANGES[stir(i, 67) > 0.4 ? 0 : 1], middle = (i + stir(i, 61) * 0.9) / 44 * 360, row = 3 + Math.floor(stir(i, 71) * 3), n = 4 + Math.floor(stir(i, 73) * 9);
    for(let j = 0; j < n; j++){
        const f = stir(i * 16 + j, 79) - stir(i * 16 + j, 83), az = middle + f * 5.5, k = stir(i * 16 + j, 89), a = slope(range, az, ROWS[row]), b = slope(range, az, ROWS[row + 1]), out = a.r + (b.r - a.r) * k;
        trees.push({
            x: Math.sin(az * RAD) * out,
            y: a.y + (b.y - a.y) * k - 0.6,
            z: -Math.cos(az * RAD) * out,
            size: (4.2 + 4.4 * stir(i * 16 + j, 97)) * (1.1 - 0.4 * Math.abs(f)),
            seed: stir(i * 16 + j, 101),
            late: lateOf(range, az),
            sunk: crest(range, az) + 14
        });
    }
}
const uniforms = {
    uTime: breeze.uTime,
    uWave: wave.uWave,
    uSun: air.uSun,
    uSunTint: air.uSunTint,
    uShade: air.uShade,
    uHaze: air.uHaze,
    uMist: air.uMist
};
const AROUND = `
float around(float az, float fine, float drift, float other) {
    float n = noise2(vec2(az * fine + drift, other)), k = smoothstep(2.4, 3.0, abs(az));
    return k > 0.0 ? mix(n, noise2(vec2((az < 0.0 ? az + 6.2831853 : az) * fine + drift, other)), k) : n;
}
`;
const FAR = AROUND + `
uniform vec3 uMist;
uniform float uTime;
vec3 farAir(vec3 c, vec3 world, float born) {
    vec3 ray = world - cameraPosition; float d = length(ray), toward = pow(max(0.0, dot(ray / d, uSun)), 5.0);
    vec3 blue = vec3(0.150, 0.440, 0.670) + vec3(0.30, 0.22, 0.10) * toward;
    c = mix(c, blue, mix(0.34, 0.80, smoothstep(235.0, 365.0, d)) + 0.10 * toward);
    float az = atan(ray.x, -ray.z), roll = around(az, 9.0, uTime * 0.020, d * 0.03) * 0.65 + around(az, 26.0, -uTime * 0.035, d * 0.05 + world.y * 0.10) * 0.35;
    float deep = exp(-max(0.0, world.y - 4.0 - 14.0 * roll) / 15.0);
    c = mix(c, uMist + vec3(0.30, 0.22, 0.10) * toward, clamp(deep * mix(0.92, 1.0, smoothstep(250.0, 340.0, d)), 0.0, 1.0));
    return mix(uMist, c, born);
}
`;
const RISE = `
uniform float uWave;
/** 0 before the spot starts to rise, 1 when it stands. */
float risen(float late) { float t = clamp((uWave - ${RISES.toFixed(2)} - late) / ${RISING.toFixed(2)}, 0.0, 1.0); return 1.0 - (1.0 - t) * (1.0 - t) * (1.0 - t); }
`;
const g = new BufferGeometry();
g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
g.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
g.setAttribute("aLook", new BufferAttribute(new Float32Array(look), 4));
g.setIndex(index);
const far = new Mesh(g, new ShaderMaterial({
    uniforms,
    side: FrontSide,
    vertexShader: `
attribute vec4 aLook;
${RISE}
varying vec3 vWorld;
varying vec3 vUp;
varying vec2 vKind;
varying float vBorn;
varying float vHigh;
void main() {
    float up = risen(aLook.z); vBorn = up; vKind = aLook.xy; vUp = normal; vHigh = position.y;
    vWorld = position - vec3(0.0, (1.0 - up) * aLook.w, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`,
    fragmentShader: `
${NOISE}
${AIR}
${FAR}
varying vec3 vWorld;
varying vec3 vUp;
varying vec2 vKind;
varying float vBorn;
varying float vHigh;
void main() {
    vec3 n = normalize(vUp), c; float sun = dot(n, uSun);
    if (vKind.x > 0.5) {
        // Rock: long downward strokes of a dry brush over each flat face.
        float along = dot(vWorld.xz, normalize(vec2(-n.z, n.x) + 0.0001)), stroke = noise2(vec2(along * 0.55 + vKind.y * 9.0, vHigh * 0.045)), dry = noise2(vec2(along * 1.7 + vKind.y * 5.0, vHigh * 0.11));
        float light = smoothstep(-0.05, 0.42, sun + (stroke - 0.5) * 0.30 + (dry - 0.5) * 0.16);
        c = sunlit(mix(vec3(0.300, 0.360, 0.420), vec3(0.560, 0.590, 0.580), stroke * 0.6 + dry * 0.4), light);
        // Neighbouring faces differ in the shade too, by the light of the open sky to one side.
        c *= mix(0.92 + 0.42 * dot(n, vec3(0.535, 0.0, 0.845)) + 0.12 * n.y, 1.0, light * 0.7);
    } else {
        // Turf with darker woods in the folds.
        float r = length(vWorld.xz), a = atan(vWorld.x, -vWorld.z), wood = smoothstep(0.50, 0.58, around(a, r * 0.030, 0.0, vHigh * 0.11 + r) * 0.55 + around(a, r * 0.10, 0.0, vHigh * 0.24 + 5.0) * 0.30 + around(a, r * 0.42, 0.0, vHigh * 0.6) * 0.15);
        c = sunlit(mix(vec3(0.360, 0.600, 0.110), vec3(0.120, 0.360, 0.120), wood), smoothstep(-0.10, 0.62, sun));
    }
    // Mist gathers where a wall stands on the ground. Rock carries the height of that line, plus ten, in vKind.x.
    if (vKind.x > 0.5) c = mix(c, uMist, exp(-max(0.0, vHigh - vKind.x + 10.0) / 8.0) * 0.80);
    gl_FragColor = vec4(farAir(c, vWorld, vBorn), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`
}));
far.name = "Far country";
far.frustumCulled = false;
scene.add(far);
const order = trees.filter((_, i)=>i % 2 === 0).concat(trees.filter((_, i)=>i % 2 === 1));
const card = new PlaneGeometry(1, 1);
card.translate(0, 0.5, 0);
const spots = new Float32Array(trees.length * 4), ways = new Float32Array(trees.length * 4);
order.forEach((t, i)=>{
    spots.set([
        t.x,
        t.y,
        t.z,
        t.size
    ], i * 4);
    ways.set([
        t.seed,
        t.late,
        t.sunk,
        0
    ], i * 4);
});
card.setAttribute("aSpot", new InstancedBufferAttribute(spots, 4));
card.setAttribute("aWay", new InstancedBufferAttribute(ways, 4));
const woods = new InstancedMesh(card, new ShaderMaterial({
    uniforms,
    side: DoubleSide,
    alphaToCoverage: true,
    vertexShader: `
attribute vec4 aSpot;
attribute vec4 aWay;
${RISE}
varying vec2 vUv;
varying vec3 vWorld;
varying vec4 vWay;
varying float vBorn;
void main() {
    float up = risen(aWay.y); vBorn = up; vWay = aWay; vUv = vec2(position.x, position.y);
    vec2 to = normalize(cameraPosition.xz - aSpot.xz); vec3 foot = aSpot.xyz - vec3(0.0, (1.0 - up) * aWay.z, 0.0);
    vWorld = foot + (vec3(to.y, 0.0, -to.x) * position.x * (aWay.x > 0.72 ? 0.62 : 1.05) + vec3(0.0, position.y, 0.0)) * aSpot.w;
    gl_Position = up <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`,
    fragmentShader: `
${NOISE}
${AIR}
${FAR}
varying vec2 vUv;
varying vec3 vWorld;
varying vec4 vWay;
varying float vBorn;
void main() {
    float s = vWay.x * 57.0, d = 9.0, light = 0.0; vec2 p = vUv;
    if (vWay.x > 0.72) {
        // A fir: a narrow cone with drooping tiers.
        float tier = fract(p.y * 4.5 + 0.2); d = abs(p.x) - (1.0 - p.y) * (0.30 + 0.20 * (1.0 - tier)); d = max(d, 0.08 - p.y);
        light = clamp(0.5 - p.x * 1.6 + (tier - 0.5) * 0.5, 0.0, 1.0);
    } else {
        for (int i = 0; i < 6; i++) {
            // One broad head with smaller ones round it, over a short trunk.
            float k = float(i), a = k * 1.7 + s, b = hash1(vec2(k, s + 3.0)), out1 = i == 0 ? 0.0 : 0.17 + 0.08 * b;
            vec2 o = vec2(cos(a) * out1 * 1.15, 0.55 + sin(a) * out1), q = p - o; float r = i == 0 ? 0.27 : 0.15 + 0.07 * hash1(vec2(s + k, 5.0)), e = length(q) - r;
            if (e < d) { d = e; light = clamp(0.52 + dot(q / r, vec2(-0.42, 0.60)), 0.0, 1.0); }
        }
    }
    d += (noise2(p * 17.0 + s) - 0.5) * 0.10;
    d = min(d, max(abs(p.x) - 0.035, p.y - 0.4));
    float a = clamp(0.5 - d / max(fwidth(d), 0.001), 0.0, 1.0);
    if (a < 0.2) discard;
    vec3 c = sunlit(mix(vec3(0.100, 0.320, 0.130), vec3(0.260, 0.540, 0.140), light), smoothstep(0.25, 0.75, light));
    gl_FragColor = vec4(farAir(c, vWorld, vBorn), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`
}), trees.length);
const still = new Matrix4();
for(let i = 0; i < trees.length; i++){
    woods.setMatrixAt(i, still);
}
woods.name = "Far trees";
woods.frustumCulled = false;
scene.add(woods);
function mist() {
    const at = [], soft = [], tri = [];
    const curtain = (r, from, to, steps, low, tall, power, closed)=>{
        const first = at.length / 3, rows = [
            0,
            0.3,
            0.62,
            1
        ];
        for(let i = 0; i <= steps; i++){
            const f = i / steps, az = from + (to - from) * f, x = Math.sin(az * RAD) * r, z = -Math.cos(az * RAD) * r, ground = r < 232 ? landHeight(x, z) : low;
            const ends = closed ? 1 : Math.sin(Math.PI * f);
            rows.forEach((t, k)=>{
                at.push(x, ground - 0.5 + t * tall, z);
                soft.push([
                    0,
                    1,
                    0.62,
                    0
                ][k] * power * ends, t);
            });
            if (i < steps) {
                for(let k = 0; k < 3; k++){
                    const a = first + i * 4 + k;
                    tri.push(a, a + 1, a + 4, a + 4, a + 1, a + 5);
                }
            }
        }
    };
    curtain(326, 0, 360, 96, 2, 44, 0.75, true);
    curtain(284, 0, 360, 96, 0, 36, 0.70, true);
    curtain(236, 0, 360, 96, -2, 30, 0.80, true);
    curtain(176, -16, 14, 16, 0, 12, 0.55, false);
    curtain(128, -11, 12, 14, 0, 8, 0.45, false);
    curtain(170, 164, 197, 16, 0, 12, 0.5, false);
    curtain(150, 60, 104, 18, 0, 9, 0.45, false);
    curtain(150, -112, -66, 18, 0, 9, 0.45, false);
    const m = new BufferGeometry();
    m.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    m.setAttribute("aSoft", new BufferAttribute(new Float32Array(soft), 2));
    m.setIndex(tri);
    return new Mesh(m, new ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        vertexShader: `
attribute vec2 aSoft;
varying vec3 vWorld;
varying vec2 vSoft;
void main() { vWorld = position; vSoft = aSoft; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
uniform float uWave;
uniform float uTime;
uniform vec3 uMist;
uniform vec3 uSun;
${NOISE}
${AROUND}
varying vec3 vWorld;
varying vec2 vSoft;
void main() {
    float r = length(vWorld.xz), a = atan(vWorld.x, -vWorld.z);
    // Two sheets of noise sliding past each other, drawn out sideways, eat into the top of the bank.
    float puff = around(a, r * 0.018, uTime * 0.045, vWorld.y * 0.075 + r) * 0.6 + around(a, r * 0.052, -uTime * 0.07, vWorld.y * 0.16 - r) * 0.4;
    float thick = vSoft.x * smoothstep(vSoft.y * 0.85 - 0.15, vSoft.y * 0.85 + 0.30, puff) * smoothstep(${RISES.toFixed(2)}, ${(RISES + 1.5).toFixed(2)}, uWave);
    if (thick < 0.004) discard;
    float toward = pow(max(0.0, dot(normalize(vWorld - cameraPosition), uSun)), 5.0);
    gl_FragColor = vec4(uMist * 1.04 + vec3(0.30, 0.22, 0.10) * toward, thick);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`
    }));
}
const banks = mist();
banks.name = "Mist";
banks.frustumCulled = false;
banks.renderOrder = -8;
scene.add(banks);
function updateDistance() {
    const seen = wave.uWave.value > RISES - 0.05;
    far.visible = seen;
    woods.visible = seen;
    banks.visible = seen;
    woods.count = settings.rich ? trees.length : trees.length >> 1;
}

return {MOUNTAINS_STAND,updateDistance};})();
modules.sky=(()=>{
const { Mesh, NoColorSpace, PlaneGeometry, ShaderMaterial }=modules.three;
const { assets, scene }=modules.clay;
const { settings }=modules.settings;
const { air }=modules.air;
const { breeze }=modules.grass;
const { MOUNTAINS_STAND }=modules.distance;
const { NOISE, drawn, wave }=modules.wave;
const BLUE = 1.3;
const CLIMB = 1.9;
const GATHER = MOUNTAINS_STAND - 0.10;
const SWELL = 1.9;
const SKY_DONE = GATHER + SWELL;
const clouds = assets.texture("assets/textures/field/clouds.png");
clouds.colorSpace = NoColorSpace;
const uniforms = {
    uClouds: {
        value: clouds
    },
    uFine: {
        value: 0
    },
    uRich: {
        value: 1
    },
    uTime: breeze.uTime,
    uWave: wave.uWave,
    uSun: air.uSun,
    uMist: air.uMist
};
const paint = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    vertexShader: `
varying vec3 vRay;
void main() {
    vRay = transpose(mat3(viewMatrix)) * vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0);
    gl_Position = vec4(position.xy, 1.0, 1.0); // WebGL far plane
}`,
    fragmentShader: `
uniform sampler2D uClouds;
uniform float uFine;
uniform float uRich;
uniform float uTime;
uniform float uWave;
uniform vec3 uSun;
uniform vec3 uMist;
varying vec3 vRay;
${NOISE}
/** Tone and coverage of the painted clouds along an azimuth (0 ahead, turning right) and elevation, in radians. */
vec2 cloudAt(float az, float el, float fine) {
    float back = step(1.5708, abs(az));
    vec2 uv = vec2((az - back * sign(az) * 3.14159265) / 3.17649924 + 0.5, (el * 57.29578 + 1.0) / 48.0);
    vec4 t = textureLod(uClouds, uv, fine);
    return mix(t.rg, t.ba, back);
}
/** How far the clouds hereabouts have formed, 0 to 1. Neighbours are a little apart. */
float formed(float az, float el) {
    float t = clamp((uWave - ${GATHER.toFixed(2)}) / ${SWELL.toFixed(2)} * 1.3 - 0.3 * noise2(vec2(az * 2.4 + 9.0, el * 3.0)), 0.0, 1.0);
    return t * (2.0 - t) * 0.6 + t * t * (3.0 - 2.0 * t) * 0.4;
}
/** Where the clouds are thick, blurred so far that only their mass is left. */
float massAt(float az, float el) { return cloudAt(az, el, 5.0).y; }
void main() {
    vec3 d = normalize(vRay); float up = max(d.y, 0.0), toward = max(0.0, dot(d, uSun));
    float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, -d.z);

    // Deep blue overhead, cyan lower down, bright mist on the horizon, all of it paler toward the sun.
    vec3 c = mix(vec3(0.020, 0.225, 0.640), vec3(0.090, 0.470, 0.870), exp(-up * 2.8));
    c = mix(c, uMist, exp(-up * 5.2) * 0.95);
    float glow = pow(toward, 5.0);
    c = mix(c, vec3(1.02, 0.99, 0.88), pow(toward, 7.0) * 0.52 + pow(toward, 60.0) * 0.45);
    c = mix(c, vec3(3.2, 2.9, 2.3), smoothstep(0.99930, 0.99965, toward));

    float come = uWave > ${SKY_DONE.toFixed(2)} ? 1.0 : formed(az, el);
    // Thin brushed wisps, high up and flat, so nothing pinches overhead. They fade in last.
    if (uRich > 0.5 && d.y > 0.22) {
        vec2 q = d.xz / (d.y + 0.12); q = mat2(0.82, 0.57, -0.57, 0.82) * q + vec2(uTime * 0.0016, 0.0);
        q.x += (noise2(q * 0.9) - 0.5) * 0.42;
        float strand = noise2(q * vec2(8.0, 0.9) + 4.0) * 0.55 + noise2(q * vec2(26.0, 1.7) + 9.0) * 0.45, patchy = noise2(q * vec2(1.7, 1.0) + 7.7);
        c = mix(c, vec3(1.0, 1.02, 1.04), smoothstep(0.34, 0.90, strand) * smoothstep(0.52, 0.86, patchy) * smoothstep(0.22, 0.60, d.y) * 0.5 * come * come);
    }

    // The painted clouds. They drift to and fro over many minutes, which keeps their light side toward the sun.
    float a = az + 0.10 * sin(uTime * 0.012), t = uTime;
    if (a > 3.14159265) a -= 6.2831853;
    if (a < -3.14159265) a += 6.2831853;
    vec2 swell = vec2(sin(el * 47.0 + a * 19.0 + t * 0.13) + 0.6 * sin(el * 96.0 - a * 57.0 + t * 0.21), sin(a * 41.0 - el * 23.0 + t * 0.11) + 0.6 * sin(a * 88.0 + el * 61.0 - t * 0.19)) * 0.0016;
    vec2 look = vec2(a, el) + swell; float body1 = 1.0;
    if (come < 1.0) {
        // While a cloud forms, each spot shows what lies farther out from its heart. The cloud is smaller for it, with the same crisp edge.
        vec2 inward = vec2(massAt(a + 0.035, el) - massAt(a - 0.035, el), massAt(a, el + 0.035) - massAt(a, el - 0.035));
        look -= inward / (length(inward) + 0.12) * 0.17 * (1.0 - come) * (1.0 - come);
        float heart = massAt(a, el) + (noise2(vec2(a, el) * 26.0 + t * 0.4) - 0.5) * 0.30, need = mix(1.12, -0.25, sqrt(come));
        body1 = smoothstep(need - 0.12, need + 0.12, heart) * smoothstep(0.0, 0.40, come);
    }
    vec2 cloud = cloudAt(look.x, look.y, uFine);
    // It starts as plain white vapour; its folds deepen as it fills.
    cloud.x = mix(0.68, cloud.x, smoothstep(0.10, 0.95, come));
    float cover = smoothstep(0.15, 0.85, cloud.y) * smoothstep(0.0, 0.06, el) * body1;
    vec3 body = mix(vec3(0.360, 0.520, 0.790), vec3(0.640, 0.810, 0.950), smoothstep(0.0, 0.5, cloud.x));
    body = mix(body, vec3(1.08, 1.10, 1.10), smoothstep(0.50, 0.78, cloud.x)); body = mix(body, vec3(1.38, 1.33, 1.22), smoothstep(0.74, 1.0, cloud.x));
    body += vec3(0.50, 0.38, 0.20) * glow * (0.3 + cloud.x);
    // Their feet sink into the mist.
    c = mix(c, mix(body, uMist, exp(-up * 13.0) * 0.95), cover);
    gl_FragColor = vec4(c, 1.0);

    // Blue climbs from the horizon into the grey behind a broad, soft front, with a pale band of morning along it.
    if (uWave < ${(BLUE + CLIMB).toFixed(2)}) {
        float x = max(0.0, uWave - ${BLUE.toFixed(2)}) / ${CLIMB.toFixed(2)}, drift = noise2(vec2(az * 2.6, el * 4.0 - uTime * 0.15)) * 0.6 + noise2(vec2(az * 6.5 + 3.0, el * 9.0 - uTime * 0.25)) * 0.4;
        float front = 1.75 * x * (0.45 + 0.55 * x) - 0.02, open = smoothstep(0.42, 0.0, max(el, 0.0) - front + (drift - 0.5) * 0.20) * smoothstep(0.0, 0.10, x);
        gl_FragColor = vec4(mix(c, vec3(0.98, 0.96, 0.84), open * (1.0 - open) * 1.1), open);
    }
    // Breaks up the bands that 8 bits would show in a smooth sky.
    gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 160.0;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`
});
const sky = new Mesh(new PlaneGeometry(2, 2), paint);
sky.name = "Sky";
sky.frustumCulled = false;
sky.renderOrder = -9;
scene.add(sky);
function updateSky(fov, tall) {
    sky.visible = drawn();
    uniforms.uRich.value = settings.rich ? 1 : 0;
    const perDegree = tall / 2 / Math.tan(fov * Math.PI / 360) * Math.PI / 180;
    uniforms.uFine.value = Math.max(0, Math.log2(22.5 / perDegree) - 0.25);
}

return {SKY_DONE,updateSky};})();
modules.wood.wood.build();modules.wave.wave.uWave.value=1000;return modules;}
