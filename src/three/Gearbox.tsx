"use client";

import { Text } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { damp } from "maath/easing";
import { use, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { about, type GearPartId } from "@/content/about";
import { PROJECT_IDS } from "@/content/projects";
import { revealProjectCard } from "@/lib/revealProject";
import { Callout } from "./Callouts";
import { film } from "./film";
import * as G from "./gearGeometry";
import { useEffectsKey } from "@/lib/theme";
import { useGearboxStore, type FocusTarget } from "./gearboxStore";
import { sameTarget, useGearboxUi, type InspectTarget } from "./gearboxUi";
import { createMaterials } from "./materials";
import { useDragRotate } from "./useDragRotate";

/** Gear units (module 1) → scene units. The assembly is ~1.8 units in radius. */
export const SCALE = 1 / 16;
export const ASSEMBLY_RADIUS = G.HOUSING_RADIUS * SCALE;

const FONT = "/fonts/jetbrains-mono-gearbox.ttf";
/**
 * Every character engraved on the gearbox. Passed to each <Text> so troika
 * preloads exactly these; without it, it preloads the string "undefined",
 * finds letters missing from our subset font, and fetches a fallback font
 * from a CDN. Must stay in sync with scripts/fonts/subset_gearbox_mono.py.
 */
const GLYPHS = "0123456789 EPHZ:=Ø";
const FRONT = G.FACE_WIDTH / 2;
const PLATE_Z = -(G.FACE_WIDTH / 2 + G.CARRIER_THICKNESS / 2 + 0.25);
/** Axial travel of each part at explode = 1, in gear units. */
const EXPLODE_TRAVEL = { housing: -7, carrier: -13, planets: 9, sun: 19 };
const PLANETS = ["engineering", "data", "ai", "build"] as const;
/** The centre cross sits on the boss's front face. */
const CROSS_Z = G.CARRIER_THICKNESS / 2 + G.CROSS_DEPTH / 2;
/**
 * Invisible hover zone for the ring's project segments: a flat band fixed to
 * the ring, just in front of the carrier plate, from part-way out on the plate
 * up under the ring. Pointing at the plate near the ring then opens the same
 * card as the ring segment above it. Planets sit in front of it, so they keep
 * their own cards.
 */
const RING_HOVER_INNER = G.CARRIER_RADIUS - 5;
const RING_HOVER_Z = PLATE_Z + G.CARRIER_THICKNESS / 2 + 0.05;
/** Hover outlines sit just proud of the faces so they don't z-fight. */
const PROUD: [number, number, number] = [1, 1, 1.03];
/** Mouse leaving a part: wait this long before closing, so moving between parts doesn't flicker. */
const UNPICK_DELAY_MS = 140;
/** Hover intent: how long the pointer rests on a part before its card opens. */
const HOVER_DELAY_MS = 350;
const TAU = Math.PI * 2;

type Geometries = Awaited<ReturnType<typeof buildGeometries>>;

/** Run one piece of work in its own task, so taps and scrolling get in between. */
const task = <T,>(work: () => T) => new Promise<T>((resolve) => setTimeout(() => resolve(work())));

/** Built once per quality level, a part at a time, and kept for the life of the page. */
const built = new Map<boolean, Promise<Geometries>>();
function loadGeometries(lowPower: boolean): Promise<Geometries> {
  const ready = built.get(lowPower) ?? buildGeometries(lowPower);
  built.set(lowPower, ready);
  return ready;
}

async function buildGeometries(lowPower: boolean) {
  const shapes = {
    sun: G.sunShape(),
    planets: PLANETS.map((_, i) => G.planetShape(i)),
    ring: G.ringShape(),
    carrier: G.carrierShape(),
    crossDisc: G.crossDiscShape(),
    cross: G.crossShape(),
  };
  const z = FRONT + 0.4;
  const segments = (pairs: number[][]) =>
    new THREE.BufferGeometry().setFromPoints(
      pairs.flatMap(([x1 = 0, y1 = 0, x2 = 0, y2 = 0]) => [new THREE.Vector3(x1, y1, z), new THREE.Vector3(x2, y2, z)]),
    );
  // Tooth tips to just past the roots: what the herringbone sweep moves.
  const tip = G.MODULE * 1.4;
  const planets: THREE.BufferGeometry[] = [];
  for (const shape of shapes.planets) planets.push(await task(() => G.extrudeGear(shape, G.LEAD.planet, 6 - tip, 7)));
  return {
    sun: await task(() => G.extrudeGear(shapes.sun, G.LEAD.sun, 12 - tip, 13)),
    planets,
    ring: await task(() => G.extrudeGear(shapes.ring, G.LEAD.ring, 23, 24 + tip)),
    housing: await task(() => G.housingGeometry(lowPower ? 96 : 180)),
    carrier: await task(() => G.extrude(shapes.carrier, G.CARRIER_THICKNESS, 0.2)),
    crossDisc: G.extrude(shapes.crossDisc, G.CARRIER_THICKNESS, 0.2),
    cross: G.extrude(shapes.cross, G.CROSS_DEPTH, 0.12),
    sunEdges: G.outlineGeometry(shapes.sun, G.FACE_WIDTH),
    planetEdges: shapes.planets.map((shape) => G.outlineGeometry(shape, G.FACE_WIDTH)),
    ringEdges: G.outlineGeometry(shapes.ring, G.FACE_WIDTH),
    housingEdges: G.circlesGeometry([
      [G.HOUSING_RADIUS, FRONT - 0.9],
      [G.HOUSING_RADIUS - 0.9, FRONT - 0.1],
      [G.HOUSING_RADIUS, -FRONT - 2.8],
      [G.HOUSING_RADIUS - 0.5, -FRONT - 3.4],
    ]),
    carrierEdges: G.outlineGeometry(shapes.carrier, G.CARRIER_THICKNESS),
    crossDiscEdges: G.outlineGeometry(shapes.crossDisc, G.CARRIER_THICKNESS),
    crossEdges: G.outlineGeometry(shapes.cross, G.CROSS_DEPTH),
    pin: new THREE.CylinderGeometry(1.2, 1.2, G.FACE_WIDTH + 0.5, 32).rotateX(Math.PI / 2),
    pinCap: G.turnedCapGeometry(1.25, 0.5),
    bolt: G.hexHeadGeometry(0.62, 0.5),
    tick: new THREE.BoxGeometry(1, 0.07, 0.04),
    segments: PROJECT_IDS.map((_, i) => G.segmentArcGeometry(i, PROJECT_IDS.length)),
    ringHoverZone: new THREE.RingGeometry(RING_HOVER_INNER, G.HOUSING_RADIUS, 96, 1),
    centreLines: segments([[-34, 0, 34, 0], [0, -34, 0, 34]]),
    // Ø48 dimension across the ring pitch circle, plus the Z=36 leader.
    dims: segments([
      [-24, 24.4, -24, 35.5],
      [24, 24.4, 24, 35.5],
      [-24, 34.6, 24, 34.6],
      [8.9, 8.9, 13.2, 13.2],
      [13.2, 13.2, 16.6, 13.2],
    ]),
  };
}

/** Each planet's story part and its place on the carrier (PLANET_ANGLES order). */
const planets = PLANETS.map((part, i) => {
  const angle = G.PLANET_ANGLES[i] ?? 0;
  return { part, angle, x: G.CENTRE_DISTANCE * Math.cos(angle), y: G.CENTRE_DISTANCE * Math.sin(angle) };
});

/** Project numbers and graduations on the ring face, like an instrument dial. */
const LABEL_RADIUS = 26.6;
const segmentLabels = PROJECT_IDS.map((id, i) => {
  const mid = Math.PI / 2 - ((i + 0.5) * TAU) / PROJECT_IDS.length;
  return {
    id,
    n: String(i).padStart(2, "0"),
    position: [LABEL_RADIUS * Math.cos(mid), LABEL_RADIUS * Math.sin(mid), FRONT + 0.03] as const,
    // Read from outside the ring, so the number facing its project is upright.
    rotation: mid,
  };
});

const TICKS_PER_SEGMENT = 12;
const TICK_COUNT = PROJECT_IDS.length * TICKS_PER_SEGMENT;
const BOLT_COUNT = PROJECT_IDS.length * 2;

/** One instanced draw each for the dial ticks and the flange bolts. */
function placeTicks(mesh: THREE.InstancedMesh | null) {
  if (!mesh) return;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const axis = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < TICK_COUNT; i++) {
    const a = Math.PI / 2 - (i * TAU) / TICK_COUNT;
    const major = i % TICKS_PER_SEGMENT === 0;
    const length = major ? 2.6 : 0.55;
    const r = major ? 26.75 : 25.75;
    q.setFromAxisAngle(axis, a);
    m.compose(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), FRONT + 0.02), q, new THREE.Vector3(length, major ? 1.8 : 1, 1));
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
function placeBolts(mesh: THREE.InstancedMesh | null) {
  if (!mesh) return;
  const m = new THREE.Matrix4();
  for (let i = 0; i < BOLT_COUNT; i++) {
    const a = ((i + 0.5) * TAU) / BOLT_COUNT;
    m.makeRotationZ(a * 5).setPosition(29.7 * Math.cos(a), 29.7 * Math.sin(a), FRONT - 0.12);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/** Which ring segment (project) a point on the ring face is in. Segment 00 starts at 12 o'clock, clockwise. */
function segmentAt(local: THREE.Vector3) {
  const span = TAU / PROJECT_IDS.length;
  const fromTop = (((Math.PI / 2 - Math.atan2(local.y, local.x)) % TAU) + TAU) % TAU;
  return PROJECT_IDS[Math.floor(fromTop / span)] ?? null;
}

const isMouse = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
  !("pointerType" in e.nativeEvent) || e.nativeEvent.pointerType === "mouse";

/** Grab cursor while the pointer is over the gearbox, pointer over ring segments (see globals.css). */
function setHover(on: boolean, link = false) {
  if (on) document.documentElement.dataset.gearboxHover = link ? "link" : "";
  else delete document.documentElement.dataset.gearboxHover;
}

/** How far the planets have travelled around the sun, radians. Read by the Director. */
export const orbit = { angle: 0 };

/** World positions of the parts the camera can follow, updated every frame. */
export const anchors: Record<FocusTarget, THREE.Vector3> = {
  overview: new THREE.Vector3(),
  ring: new THREE.Vector3(),
  sun: new THREE.Vector3(),
  engineering: new THREE.Vector3(),
  data: new THREE.Vector3(),
  ai: new THREE.Vector3(),
  build: new THREE.Vector3(),
};

export function Gearbox({ reducedMotion, lowPower }: { reducedMotion: boolean; lowPower: boolean }) {
  const geometries = use(loadGeometries(lowPower));
  const materials = useMemo(() => createMaterials(), []);
  useEffect(() => () => materials.dispose(), [materials]);
  // Drawing lines are brass on the dark page and dark ink on the lit one.
  const lit = useEffectsKey().startsWith("light");
  const ink = lit ? "#6b4a0c" : "#c9a35e";
  const inlays = useMemo(() => PROJECT_IDS.map(() => materials.inlay.clone()), [materials]);
  useEffect(() => () => inlays.forEach((m) => m.dispose()), [inlays]);

  const focus = useGearboxStore((s) => s.focus);
  const callouts = useGearboxStore((s) => s.callouts);
  // The focused part gets a leader line and its name (chat control only).
  const labelFor = (part: FocusTarget) => callouts !== "none" && focus === part;
  const inspect = useGearboxUi((s) => s.inspect);
  const picked = inspect?.target.kind === "part" ? inspect.target.part : null;

  const rotor = useRef<THREE.Group>(null);
  // Idle sway on the outer group: the whole assembly drifts gently side to
  // side, as if hanging in the air, around the visitor's drag rotation.
  const sway = useRef<THREE.Group>(null);
  const swayAmount = useRef(0);
  const crossGroup = useRef<THREE.Group>(null);
  const { dragging, beginDrag } = useDragRotate(rotor, reducedMotion);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const unpickTimer = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      window.clearTimeout(unpickTimer.current);
      setHover(false);
    },
    [],
  );

  // Hover (mouse) or tap (touch) a part to see its details (GearboxInspectCard).
  // A hover waits a moment before the card opens, so sweeping across the
  // gearbox (or reaching for it to drag) doesn't flash cards over it. Once a
  // card is open, moving to another part switches straight away.
  const pending = useRef<InspectTarget | null>(null);
  const pick = (target: InspectTarget, e: ThreeEvent<PointerEvent | MouseEvent>, delay = 0) => {
    const ui = useGearboxUi.getState();
    if (sameTarget(ui.inspect?.target, target)) {
      window.clearTimeout(unpickTimer.current);
      pending.current = null;
      return;
    }
    if (delay && sameTarget(pending.current, target)) return;
    window.clearTimeout(unpickTimer.current);
    const rect = gl.domElement.getBoundingClientRect();
    const show = () => {
      pending.current = null;
      useGearboxUi.getState().setInspect({
        target,
        x: e.nativeEvent.clientX - rect.left,
        y: e.nativeEvent.clientY - rect.top,
      });
      invalidate();
    };
    if (!delay || ui.inspect) {
      show();
      return;
    }
    pending.current = target;
    unpickTimer.current = window.setTimeout(show, delay);
  };
  const unpick = (delay: number) => {
    window.clearTimeout(unpickTimer.current);
    pending.current = null;
    unpickTimer.current = window.setTimeout(() => {
      useGearboxUi.getState().setInspect(null);
      invalidate();
    }, delay);
  };
  const onTap = (target: InspectTarget | null, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isMouse(e) || dragging.current || e.delta > 8 || !target) return;
    if (sameTarget(useGearboxUi.getState().inspect?.target, target)) unpick(0);
    else pick(target, e);
  };
  // One set of handlers for every inspectable part; the part id rides on userData.
  const partOf = (e: ThreeEvent<PointerEvent | MouseEvent>): InspectTarget | null => {
    const part = (e.eventObject.userData as { part?: GearPartId }).part;
    return part ? { kind: "part", part } : null;
  };
  // Every solid part: grab cursor, drag to rotate, double-click to reset the view.
  const grip = {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      if (isMouse(e)) unpick(0);
      beginDrag(e.nativeEvent);
    },
    onDoubleClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      useGearboxUi.getState().resetView();
    },
  };
  const onPartOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHover(true);
    const target = partOf(e);
    if (target && isMouse(e) && !dragging.current && e.buttons === 0) pick(target, e, HOVER_DELAY_MS);
  };
  const onPartOut = (e: ThreeEvent<PointerEvent>) => {
    setHover(false);
    if (isMouse(e)) unpick(UNPICK_DELAY_MS);
  };
  const onPartClick = (e: ThreeEvent<MouseEvent>) => onTap(partOf(e), e);
  const partEvents = { ...grip, onPointerOver: onPartOver, onPointerOut: onPartOut, onClick: onPartClick };
  // Solid parts with nothing to show still block the parts behind them.
  const blocker = {
    ...grip,
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHover(true);
    },
    onPointerOut: () => setHover(false),
    onClick: (e: ThreeEvent<MouseEvent>) => e.stopPropagation(),
  };
  const ringTarget = (e: ThreeEvent<PointerEvent | MouseEvent>): InspectTarget | null => {
    const id = segmentAt(e.object.worldToLocal(e.point.clone()));
    return id ? { kind: "project", id } : null;
  };
  const onRingHover = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHover(true, true);
    if (!isMouse(e) || dragging.current || e.buttons !== 0) return;
    const target = ringTarget(e);
    if (target) pick(target, e, HOVER_DELAY_MS);
  };
  // Each ring segment links to its project card in Selected work. A mouse
  // click goes straight there; on touch the first tap shows the details card
  // and a second tap on the same segment goes there. Hovering never scrolls
  // the page (no scroll-jacking): it only shows the card.
  const onRingClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (dragging.current || e.delta > 8) return;
    const target = ringTarget(e);
    if (target?.kind !== "project") return;
    if (isMouse(e) || sameTarget(useGearboxUi.getState().inspect?.target, target)) {
      unpick(0);
      revealProjectCard(target.id, reducedMotion);
    } else pick(target, e);
  };

  const sunGroup = useRef<THREE.Group>(null);
  const sunSpin = useRef<THREE.Group>(null);
  const carrierAssembly = useRef<THREE.Group>(null);
  const plateGroup = useRef<THREE.Group>(null);
  const housingGroup = useRef<THREE.Group>(null);
  const roll = useRef<THREE.Group>(null);
  const sunRoll = useRef<THREE.Group>(null);
  const blueprintText = useRef<THREE.Group>(null);
  const planetGroups = useRef<(THREE.Group | null)[]>([]);
  const planetSpins = useRef<(THREE.Group | null)[]>([]);
  const solids = useRef(new Set<THREE.Object3D>());
  const outlines = useRef(new Set<THREE.Object3D>());
  const centreLineRef = useRef<THREE.LineSegments>(null);

  const spin = useRef({ rpm: 0, sun: 0, scan: 1 });

  useEffect(() => {
    centreLineRef.current?.computeLineDistances();
  }, []);

  const asSolid = (o: THREE.Object3D | null) => {
    if (o) solids.current.add(o);
  };
  const asOutline = (o: THREE.Object3D | null) => {
    if (o) outlines.current.add(o);
  };

  /* eslint-disable react-hooks/immutability --
     R3F's frame loop mutates three.js objects by design, outside React render.
     The React Compiler (which these rules protect) is not enabled here. */
  useFrame((state, rawDelta) => {
    const s = useGearboxStore.getState();
    const { now } = film;
    const c = spin.current;
    const dt = Math.min(rawDelta, 1 / 20);

    // Kinematics with the ring fixed: carrier ω/3, planets −ω (absolute).
    // Under reduced motion the gears never spin.
    if (!reducedMotion) c.sun += ((now.rpm * TAU) / 60) * dt;
    const carrierAngle = c.sun / 3;
    orbit.angle = carrierAngle;
    if (sunSpin.current) sunSpin.current.rotation.z = c.sun;
    if (carrierAssembly.current) carrierAssembly.current.rotation.z = carrierAngle;
    planetSpins.current.forEach((g, i) => {
      // Children of the carrier, so local spin = −ω·t − carrier angle, from its meshed start.
      if (g) g.rotation.z = (G.PLANET_ANGLES[i] ?? 0) - c.sun - carrierAngle;
    });
    if (roll.current) roll.current.rotation.z = now.roll;
    if (sunRoll.current) sunRoll.current.rotation.z = now.roll;

    // Natural sway: a slow side-to-side yaw with a little nod, from out-of-step
    // sines so it never looks mechanical. None while dragging or under reduced motion.
    const swayTarget = reducedMotion || dragging.current ? 0 : s.focus === "overview" ? 0.7 : 0.25;
    damp(swayAmount, "current", swayTarget, 0.8, dt);
    if (sway.current) {
      const t = state.clock.elapsedTime;
      const a = swayAmount.current;
      sway.current.rotation.y = a * (0.09 * Math.sin(t * 0.4) + 0.03 * Math.sin(t * 1.07 + 1.3));
      sway.current.rotation.x = a * 0.035 * Math.sin(t * 0.31 + 0.6);
    }

    // Explode along the axis.
    const e = now.explode;
    if (sunGroup.current) sunGroup.current.position.z = e * EXPLODE_TRAVEL.sun;
    if (housingGroup.current) housingGroup.current.position.z = e * EXPLODE_TRAVEL.housing;
    if (plateGroup.current) plateGroup.current.position.z = PLATE_Z + e * EXPLODE_TRAVEL.carrier;
    if (crossGroup.current) crossGroup.current.position.z = PLATE_Z + e * EXPLODE_TRAVEL.carrier;
    for (const group of planetGroups.current) {
      if (group) group.position.z = e * EXPLODE_TRAVEL.planets;
    }

    // Machined ↔ blueprint: a scan line sweeps down the model, cutting the
    // metal away and leaving the drawing. 1 = all metal, -1 = all drawing.
    const scanTarget = s.mode === "blueprint" ? -1 : 1;
    if (reducedMotion) c.scan = scanTarget;
    else damp(c, "scan", scanTarget, 0.55, dt);
    const reach = ASSEMBLY_RADIUS * 1.5;
    materials.shared.uScan.value = c.scan > 0.985 ? 100 : c.scan < -0.985 ? -100 : c.scan * reach;
    solids.current.forEach((o) => (o.visible = c.scan > -0.985));
    outlines.current.forEach((o) => (o.visible = c.scan < 0.985));
    const drawn = Math.max(0, -c.scan);
    materials.centreLine.opacity = drawn * 0.7;
    materials.line.color.set(ink);
    materials.centreLine.color.set(lit ? "#424a53" : "#9aa1ab");
    // Dial marks are pale on metal, but on the lit page's bare drawing they need ink.
    materials.mark.color.set(lit && drawn > 0.3 ? "#30363d" : "#c9ced6");
    if (blueprintText.current) blueprintText.current.visible = drawn > 0.6;

    // Tempering: every planet has its own colour; the one in focus glows a little.
    materials.planets.forEach((m, i) => {
      const part = PLANETS[i];
      const hot = s.focus === part || picked === part ? 1 : 0;
      damp(m.uniforms.uHeat, "value", Math.min(1, now.heat + hot * 0.3), 0.4, dt);
      damp(m.uniforms.uGlow, "value", hot * 0.12, 0.4, dt);
    });
    damp(materials.sun.uniforms.uGlow, "value", s.focus === "sun" || picked === "sun" ? 0.12 : 0, 0.4, dt);
    damp(materials.cross.uniforms.uGlow, "value", s.focus === "sun" || picked === "sun" ? 0.9 : 0.25, 0.6, dt);

    // Project segment inlays: lit by the store (scroll, chat) or by hovering the ring.
    const inspected = useGearboxUi.getState().inspect?.target;
    const hoveredProject = inspected?.kind === "project" ? inspected.id : null;
    inlays.forEach((m, i) => {
      const id = PROJECT_IDS[i];
      const on = s.highlightProject === id || hoveredProject === id ? 1 : 0;
      if (reducedMotion) m.opacity = on;
      else damp(m, "opacity", on, 0.2, dt);
    });

    // Where each part is now, for the camera.
    sunGroup.current?.getWorldPosition(anchors.sun);
    PLANETS.forEach((part, i) => planetGroups.current[i]?.getWorldPosition(anchors[part]));
  });
  /* eslint-enable react-hooks/immutability */

  const shadow = { castShadow: true, receiveShadow: true };
  return (
    <group ref={sway} scale={SCALE}>
      {/* The rotor takes the visitor's drag rotation; everything turns with it. */}
      <group ref={rotor}>
        {/* Turning the whole assembly like a dial to bring a project round. */}
        <group ref={roll}>
          {/* Ring gear: fixed. Carries the 7 project segments. */}
          <group>
            <mesh
              ref={asSolid}
              geometry={geometries.ring}
              material={materials.ring}
              onPointerOver={onRingHover}
              onPointerMove={onRingHover}
              onPointerOut={onPartOut}
              onClick={onRingClick}
              {...grip}
              {...shadow}
            />
            <lineSegments ref={asOutline} geometry={geometries.ringEdges} material={materials.line} />
            {/* Never drawn (material hidden), only hit-tested; hidden with the solids in blueprint mode. */}
            <mesh
              ref={asSolid}
              geometry={geometries.ringHoverZone}
              position={[0, 0, RING_HOVER_Z]}
              onPointerOver={onRingHover}
              onPointerMove={onRingHover}
              onPointerOut={onPartOut}
              onClick={onRingClick}
              {...grip}
            >
              <meshBasicMaterial visible={false} side={THREE.DoubleSide} />
            </mesh>
            <instancedMesh ref={placeTicks} args={[geometries.tick, materials.mark, TICK_COUNT]} raycast={noRaycast} />
            {geometries.segments.map((geometry, i) => (
              <mesh
                key={PROJECT_IDS[i]}
                geometry={geometry}
                material={inlays[i]}
                position={[0, 0, FRONT + 0.03]}
                raycast={noRaycast}
              />
            ))}
            {segmentLabels.map((label) => (
              <Text
                key={label.id}
                font={FONT}
                characters={GLYPHS}
                fontSize={1.25}
                color="#d6dae0"
                anchorX="center"
                anchorY="middle"
                position={label.position}
                rotation={[0, 0, label.rotation]}
              >
                {label.n}
              </Text>
            ))}
            {labelFor("ring") ? <Callout position={[0, 26.4, FRONT]} label={`The work: ${PROJECT_IDS.length} projects`} /> : null}
          </group>

          <group ref={housingGroup}>
            <mesh ref={asSolid} geometry={geometries.housing} material={materials.housing} {...blocker} {...shadow} />
            <lineSegments ref={asOutline} geometry={geometries.housingEdges} material={materials.line} />
            <instancedMesh
              ref={(m) => {
                placeBolts(m);
                asSolid(m);
              }}
              args={[geometries.bolt, materials.bolt, BOLT_COUNT]}
              raycast={noRaycast}
            />
          </group>

          {/* Carrier assembly: turns at ω/3 and holds the four planets. */}
          <group ref={carrierAssembly}>
            <group ref={plateGroup} position={[0, 0, PLATE_Z]}>
              <mesh ref={asSolid} geometry={geometries.carrier} material={materials.carrier} {...blocker} {...shadow} />
              <lineSegments ref={asOutline} geometry={geometries.carrierEdges} material={materials.line} />
              {planets.map(({ part, x, y }) => (
                <mesh
                  key={part}
                  ref={asSolid}
                  geometry={geometries.pin}
                  material={materials.bolt}
                  position={[x, y, -PLATE_Z - 0.2]}
                  raycast={noRaycast}
                />
              ))}
            </group>

            {planets.map(({ part, x, y }, i) => (
              <group
                key={part}
                ref={(g) => {
                  planetGroups.current[i] = g;
                }}
                position={[x, y, 0]}
              >
                <group
                  ref={(g) => {
                    planetSpins.current[i] = g;
                  }}
                >
                  <mesh
                    ref={asSolid}
                    geometry={geometries.planets[i]}
                    material={materials.planets[i]}
                    userData={{ part }}
                    {...partEvents}
                    {...shadow}
                  />
                  <lineSegments ref={asOutline} geometry={geometries.planetEdges[i]} material={materials.line} />
                  {picked === part ? (
                    <lineSegments geometry={geometries.planetEdges[i]} material={materials.hoverLine} scale={PROUD} />
                  ) : null}
                </group>
                <mesh ref={asSolid} geometry={geometries.pinCap} material={materials.cross} position={[0, 0, FRONT]} raycast={noRaycast} />
                {labelFor(part) ? <Callout position={[0, 0, FRONT + 0.5]} label={partLabel(part)} /> : null}
              </group>
            ))}
          </group>
        </group>

        {/* The cross: on a stationary centre boss behind the sun, so it stays upright
            while everything turns around it (outside the dial roll, too). */}
        <group ref={crossGroup} position={[0, 0, PLATE_Z]}>
          <mesh ref={asSolid} geometry={geometries.crossDisc} material={materials.carrier} {...blocker} />
          <lineSegments ref={asOutline} geometry={geometries.crossDiscEdges} material={materials.line} />
          <group position={[0, 0, CROSS_Z]}>
            <mesh ref={asSolid} geometry={geometries.cross} material={materials.cross} userData={{ part: "sun" }} {...partEvents} />
            <lineSegments ref={asOutline} geometry={geometries.crossEdges} material={materials.line} />
          </group>
        </group>

        {/* Sun gear: brass, engraved EPH 2:8. Faith at the centre. */}
        <group ref={sunGroup}>
          <group ref={sunRoll}>
            <group ref={sunSpin}>
              <mesh
                ref={asSolid}
                geometry={geometries.sun}
                material={materials.sun}
                userData={{ part: "sun" }}
                {...partEvents}
                {...shadow}
              />
              <lineSegments ref={asOutline} geometry={geometries.sunEdges} material={materials.line} />
              {picked === "sun" ? (
                <lineSegments geometry={geometries.sunEdges} material={materials.hoverLine} scale={PROUD} />
              ) : null}
              <Text
                font={FONT}
                characters={GLYPHS}
                fontSize={1.35}
                letterSpacing={0.06}
                color="#4a3208"
                anchorX="center"
                anchorY="middle"
                position={[0, -8.1, FRONT + 0.03]}
              >
                EPH 2:8
              </Text>
            </group>
          </group>
          {labelFor("sun") ? <Callout position={[0, 0, FRONT + 0.5]} label={partLabel("sun")} /> : null}
        </group>

        {/* Blueprint extras: dash-dot centre lines and two dimension callouts. */}
        <lineSegments ref={centreLineRef} geometry={geometries.centreLines} material={materials.centreLine} />
        <lineSegments ref={asOutline} geometry={geometries.dims} material={materials.line} />
        <group ref={blueprintText} visible={false}>
          <Text font={FONT} characters={GLYPHS} fontSize={1.6} color={ink} anchorX="center" anchorY="bottom" position={[0, 35, FRONT + 0.4]}>
            Ø48
          </Text>
          <Text font={FONT} characters={GLYPHS} fontSize={1.4} color={ink} anchorX="left" anchorY="middle" position={[17, 13.2, FRONT + 0.4]}>
            Z=36
          </Text>
        </group>
      </group>
    </group>
  );
}

const noRaycast = () => undefined;

/** Callout text comes from the About "How the parts fit" list (one source of truth). */
function partLabel(part: GearPartId): string {
  return about.parts.find((p) => p.part === part)?.name ?? part;
}
