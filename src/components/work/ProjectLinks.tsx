import { Globe } from "lucide-react";
import { AppleIcon, GithubIcon, GooglePlayIcon } from "@/components/ui/BrandIcons";
import { ExternalButton, PlaceholderButton } from "@/components/ui/ExternalButton";
import { Todo } from "@/components/ui/Todo";
import { LINK_KEYS, LINK_LABELS, type LinkKey, type Project } from "@/content/projects";
import { isPending } from "@/content/types";

const ICONS: Record<LinkKey, React.ComponentType<{ className?: string }>> = {
  live: Globe,
  appStore: AppleIcon,
  googlePlay: GooglePlayIcon,
  github: GithubIcon,
};

/**
 * Where to open a project: live site, app stores, GitHub. Only the ones it
 * has. A store it hasn't reached yet shows disabled, with the reason.
 */
export function ProjectLinks({ project }: { project: Project }) {
  const keys = LINK_KEYS.filter((key) => project.links[key] !== undefined);
  if (!keys.length && !project.linkNote) return null;
  const first = keys.find((key) => typeof project.links[key] === "string");

  return (
    <div className="mt-8 flex flex-col gap-3">
      <ul className="flex flex-wrap gap-3" aria-label={`${project.title} links`}>
        {keys.map((key) => {
          const link = project.links[key];
          return (
            <li key={key}>
              {typeof link === "string" ? (
                <ExternalButton href={link} icon={ICONS[key]} solid={key === first} label={project.title}>
                  {LINK_LABELS[key]}
                </ExternalButton>
              ) : (
                <PlaceholderButton icon={ICONS[key]} reason={link && "unavailable" in link ? link.unavailable : undefined}>
                  {LINK_LABELS[key]}
                </PlaceholderButton>
              )}
            </li>
          );
        })}
      </ul>
      {project.linkNote ? <p className="text-small text-concrete">{project.linkNote}</p> : null}
      {keys
        .map((key) => project.links[key])
        .filter(isPending)
        .map((item) => (
          <Todo key={item.note} item={item} />
        ))}
    </div>
  );
}
