import { Scene, Title } from "@/components/layout/Scene";
import { Todo } from "@/components/ui/Todo";
import { handsOn } from "@/content/handsOn";
import { getSection } from "@/content/site";
import { isPending } from "@/content/types";

/** The gearbox turns into its own engineering drawing beside this section. */
export function HandsOn() {
  return (
    <Scene id="hands-on" tone="straw" className="pb-[30svh]">
      <div data-shot="hands-on" className="pt-[52svh] wide:flex wide:min-h-[120svh] wide:items-center wide:pt-0">
        <div data-ui className="plate shade wide:w-[46%]">
          <Title id="hands-on">{getSection("hands-on").title}</Title>
          <p className="mt-6 max-w-[40ch] text-lead text-concrete">{handsOn.closing}</p>
          <ul className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2">
            {handsOn.tiles.map((tile) => (
              <li key={tile.label}>
                <h3 className="font-display text-h4 font-semibold text-bone">{tile.title.replace(/\.$/, "")}</h3>
                <div className="mt-2 space-y-2 text-concrete">
                  {tile.lines.map((line) => (isPending(line) ? <Todo key={line.note} item={line} /> : <p key={line}>{line}</p>))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Scene>
  );
}
