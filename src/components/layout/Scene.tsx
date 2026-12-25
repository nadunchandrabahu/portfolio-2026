import type { SectionId } from "@/content/site";

export type Tone = "straw" | "bronze" | "violet" | "blue";
const TONES: Record<Tone, string> = {
  straw: "tone-straw",
  bronze: "tone-bronze",
  violet: "tone-violet",
  blue: "tone-blue",
};

const inner = "mx-auto w-full max-w-[88rem] px-5 sm:px-8 lg:px-12";

/** A section the gearbox plays in: transparent, with the canvas behind it. */
export function Scene({
  id,
  tone,
  children,
  className = "",
}: {
  id: SectionId;
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      data-section={id}
      data-scene={id}
      className={`relative ${TONES[tone]} ${className}`}
    >
      <div className={inner}>{children}</div>
    </section>
  );
}

/** A reading section: solid, so nothing moves behind the words. */
export function Reading({
  id,
  tone,
  children,
  className = "",
}: {
  id: SectionId;
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} data-section={id} className={`cover ${TONES[tone]} py-20 md:py-32 ${className}`}>
      <div className={inner}>{children}</div>
    </section>
  );
}

/** Section title. */
export function Title({ id, children, className = "" }: { id: SectionId; children: React.ReactNode; className?: string }) {
  return (
    <h2 id={`${id}-title`} className={`display text-h2 text-bone ${className}`}>
      {children}
    </h2>
  );
}
