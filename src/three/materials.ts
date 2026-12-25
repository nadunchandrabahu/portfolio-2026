import * as THREE from "three";

/**
 * Materials (CLAUDE.md 7.3). Every solid is one "machined metal" shader: a
 * physical metal lit by the procedural studio, plus
 *
 * - turned faces: brushing runs in circles around each part's axis, so flat
 *   faces catch the light in the bow-tie glint of real lathe-cut metal;
 * - tempering: heating polished steel colours it straw, bronze, violet, then
 *   blue. `uTemper` picks the point on that scale, `uHeat` how strongly;
 * - the scan: `uScan` is a height in world space. Metal above it is cut away
 *   and the line drawing shows instead, which is how the gearbox turns into a
 *   blueprint and back.
 *
 * All variants share one program (only uniforms differ), which keeps the
 * first render cheap.
 */

/** Points on the temper scale, 0..1. */
export const TEMPER = { straw: 0.08, bronze: 0.36, violet: 0.62, blue: 0.86 } as const;

/** Uniforms every metal and line reads, so one write moves the whole model. */
export type SharedUniforms = {
  uScan: { value: number };
  uScanColor: { value: THREE.Color };
};

export type MetalUniforms = {
  uHeat: { value: number };
  uTemper: { value: number };
  uGlow: { value: number };
};

const VERTEX_PARS = /* glsl */ `
varying vec3 vPartPos;
varying vec3 vPartNormal;
varying float vWorldY;
void main() {`;

const VERTEX_MAIN = /* glsl */ `
#include <begin_vertex>
vPartPos = position;
vPartNormal = normal;
vWorldY = (modelMatrix * vec4(position, 1.0)).y;`;

const FRAGMENT_PARS = /* glsl */ `
varying vec3 vPartPos;
varying vec3 vPartNormal;
varying float vWorldY;
uniform mat4 modelViewMatrix;
uniform float uScan;
uniform vec3 uScanColor;
uniform float uHeat;
uniform float uTemper;
uniform float uGlow;
uniform float uRadius;
uniform float uHalfDepth;
uniform float uCavity;

float partHash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float grooves(float r) {
  float i = floor(r);
  float f = fract(r);
  return mix(partHash(i), partHash(i + 1.0), f * f * (3.0 - 2.0 * f));
}
vec3 temperColor(float t) {
  vec3 straw = vec3(0.86, 0.60, 0.24);
  vec3 bronze = vec3(0.70, 0.27, 0.10);
  vec3 violet = vec3(0.40, 0.13, 0.46);
  vec3 blue = vec3(0.09, 0.22, 0.62);
  vec3 pale = vec3(0.32, 0.52, 0.68);
  vec3 c = mix(straw, bronze, smoothstep(0.12, 0.36, t));
  c = mix(c, violet, smoothstep(0.38, 0.62, t));
  c = mix(c, blue, smoothstep(0.64, 0.84, t));
  return mix(c, pale, smoothstep(0.92, 1.15, t));
}
void main() {
  if (vWorldY > uScan) discard;`;

const FRAGMENT_COLOR = /* glsl */ `
#include <color_fragment>
float partR = length(vPartPos.xy);
float isFace = smoothstep(0.75, 0.95, abs(normalize(vPartNormal).z));
{
  // Heat runs outward: the rim is always a shade further along than the hub.
  float t = uTemper + (partR / uRadius - 0.62) * 0.42 + (grooves(partR * 1.7) - 0.5) * 0.05;
  diffuseColor.rgb = mix(diffuseColor.rgb, temperColor(t), uHeat);
}`;

const FRAGMENT_ROUGHNESS = /* glsl */ `
#include <roughnessmap_fragment>
{
  // Fine turning marks, faded out before they get small enough to shimmer.
  float freq = partR * 26.0;
  float fade = 1.0 - smoothstep(0.35, 1.1, fwidth(freq));
  roughnessFactor *= 1.0 + isFace * fade * (grooves(freq) - 0.5) * 0.55;
}`;

const FRAGMENT_PHYSICAL = /* glsl */ `
#include <lights_physical_fragment>
#ifdef USE_ANISOTROPY
{
  vec2 rd = partR > 0.001 ? vPartPos.xy / partR : vec2(1.0, 0.0);
  vec3 radial = normalize((modelViewMatrix * vec4(rd, 0.0, 0.0)).xyz);
  vec3 around = normalize((modelViewMatrix * vec4(-rd.y, rd.x, 0.0, 0.0)).xyz);
  material.anisotropyT = radial;
  material.anisotropyB = around;
  material.anisotropy *= isFace;
  material.alphaT = mix(pow2(material.roughness), 1.0, pow2(material.anisotropy));
}
#endif`;

const FRAGMENT_AO = /* glsl */ `
#include <aomap_fragment>
{
  // Flanks fall into shadow between the teeth; there is no real AO pass.
  float edge = clamp(abs(vPartPos.z) / uHalfDepth, 0.0, 1.0);
  float cavity = mix(mix(0.22, 1.0, edge * edge), 1.0, isFace);
  float occlusion = mix(1.0, cavity, uCavity);
  reflectedLight.indirectSpecular *= occlusion;
  reflectedLight.indirectDiffuse *= occlusion;
  reflectedLight.directSpecular *= mix(1.0, occlusion, 0.6);
}`;

const FRAGMENT_EMISSIVE = /* glsl */ `
#include <emissivemap_fragment>
totalEmissiveRadiance += uScanColor * exp(-abs(uScan - vWorldY) * 34.0) * 2.4;
totalEmissiveRadiance += diffuseColor.rgb * uGlow * (0.25 + 0.75 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.0));`;

type MetalOptions = {
  color: string;
  roughness: number;
  /** Strength of the turned-face glint. */
  brushed: number;
  /** Part radius and half depth in gear units, for heat and cavity shading. */
  radius: number;
  halfDepth: number;
  cavity?: number;
  temper?: number;
  heat?: number;
};

export type Metal = THREE.MeshPhysicalMaterial & { uniforms: MetalUniforms };

function metal(shared: SharedUniforms, o: MetalOptions): Metal {
  const material = new THREE.MeshPhysicalMaterial({
    color: o.color,
    metalness: 1,
    roughness: o.roughness,
    anisotropy: Math.max(0.01, o.brushed),
  }) as Metal;
  const own: MetalUniforms = {
    uHeat: { value: o.heat ?? 0 },
    uTemper: { value: o.temper ?? 0 },
    uGlow: { value: 0 },
  };
  const constants = {
    uRadius: { value: o.radius },
    uHalfDepth: { value: o.halfDepth },
    uCavity: { value: o.cavity ?? 1 },
  };
  material.uniforms = own;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own, constants);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", VERTEX_PARS)
      .replace("#include <begin_vertex>", VERTEX_MAIN);
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", FRAGMENT_PARS)
      .replace("#include <color_fragment>", FRAGMENT_COLOR)
      .replace("#include <roughnessmap_fragment>", FRAGMENT_ROUGHNESS)
      .replace("#include <emissivemap_fragment>", FRAGMENT_EMISSIVE)
      .replace("#include <lights_physical_fragment>", FRAGMENT_PHYSICAL)
      .replace("#include <aomap_fragment>", FRAGMENT_AO);
  };
  material.customProgramCacheKey = () => "machined-metal";
  return material;
}

/** Blueprint lines: drawn only above the scan, the mirror image of the metal. */
function drawingLine(shared: SharedUniforms, material: THREE.LineBasicMaterial) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying float vWorldY;\nvoid main() {")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWorldY = (modelMatrix * vec4(position, 1.0)).y;");
    shader.fragmentShader = shader.fragmentShader.replace(
      "void main() {",
      "varying float vWorldY;\nuniform float uScan;\nvoid main() {\n  if (vWorldY < uScan) discard;",
    );
  };
  material.customProgramCacheKey = () => "drawing-line";
  return material;
}

export type GearboxMaterials = ReturnType<typeof createMaterials>;

export function createMaterials() {
  const shared: SharedUniforms = {
    uScan: { value: 100 },
    uScanColor: { value: new THREE.Color("#ffd9a0") },
  };
  const planet = (temper: number) =>
    metal(shared, { color: "#c9cdd4", roughness: 0.27, brushed: 0.78, radius: 6.6, halfDepth: 1.7, temper, heat: 0.5 });

  const materials = {
    sun: metal(shared, { color: "#d9a441", roughness: 0.24, brushed: 0.8, radius: 12.6, halfDepth: 1.7 }),
    /** In PLANET_ANGLES order: engineering, data, ai, build. */
    planets: [planet(TEMPER.straw), planet(TEMPER.bronze), planet(TEMPER.violet), planet(TEMPER.blue)],
    ring: metal(shared, { color: "#9aa0a9", roughness: 0.3, brushed: 0.7, radius: 28.5, halfDepth: 1.7, temper: 0.8, heat: 0.12 }),
    housing: metal(shared, { color: "#5a616b", roughness: 0.34, brushed: 0.55, radius: 31.5, halfDepth: 3, cavity: 0.35 }),
    carrier: metal(shared, { color: "#666d77", roughness: 0.36, brushed: 0.82, radius: 21.5, halfDepth: 0.8, cavity: 0.5 }),
    bolt: metal(shared, { color: "#aab0b8", roughness: 0.26, brushed: 0.3, radius: 2, halfDepth: 1, cavity: 0 }),
    cross: metal(shared, { color: "#f0c46c", roughness: 0.2, brushed: 0.05, radius: 5, halfDepth: 0.4, cavity: 0 }),
    /** Dial graduations and numerals on the ring. */
    mark: new THREE.MeshBasicMaterial({ color: "#c9ced6", transparent: true, opacity: 0.75 }),
    /** Lit inlay on the highlighted ring segment. */
    inlay: new THREE.MeshBasicMaterial({
      color: "#ffcf87",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    line: drawingLine(shared, new THREE.LineBasicMaterial({ color: "#c9a35e", transparent: true, opacity: 0.85 })),
    /** Outline traced around the hovered part. */
    hoverLine: new THREE.LineBasicMaterial({ color: "#fff0d0", transparent: true, opacity: 0.9 }),
    centreLine: new THREE.LineDashedMaterial({
      color: "#9aa1ab",
      dashSize: 2.2,
      gapSize: 0.7,
      transparent: true,
      opacity: 0,
    }),
  };

  const dispose = () => {
    for (const m of Object.values(materials).flat()) m.dispose();
  };

  return { ...materials, shared, dispose };
}
