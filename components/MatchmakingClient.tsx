
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { socket } from "@/lib/socket";

type Gender = "girl" | "boy";

export default function MatchmakingClient() {
    const router = useRouter();

    const [gender, setGender] = useState<Gender | null>(null);
    const [status, setStatus] = useState("idle");
    const [roomId, setRoomId] = useState("");
    const [partnerGender, setPartnerGender] = useState("");
    const [accepted, setAccepted] = useState(false);
    const [acceptedCount, setAcceptedCount] = useState(0);
    const [error, setError] = useState("");

    useEffect(() => {
        function onMatched(data: {
            roomId: string;
            partnerGender: string;
        }) {
            setRoomId(data.roomId);
            setPartnerGender(data.partnerGender);
            setStatus("matched");
            setAccepted(false);
            setAcceptedCount(0);
        }

        function onQueueStatus(data: { status: string }) {
            setStatus(data.status);
        }

        function onPlayerReady(data: { acceptedCount: number }) {
            setAcceptedCount(data.acceptedCount);
        }

        function onGameStart(data: {
            roomId: string;
            color: "white" | "black";
            fen: string;
        }) {
            router.push(
                `/game?room=${data.roomId}&color=${data.color}`
            );
        }

        function onMatchCancelled() {
            setRoomId("");
            setAccepted(false);
            setAcceptedCount(0);
            setStatus("searching");
        }

        function onPartnerLeft() {
            setRoomId("");
            setAccepted(false);
            setAcceptedCount(0);
            setStatus("searching");
        }

        function onQueueError(data: { message: string }) {
            setError(data.message);
        }

        socket.on("matched", onMatched);
        socket.on("queue-status", onQueueStatus);
        socket.on("player-ready", onPlayerReady);
        socket.on("game-start", onGameStart);
        socket.on("match-cancelled", onMatchCancelled);
        socket.on("partner-left", onPartnerLeft);
        socket.on("queue-error", onQueueError);

        return () => {
            socket.off("matched", onMatched);
            socket.off("queue-status", onQueueStatus);
            socket.off("player-ready", onPlayerReady);
            socket.off("game-start", onGameStart);
            socket.off("match-cancelled", onMatchCancelled);
            socket.off("partner-left", onPartnerLeft);
            socket.off("queue-error", onQueueError);
        };
    }, [router]);

    function startSearching() {
        if (!gender) return;

        setError("");
        setStatus("searching");

        if (!socket.connected) {
            socket.connect();
        }

        socket.emit("join-queue", { gender });
    }

    function play() {
        if (!roomId) return;

        setAccepted(true);
        socket.emit("play", { roomId });
    }

    function skip() {
        socket.emit("skip", { roomId });
        setRoomId("");
        setAccepted(false);
        setAcceptedCount(0);
        setStatus("searching");
    }

    function stopSearching() {
        socket.emit("skip", { roomId });
        setStatus("idle");
        setRoomId("");
        setAccepted(false);
    }

    return (
        <main className="site-container min-h-screen py-16">
            <div className="mx-auto max-w-xl glass rounded-3xl p-8 text-center">

                <h1 className="text-3xl font-bold mb-3">
                    Find your chess rival
                </h1>

                <p className="text-gray-400 mb-8">
                    Meet someone anywhere in the world and play chess.
                </p>

                {status === "idle" && (
                    <>
                        <h2 className="text-lg font-semibold mb-4">
                            Select your gender
                        </h2>

                        <div className="grid grid-cols-2 gap-4 mb-6">
                            <button
                                onClick={() => setGender("girl")}
                                className={`secondary-button ${gender === "girl" ? "border-green-400" : ""
                                    }`}
                            >
                                Girl
                            </button>

                            <button
                                onClick={() => setGender("boy")}
                                className={`secondary-button ${gender === "boy" ? "border-green-400" : ""
                                    }`}
                            >
                                Boy
                            </button>
                        </div>

                        <button
                            onClick={startSearching}
                            disabled={!gender}
                            className="accent-button w-full disabled:opacity-40"
                        >
                            Start matching
                        </button>
                    </>
                )}

                {status === "searching" && (
                    <div className="py-8">
                        <div className="animate-pulse text-5xl mb-5">
                            ♟
                        </div>

                        <h2 className="text-xl font-semibold">
                            Searching worldwide...
                        </h2>

                        <p className="text-gray-400 mt-2">
                            Looking for your preferred match first.
                        </p>

                        <button
                            onClick={stopSearching}
                            className="secondary-button mt-7"
                        >
                            Cancel
                        </button>
                    </div>
                )}

                {status === "matched" && (
                    <div className="py-6">
                        <div className="text-5xl mb-5">♟</div>

                        <h2 className="text-2xl font-semibold">
                            Opponent found!
                        </h2>

                        <p className="text-gray-400 mt-3">
                            Your opponent is a {partnerGender}.
                        </p>

                        <p className="text-sm text-gray-400 mt-4">
                            {accepted
                                ? "You accepted. Waiting for your opponent..."
                                : "Both players must accept to start."}
                        </p>

                        <p className="text-sm text-gray-400 mt-2">
                            Players ready: {acceptedCount}/2
                        </p>

                        <div className="grid grid-cols-2 gap-4 mt-8">
                            <button
                                onClick={play}
                                disabled={accepted}
                                className="accent-button disabled:opacity-40"
                            >
                                {accepted ? "Waiting..." : "Play"}
                            </button>

                            <button
                                onClick={skip}
                                className="secondary-button"
                            >
                                Skip
                            </button>
                        </div>
                    </div>
                )}

                {error && (
                    <p className="text-red-400 mt-5">{error}</p>
                )}
            </div>
        </main>
    );
}
