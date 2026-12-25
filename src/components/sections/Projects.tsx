import { Scene, Title } from "@/components/layout/Scene";
import { ProjectEntry } from "@/components/work/ProjectEntry";
import { projects, projectsIntro } from "@/content/projects";
import { getSection } from "@/content/site";

export function Projects() {
  return (
    <Scene id="projects" tone="bronze">
      {/* Links to the section's old name still land here. */}
      <span id="work" className="absolute top-0" />
      <header data-shot="projects" className="flex min-h-[88svh] flex-col justify-end pb-[4svh] wide:min-h-[105svh] wide:justify-center wide:pb-0">
        <div data-ui className="plate shade">
          <Title id="projects">{getSection("projects").title}</Title>
          <p className="mt-6 max-w-[34ch] text-lead text-concrete">{projectsIntro}</p>
        </div>
      </header>
      <ol className="space-y-[30svh] pb-[24svh] wide:ml-[42%] wide:space-y-[26svh]">
        {projects.map((project) => (
          <li key={project.id}>
            <ProjectEntry project={project} />
          </li>
        ))}
      </ol>
    </Scene>
  );
}
