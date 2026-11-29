
"use client";

import { useEffect, useState } from "react";
import MultiplayerChessBoard from "./MultiplayerChessBoard";
import VideoChat from "./VideoChat";

export default function GameChess() {
    const [roomId, setRoomId] = useState("");
    const [color, setColor] = useState<"white" | "black">("white");

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        setRoomId(params.get("room") || "");
        setColor(
            params.get("color") === "black" ? "black" : "white"
        );
    }, []);

    if (!roomId) {
        return <p>Game room not found.</p>;
    }

    return (
        <main className="site-container py-8 space-y-8">
            <VideoChat
                roomId={roomId}
                color={color}
            />

            <MultiplayerChessBoard
                roomId={roomId}
                color={color}
            />
        </main>
    );
}
