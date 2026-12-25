import * as THREE from "three";
import type { EffectsKey } from "@/lib/theme";

/**
 * One tone curve per lighting. In the dark, ACES: deep blacks and highlights
 * that roll off like film. With the lights on, Neutral, which leaves a pale
 * background the colour it was asked to be.
 */
export const isFilmic = (theme: EffectsKey) => !theme.startsWith("light");
export const EXPOSURE = 1.15;

// The same ACES fit as three's tonemapping_pars_fragment (row-major here).
const INPUT = new THREE.Matrix3(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777);
const OUTPUT = new THREE.Matrix3(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602);
const fit = (v: number) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);

/** The scene colour that comes out of the tone curve as `target` (a page background). */
export function untone(target: THREE.Color, theme: EffectsKey, out: THREE.Color): THREE.Color {
  if (!isFilmic(theme)) return out.setRGB((target.r + 0.04) / EXPOSURE, (target.g + 0.04) / EXPOSURE, (target.b + 0.04) / EXPOSURE);
  const v = new THREE.Vector3();
  out.copy(target);
  for (let i = 0; i < 60; i++) {
    v.set(out.r, out.g, out.b).multiplyScalar(EXPOSURE / 0.6).applyMatrix3(INPUT);
    v.set(fit(v.x), fit(v.y), fit(v.z)).applyMatrix3(OUTPUT);
    out.r = Math.max(0, out.r + (target.r - v.x) * 0.5);
    out.g = Math.max(0, out.g + (target.g - v.y) * 0.5);
    out.b = Math.max(0, out.b + (target.b - v.z) * 0.5);
  }
  return out;
}
