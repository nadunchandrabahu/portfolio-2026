"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { sections, site, type SectionId } from "@/content/site";
import { SHOW_PLACEHOLDERS } from "@/content/types";
import { AskAiButton } from "@/components/chat/ChatLauncher";
import { ResumeLink } from "@/components/ui/ResumeLink";
import { scrollIntoViewAccurately } from "@/lib/accurateScroll";
import { ThemeSwitcher } from "./ThemeSwitcher";

const navItems = sections.filter((s) => s.nav);
const showResume = site.resume.available || SHOW_PLACEHOLDERS;

function useActiveSection(): SectionId | null {
  const [active, setActive] = useState<SectionId | null>(null);

  useEffect(() => {
    const targets = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);

    // A section is "active" when it crosses a line just under the nav.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id as SectionId);
        }
      },
      { rootMargin: "-30% 0px -65% 0px" },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return active;
}

/**
 * In-page links (#projects, #contact, "Back to top"…) scroll with
 * scrollIntoViewAccurately instead of the browser's jump, so they land on
 * the section even while lazily rendered sections change height on the way.
 * The URL hash and keyboard focus move as they would natively. Without
 * JavaScript the links still work as plain anchors.
 */
function useAccurateInPageLinks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      const id = link ? decodeURIComponent(link.hash.slice(1)) : "";
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      if (window.location.hash !== `#${id}`) window.history.pushState(null, "", `#${id}`);
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      scrollIntoViewAccurately(target, { reducedMotion });
      // Like a native jump: the next Tab continues from the section.
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
}

/** True once the page has moved, so the header can gain a background. */
function useScrolled(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("scroll", onChange, { passive: true });
      return () => window.removeEventListener("scroll", onChange);
    },
    () => window.scrollY > 24,
    () => false,
  );
}

export function Nav() {
  useAccurateInPageLinks();
  const active = useActiveSection();
  const scrolled = useScrolled();
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = () => menuRef.current?.hidePopover();
  const resumeTitle = site.resume.available ? undefined : "TODO(nadun): resume PDF not supplied yet";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled ? "bg-graphite/80 backdrop-blur-lg" : "nav-scrim"}`}
    >
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-[88rem] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12"
      >
        <a href="#hero" className="-ml-1 inline-flex min-h-11 items-center px-1 font-display text-lg font-bold tracking-tight text-bone [font-stretch:118%]">
          <span aria-hidden="true">{site.monogram}</span>
          <span className="sr-only">{site.name}, back to top</span>
        </a>

        <div className="flex items-center gap-1 lg:gap-2">
          <ul className="hidden items-center lg:flex">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={active === item.id ? "location" : undefined}
                  className="inline-flex min-h-11 items-center px-3 text-small text-bone/85 transition-colors hover:text-bone aria-[current=location]:text-bone"
                >
                  {item.nav}
                </a>
              </li>
            ))}
            {showResume ? (
              <li>
                <ResumeLink
                  title={resumeTitle}
                  className="inline-flex min-h-11 items-center px-3 text-small text-bone/85 transition-colors hover:text-bone"
                >
                  Resume
                </ResumeLink>
              </li>
            ) : null}
            <li className="mx-3">
              <AskAiButton className="btn btn-line min-h-10 px-4" />
            </li>
          </ul>

          <ThemeSwitcher />

          <button
            type="button"
            popoverTarget="site-menu"
            className="-mr-2 inline-flex size-11 items-center justify-center text-bone lg:hidden"
          >
            <Menu aria-hidden="true" className="size-6" />
            <span className="sr-only">Open menu</span>
          </button>
        </div>
      </nav>
      <div aria-hidden="true" className="temper-line" />

      <div
        id="site-menu"
        ref={menuRef}
        popover="auto"
        aria-label="Site menu"
        className="sheet-menu m-0 h-dvh max-h-none w-full max-w-none flex-col border-0 bg-graphite p-0 text-bone [&:popover-open]:flex"
      >
        <div className="flex h-16 shrink-0 items-center justify-end px-5 sm:px-8">
          <button
            type="button"
            popoverTarget="site-menu"
            popoverTargetAction="hide"
            className="-mr-2 inline-flex size-11 items-center justify-center"
          >
            <X aria-hidden="true" className="size-6" />
            <span className="sr-only">Close menu</span>
          </button>
        </div>
        <ul className="flex flex-1 flex-col justify-end gap-1 overflow-y-auto px-5 pb-10 sm:px-8">
          {navItems.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={closeMenu}
                aria-current={active === item.id ? "location" : undefined}
                className="display flex min-h-14 items-center text-[clamp(2rem,10vw,3.25rem)] leading-tight aria-[current=location]:text-brass"
              >
                {item.nav}
              </a>
            </li>
          ))}
          {showResume ? (
            <li className="mt-6">
              <ResumeLink title={resumeTitle} className="btn btn-line">
                View resume
              </ResumeLink>
            </li>
          ) : null}
        </ul>
      </div>
    </header>
  );
}
