import { Reading, Title } from "@/components/layout/Scene";
import { getSection } from "@/content/site";
import { skillDrawers } from "@/content/skills";

export function Toolbox() {
  return (
    <Reading id="skills" tone="blue" className="cover-in">
      <Title id="skills">{getSection("skills").title}</Title>
      <dl className="mt-14 border-t border-steel-line md:mt-20">
        {skillDrawers.map((drawer) => (
          <div key={drawer.id} className="grid gap-x-10 gap-y-3 border-b border-steel-line py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:py-9">
            <dt className="font-display text-h4 font-semibold text-brass">{drawer.label}</dt>
            <dd>
              <ul className="flex flex-wrap gap-x-6 gap-y-1.5 text-lead text-bone">
                {drawer.skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </Reading>
  );
}
