
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Globe2,
  Video,
  Mic,
  Check,
  X,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

const opponents = [
  { name: "Alex", country: "United Kingdom", flag: "🇬🇧" },
  { name: "Noah", country: "Germany", flag: "🇩🇪" },
  { name: "Lucas", country: "Brazil", flag: "🇧🇷" },
  { name: "Oliver", country: "Canada", flag: "🇨🇦" },
  { name: "Emma", country: "Japan", flag: "🇯🇵" },
];

export default function MatchCard() {
  const router = useRouter();

  const [index, setIndex] = useState(0);
  const [myChoice, setMyChoice] = useState<
    "waiting" | "play" | "skip"
  >("waiting");

  const [opponentAccepted, setOpponentAccepted] = useState(false);

  const opponent = opponents[index];

  function skip() {
    setMyChoice("waiting");
    setOpponentAccepted(false);
    setIndex((previous) => (previous + 1) % opponents.length);
  }

  function accept() {
    setMyChoice("play");

    // Stage 1 demonstration only:
    // Simulate the other player accepting after a short delay.
    setOpponentAccepted(true);
  }

  function startGame() {
    router.push("/game");
  }

  return (
    <div className="glass w-full max-w-3xl rounded-3xl p-5 sm:p-8">

      <div className="mb-7 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Match found</h2>
          <p className="mt-1 text-sm text-[#9baaa5]">
            Someone is ready to play.
          </p>
        </div>

        <span className="flex items-center gap-2 rounded-full bg-[#b8d9c4]/10 px-3 py-2 text-xs text-[#b8d9c4]">
          <Globe2 size={14} /> Worldwide
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5">

        <div className="rounded-2xl border border-white/10 bg-[#111b20] p-3 sm:p-5">
          <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl bg-[#29383a]">
            <div className="text-5xl">♟</div>
            <span className="mt-3 text-sm font-medium">You</span>
          </div>

          <p className="mt-4 text-sm font-semibold">Guest player</p>
          <p className="mt-1 text-xs text-[#9baaa5]">Your camera</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111b20] p-3 sm:p-5">
          <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl bg-[#29383a]">
            <div className="text-5xl">{opponent.flag}</div>
            <span className="mt-3 text-sm font-medium">
              {opponent.name}
            </span>
          </div>

          <p className="mt-4 text-sm font-semibold">{opponent.name}</p>
          <p className="mt-1 text-xs text-[#9baaa5]">
            {opponent.country}
          </p>
        </div>

      </div>

      <div className="mt-6 rounded-xl border border-white/10 bg-[#111b20] p-4">
        <div className="flex items-center gap-2 text-sm">
          <ShieldCheck size={17} className="text-[#b8d9c4]" />
          <span className="font-medium">Match acceptance</span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-xs">
            {myChoice === "play" ? (
              <Check className="text-green-400" size={17} />
            ) : (
              <RefreshCw className="text-[#9baaa5]" size={15} />
            )}
            You: {myChoice === "play" ? "Accepted" : "Waiting"}
          </div>

          <div className="flex items-center gap-2 text-xs">
            {opponentAccepted ? (
              <Check className="text-green-400" size={17} />
            ) : (
              <RefreshCw className="text-[#9baaa5]" size={15} />
            )}
            {opponent.name}: {opponentAccepted ? "Accepted" : "Waiting"}
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          onClick={skip}
          className="secondary-button"
        >
          <X size={17} /> Skip
        </button>

        <button
          onClick={accept}
          disabled={myChoice === "play"}
          className="accent-button disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check size={17} /> Play
        </button>
      </div>

      {myChoice === "play" && opponentAccepted && (
        <div className="mt-4 rounded-xl border border-green-500/20 bg-green-500/5 p-4">
          <p className="text-sm font-semibold text-green-400">
            Both players accepted!
          </p>
          <button
            onClick={startGame}
            className="accent-button mt-3 w-full"
          >
            Start chess match
          </button>
        </div>
      )}

      <div className="mt-5 flex items-center justify-center gap-4 text-xs text-[#9baaa5]">
        <span className="flex items-center gap-1">
          <Video size={14} /> Video
        </span>
        <span className="flex items-center gap-1">
          <Mic size={14} /> Audio
        </span>
      </div>
    </div>
  );
}
