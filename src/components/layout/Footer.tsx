import { ArrowUp } from "lucide-react";
import { site } from "@/content/site";

/** The closing frame: the gearbox face on, its cross above the verse. */
export function Footer() {
  return (
    <footer data-scene="contact" data-shot="finale" className="foot-shade tone-straw relative flex min-h-[100svh] flex-col justify-end">
      <div className="mx-auto w-full max-w-[88rem] px-5 pb-8 sm:px-8 lg:px-12">
        <figure data-ui className="mx-auto max-w-3xl text-center">
          <blockquote className="font-sans-italic text-lead text-balance text-bone italic">
            <p>&ldquo;{site.verse.text}&rdquo;</p>
          </blockquote>
          <figcaption className="mt-4 text-small text-brass">{site.verse.reference}</figcaption>
        </figure>
        <div data-ui className="mt-10 flex flex-col gap-1 text-fine text-concrete sm:flex-row sm:items-center sm:justify-between">
          <p>
            {site.footer.copyright}. {site.footer.credit}.
          </p>
          <a href="#hero" className="link-underline inline-flex min-h-11 w-fit items-center gap-1.5 hover:text-bone">
            Back to top
            <ArrowUp aria-hidden="true" className="size-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
