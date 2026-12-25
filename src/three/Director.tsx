"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { damp, damp3 } from "maath/easing";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { ProjectId } from "@/content/projects";
import { useEffectsKey, type EffectsKey } from "@/lib/theme";
import { chatShot, cueAt, film, getShot, holdRange, isTall, type Mark, type Shot } from "./film";
import { anchors, ASSEMBLY_RADIUS, orbit } from "./Gearbox";
import { PLANET_ANGLES } from "./gearGeometry";
import { useGearboxStore } from "./gearboxStore";
import { useGearboxUi } from "./gearboxUi";

/**
 * Drives the camera and the scene's state (CLAUDE.md 7.5), every frame:
 * scroll position → two shots and a blend (film.ts) → damped camera. While
 * the chat has control, the store's state picks the shot instead and the
 * canvas is lifted out of the page into the chat's viewer.
 */

const INTRO_SECONDS = 2.8;

/** Studio strength per lighting effect. */
const ENV_GAIN: Record<EffectsKey, number> = { dark: 1, light: 1.5, rain: 0.8, "light rain": 1.15 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - t) ** 4;

/** Distance at which a sphere of `radius` fits the view, also in narrow (portrait) frames. */
function fitDistance(radius: number, camera: THREE.PerspectiveCamera): number {
  const v = THREE.MathUtils.degToRad(camera.fov);
  const h = 2 * Math.atan(Math.tan(v / 2) * camera.aspect);
  return radius / Math.sin(Math.min(v, h) / 2);
}

const NUMERIC = ["az", "el", "dist", "ox", "oy", "explode", "roll", "rpm", "heat", "light", "digits", "studio", "aside"] as const;
type Numeric = Record<(typeof NUMERIC)[number], number>;

type Framing = Numeric & { target: THREE.Vector3; accent: string };

const TAU = Math.PI * 2;
/** `angle`, plus or minus whole turns, as close to `to` as it gets. */
const nearestTurn = (angle: number, to: number) => angle + Math.round((to - angle) / TAU) * TAU;

/** Planets in PLANET_ANGLES order. */
const PLANETS = ["engineering", "data", "ai", "build"];

function rollOf(shot: Shot): number {
  if (shot.hold === undefined) return shot.roll;
  return shot.hold - orbit.angle - (PLANET_ANGLES[PLANETS.indexOf(shot.focus)] ?? 0);
}

function blend(a: Shot, b: Shot, t: number, out: Framing) {
  for (const key of NUMERIC) out[key] = lerp(a[key], b[key], t);
  const roll = rollOf(a);
  out.roll = lerp(roll, nearestTurn(rollOf(b), roll), t);
  out.target.copy(anchors[a.focus]).lerp(anchors[b.focus], t);
  out.accent = t < 0.5 ? a.accent : b.accent;
}

const framing = (): Framing => ({
  ...(Object.fromEntries(NUMERIC.map((k) => [k, 0])) as Numeric),
  target: new THREE.Vector3(),
  accent: "#e6b866",
});

export function Director({ still, onFirstFrame }: { still: boolean; onFirstFrame: () => void }) {
  const theme = useEffectsKey();
  const get = useThree((s) => s.get);
  const d = useRef({
    marks: [] as Mark[],
    nearest: "",
    section: "",
    want: framing(),
    show: framing(),
    /** Seconds into the opening move; past INTRO_SECONDS once it's over or skipped. */
    intro: 0,
    started: false,
    chat: false,
    px: 0,
    py: 0,
  });

  useEffect(() => {
    film.still = still;
    if (still) return;
    const state = d.current;
    const root = document.documentElement;
    const store = useGearboxStore.getState;

    const measure = () => {
      state.marks = [...document.querySelectorAll<HTMLElement>("[data-shot]")]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { name: el.dataset.shot ?? "", ...holdRange(r.top + window.scrollY, r.height, window.innerHeight) };
        })
        .filter((m) => getShot(m.name, false))
        .sort((a, b) => a.from - b.from);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    window.addEventListener("resize", measure);

    // Someone arriving part-way down the page skips the opening move.
    if (window.scrollY > window.innerHeight * 0.3) state.intro = INTRO_SECONDS;

    // The chat letting go hands the store back to whatever is on screen.
    const unsubscribe = useGearboxStore.subscribe((s, prev) => {
      if (s.controlledBy === "scroll" && prev.controlledBy === "chat") state.nearest = "";
    });

    const fine = window.matchMedia("(pointer: fine)").matches;
    const onMove = (e: PointerEvent) => {
      state.px = (e.clientX / window.innerWidth) * 2 - 1;
      state.py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    if (fine) window.addEventListener("pointermove", onMove, { passive: true });

    root.dataset.gearboxStage = "hero";
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onMove);
      unsubscribe();
      delete root.dataset.gearboxStage;
      store().releaseToScroll();
    };
  }, [still, get]);

  /** Keep the store in step with the film, so the chat takes over from what's on screen. */
  const enter = (name: string, shot: Shot) => {
    const state = d.current;
    if (state.nearest === name) return;
    state.nearest = name;
    const project = name.startsWith("project-") ? (name.slice(8) as ProjectId) : null;
    useGearboxStore.getState().apply(
      { focus: shot.focus, explode: shot.explode, mode: shot.mode, rpm: shot.rpm, highlightProject: project, callouts: "none" },
      "scroll",
    );
    const el = document.querySelector(`[data-shot="${name}"]`);
    const section = el?.closest<HTMLElement>("[data-scene]")?.dataset.scene ?? "";
    if (section !== state.section) {
      state.section = section;
      document.documentElement.dataset.gearboxStage = section;
      useGearboxUi.getState().resetView();
    }
  };

  useFrame((root, rawDelta) => {
    const state = d.current;
    const { size, gl, scene } = root;
    const camera = root.camera as THREE.PerspectiveCamera;
    const dt = Math.min(rawDelta, 1 / 20);
    const lit = theme.startsWith("light");
    const store = useGearboxStore.getState();
    const chat = store.controlledBy === "chat";
    const slot = chat && !still ? document.querySelector("[data-gearbox-slot='chat']")?.getBoundingClientRect() : null;
    const rect = slot && slot.width > 40 ? slot : { x: 0, y: 0, width: size.width, height: size.height };
    const tall = isTall(window.innerWidth, window.innerHeight);
    const { want, show } = state;

    if (chat) {
      const shot = chatShot(store.focus);
      // Still mode keeps the hero's framing on screen, so the model stays clear of the text.
      const base = still ? getShot("hero", tall) : null;
      blend(shot, shot, 0, want);
      want.explode = store.explode;
      want.rpm = store.rpm;
      if (base) {
        want.ox = base.ox;
        want.oy = base.oy;
      }
      // Pull back to keep an exploded assembly in frame.
      if (store.focus === "overview") {
        want.dist *= 1 + store.explode * 0.3;
        want.az -= store.explode * 0.45;
      }
      state.intro = INTRO_SECONDS;
    } else {
      const cue = still
        ? { a: "hero", b: "hero", t: 0, nearest: "hero" }
        : cueAt(state.marks, window.scrollY + window.innerHeight / 2);
      const a = getShot(cue?.a ?? "hero", tall);
      const b = getShot(cue?.b ?? "hero", tall);
      if (!a || !b) return;
      blend(a, b, cue?.t ?? 0, want);
      if (cue && !still) {
        const nearest = getShot(cue.nearest, tall);
        if (nearest) enter(cue.nearest, nearest);
      }
      if (!still && state.intro < INTRO_SECONDS) {
        // Real time, so slow first frames shorten the move instead of stretching it.
        state.intro += Math.min(rawDelta, 0.25);
        const opening = getShot("intro", tall);
        const t = Math.min(1, state.intro / INTRO_SECONDS);
        if (opening) {
          const k = 1 - easeOut(t);
          const from = framing();
          blend(opening, opening, 0, from);
          for (const key of NUMERIC) want[key] = lerp(want[key], from[key], k);
          want.target.lerp(from.target, k);
          want.light = Math.min(1, state.intro / 1.6) ** 2;
        }
      }
    }

    // Damp toward the wanted framing: scrubbing feels weighted, chat moves glide.
    const cut = still || !state.started || chat !== state.chat;
    want.roll = nearestTurn(want.roll, show.roll);
    const smooth = chat ? 0.45 : 0.16;
    for (const key of NUMERIC) {
      if (cut) show[key] = want[key];
      else damp(show, key, want[key], smooth, dt);
    }
    if (cut) show.target.copy(want.target);
    else damp3(show.target, want.target, smooth, dt);
    state.chat = chat;

    // The camera's own drift with the pointer, and a slow breath.
    const time = still ? 0 : root.clock.elapsedTime;
    const az = show.az + (still || chat ? 0 : state.px * 0.07) + Math.sin(time * 0.17) * 0.02;
    const el = show.el + (still || chat ? 0 : state.py * 0.045);

    camera.aspect = rect.width / rect.height;
    camera.setViewOffset(
      rect.width,
      rect.height,
      -rect.x - ((show.ox + (lit ? show.aside : 0)) * rect.width) / 2,
      -rect.y + (show.oy * rect.height) / 2,
      size.width,
      size.height,
    );
    const distance = fitDistance(ASSEMBLY_RADIUS, camera) * show.dist;
    camera.position
      .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      .multiplyScalar(distance)
      .add(show.target);
    camera.lookAt(show.target);

    const { now } = film;
    now.explode = show.explode;
    now.roll = show.roll;
    now.rpm = show.rpm;
    now.heat = show.heat;
    now.light = show.light;
    now.digits = show.digits;
    now.accent = want.accent;
    now.sx = (rect.x + (rect.width * (1 + show.ox)) / 2) / size.width;
    now.sy = 1 - (rect.y + (rect.height * (1 - show.oy)) / 2) / size.height;

    scene.environmentIntensity = show.light * ENV_GAIN[theme];
    scene.environmentRotation.set(0, show.studio + Math.sin(time * 0.11) * 0.25, 0);

    // In the viewer, the canvas is lifted over the page and clipped to the frame.
    const stage = gl.domElement.closest<HTMLElement>(".gearbox-stage");
    if (stage) {
      const frame = slot?.width ? document.querySelector(".chat-viewer")?.getBoundingClientRect() : null;
      if (frame) {
        stage.dataset.lifted = "";
        stage.style.clipPath = `inset(${frame.top + 1}px ${size.width - frame.right + 1}px ${size.height - frame.bottom + 1}px ${frame.left + 1}px round 10px)`;
      } else if ("lifted" in stage.dataset) {
        delete stage.dataset.lifted;
        stage.style.clipPath = "";
      }
    }

    if (!state.started) {
      state.started = true;
      requestAnimationFrame(onFirstFrame);
    }
  }, -1);

  return null;
}
