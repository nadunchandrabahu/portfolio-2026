import { Scene, Title } from "@/components/layout/Scene";
import { GithubIcon, LinkedinIcon } from "@/components/ui/BrandIcons";
import { EmailBlock } from "@/components/ui/Email";
import { DownloadButton, ExternalButton } from "@/components/ui/ExternalButton";
import { Todo } from "@/components/ui/Todo";
import { getSection, resumePending, site } from "@/content/site";

export function Contact() {
  return (
    <Scene id="contact" tone="straw">
      <div data-shot="contact" className="flex min-h-[100svh] flex-col justify-end pt-[44svh] pb-[8svh] wide:min-h-[115svh] wide:justify-center wide:pt-[10svh] wide:pb-0">
        <div data-ui className="plate shade wide:w-fit wide:max-w-[62%]">
          <Title id="contact">{getSection("contact").title}</Title>
          <p className="mt-6 max-w-[40ch] text-lead text-concrete">{site.contact.line}</p>
          <div className="mt-10">
            <EmailBlock />
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ExternalButton href={site.links.linkedin} icon={LinkedinIcon}>
              LinkedIn
            </ExternalButton>
            <ExternalButton href={site.links.github} icon={GithubIcon}>
              GitHub
            </ExternalButton>
            {site.resume.available ? (
              <DownloadButton href={site.resume.href} fileName={site.resume.fileName}>
                Download resume
              </DownloadButton>
            ) : resumePending ? (
              <Todo item={resumePending} />
            ) : null}
          </div>
          <p className="mt-8 text-concrete">{site.location}</p>
        </div>
      </div>
    </Scene>
  );
}
