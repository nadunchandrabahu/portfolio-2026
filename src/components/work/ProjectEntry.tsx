import Image from "next/image";
import { Todo } from "@/components/ui/Todo";
import type { Project } from "@/content/projects";
import { isPending } from "@/content/types";
import { ProjectLinks } from "./ProjectLinks";
import { ProjectMedia } from "./ProjectMedia";

/** One project. On wide screens the gearbox dial at the left turns to point at it (`data-shot`). */
export function ProjectEntry({ project }: { project: Project }) {
  const titleId = `project-${project.id}`;
  return (
    <article
      data-project-id={project.id}
      data-shot={`project-${project.id}`}
      aria-labelledby={titleId}
      className="plate rounded-frame"
    >
      <ProjectMedia project={project} />
      <p className="mt-8 text-small text-brass">{project.category}</p>
      <div className={project.icon ? "mt-3 flex items-center gap-4" : "mt-2"}>
        {project.icon ? (
          // Decorative: the title beside it says the same thing.
          <Image src={project.icon} alt="" width={192} height={192} sizes="64px" className="size-14 shrink-0 sm:size-16" />
        ) : null}
        <h3 id={titleId} className="display text-h3 text-bone">
          {project.title}
        </h3>
      </div>
      {project.result ? (
        <p className="mt-5 border-l-2 border-brass pl-4 text-lead font-medium text-bone">
          <span className="sr-only">Result: </span>
          {project.result}
        </p>
      ) : null}
      <div className={project.photo ? "mt-6 gap-8 xl:grid xl:grid-cols-[minmax(0,1fr)_15rem]" : "mt-6"}>
        <div className="max-w-measure space-y-4 text-concrete">
          {project.description.map((paragraph) =>
            isPending(paragraph) ? <Todo key={paragraph.note} item={paragraph} /> : <p key={paragraph.slice(0, 32)}>{paragraph}</p>,
          )}
        </div>
        {project.photo ? (
          <div className="mt-6 max-w-sm xl:mt-1">
            <Image
              src={project.photo.src}
              alt={project.photo.alt}
              width={project.photo.width}
              height={project.photo.height}
              sizes="(min-width: 1280px) 15rem, 24rem"
              className="h-auto w-full rounded-frame"
            />
            {project.team ? <p className="mt-3 text-fine text-concrete">{project.team}</p> : null}
          </div>
        ) : null}
      </div>
      <p className="mt-6 max-w-measure text-small text-concrete">
        <span className="text-bone">Built with</span> {project.tech.join(", ")}
      </p>
      <ProjectLinks project={project} />
    </article>
  );
}
