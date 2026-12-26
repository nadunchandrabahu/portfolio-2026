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
              {/* Phones: a small thumbnail beside the title, the line full width below. */}
              <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-x-5 sm:grid-cols-[minmax(0,1fr)_11rem] sm:grid-rows-[auto_1fr] sm:gap-x-8">
                <div className={entry.image ? "" : "col-span-2 sm:col-span-1"}>
                  <h3 className="font-display text-h4 font-semibold text-bone">{entry.role}</h3>
                  <p className="mt-1 text-bone">{entry.employer}</p>
                </div>
                {entry.image ? (
                  <div className="relative mt-1 aspect-[3/2] self-start overflow-hidden rounded-frame sm:row-span-2 sm:mt-0">
                    <Image
                      src={entry.image.src}
                      alt={entry.image.alt}
                      fill
                      sizes="(min-width: 640px) 176px, 104px"
                      className="object-cover"
                      style={entry.image.position ? { objectPosition: entry.image.position } : undefined}
                    />
                  </div>
                ) : null}
                <p className="col-span-2 mt-3 max-w-measure text-concrete sm:col-span-1 sm:col-start-1">{entry.line}</p>
              </div>
            </li>
          ),
        )}
      </ol>
    </Reading>
  );
}
