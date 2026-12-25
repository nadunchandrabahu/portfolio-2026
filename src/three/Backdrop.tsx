"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useEffectsKey, type EffectsKey } from "@/lib/theme";
import { film } from "./film";
import { untone } from "./toneMapping";

/**
 * What the gearbox hangs in front of: a dark room with one soft pool of light
 * behind the model, and (in the hero) the faint binary rain, now part of the
 * scene so it sits behind the metal and blurs with depth. One full-screen
 * triangle, drawn first.
 */

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
varying vec2 vUv;
uniform vec2 uResolution;
uniform vec2 uCentre;
uniform vec3 uBase;
uniform vec3 uPool;
uniform vec3 uDigit;
uniform float uTime;
uniform float uReveal;
uniform float uRain;
uniform float uCell;
uniform sampler2D uGlyphs;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 px = vUv * uResolution;
  vec2 q = (vUv - uCentre) * vec2(uResolution.x / uResolution.y, 1.0);
  float d = length(q);
  float pool = exp(-d * d * 2.6);
  // A shaft of light from the upper left, crossing behind the model.
  float shaft = exp(-pow(abs(q.x * 0.82 + q.y * 0.57 + 0.12), 1.4) * 5.0) * smoothstep(-0.9, 0.9, q.y - q.x * 0.4);
  float corner = length((vUv - 0.5) * vec2(1.15, 1.0));
  float falloff = 1.0 - smoothstep(0.25, 0.72, corner) * 0.85;
  vec3 color = uBase + uPool * (pool * 0.62 + shaft * 0.3) * falloff * uReveal;

  if (uRain > 0.003) {
    vec2 cell = floor(px / uCell);
    vec2 inner = fract(px / uCell);
    float column = hash(vec2(cell.x, 3.0));
    float speed = 0.05 + 0.11 * hash(vec2(cell.x, 9.0));
    float rows = uResolution.y / uCell;
    float head = fract(cell.y / rows * 0.8 + uTime * speed + column);
    float trail = pow(1.0 - head, 5.0) * step(0.42, hash(vec2(cell.x, 5.0)));
    float bit = step(0.5, hash(cell + floor(uTime * (0.4 + column))));
    float glyph = texture2D(uGlyphs, vec2((inner.x + bit) * 0.5, inner.y)).r;
    color += uDigit * glyph * trail * uRain * smoothstep(0.95, 0.2, d) * uReveal;
  }

  // Dither, so the dark gradient never bands.
  color += (hash(px + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

type Room = { base: string; pool: string; digit: string; rain: number };
/** `base` matches --graphite for each lighting; the pool of light is added on top. */
const ROOMS: Record<EffectsKey, Room> = {
  dark: { base: "#07080a", pool: "#3d434e", digit: "#3f9a6c", rain: 0.34 },
  rain: { base: "#12161b", pool: "#36414d", digit: "#5a8f7c", rain: 0.26 },
  light: { base: "#dfe4e9", pool: "#5a5f66", digit: "#ffffff", rain: 0 },
  "light rain": { base: "#c2cad2", pool: "#3b434b", digit: "#ffffff", rain: 0 },
};
const ACCENT = new THREE.Color();

function glyphTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = "#fff";
    ctx.font = "500 46px ui-monospace, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("0", 32, 34);
    ctx.fillText("1", 96, 34);
  }
  return new THREE.CanvasTexture(canvas);
}

export function Backdrop() {
  const theme = useEffectsKey();
  const invalidate = useThree((s) => s.invalidate);
  const { mesh, uniforms, dispose } = useMemo(() => {
    const glyphs = glyphTexture();
    const uniforms = {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uCentre: { value: new THREE.Vector2(0.5, 0.5) },
      uBase: { value: new THREE.Color() },
      uPool: { value: new THREE.Color() },
      uDigit: { value: new THREE.Color() },
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uRain: { value: 0 },
      uCell: { value: 15 },
      uGlyphs: { value: glyphs },
    };
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthWrite: false, depthTest: false });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = -10;
    mesh.raycast = () => undefined;
    return {
      mesh,
      uniforms,
      dispose: () => {
        glyphs.dispose();
        geometry.dispose();
        material.dispose();
      },
    };
  }, []);
  useEffect(() => dispose, [dispose]);

  /* eslint-disable react-hooks/immutability -- uniforms are mutated outside React render by design. */
  useEffect(() => {
    // `base` is the page background, so undo what the tone curve will do to it.
    untone(new THREE.Color(ROOMS[theme].base), theme, uniforms.uBase.value);
    uniforms.uDigit.value.set(ROOMS[theme].digit);
    invalidate();
  }, [theme, uniforms, invalidate]);

  useFrame((state) => {
    const room = ROOMS[theme];
    uniforms.uResolution.value.set(state.size.width, state.size.height);
    uniforms.uCentre.value.set(film.now.sx, film.now.sy);
    uniforms.uTime.value = film.still ? 4 : state.clock.elapsedTime;
    uniforms.uReveal.value = film.now.light;
    uniforms.uRain.value = room.rain * film.now.digits;
    // The pool picks up a little of the current temper colour.
    uniforms.uPool.value.set(room.pool).lerp(ACCENT.set(film.now.accent), theme.startsWith("light") ? 0 : 0.035);
  });
  /* eslint-enable react-hooks/immutability */

  return <primitive object={mesh} />;
}
