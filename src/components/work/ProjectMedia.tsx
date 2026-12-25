import Image from "next/image";
import type { Project } from "@/content/projects";
import { ProjectFigure } from "./Figures";

const SIZES = "(min-width: 1024px) 54vw, 100vw";

/** A project's picture: a screenshot or photo, phone screens, or a drawn figure. */
export function ProjectMedia({ project }: { project: Project }) {
  const { image, screens, figure } = project;
  if (screens) {
    return (
      <div className="open-up relative overflow-hidden rounded-frame border border-steel-line bg-gradient-to-b from-[#12335c] to-[#07101f]">
        <ul className="flex justify-center gap-[5%] px-[8%] pt-[8%]">
          {screens.map((screen, i) => (
            <li key={screen.src} className={`w-[42%] max-w-64 ${i % 2 ? "mt-[9%]" : ""} -mb-[22%]`}>
              <div className="overflow-hidden rounded-[clamp(1.2rem,3vw,2.2rem)] border-[clamp(4px,0.6vw,7px)] border-[#05070b] bg-[#05070b] shadow-panel ring-1 ring-[#4a5a72]">
                <Image src={screen.src} alt={screen.alt} width={720} height={1565} sizes="(min-width: 1024px) 18rem, 42vw" className="h-auto w-full" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (figure) return <ProjectFigure figure={figure} />;
  if (!image) return null;
  return (
    <div className="open-up overflow-hidden rounded-frame border border-steel-line bg-cast">
      <Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes={SIZES} className="h-auto w-full" />
    </div>
  );
}
