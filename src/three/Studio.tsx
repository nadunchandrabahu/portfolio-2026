"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useEffectsKey, type EffectsKey } from "@/lib/theme";
import { ACESFilmicToneMapping, NeutralToneMapping, NoToneMapping, type SpotLight } from "three";
import { film } from "./film";
import { EXPOSURE, isFilmic } from "./toneMapping";

/**
 * The photo studio (CLAUDE.md 7.3): a dark room with a few hard-edged strip
 * lights, all procedural Lightformers (no HDR download, no CDN). Metal only
 * looks like metal when it has something bright and something black to
 * reflect. The Director turns the whole set as the film plays.
 */

type Rig = { fill: number; key: string; keyPower: number; rim: string; rimPower: number; top: number; room: string; spot: number };

const RIGS: Record<EffectsKey, Rig> = {
  dark: { fill: 1.5, key: "#ffe6c4", keyPower: 11, rim: "#cfe0fa", rimPower: 9, top: 4.5, room: "#0b0c0f", spot: 90 },
  light: { fill: 1.7, key: "#ffffff", keyPower: 7, rim: "#dbe8ff", rimPower: 5, top: 4, room: "#5b636c", spot: 60 },
  rain: { fill: 1.4, key: "#d6e0ea", keyPower: 6, rim: "#b4cbe8", rimPower: 8, top: 3.2, room: "#10151a", spot: 40 },
  "light rain": { fill: 1.3, key: "#eaf1f8", keyPower: 4.5, rim: "#b4c9e6", rimPower: 5, top: 2.8, room: "#464e57", spot: 30 },
};

export function Studio({ lowPower }: { lowPower: boolean }) {
  const theme = useEffectsKey();
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const rig = RIGS[theme];
  const spot = useRef<SpotLight>(null);
  // The set renders once; a new theme rebuilds it, then redraw.
  /* eslint-disable react-hooks/immutability -- the renderer is configured from outside React by design. */
  useEffect(() => {
    // With effects on, the composer sets this to "none" and applies the curve itself.
    if (gl.toneMapping !== NoToneMapping) gl.toneMapping = isFilmic(theme) ? ACESFilmicToneMapping : NeutralToneMapping;
    gl.toneMappingExposure = EXPOSURE;
    invalidate();
  }, [theme, gl, invalidate]);
  /* eslint-enable react-hooks/immutability */
  useFrame(() => {
    if (spot.current) spot.current.intensity = rig.spot * film.now.light;
  });

  return (
    <>
      <Environment key={theme} resolution={lowPower ? 256 : 512} frames={1}>
        <color attach="background" args={[rig.room]} />
        {/* Broad, dim card in front, so faces square to the camera never go black. */}
        <Lightformer form="rect" intensity={rig.fill} color="#e9edf3" position={[-3, 3, 9]} scale={[9, 5, 1]} target={[0, 0, 0]} />
        {/* Warm key: a tall strip, front right. */}
        <Lightformer form="rect" intensity={rig.keyPower} color={rig.key} position={[7, 2.5, 4.5]} scale={[1.1, 9, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={rig.keyPower * 0.45} color={rig.key} position={[5, -1, 7]} scale={[0.35, 7, 1]} target={[0, 0, 0]} />
        {/* Cool rim: two strips behind left. */}
        <Lightformer form="rect" intensity={rig.rimPower} color={rig.rim} position={[-7, 1, 1.5]} scale={[0.9, 10, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={rig.rimPower * 0.7} color={rig.rim} position={[-4, 2, -7]} scale={[2, 9, 1]} target={[0, 0, 0]} />
        {/* Overhead softbox and a low bounce. */}
        <Lightformer form="rect" intensity={rig.top} color="#ffffff" position={[0, 8, 2]} scale={[10, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={rig.top * 0.35} color={rig.key} position={[1, -7, 3]} scale={[9, 1.4, 1]} target={[0, 0, 0]} />
      </Environment>
      {/* One real light, for cast shadows between the parts. */}
      <spotLight
        ref={spot}
        position={[4.2, 5.2, 7]}
        angle={0.5}
        penumbra={1}
        decay={2}
        color={rig.key}
        castShadow
        shadow-mapSize={lowPower ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        shadow-radius={5}
        shadow-camera-near={3}
        shadow-camera-far={16}
      />
    </>
  );
}
