import { PROJECT_IDS } from "@/content/projects";
import type { FocusTarget, GearboxMode } from "./gearboxStore";

/**
 * The camera film (CLAUDE.md 7.5). A "shot" is one framing of the gearbox.
 * Page elements carry `data-shot="name"`; as they scroll past the middle of
 * the screen the scene blends from one shot to the next, so scrolling plays
 * the film forwards and backwards. Native scrolling, nothing pinned.
 *
 * This file is plain data and maths: no three.js, no DOM.
 */

export type Shot = {
  /** What the camera looks at. Planets are followed as they orbit. */
  focus: FocusTarget;
  /** Camera direction from the target, in radians: around, then up. */
  az: number;
  el: number;
  /** Distance, as a multiple of the distance that fits the whole gearbox. */
  dist: number;
  /** Where the target sits on screen, -1..1 from centre (right, up). */
  ox: number;
  oy: number;
  /** 0 = assembled, 1 = fully exploded along the axis. */
  explode: number;
  /** The whole assembly turned about its axis, radians. Lines a ring segment up with its project. */
  roll: number;
  /**
   * Hold the followed planet at this angle around the sun (radians, 0 = right)
   * by turning the whole assembly against its orbit, instead of `roll`. The
   * gears still mesh and turn; the sun just never swings across the text.
   */
  hold?: number;
  rpm: number;
  mode: GearboxMode;
  /** How far the steel has been tempered, 0..1. */
  heat: number;
  /** Studio light level. */
  light: number;
  /** Strength of the binary rain behind the gearbox. */
  digits: number;
  /** Turns the studio lights around the model, radians. */
  studio: number;
  /** Lit themes only: how much further aside to stand, so dark text never lands on dark metal. */
  aside: number;
  /** Tint for the light pool. */
  accent: string;
};

const TAU = Math.PI * 2;
export const PROJECT_SPAN = TAU / PROJECT_IDS.length;

const BASE: Shot = {
  focus: "overview",
  az: 0.5,
  el: 0.2,
  dist: 1,
  ox: 0,
  oy: 0,
  explode: 0,
  roll: 0,
  rpm: 6,
  mode: "machined",
  heat: 0.5,
  light: 1,
  digits: 0,
  studio: 0,
  aside: 0,
  accent: "#e6b866",
};

type ShotPair = { wide: Shot; tall: Shot };
const shot = (wide: Partial<Shot>, tall: Partial<Shot> = {}): ShotPair => ({
  wide: { ...BASE, ...wide },
  tall: { ...BASE, ...wide, ...tall },
});

const part = (focus: FocusTarget, accent: string, wide: Partial<Shot>, tall: Partial<Shot> = {}) =>
  shot(
    { focus, accent, explode: 0.62, rpm: 2.5, heat: 1, ox: 0.4, dist: 0.46, ...wide },
    { ox: 0, oy: 0.34, dist: 0.5, aside: 0, hold: -Math.PI / 2, ...tall },
  );

/** Roll that turns project i's ring segment to face `toward` (radians, 0 = right). */
const rollFor = (i: number, toward: number) => (i + 0.5) * PROJECT_SPAN - Math.PI / 2 + toward;

export const SHOTS: Record<string, ShotPair> = {
  // Opening frame, before the lights come up: nose to the teeth.
  intro: shot(
    { focus: "engineering", az: 1.05, el: -0.12, dist: 0.3, ox: 0.2, light: 0, rpm: 26, studio: -2.2, digits: 0 },
    { ox: 0, oy: 0.3 },
  ),
  hero: shot(
    { az: -0.62, el: 0.2, dist: 0.9, ox: 0.5, oy: -0.02, digits: 1, aside: 0.24 },
    { az: -0.5, el: 0.24, dist: 1.0, ox: 0.12, oy: 0.44, aside: 0 },
  ),
  // Title card: down among the gears.
  projects: shot(
    { az: 0.62, el: 0.34, dist: 0.5, ox: 0.42, oy: 0.08, explode: 0.3, rpm: 10, studio: 1.1, accent: "#d9854f" },
    { ox: 0, oy: 0.46, dist: 0.66 },
  ),
  about: shot(
    { az: -1.08, el: 0.24, dist: 1.1, ox: 0.45, explode: 0.85, rpm: 3, studio: 0.6, accent: "#b98add" },
    { ox: 0, oy: 0.42, dist: 1.22 },
  ),
  "part-engineering": part("engineering", "#e6b866", { az: 0.55, el: 0.28, studio: 0.3, hold: 2.8 }),
  "part-data": part("data", "#e08d55", { az: -0.5, el: 0.1, studio: 1.2, hold: 3.6, ox: 0.46, aside: 0.16 }),
  "part-ai": part("ai", "#b98add", { az: 0.7, el: -0.25, studio: 2, hold: 2.5 }),
  "part-build": part("build", "#79aef0", { az: -0.35, el: 0.45, studio: 2.8, hold: 3.4, ox: 0.44 }),
  "part-sun": part("sun", "#e6b866", { az: 0.16, el: 0.08, dist: 0.62, explode: 0.35, rpm: 1.5, studio: 3.6 }, { dist: 0.66 }),
  "hands-on": shot(
    { az: -0.55, el: 0.3, dist: 1.04, ox: 0.6, rpm: 0, mode: "blueprint", studio: 4 },
    { ox: 0.1, oy: 0.5, dist: 1.05 },
  ),
  contact: shot({ az: 0.5, el: 0.5, dist: 0.86, ox: 0.72, oy: 0.06, rpm: 3, studio: 5 }, { ox: 0.1, oy: 0.55, dist: 1 }),
  // Closing frame: face on, the cross at the centre of everything.
  finale: shot(
    { focus: "sun", az: 0, el: 0, dist: 0.98, ox: 0, oy: 0.36, rpm: 1.5, heat: 0.25, studio: 6.2 },
    { oy: 0.32, dist: 1.02 },
  ),
};

for (const [i, id] of PROJECT_IDS.entries()) {
  // Wide: the ring is a dial at the left edge, pointing at the project beside it.
  // Tall: it hangs from the top of the screen, pointing down.
  SHOTS[`project-${id}`] = shot(
    { focus: "ring", az: 0.2, el: 0.1, dist: 0.66, ox: -1.14, oy: 0, roll: rollFor(i, 0.12), rpm: 3, heat: 0.7, studio: 1.4 + i * 0.35, accent: "#d9854f" },
    { ox: 0, oy: 1, dist: 0.95, roll: rollFor(i, -Math.PI / 2), light: 0.7 },
  );
}

/** Framings for the chat's `focus` action, centred in the viewer. */
export const CHAT_SHOTS: Record<FocusTarget, Partial<Shot>> = {
  overview: { az: -0.6, el: 0.22, dist: 1.02 },
  ring: { az: 0, el: 0, dist: 1.15 },
  sun: { az: 0.2, el: 0.12, dist: 0.6 },
  engineering: { az: 0.5, el: 0.28, dist: 0.5 },
  data: { az: -0.6, el: 0.15, dist: 0.5 },
  ai: { az: 0.7, el: -0.2, dist: 0.5 },
  build: { az: -0.35, el: 0.45, dist: 0.5 },
};

export const getShot = (name: string, tall: boolean): Shot | null => {
  const pair = SHOTS[name];
  return pair ? (tall ? pair.tall : pair.wide) : null;
};
export const chatShot = (focus: FocusTarget): Shot => ({ ...BASE, focus, heat: 0.8, studio: 0.8, ...CHAT_SHOTS[focus] });

/** The staged, side-by-side layout needs a wide landscape window; must match the CSS `wide` variant. */
export const isTall = (width: number, height: number) => width < 1024 || width < height;

/** One `data-shot` element: the range of scroll (at mid-screen, in page px) it holds the frame for. */
export type Mark = { name: string; from: number; to: number };

/** Where a mark holds: a short element near its middle, a tall one for most of its length. */
export function holdRange(top: number, height: number, viewport: number): { from: number; to: number } {
  const inset = Math.min(height / 2, viewport * 0.42);
  return { from: top + inset, to: top + height - inset };
}

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** The two shots either side of a scroll position and how far between them it is. */
export function cueAt(marks: readonly Mark[], y: number): { a: string; b: string; t: number; nearest: string } | null {
  const first = marks[0];
  if (!first) return null;
  let previous = first;
  for (const mark of marks) {
    if (y < mark.from) {
      const gap = mark.from - previous.to;
      const raw = gap > 0 ? Math.min(1, Math.max(0, (y - previous.to) / gap)) : 1;
      return { a: previous.name, b: mark.name, t: ease(raw), nearest: raw < 0.5 ? previous.name : mark.name };
    }
    previous = mark;
  }
  return { a: previous.name, b: previous.name, t: 0, nearest: previous.name };
}

/** Live values the scene renders from, written once per frame by the Director. */
export const film = {
  /** Reduced motion: one still frame, no idle movement. */
  still: false,
  now: {
    explode: 0,
    roll: 0,
    rpm: 0,
    heat: 0.5,
    light: 0,
    digits: 0,
    accent: BASE.accent,
    /** The model's centre on screen, 0..1 from bottom left. */
    sx: 0.5,
    sy: 0.5,
  },
};
