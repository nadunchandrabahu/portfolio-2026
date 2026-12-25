import { Download } from "lucide-react";
import type { ComponentType } from "react";

type Icon = ComponentType<{ className?: string; "aria-hidden"?: "true" }>;

/** Opens an external page in a new tab. */
export function ExternalButton({
  href,
  icon: Icon,
  solid = false,
  label,
  children,
}: {
  href: string;
  icon?: Icon;
  solid?: boolean;
  /** What the link is for, when the visible text alone is ambiguous. */
  label?: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`btn ${solid ? "btn-solid" : "btn-line"}`}>
      {Icon ? <Icon aria-hidden="true" className="size-[1.1rem]" /> : null}
      {children}
      <span className="sr-only">
        {label ? `, ${label}` : ""} (opens in a new tab)
      </span>
    </a>
  );
}

/** The same button for a file on this site: it downloads the file. */
export function DownloadButton({ href, fileName, children }: { href: string; fileName: string; children: React.ReactNode }) {
  return (
    <a href={href} download={fileName} className="btn btn-line">
      <Download aria-hidden="true" className="size-[1.1rem]" />
      {children}
      <span className="sr-only"> (PDF download)</span>
    </a>
  );
}

/** A dashed, disabled button for a link that isn't public yet, with the reason on it. */
export function PlaceholderButton({
  icon: Icon,
  reason = "no public link yet",
  children,
}: {
  icon?: Icon;
  reason?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className="btn cursor-default border-dashed text-concrete"
      style={{ borderColor: "color-mix(in srgb, var(--concrete) 55%, transparent)" }}
    >
      {Icon ? <Icon aria-hidden="true" className="size-[1.1rem]" /> : null}
      {children}
      <span className="text-fine">({reason})</span>
    </span>
  );
}
