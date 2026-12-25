"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, events as createEvents, useThree } from "@react-three/fiber";
import { lazy, Suspense, useCallback, useEffect, useState, type ComponentProps } from "react";
import * as THREE from "three";
import { Backdrop } from "./Backdrop";
import { Director } from "./Director";
import { Gearbox } from "./Gearbox";
import { useGearboxStore } from "./gearboxStore";
import { useGearboxUi } from "./gearboxUi";
import { Studio } from "./Studio";

/** Postprocessing lives in its own chunk; phones and low-power devices never fetch it. */
const loadEffects = () => import("./Effects");
const Effects = lazy(loadEffects);

export type GearboxStageProps = {
  /** Phones and low-power devices: lower resolution, no postprocessing. */
  lowPower: boolean;
  /** Reduced motion: one still frame in the hero, redrawn only on change. */
  still: boolean;
  /** Called once the first frame is on screen. */
  onReady: () => void;
};

/** Page content the gearbox shouldn't react through. */
const CONTENT = "a, button, input, textarea, header, article, [data-ui], [role='dialog']";
const SCENE = "[data-scene], .chat-viewer";

type EventFactory = NonNullable<ComponentProps<typeof Canvas>["events"]>;

/**
 * The canvas sits behind the page, so pointer events come from <body>. A
 * pointer over page content, or over a section the gearbox isn't in, is
 * aimed off-screen so it hits nothing.
 */
const pageEvents: EventFactory = (store) => ({
  ...createEvents(store),
  compute(event, state) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target?.closest(SCENE) || target.closest(CONTENT)) state.pointer.set(9, 9);
    else {
      const r = state.gl.domElement.getBoundingClientRect();
      state.pointer.set(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1);
    }
    state.raycaster.setFromCamera(state.pointer, state.camera);
  },
});

/**
 * Compile every shader off the main thread (KHR_parallel_shader_compile)
 * before the first frame. Without this, the first render blocks while each
 * program links: about a second on a phone. With postprocessing (`composed`)
 * the scene is drawn untoned into a linear target, which needs different
 * programs, so compile it that way round.
 */
async function compileScene(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, composed: boolean) {
  if (!composed) {
    await gl.compileAsync(scene, camera);
    return;
  }
  await loadEffects();
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const { toneMapping } = gl;
  gl.toneMapping = THREE.NoToneMapping;
  gl.setRenderTarget(target);
  const compiling = gl.compileAsync(scene, camera);
  gl.setRenderTarget(null);
  gl.toneMapping = toneMapping;
  await compiling;
  target.dispose();
}

function Warmup({ composed, onWarm }: { composed: boolean; onWarm: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    // Dev only: React Strict Mode mounts the canvas twice, and compileAsync
    // keeps polling the discarded renderer's programs, flooding the console.
    if (process.env.NODE_ENV !== "production") {
      onWarm();
      return;
    }
    let cancelled = false;
    compileScene(gl, scene, camera, composed)
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) onWarm();
      });
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, composed, onWarm]);
  return null;
}

/** In demand mode (reduced motion), redraw whenever the store or the inspected part changes. */
function InvalidateOnChange() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    // A few frames, so values that settle over more than one get there.
    const redraw = () => invalidate(4);
    const a = useGearboxStore.subscribe(redraw);
    const b = useGearboxUi.subscribe(redraw);
    redraw();
    return () => {
      a();
      b();
    };
  }, [invalidate]);
  return null;
}

/** True while a section the gearbox plays in is on screen, or the chat is driving it. */
function useOnScreen(): boolean {
  const [inView, setInView] = useState(true);
  const chat = useGearboxStore((s) => s.controlledBy === "chat");
  useEffect(() => {
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setInView(visible.size > 0);
    });
    document.querySelectorAll("[data-scene]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return inView || chat;
}

/** Quality steps, best first. The monitor steps down until frames keep up with the screen. */
const TIERS = [
  // At least 1.5, even on 1x screens: hundreds of gear teeth need the extra samples.
  { min: 1.5, dpr: 1.75, effects: true, depth: true },
  { min: 1.25, dpr: 1.25, effects: true, depth: true },
  { min: 1, dpr: 1.25, effects: true, depth: false },
  { min: 1, dpr: 1, effects: false, depth: false },
] as const;
const LOWEST = TIERS[3];
const PHONE_DPR = [1.75, 1.5, 1.25, 1] as const;
/** Below this many frames a second, step down. */
const SMOOTH = 54;

export default function GearboxStage({ lowPower, still, onReady }: GearboxStageProps) {
  const onScreen = useOnScreen();
  const [warm, setWarm] = useState(false);
  const [tier, setTier] = useState(0);
  const onWarm = useCallback(() => setWarm(true), []);
  const quality = TIERS[tier] ?? LOWEST;
  const effects = !lowPower && !still && quality.effects;
  const maxDpr = lowPower ? (PHONE_DPR[tier] ?? 1) : quality.dpr;

  // Nothing renders until shaders are compiled, and nothing while covered by the reading sections.
  const frameloop = !warm || !onScreen ? "never" : still ? "demand" : "always";

  return (
    <Canvas
      frameloop={frameloop}
      dpr={[lowPower ? 1 : quality.min, maxDpr]}
      shadows={{ type: THREE.PCFShadowMap }}
      gl={{ antialias: !effects, alpha: false, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
      camera={{ fov: 24, near: 0.1, far: 80, position: [3, 2, 10], manual: true }}
      events={pageEvents}
      eventSource={document.body}
      style={{ pointerEvents: "none" }}
      onCreated={({ gl }) => {
        // getProgramParameter(LINK_STATUS) stalls until each shader links.
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
      }}
      // A tap or click on empty space closes the part details card.
      onPointerMissed={() => useGearboxUi.getState().setInspect(null)}
    >
      {still ? <InvalidateOnChange /> : (
        <PerformanceMonitor bounds={() => [SMOOTH, 1000]} onDecline={() => setTier((t) => Math.min(t + 1, TIERS.length - 1))} />
      )}
      <Suspense fallback={null}>
        <Director still={still} onFirstFrame={onReady} />
        <Backdrop />
        <Studio lowPower={lowPower} />
        <Gearbox reducedMotion={still} lowPower={lowPower} />
        {warm ? null : <Warmup composed={effects} onWarm={onWarm} />}
      </Suspense>
      {effects ? (
        <Suspense fallback={null}>
          <Effects depth={quality.depth} />
        </Suspense>
      ) : null}
    </Canvas>
  );
}
