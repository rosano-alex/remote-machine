import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Pillars } from "@/components/Pillars";
import { Experience } from "@/components/Experience";
import { Skills } from "@/components/Skills";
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
        <Skills />
        <OpenSource />
      </main>
      <Footer />
    </>
  );
}
