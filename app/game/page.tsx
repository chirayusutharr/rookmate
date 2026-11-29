
"use client";

import { useState } from "react";
import Link from "next/link";
import {
    Mic,
    MicOff,
    Video,
    VideoOff,
    PhoneOff,
    SkipForward,
    Flag,
} from "lucide-react";

import ChessBoard from "@/components/ChessBoard";
import GameChess from "@/components/GameChess";

export default function GamePage() {
    const [mic, setMic] = useState(true);
    const [camera, setCamera] = useState(true);

    return (
        <main className="min-h-screen bg-[#101719]">

            <header className="flex h-[70px] items-center justify-between border-b border-white/10 px-5 sm:px-10">
                <Link href="/" className="text-xl font-bold">
                    chessmate<span className="text-[#b8d9c4]">.</span>
                </Link>

                <span className="rounded-full bg-green-500/10 px-3 py-2 text-xs text-green-400">
                    Demo match
                </span>

                <Link href="/matchmaking" className="text-sm text-[#9baaa5]">
                    Leave game
                </Link>
            </header>

            <div className="mx-auto grid max-w-[1200px] gap-8 p-5 lg:grid-cols-[1fr_1.1fr] lg:p-10">

                {/* Video area */}
                <section>
                    <h1 className="mb-5 text-2xl font-semibold">
                        Live chess match
                    </h1>

                    <div className="grid grid-cols-2 gap-3">

                        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#192326]">
                            <div className="flex aspect-[4/3] flex-col items-center justify-center bg-[#29383a]">
                                <span className="text-5xl">♟</span>
                                <p className="mt-3 text-sm">You</p>
                            </div>
                            <p className="p-3 text-xs text-[#9baaa5]">Guest player</p>
                        </div>

                        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#192326]">
                            <div className="flex aspect-[4/3] flex-col items-center justify-center bg-[#29383a]">
                                <span className="text-5xl text-[#b8d9c4]">♞</span>
                                <p className="mt-3 text-sm">Opponent</p>
                            </div>
                            <p className="p-3 text-xs text-[#9baaa5]">Random player</p>
                        </div>

                    </div>

                    <div className="glass mt-4 flex items-center justify-center gap-3 rounded-2xl p-4">

                        <button
                            onClick={() => setMic(!mic)}
                            className="secondary-button !p-3"
                            aria-label="Toggle microphone"
                        >
                            {mic ? <Mic size={19} /> : <MicOff size={19} />}
                        </button>

                        <button
                            onClick={() => setCamera(!camera)}
                            className="secondary-button !p-3"
                            aria-label="Toggle camera"
                        >
                            {camera ? <Video size={19} /> : <VideoOff size={19} />}
                        </button>

                        <Link
                            href="/matchmaking"
                            className="flex items-center gap-2 rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-400"
                        >
                            <PhoneOff size={17} />
                            Leave
                        </Link>

                        <Link
                            href="/matchmaking"
                            className="secondary-button !p-3"
                            aria-label="Find another opponent"
                        >
                            <SkipForward size={19} />
                        </Link>
                    </div>

                    <div className="mt-5 rounded-2xl border border-white/10 bg-[#192326] p-5">
                        <h2 className="font-semibold">Match information</h2>

                        <div className="mt-4 flex justify-between text-sm">
                            <span className="text-[#9baaa5]">Game mode</span>
                            <span>Casual chess</span>
                        </div>

                        <div className="mt-3 flex justify-between text-sm">
                            <span className="text-[#9baaa5]">Players</span>
                            <span>You vs Opponent</span>
                        </div>

                        <div className="mt-3 flex justify-between text-sm">
                            <span className="text-[#9baaa5]">Connection</span>
                            <span className="text-yellow-400">Demo only</span>
                        </div>
                    </div>
                </section>

                {/* Chess area */}
                <section className="flex flex-col items-center">
                    <div className="mb-5 flex w-full items-center justify-between">
                        <div>
                            <h2 className="text-xl font-semibold">Chessboard</h2>
                            <p className="mt-1 text-xs text-[#9baaa5]">
                                Make your move
                            </p>
                        </div>

                        <Flag size={20} className="text-[#b8d9c4]" />
                    </div>

                    <GameChess />
                </section>

            </div>
        </main>
    );
}
