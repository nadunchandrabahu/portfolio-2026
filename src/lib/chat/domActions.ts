"use client";

import type { ProjectId } from "@/content/projects";
import type { SectionId } from "@/content/site";
import { scrollIntoViewAccurately } from "@/lib/accurateScroll";
import { revealProjectCard } from "@/lib/revealProject";
import { useGearboxStore } from "@/three/gearboxStore";
import { STEP_MS, type ExecutorDeps } from "./executor";
import { setEffects } from "@/lib/theme";

/**
 * The browser side of the executor: store writes, scrolling and the card
 * pulse. Scrolls made here are marked, so the "visitor scrolled away, hand
 * control back" rule (ChatRoot) ignores them.
 */

let programmaticUntil = 0;
const markScroll = (ms = 1500) => {
  programmaticUntil = performance.now() + ms;
};
export const isProgrammaticScroll = () => performance.now() < programmaticUntil;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const inViewport = (el: Element | null) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.bottom > 80 && r.top < window.innerHeight - 80 && r.width > 0;
};

/** The gearbox joins the chat in its own viewer (GearboxViewer), on every screen size. */
export const hasChatViewer = () =>
  document.documentElement.hasAttribute("data-gearbox-stage");

export function domDeps(reducedMotion: boolean): ExecutorDeps {
  const behavior: ScrollBehavior = reducedMotion ? "auto" : "smooth";
  const store = useGearboxStore.getState;

  return {
    reducedMotion,
    apply: (partial) => store().apply(partial, "chat"),
    reset: () => store().reset(),
    async showGearbox() {
      if (hasChatViewer()) return;
      // Reduced motion or no WebGL: the gearbox stays in the hero.
      const hero = document.getElementById("hero");
      if (!hero || inViewport(hero)) return;
      markScroll();
      document.getElementById("hero")?.scrollIntoView({ behavior, block: "start" });
      if (!reducedMotion) await sleep(STEP_MS);
    },
    scrollToSection(id: SectionId) {
      markScroll();
      const section = document.getElementById(id);
      if (section) scrollIntoViewAccurately(section, { reducedMotion });
    },
    showProject(id: ProjectId) {
      // Longer than a plain scroll: revealProjectCard may re-centre once or twice.
      markScroll(4000);
      revealProjectCard(id, reducedMotion);
    },
    setEffects,
    sleep,
  };
}
