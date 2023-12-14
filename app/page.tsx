import SiteHeader from "@/components/SiteHeader";
import Hero from "@/components/Hero";
import Marquee from "@/components/x";
import About from "@/components/About";
import Work from "@/components/Work";
import Experience from "@/components/Experience";
import Skills from "@/components/Skills";
import OpenSource from "@/components/OpenSource";
import Contact from "@/components/Contact";
import SiteFooter from "@/components/SiteFooter";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="top">
          {/* <Marquee />  */}
        <Hero />
        <About />
        <Work />
        <Experience />
        <Skills />
        <OpenSource />
        <Contact />
      </main>
      <SiteFooter />
    </>
  );
}
