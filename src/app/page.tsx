import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Pillars } from "@/components/Pillars";
import { Experience } from "@/components/Experience";
import { Services } from "@/components/Services";
import { Skills } from "@/components/Skills";
import { Apps } from "@/components/Apps";
import { OpenSource } from "@/components/OpenSource";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main className="flex-1">
        <Hero />
        <Pillars />
        <Experience />
        <Services />
        <Skills />
        <Apps />
        <OpenSource />
      </main>
      <Footer />
    </>
  );
}
