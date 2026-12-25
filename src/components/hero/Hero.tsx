import { AskAiButton } from "@/components/chat/ChatLauncher";
import { GearboxMount } from "@/components/gearbox/GearboxMount";
import { GithubIcon, LinkedinIcon } from "@/components/ui/BrandIcons";
import { EmailIconLink } from "@/components/ui/Email";
import { ResumeLink } from "@/components/ui/ResumeLink";
import { site } from "@/content/site";

const iconLink =
  "inline-flex size-11 items-center justify-center rounded-full text-concrete transition-colors hover:text-brass";

const delay = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** The opening frame: lights come up on the gearbox while the name rises. */
export function Hero() {
  const [first, ...rest] = site.name.split(" ");
  return (
    <section id="hero" aria-labelledby="hero-title" data-section="hero" data-scene="hero" data-shot="hero" className="tone-straw relative">
      <GearboxMount />
      <div aria-hidden="true" className="hero-scrim pointer-events-none absolute inset-0" />
      <div className="relative mx-auto flex min-h-svh w-full max-w-[88rem] flex-col justify-end px-5 pt-[46svh] pb-7 sm:px-8 lg:px-12 lg:pb-12 wide:pt-24">
        <div data-ui className="w-fit">
          <h1 id="hero-title" className="display text-display-xl text-bone wide:text-[clamp(4rem,min(7.1vw,13svh),8.5rem)]">
            <span className="rise">
              <span style={delay(0)}>{first} </span>
            </span>
            <span className="rise">
              <span style={delay(1)}>{rest.join(" ")}</span>
            </span>
          </h1>
          <p className="settle mt-4 font-display text-h4 font-semibold text-brass lg:mt-6" style={delay(3)}>
            {site.role}
          </p>
          <p className="settle mt-3 max-w-[min(54ch,100%)] text-pretty text-concrete" style={delay(4)}>
            {site.heroLine}
          </p>

          <div className="settle mt-6 flex flex-wrap items-center gap-2.5 lg:mt-8" style={delay(5)}>
            <a href="#projects" className="btn btn-solid">
              View projects
            </a>
            {site.resume.available ? <ResumeLink className="btn btn-line">View resume</ResumeLink> : null}
            <AskAiButton className="btn btn-line max-sm:hidden" />
            <div className="flex items-center max-sm:-ml-2.5 max-sm:w-full">
              <a href={site.links.github} rel="noopener noreferrer" target="_blank" className={iconLink}>
                <GithubIcon />
                <span className="sr-only">GitHub (opens in a new tab)</span>
              </a>
              <a href={site.links.linkedin} rel="noopener noreferrer" target="_blank" className={iconLink}>
                <LinkedinIcon />
                <span className="sr-only">LinkedIn (opens in a new tab)</span>
              </a>
              <EmailIconLink className={iconLink} />
            </div>
          </div>

          <p className="settle mt-3 flex items-center gap-3 max-lg:pr-16 text-small text-concrete lg:mt-7" style={delay(6)}>
            <span className="status-lamp shrink-0" aria-hidden="true" />
            {site.availability}
          </p>
        </div>
      </div>
    </section>
  );
}
