import { ChatLauncher } from "@/components/chat/ChatLauncher";
import { Hero } from "@/components/hero/Hero";
import { Footer } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import { PersonJsonLd } from "@/components/layout/PersonJsonLd";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Education } from "@/components/sections/Education";
import { Experience } from "@/components/sections/Experience";
import { HandsOn } from "@/components/sections/HandsOn";
import { Projects } from "@/components/sections/Projects";
import { Toolbox } from "@/components/sections/Toolbox";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[100] rounded-sm bg-brass px-4 py-3 text-small text-graphite focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main" tabIndex={-1} className="relative z-10 focus:outline-none">
        <Hero />
        <Projects />
        <About />
        <HandsOn />
        <Toolbox />
        <Experience />
        <Education />
        <Contact />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
      <ChatLauncher />
      <PersonJsonLd />
    </>
  );
}
