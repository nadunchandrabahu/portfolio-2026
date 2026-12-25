"use client";

/** Suggestion chips: tap to send that question. */
export function Suggestions({
  items,
  disabled,
  onPick,
}: {
  items: readonly string[];
  disabled: boolean;
  onPick: (text: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <ul aria-label="Suggested questions" className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(item)}
            className="min-h-11 rounded-[22px] border border-steel-line px-4 py-2 text-left text-small leading-snug text-bone transition-colors hover:border-brass/60 hover:text-brass disabled:opacity-50"
          >
            {item}
          </button>
        </li>
      ))}
    </ul>
  );
}
