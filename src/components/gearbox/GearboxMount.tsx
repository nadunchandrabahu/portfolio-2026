"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "@/lib/motion";
import { hasWebGL, isLowPower } from "@/three/webgl";

// The 3D chunk (three, R3F, drei, postprocessing) loads only on the client,
// after the page itself has painted (CLAUDE.md 7.7).
const GearboxStage = dynamic(() => import("@/three/GearboxStage"), { ssr: false });
const GearboxInspectCard = dynamic(() => import("./GearboxInspectCard"), { ssr: false });

/** If anything in the 3D tree throws, fall back to the poster. */
class CanvasBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onError();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Capability = { webgl: boolean; lowPower: boolean } | null;

/** Checked once the page has loaded and the browser has a spare moment. */
function useCapability(): Capability {
  const [capability, setCapability] = useState<Capability>(null);
  useEffect(() => {
    let cancelled = false;
    const check = () => {
      if (!cancelled) setCapability({ webgl: hasWebGL(), lowPower: isLowPower() });
    };
    const onLoad = () => {
      if (window.requestIdleCallback) window.requestIdleCallback(check, { timeout: 800 });
      else window.setTimeout(check, 80);
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", onLoad);
    };
  }, []);
  return capability;
}

const noop = () => () => undefined;
const useMounted = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

/** A render of the opening frame, for browsers without WebGL or JavaScript. */
function Poster() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a fallback most visitors never load
    <img src="/gearbox-poster.webp" alt="" className="absolute inset-x-0 top-0 h-[62svh] w-full object-cover opacity-90 wide:h-full wide:object-[78%_50%] [html[data-light]_&]:hidden" />
  );
}

/**
 * Mounts the gearbox stage behind the page: a fixed canvas on <body> that the
 * whole page scrolls over. With reduced motion it's one still frame that
 * belongs to the hero instead.
 */
export function GearboxMount() {
  const still = useReducedMotion();
  const mounted = useMounted();
  const capability = useCapability();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onError = useCallback(() => setFailed(true), []);

  if (!mounted) {
    return (
      <noscript>
        <Poster />
      </noscript>
    );
  }
  if (failed || capability?.webgl === false) return <Poster />;
  if (!capability) return null;

  const stage = (
    <div
      aria-hidden="true"
      data-still={still ? "" : undefined}
      className={`gearbox-stage transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
    >
      <CanvasBoundary onError={onError}>
        <GearboxStage key={still ? "still" : "film"} lowPower={capability.lowPower} still={still} onReady={onReady} />
      </CanvasBoundary>
      {ready ? <GearboxInspectCard /> : null}
    </div>
  );
  return still ? stage : createPortal(stage, document.body);
}
