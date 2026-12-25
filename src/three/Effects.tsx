"use client";

import { Bloom, DepthOfField, EffectComposer, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useFrame } from "@react-three/fiber";
import { ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { useRef } from "react";
import { Vector3 } from "three";
import { anchors } from "./Gearbox";
import { useEffectsKey } from "@/lib/theme";
import { useGearboxStore } from "./gearboxStore";
import { isFilmic } from "./toneMapping";

/**
 * The lens (CLAUDE.md 3): shallow focus on whatever the camera is following, a
 * light bloom on the brightest glints, a vignette and SMAA. Its own chunk, so
 * phones never load it. The composer turns off renderer tone mapping, so the
 * same curve is applied here.
 */
export default function Effects({ depth }: { depth: boolean }) {
  const theme = useEffectsKey();
  const dof = useRef<DepthOfFieldEffect>(null);
  const focus = useRef(new Vector3());
  useFrame((_, delta) => {
    const effect = dof.current;
    if (!effect) return;
    focus.current.lerp(anchors[useGearboxStore.getState().focus], 1 - Math.exp(-5 * Math.min(delta, 0.05)));
    effect.target = focus.current;
  });
  return (
    <EffectComposer multisampling={0}>
      {depth ? <DepthOfField ref={dof} worldFocusRange={4.5} bokehScale={2.6} resolutionScale={0.5} /> : <></>}
      <Bloom luminanceThreshold={1} luminanceSmoothing={0.3} intensity={0.55} radius={0.7} mipmapBlur />
      <Vignette offset={0.28} darkness={isFilmic(theme) ? 0.42 : 0.12} />
      <ToneMapping mode={isFilmic(theme) ? ToneMappingMode.ACES_FILMIC : ToneMappingMode.NEUTRAL} />
      <SMAA />
    </EffectComposer>
  );
}
