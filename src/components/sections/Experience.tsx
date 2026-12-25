import Image from "next/image";
import { Reading, Title } from "@/components/layout/Scene";
import { Todo } from "@/components/ui/Todo";
import { experience } from "@/content/experience";
import { getSection } from "@/content/site";
import { isPending } from "@/content/types";
import { formatRange } from "@/lib/format";

export function Experience() {
  return (
    <Reading id="experience" tone="blue">
      <Title id="experience">{getSection("experience").title}</Title>
      <ol className="mt-14 md:mt-20">
        {experience.map((entry) =>
          isPending(entry) ? (
            <li key={entry.note} className="py-8">
              <Todo item={entry} />
            </li>
          ) : (
            <li
              key={`${entry.employer}-${entry.start}`}
              className="grid gap-x-10 gap-y-3 border-t border-steel-line py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:py-10"
            >
              <p className={`text-small tabular-nums md:pt-1.5 ${entry.end === "present" ? "text-brass" : "text-concrete"}`}>
                {formatRange(entry.start, entry.end)}
              </p>
              <div className="gap-8 sm:grid sm:grid-cols-[minmax(0,1fr)_11rem]">
                <div>
                  <h3 className="font-display text-h4 font-semibold text-bone">{entry.role}</h3>
                  <p className="mt-1 text-bone">{entry.employer}</p>
                  <p className="mt-3 max-w-measure text-concrete">{entry.line}</p>
                </div>
                {entry.image ? (
                  <div className="relative hidden aspect-[3/2] overflow-hidden rounded-frame sm:block">
                    <Image
                      src={entry.image.src}
                      alt={entry.image.alt}
                      fill
                      sizes="176px"
                      className="object-cover"
                      style={entry.image.position ? { objectPosition: entry.image.position } : undefined}
                    />
                  </div>
                ) : null}
              </div>
            </li>
          ),
        )}
      </ol>
    </Reading>
  );
}
