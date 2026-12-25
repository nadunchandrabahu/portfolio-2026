import { Award, FileText } from "lucide-react";
import { Reading, Title } from "@/components/layout/Scene";
import { DownloadButton, ExternalButton, PlaceholderButton } from "@/components/ui/ExternalButton";
import { Todo } from "@/components/ui/Todo";
import { certificates, certificatesIntro } from "@/content/certificates";
import { degrees, type Degree } from "@/content/education";
import { getSection } from "@/content/site";
import { isPending, SHOW_PLACEHOLDERS } from "@/content/types";
import { formatMonth } from "@/lib/format";

// Placeholder slots show in development only (CLAUDE.md 5.7).
const visibleCertificates = certificates.filter((c) => c.status === "published" || SHOW_PLACEHOLDERS);

function DegreeActions({ degree }: { degree: Degree }) {
  const { research, credentialUrl } = degree;
  const file = research && !isPending(research) ? research : null;
  const missing = isPending(research) && SHOW_PLACEHOLDERS ? research : null;
  if (!credentialUrl && !file && !missing) return null;
  return (
    <div className="mt-auto flex flex-wrap gap-3 pt-8">
      {credentialUrl ? (
        <ExternalButton href={credentialUrl} icon={Award} label={degree.title}>
          View certificate
        </ExternalButton>
      ) : null}
      {file ? (
        <DownloadButton href={file.href} fileName={file.fileName}>
          View research
        </DownloadButton>
      ) : missing ? (
        <PlaceholderButton icon={FileText}>View research</PlaceholderButton>
      ) : null}
      {missing ? <Todo item={missing} /> : null}
    </div>
  );
}

export function Education() {
  return (
    <Reading id="education" tone="straw" className="cover-out">
      <Title id="education">{getSection("education").title}</Title>
      <ul className="mt-14 grid gap-5 md:mt-20 lg:grid-cols-2">
        {degrees.map((degree) => (
          <li key={degree.title} className="flex flex-col rounded-panel bg-machined p-6 sm:p-9">
            <h3 className="display text-[clamp(1.5rem,1.2rem+1.1vw,2.25rem)] leading-tight text-bone">{degree.title}</h3>
            <p className="mt-4 text-bone">
              {degree.institution}, {degree.place}
            </p>
            <p className="text-concrete">{degree.years}</p>
            {degree.note ? <p className="mt-4 max-w-[46ch] text-concrete">{degree.note}</p> : null}
            <DegreeActions degree={degree} />
            {degree.pendingNotes?.map((item) => <Todo key={item.note} item={item} />)}
          </li>
        ))}
      </ul>

      {visibleCertificates.length > 0 ? (
        <div className="mt-20 md:mt-28">
          <h3 className="display text-h3 text-bone">{certificatesIntro.title}</h3>
          <ul className="mt-8 grid gap-x-12 lg:grid-cols-2">
            {visibleCertificates.map((cert) => (
              <li key={cert.id} className="flex items-start justify-between gap-6 border-t border-steel-line py-5">
                <div>
                  <h4 className="font-medium text-bone">{cert.title}</h4>
                  <p className="mt-1 text-small text-concrete">
                    {cert.issuer}, {formatMonth(cert.date)}
                    {cert.hours ? `, ${cert.hours} hours` : ""}
                  </p>
                  {cert.skills.length ? <p className="mt-1 text-small text-concrete">Covers {cert.skills.join(", ")}</p> : null}
                </div>
                {cert.credentialUrl ? (
                  <a
                    href={cert.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="-my-2 inline-flex min-h-11 shrink-0 items-center text-small font-medium text-brass underline decoration-1 underline-offset-4 hover:text-bone"
                  >
                    Verify
                    <span className="sr-only"> {cert.title} (opens in a new tab)</span>
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Reading>
  );
}
