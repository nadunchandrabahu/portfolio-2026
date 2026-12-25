import type { Figure } from "@/content/projects";

/**
 * Drawn figures for projects with no screenshot of their own. Each one
 * explains the problem using facts from the project's description, instead of
 * a stock photo. Colours follow the section's accent.
 */

/** Clinical NLP: one abbreviation, several meanings. Common clinical expansions of "RA". */
function Abbreviation() {
  const senses = ["rheumatoid arthritis", "right atrium", "room air"];
  return (
    <figure className="grid aspect-[4/3] w-full grid-cols-[auto_1fr] items-center gap-x-[5%] p-[7%] sm:aspect-video" aria-label="The abbreviation RA can mean rheumatoid arthritis, right atrium or room air. The model has to pick the right one from context.">
      <span aria-hidden="true" className="display text-[clamp(4.5rem,13vw,11rem)] leading-none text-bone">
        RA
      </span>
      <ul aria-hidden="true" className="space-y-[0.9em] text-[clamp(0.95rem,1.5vw,1.45rem)] leading-tight">
        {senses.map((sense, i) => (
          <li key={sense} className={`flex items-center gap-[0.8em] ${i === 1 ? "font-medium text-brass" : "text-concrete"}`}>
            <span className={`h-px w-[clamp(1rem,4vw,4rem)] shrink-0 ${i === 1 ? "bg-brass" : "bg-steel-line"}`} />
            {sense}
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Mortgage defaults: 75 raw fields, 13 kept. Which tiles are lit is illustrative; the counts are real. */
const KEPT = new Set([3, 9, 16, 22, 24, 31, 37, 43, 48, 54, 61, 66, 72]);
function Fields() {
  return (
    <figure className="w-full p-[7%]" aria-label="75 raw fields, of which 13 were kept as predictors.">
      <div aria-hidden="true" className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-[1.4%]">
        {Array.from({ length: 75 }, (_, i) => (
          <span key={i} className={`aspect-square rounded-[2px] ${KEPT.has(i) ? "bg-brass" : "bg-steel-line/70"}`} />
        ))}
      </div>
      <figcaption aria-hidden="true" className="mt-[5%] flex justify-between text-small text-concrete">
        <span>75 fields in the raw data</span>
        <span className="text-brass">13 predictors kept</span>
      </figcaption>
    </figure>
  );
}

/** Multi-instance learning: only the bag is labelled; one positive instance makes it positive. */
function Bags() {
  const bags = [
    { x: 100, hot: -1 },
    { x: 300, hot: 4 },
    { x: 500, hot: -1 },
  ];
  const dots = [
    [-34, -30], [8, -42], [40, -14], [-46, 10], [-4, 2], [30, 26], [-22, 40], [12, 48],
  ] as const;
  return (
    <figure className="w-full p-[5%]" aria-label="Three bags of points. Only the bag is labelled: one positive point makes the whole bag positive.">
      <svg viewBox="0 0 600 230" aria-hidden="true" className="w-full">
        {bags.map((bag) => {
          const positive = bag.hot >= 0;
          return (
            <g key={bag.x} transform={`translate(${bag.x} 95)`}>
              <circle r={82} fill="none" stroke={positive ? "var(--brass)" : "var(--steel-line)"} strokeWidth={positive ? 2.5 : 1.5} />
              {dots.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={7} fill={i === bag.hot ? "var(--brass)" : "var(--concrete)"} opacity={i === bag.hot ? 1 : 0.45} />
              ))}
              <text y={118} textAnchor="middle" fontSize={17} fill={positive ? "var(--brass)" : "var(--concrete)"}>
                {positive ? "positive bag" : "negative bag"}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

const FIGURES: Record<Figure, () => React.JSX.Element> = { abbreviation: Abbreviation, fields: Fields, bags: Bags };

export function ProjectFigure({ figure }: { figure: Figure }) {
  const Drawing = FIGURES[figure];
  return (
    <div className="open-up flex items-center overflow-hidden rounded-frame border border-steel-line bg-cast">
      <Drawing />
    </div>
  );
}
