import * as THREE from "three";

/**
 * Procedural double-helical (herringbone) involute gears (CLAUDE.md 7.2).
 *
 * Module 2/3, 20° pressure angle. Sun Z=36, planets Z=18, ring Z=72 internal:
 * 36 + 2·18 = 72 and (36 + 72) / 4 = 27, so four equally spaced planets mesh.
 * Pitch radii 12, 6, 24; sun–planet centre distance 18.
 *
 * Gears lie in the XY plane and are extruded along +Z.
 */

export const MODULE = 2 / 3;
export const PRESSURE_ANGLE = (20 * Math.PI) / 180;
export const FACE_WIDTH = 3.4;
export const BEVEL = 0.16;

export const TEETH = { sun: 36, planet: 18, ring: 72 } as const;
export const CENTRE_DISTANCE = ((TEETH.sun + TEETH.planet) * MODULE) / 2; // 18
/** The toothed ring; the turned housing continues out to HOUSING_RADIUS. */
export const RING_OUTER_RADIUS = 28.5;
export const HOUSING_RADIUS = 31.5;
export const CARRIER_RADIUS = 21.5;
export const CARRIER_THICKNESS = 1.6;

/** Sun bore: wide enough to see the cross on the centre boss behind it. */
export const SUN_BORE_RADIUS = 4.6;
/** Stationary centre boss in the carrier's centre hole; carries the cross. */
export const CROSS_DISC_RADIUS = 4.25;
const CARRIER_CENTRE_HOLE = CROSS_DISC_RADIUS + 0.15;
export const CROSS_DEPTH = 0.5;

/** Planet positions on the carrier (radians). */
export const PLANET_ANGLES = [0, 0.5, 1, 1.5].map((t) => t * Math.PI);

/**
 * Initial tooth phases so everything meshes at t = 0. Sun and ring teeth are
 * centred on 0 rad (and on every multiple of 90°). Each planet needs a gap
 * facing both of them, so its outline is offset by half a tooth pitch and the
 * planet starts turned to its own angle on the carrier (PLANET_ANGLES).
 */
export const PHASE = { sun: 0, planet: Math.PI / TEETH.planet, ring: 0 } as const;

/** Tooth lead of the herringbone at the middle of the face, as arc length at the pitch circle. */
const HELIX_ADVANCE = 0.85;

const inv = (a: number) => Math.tan(a) - a;

const pitchRadius = (z: number) => (MODULE * z) / 2;
const baseRadius = (z: number) => pitchRadius(z) * Math.cos(PRESSURE_ANGLE);

/** Small backlash so meshing flanks never touch or z-fight (radians at radius r). */
const backlash = (r: number) => (0.06 * MODULE) / r;

function polar(r: number, a: number): THREE.Vector2 {
  return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a));
}

function arc(points: THREE.Vector2[], r: number, from: number, to: number, steps: number) {
  for (let i = 1; i < steps; i++) points.push(polar(r, from + ((to - from) * i) / steps));
}

/** Half the angular thickness of an external tooth at radius r. */
function externalHalfAngle(z: number, r: number): number {
  const rb = baseRadius(z);
  const alpha = Math.acos(Math.min(1, rb / Math.max(r, rb)));
  return Math.PI / (2 * z) + inv(PRESSURE_ANGLE) - inv(alpha) - backlash(r);
}

/** Half the angular thickness of an internal (ring) tooth at radius r. */
function internalHalfAngle(z: number, r: number): number {
  const rb = baseRadius(z);
  const alpha = Math.acos(Math.min(1, rb / Math.max(r, rb)));
  return Math.PI / (2 * z) - inv(PRESSURE_ANGLE) + inv(alpha) - backlash(r);
}

/** Involute samples per flank. Five is visually smooth at this scale. */
const FLANK_STEPS = 4;

/** Closed outline of an external gear, counter-clockwise. */
export function externalOutline(z: number, phase = 0): THREE.Vector2[] {
  const rp = pitchRadius(z);
  const rb = baseRadius(z);
  const ra = rp + MODULE;
  const rf = rp - 1.25 * MODULE;
  const rStart = Math.max(rb, rf);
  const pitch = (2 * Math.PI) / z;
  const radii = Array.from(
    { length: FLANK_STEPS + 1 },
    (_, i) => rStart + ((ra - rStart) * i) / FLANK_STEPS,
  );
  const points: THREE.Vector2[] = [];

  for (let k = 0; k < z; k++) {
    const a = phase + k * pitch;
    const rootHalf = externalHalfAngle(z, rStart);
    // Left flank: radial from the root circle up to the base circle, then involute.
    if (rf < rb) points.push(polar(rf, a - rootHalf));
    for (const r of radii) points.push(polar(r, a - externalHalfAngle(z, r)));
    const tipHalf = externalHalfAngle(z, ra);
    arc(points, ra, a - tipHalf, a + tipHalf, 3);
    for (const r of [...radii].reverse()) points.push(polar(r, a + externalHalfAngle(z, r)));
    if (rf < rb) points.push(polar(rf, a + rootHalf));
    // Root land to the next tooth.
    arc(points, rf, a + rootHalf, a + pitch - rootHalf, 3);
  }
  return points;
}

/** Closed outline of an internal gear's toothed bore, counter-clockwise. */
export function internalOutline(z: number, phase = 0): THREE.Vector2[] {
  const rp = pitchRadius(z);
  const ra = rp - MODULE; // tips point inward
  const rf = rp + 1.25 * MODULE;
  const pitch = (2 * Math.PI) / z;
  const radii = Array.from({ length: FLANK_STEPS + 1 }, (_, i) => rf - ((rf - ra) * i) / FLANK_STEPS);
  const points: THREE.Vector2[] = [];

  for (let k = 0; k < z; k++) {
    const a = phase + k * pitch;
    for (const r of radii) points.push(polar(r, a - internalHalfAngle(z, r)));
    const tipHalf = internalHalfAngle(z, ra);
    arc(points, ra, a - tipHalf, a + tipHalf, 2);
    for (const r of [...radii].reverse()) points.push(polar(r, a + internalHalfAngle(z, r)));
    const rootHalf = internalHalfAngle(z, rf);
    arc(points, rf, a + rootHalf, a + pitch - rootHalf, 2);
  }
  return points;
}

function circlePath(r: number, cx = 0, cy = 0): THREE.Path {
  const path = new THREE.Path();
  path.absarc(cx, cy, r, 0, Math.PI * 2, false);
  return path;
}

/** Bore with a rectangular keyway notch at 12 o'clock. */
function keyedBore(r: number, keyWidth: number, keyDepth: number): THREE.Path {
  const half = Math.asin(keyWidth / 2 / r);
  const top = Math.PI / 2;
  const points: THREE.Vector2[] = [];
  const steps = 40;
  // Around the bore from just right of the key, the long way, to just left of it.
  for (let i = 0; i <= steps; i++) {
    points.push(polar(r, top + half + ((Math.PI * 2 - 2 * half) * i) / steps));
  }
  points.push(new THREE.Vector2(keyWidth / 2, r + keyDepth));
  points.push(new THREE.Vector2(-keyWidth / 2, r + keyDepth));
  return new THREE.Path(points);
}

const CURVE_SEGMENTS = 48;
/** Smooth across facets up to this angle, so flanks and bores shade as curves and chamfers stay crisp. */
const CREASE = THREE.MathUtils.degToRad(24);

/**
 * Extrude a profile along +Z with a single-step chamfer, centred on z = 0 so
 * explode offsets are symmetric.
 */
/**
 * Smooth normals across edges softer than CREASE, hard edges everywhere else.
 * Same result as three's toCreasedNormals, but it finds shared corners with
 * integer keys instead of building a string per corner, which matters on a
 * phone: the gears have tens of thousands of them.
 */
function creased(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const geometry = source.index ? source.toNonIndexed() : source;
  const p = geometry.getAttribute("position").array;
  const count = p.length / 3;
  const faces = new Float32Array(count);
  for (let i = 0; i < p.length; i += 9) {
    const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0] = p.subarray(i, i + 9);
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const length = Math.hypot(nx, ny, nz) || 1;
    const f = i / 3;
    faces[f] = nx / length;
    faces[f + 1] = ny / length;
    faces[f + 2] = nz / length;
  }
  // Corners in the same place, as linked lists.
  const last = new Map<number, number>();
  const previous = new Int32Array(count).fill(-1);
  const keys = new Float64Array(count);
  const grid = (v = 0) => Math.round(v * 1000) + 65536;
  for (let i = 0; i < count; i++) {
    const key = (grid(p[i * 3]) * 131072 + grid(p[i * 3 + 1])) * 131072 + grid(p[i * 3 + 2]);
    keys[i] = key;
    previous[i] = last.get(key) ?? -1;
    last.set(key, i);
  }
  const limit = Math.cos(CREASE);
  const normals = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const own = i - (i % 3);
    const [nx = 0, ny = 0, nz = 0] = faces.subarray(own, own + 3);
    let x = 0;
    let y = 0;
    let z = 0;
    for (let j = last.get(keys[i] ?? 0) ?? -1; j >= 0; j = previous[j] ?? -1) {
      const other = j - (j % 3);
      const [ox = 0, oy = 0, oz = 0] = faces.subarray(other, other + 3);
      if (nx * ox + ny * oy + nz * oz > limit) {
        x += ox;
        y += oy;
        z += oz;
      }
    }
    const length = Math.hypot(x, y, z) || 1;
    normals[i * 3] = x / length;
    normals[i * 3 + 1] = y / length;
    normals[i * 3 + 2] = z / length;
  }
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  return geometry;
}

function rawExtrude(shape: THREE.Shape, depth: number, bevel: number, steps: number): THREE.BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    steps,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelOffset: -bevel * 0.8,
    bevelSegments: 1,
    curveSegments: CURVE_SEGMENTS,
  });
  geometry.translate(0, 0, -(depth - 2 * bevel) / 2);
  return geometry;
}

export function extrude(shape: THREE.Shape, depth = FACE_WIDTH, bevel = BEVEL): THREE.BufferGeometry {
  return creased(rawExtrude(shape, depth, bevel, 1));
}

/**
 * Extrude a gear and sweep its teeth into a herringbone: each half of the face
 * leans the opposite way, meeting in a V at mid-face. The end faces keep the
 * plain involute profile, so the mesh reads true from the front. `lead` is
 * the signed twist at mid-face in radians; only the teeth twist, never bores.
 */
export function extrudeGear(shape: THREE.Shape, lead: number, toothFrom: number, toothTo: number): THREE.BufferGeometry {
  const geometry = rawExtrude(shape, FACE_WIDTH, BEVEL, 2);
  const position = geometry.getAttribute("position");
  const half = FACE_WIDTH / 2 - BEVEL;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const r = Math.hypot(x, y);
    if (r < toothFrom || r > toothTo) continue;
    const twist = lead * Math.max(0, 1 - Math.abs(position.getZ(i)) / half);
    if (twist === 0) continue;
    const c = Math.cos(twist);
    const s = Math.sin(twist);
    position.setXY(i, x * c - y * s, x * s + y * c);
  }
  return creased(geometry);
}

/** Leads that mesh: the twists roll against each other like the gears do. */
export const LEAD = {
  sun: HELIX_ADVANCE / 12,
  planet: -HELIX_ADVANCE / 6,
  ring: -HELIX_ADVANCE / 24,
} as const;

/** Annular slot (a kidney hole) between two radii and two angles. */
function slotPath(r0: number, r1: number, from: number, to: number): THREE.Path {
  const path = new THREE.Path();
  path.absarc(0, 0, r1, from, to, false);
  path.absarc(0, 0, r0, to, from, true);
  path.closePath();
  return path;
}

export function sunShape(): THREE.Shape {
  const shape = new THREE.Shape(externalOutline(TEETH.sun, PHASE.sun));
  shape.holes.push(keyedBore(SUN_BORE_RADIUS, 1.3, 0.8));
  // Five kidney slots around the top, leaving the lower web clear for the EPH 2:8 engraving.
  const step = Math.PI / 3;
  for (let i = 0; i < 5; i++) {
    const mid = -Math.PI / 2 + (i + 1) * step;
    shape.holes.push(slotPath(7.2, 9.3, mid - 0.36, mid + 0.36));
  }
  return shape;
}

/**
 * Each planet's web is machined differently, so the four disciplines can be
 * told apart: round lightening holes (mechanical engineering), radial slots of
 * stepped length like a histogram (statistics), rings of small holes like
 * network layers (machine learning), three open spokes (building).
 */
export function planetShape(variant: number): THREE.Shape {
  const shape = new THREE.Shape(externalOutline(TEETH.planet, PHASE.planet));
  shape.holes.push(circlePath(1.35));
  const TAU = Math.PI * 2;
  if (variant === 0) {
    for (let i = 0; i < 6; i++) {
      const p = polar(3.2, (i * TAU) / 6);
      shape.holes.push(circlePath(0.72, p.x, p.y));
    }
  } else if (variant === 1) {
    const lengths = [0.5, 0.95, 1.55, 2.05, 2.25, 2.05, 1.55, 0.95];
    lengths.forEach((length, i) => {
      const a = Math.PI / 2 + ((i - 4) * TAU) / 8;
      shape.holes.push(slotPath(2, 2 + length, a - 0.15, a + 0.15));
    });
  } else if (variant === 2) {
    for (const [radius, count, size] of [[2.35, 7, 0.34], [3.7, 14, 0.44]] as const) {
      for (let i = 0; i < count; i++) {
        const p = polar(radius, ((i + (count === 14 ? 0.5 : 0)) * TAU) / count);
        shape.holes.push(circlePath(size, p.x, p.y));
      }
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const mid = (i * TAU) / 3 + Math.PI / 2;
      shape.holes.push(slotPath(2.15, 4.1, mid - 0.78, mid + 0.78));
    }
  }
  return shape;
}

export function ringShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, RING_OUTER_RADIUS, 0, Math.PI * 2, false);
  shape.holes.push(new THREE.Path(internalOutline(TEETH.ring, PHASE.ring)));
  return shape;
}

/** Skeletonised like a watch bridge: a hub, a rim and four arms, one behind each planet. */
export function carrierShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, CARRIER_RADIUS, 0, Math.PI * 2, false);
  shape.holes.push(circlePath(CARRIER_CENTRE_HOLE));
  for (let i = 0; i < 4; i++) {
    const mid = Math.PI / 4 + (i * Math.PI) / 2;
    shape.holes.push(slotPath(7.4, 11.4, mid - 0.56, mid + 0.56));
    shape.holes.push(slotPath(12.6, 18.6, mid - 0.42, mid + 0.42));
  }
  return shape;
}

/**
 * The housing around the ring: one lathe-turned profile with a stepped front
 * flange, cooling grooves around the rim and a deep back, so it reads as a
 * machined part from every angle.
 */
export function housingGeometry(segments: number): THREE.BufferGeometry {
  const f = FACE_WIDTH / 2;
  const R = HOUSING_RADIUS;
  const inner = RING_OUTER_RADIUS - 0.05;
  const profile: [number, number][] = [
    [inner, f - 0.5],
    [inner + 0.5, f - 0.5],
    [inner + 0.62, f - 0.1],
    [R - 0.9, f - 0.1],
    [R - 0.55, f - 0.45],
  ];
  // Grooves around the rim, front to back.
  const back = -f - 3.4;
  const grooves = 5;
  const pitch = (f - 0.9 - back - 0.6) / grooves;
  for (let i = 0; i < grooves; i++) {
    const z = f - 0.9 - i * pitch;
    profile.push([R, z], [R, z - pitch * 0.62], [R - 0.7, z - pitch * 0.66], [R - 0.7, z - pitch * 0.96]);
  }
  profile.push([R, back + 0.6], [R - 0.5, back], [CARRIER_RADIUS + 3.2, back], [CARRIER_RADIUS + 2.4, back + 0.8], [CARRIER_RADIUS + 2.4, -f]);
  // LatheGeometry turns about Y and faces outward for points running bottom to top.
  const points = profile.reverse().map(([r, z]) => new THREE.Vector2(r, z));
  const lathe = new THREE.LatheGeometry(points, segments);
  lathe.rotateX(Math.PI / 2);
  return creased(lathe);
}

/** The stationary centre boss behind the sun bore. */
export function crossDiscShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, CROSS_DISC_RADIUS, 0, Math.PI * 2, false);
  return shape;
}

/**
 * Latin cross outline, counter-clockwise, sized to sit inside the sun bore so
 * it reads from the front through the middle of the gearbox.
 */
export function crossOutline(): THREE.Vector2[] {
  const h = 0.55; // half the bar width
  const bottom = -3.95;
  const top = 3.25;
  const beam = 1.3; // crossbar centre height
  const arm = 2.45; // crossbar half-length
  return [
    [-h, bottom], [h, bottom], [h, beam - h], [arm, beam - h], [arm, beam + h], [h, beam + h],
    [h, top], [-h, top], [-h, beam + h], [-arm, beam + h], [-arm, beam - h], [-h, beam - h],
  ].map(([x, y]) => new THREE.Vector2(x, y));
}

export function crossShape(): THREE.Shape {
  return new THREE.Shape(crossOutline());
}

/**
 * Blueprint outline of an extruded shape: its outer contour and holes traced
 * on the front and back faces. Built straight from the 2D profile, so it costs
 * almost nothing (EdgesGeometry over the mesh took ~2s on a throttled phone).
 */
export function outlineGeometry(shape: THREE.Shape, depth: number): THREE.BufferGeometry {
  const { shape: outer, holes } = shape.extractPoints(CURVE_SEGMENTS);
  const positions: number[] = [];
  for (const loop of [outer, ...holes]) {
    for (const z of [depth / 2, -depth / 2]) {
      for (let i = 0; i < loop.length; i++) {
        const a = loop[i];
        const b = loop[(i + 1) % loop.length];
        if (a && b) positions.push(a.x, a.y, z, b.x, b.y, z);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/** Hex bolt head facing +Z. */
export function hexHeadGeometry(radius: number, height: number): THREE.CylinderGeometry {
  const geometry = new THREE.CylinderGeometry(radius, radius, height, 6, 1);
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, 0, height / 2);
  return geometry;
}

/** A small turned bearing cap with a domed edge, facing +Z. */
export function turnedCapGeometry(radius: number, height: number): THREE.BufferGeometry {
  const profile = [
    [0, height * 0.55],
    [radius * 0.32, height * 0.55],
    [radius * 0.42, height],
    [radius * 0.78, height],
    [radius, height * 0.62],
    [radius, 0],
  ];
  const lathe = new THREE.LatheGeometry(
    profile.reverse().map(([r = 0, z = 0]) => new THREE.Vector2(r, z)),
    40,
  );
  lathe.rotateX(Math.PI / 2);
  return creased(lathe);
}

/** Circles at given radii and depths, as line segments: the housing in the blueprint. */
export function circlesGeometry(circles: [radius: number, z: number][]): THREE.BufferGeometry {
  const steps = 160;
  const positions: number[] = [];
  for (const [r, z] of circles) {
    for (let i = 0; i < steps; i++) {
      const a = polar(r, (i / steps) * Math.PI * 2);
      const b = polar(r, ((i + 1) / steps) * Math.PI * 2);
      positions.push(a.x, a.y, z, b.x, b.y, z);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/** Flat arc on the ring face marking one project segment (for the brass inlay). */
export function segmentArcGeometry(index: number, count: number): THREE.RingGeometry {
  const gap = 0.035;
  const span = (Math.PI * 2) / count;
  // Segment 00 starts at 12 o'clock and runs clockwise, matching the 2D poster.
  const start = Math.PI / 2 - (index + 1) * span + gap;
  return new THREE.RingGeometry(27.55, 28.1, 48, 1, start, span - 2 * gap);
}
