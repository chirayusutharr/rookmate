
import Link from "next/link";
import {
  ArrowRight,
  Video,
  Globe2,
  ShieldCheck,
  Swords,
} from "lucide-react";

export default function Hero() {
  return (
    <main>
      <section className="site-container grid min-h-[650px] items-center gap-12 py-20 lg:grid-cols-2">

        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#b8d9c4]/20 bg-[#b8d9c4]/5 px-4 py-2 text-xs text-[#b8d9c4]">
            <span className="h-2 w-2 rounded-full bg-[#b8d9c4]" />
            A new way to play chess
          </div>

          <h1 className="max-w-[650px] text-5xl font-semibold leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
            Find your next
            <span className="block text-[#b8d9c4]">
              chess rival.
            </span>
          </h1>

          <p className="mt-7 max-w-[470px] text-base leading-8 text-[#9baaa5]">
            Meet strangers from around the world, connect face to face,
            and challenge each other to a game of chess.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/matchmaking" className="accent-button">
              Start matching
              <ArrowRight size={18} />
            </Link>

            <a href="#how-it-works" className="secondary-button">
              How it works
            </a>
          </div>

          <div className="mt-12 flex flex-wrap gap-6 text-xs text-[#9baaa5]">
            <span className="flex items-center gap-2">
              <Globe2 size={16} /> Worldwide players
            </span>
            <span className="flex items-center gap-2">
              <Video size={16} /> Live video chat
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={16} /> Mutual acceptance
            </span>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-8 rounded-full bg-[#b8d9c4]/5 blur-3xl" />

          <div className="glass relative overflow-hidden rounded-3xl p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Your next opponent</p>
                <p className="mt-1 text-xs text-[#9baaa5]">
                  Somewhere in the world
                </p>
              </div>
              <span className="rounded-full bg-[#b8d9c4]/10 px-3 py-1 text-xs text-[#b8d9c4]">
                Random match
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl bg-[#29383a]">
                <div className="text-5xl">♟</div>
                <p className="mt-3 text-xs text-[#9baaa5]">You</p>
              </div>

              <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl bg-[#29383a]">
                <div className="text-5xl text-[#b8d9c4]">?</div>
                <p className="mt-3 text-xs text-[#9baaa5]">
                  Unknown player
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-[#101719] p-5 text-center">
              <Swords className="mx-auto mb-2 text-[#b8d9c4]" size={28} />
              <p className="font-medium">One connection. One game.</p>
              <p className="mt-1 text-xs text-[#9baaa5]">
                Your next opponent is waiting.
              </p>
            </div>

            <Link
              href="/matchmaking"
              className="accent-button mt-4 w-full"
            >
              Find an opponent <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-t border-white/10 py-20"
      >
        <div className="site-container">
          <div className="mb-12 text-center">
            <p className="text-xs uppercase tracking-[0.25em] text-[#b8d9c4]">
              Simple process
            </p>
            <h2 className="mt-4 text-3xl font-semibold">
              Three steps to a new rival
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {[
              ["01", "Find someone", "Get randomly connected with a chess player anywhere in the world."],
              ["02", "Both say yes", "See your potential opponent and both choose Play to accept."],
              ["03", "Play chess", "Connect through video and enjoy a real-time chess match."],
            ].map(([number, title, description]) => (
              <div key={number} className="glass rounded-2xl p-7">
                <p className="text-sm text-[#b8d9c4]">{number}</p>
                <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#9baaa5]">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="site-container py-16 text-center">
        <h2 className="text-3xl font-semibold">
          The world is your chess club.
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#9baaa5]">
          No need to know someone beforehand. Just connect,
          accept the match, and play.
        </p>
      </section>
    </main>
  );
}
