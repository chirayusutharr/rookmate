
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";

export default function Home() {
  return (
    <>
      <Navbar />
      <Hero />
      <footer className="border-t border-white/10 py-7 text-center text-xs text-[#9baaa5]">
        © 2026 ChessMate. Meet. Connect. Play.
      </footer>
    </>
  );
}
