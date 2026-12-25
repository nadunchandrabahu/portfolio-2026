import Image from "next/image";
import { Scene, Title } from "@/components/layout/Scene";
import { about, type GearPartId } from "@/content/about";
import { getSection } from "@/content/site";

/** Each part keeps its own colour on the temper scale, on the page and on the gearbox. */
const PART_TONES: Record<GearPartId, string> = {
  engineering: "tone-straw",
  data: "tone-bronze",
  ai: "tone-violet",
  build: "tone-blue",
  sun: "tone-straw",
};

export function About() {
  return (
    <Scene id="about" tone="violet">
      <div data-shot="about" className="pt-[48svh] wide:flex wide:min-h-[125svh] wide:items-center wide:pt-0">
        <div data-ui className="plate shade wide:w-[44%]">
          <Title id="about">{getSection("about").title}</Title>
          <div className="mt-8 max-w-measure space-y-5">
            <Image
              src={about.portrait.src}
              alt={about.portrait.alt}
              width={about.portrait.width}
              height={about.portrait.height}
              sizes="112px"
              className="mb-7 size-28 rounded-full object-cover"
            />
            {about.paragraphs.map((p, i) => (
              <p key={p.slice(0, 32)} className={i === 0 ? "text-lead text-bone" : "text-concrete"}>
                {p}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* How the parts fit: the camera visits each gear as its name goes by. */}
      <h3 className="sr-only">{about.partsTitle}</h3>
      <ol>
        {about.parts.map((part) => (
          <li
            key={part.part}
            data-shot={`part-${part.part}`}
            className={`flex min-h-[92svh] items-end pb-[14svh] wide:min-h-[100svh] wide:items-center wide:pb-0 ${PART_TONES[part.part]}`}
          >
            <div data-ui className="shade wide:w-[48%]">
              <h4 className="display text-[clamp(2.1rem,1.1rem+4.2vw,5.2rem)] leading-[0.98] text-brass">{part.name}</h4>
              <p className="mt-5 max-w-[30ch] text-lead text-bone">{part.line}</p>
            </div>
          </li>
        ))}
      </ol>
    </Scene>
  );
}
