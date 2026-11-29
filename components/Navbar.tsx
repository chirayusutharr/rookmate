
import Link from "next/link";
import { ChessKnight, Globe2 } from "lucide-react";

export default function Navbar() {
  return (
    <header className="border-b border-white/10">
      <div className="site-container flex h-[76px] items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b8d9c4] text-[#14231c]">
            <ChessKnight size={25} />
          </div>
          <span className="text-xl font-bold tracking-tight">
            chessmate<span className="text-[#b8d9c4]">.</span>
          </span>
        </Link>

        <div className="hidden items-center gap-7 text-sm text-[#9baaa5] sm:flex">
          <Link href="/" className="hover:text-white">Home</Link>
          <a href="#how-it-works" className="hover:text-white">
            How it works
          </a>
          <a href="#about" className="hover:text-white">About</a>
        </div>

        <div className="flex items-center gap-2 text-sm text-[#b8d9c4]">
          <Globe2 size={17} />
          <span>Global</span>
        </div>
      </div>
    </header>
  );
}
