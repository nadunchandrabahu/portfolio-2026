"use client";

import { useGearboxStore } from "@/three/gearboxStore";

/**
 * While the chat drives the gearbox, the page's canvas is lifted into this
 * frame (three/Director.tsx measures it), so you can watch what a reply does
 * from anywhere on the page: beside the panel on desktop, above the sheet on
 * phones. Releasing hands the gearbox back to the scroll.
 */
export function GearboxViewer({ beside }: { beside: boolean }) {
  const release = useGearboxStore((s) => s.releaseToScroll);
  const place = `chat-viewer fixed ${beside ? "chat-viewer--beside" : ""}`;
  return (
    <>
      {/* The frame sits under the lifted canvas (z-56)... */}
      <div data-gearbox-slot="chat" className={`${place} z-[55] border border-steel-line bg-graphite shadow-panel`} />
      {/* ...and the chip over it, so the gears never cover it. */}
      <div className={`${place} pointer-events-none z-[57]`}>
        <ControlChip onRelease={release} className="pointer-events-auto absolute bottom-2.5 left-2.5" />
      </div>
    </>
  );
}

/** Shows that the chat has the gearbox, with a way to take it back (CLAUDE.md 7.8). */
export function ControlChip({ onRelease, className = "" }: { onRelease: () => void; className?: string }) {
  return (
    <div
      role="status"
      data-ui
      className={`flex items-center gap-2.5 rounded-full border border-steel-line bg-graphite/90 pl-3.5 text-fine text-concrete ${className}`}
    >
      <span aria-hidden="true" className="status-lamp" />
      Chat is driving
      <button
        type="button"
        onClick={onRelease}
        className="min-h-11 rounded-full px-3.5 font-medium text-brass hover:text-bone"
      >
        Release
      </button>
    </div>
  );
}
