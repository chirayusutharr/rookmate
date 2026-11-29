
"use client";

import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { socket } from "@/lib/socket";

type Props = {
    roomId: string;
    color: "white" | "black";
};

const pieces: Record<string, string> = {
    K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
    k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

export default function MultiplayerChessBoard({
    roomId,
    color,
}: Props) {
    const gameRef = useRef(new Chess());

    const [fen, setFen] = useState(gameRef.current.fen());
    const [selected, setSelected] = useState<string | null>(null);
    const [targets, setTargets] = useState<string[]>([]);
    const [pending, setPending] = useState(false);
    const [message, setMessage] = useState("Game started");

    const isMyTurn =
        (color === "white" && gameRef.current.turn() === "w") ||
        (color === "black" && gameRef.current.turn() === "b");

    useEffect(() => {
        function onMoveMade(data: {
            fen: string;
            move: { san: string };
            isGameOver: boolean;
            isCheck: boolean;
            isCheckmate: boolean;
            isDraw: boolean;
        }) {
            gameRef.current.load(data.fen);
            setFen(data.fen);
            setSelected(null);
            setTargets([]);
            setPending(false);

            if (data.isCheckmate) {
                setMessage("Checkmate!");
            } else if (data.isDraw) {
                setMessage("Draw!");
            } else if (data.isCheck) {
                setMessage("Check!");
            } else {
                setMessage(
                    gameRef.current.turn() === "w"
                        ? "White to move"
                        : "Black to move"
                );
            }
        }

        function onMoveError(data: { message: string }) {
            setPending(false);
            setMessage(data.message);
        }

        function onPartnerLeft() {
            setPending(false);
            setMessage("Your opponent disconnected.");
        }

        socket.on("move-made", onMoveMade);
        socket.on("move-error", onMoveError);
        socket.on("partner-left", onPartnerLeft);

        return () => {
            socket.off("move-made", onMoveMade);
            socket.off("move-error", onMoveError);
            socket.off("partner-left", onPartnerLeft);
        };
    }, []);

    function handleSquareClick(square: string) {
        if (pending || gameRef.current.isGameOver()) return;
        if (!isMyTurn) return;

        const game = gameRef.current;
        const piece = game.get(square as never);

        // Select one of your own pieces
        if (
            piece &&
            piece.color === (color === "white" ? "w" : "b")
        ) {
            const moves = game.moves({
                square: square as never,
                verbose: true,
            });

            setSelected(square);
            setTargets(moves.map((move) => move.to));
            return;
        }

        if (!selected) return;

        const legalTarget = targets.includes(square);

        if (!legalTarget) {
            setSelected(null);
            setTargets([]);
            return;
        }

        // Do not update the board locally yet.
        // Wait for the server to validate and broadcast the move.
        setPending(true);

        socket.emit("make-move", {
            roomId,
            from: selected,
            to: square,
            promotion: "q",
        });

        setSelected(null);
        setTargets([]);
    }

    const files = "abcdefgh".split("");
    const ranks = "87654321".split("");

    const orderedFiles =
        color === "white" ? files : [...files].reverse();

    const orderedRanks =
        color === "white" ? ranks : [...ranks].reverse();

    const board = fen.split(" ")[0].split("/");

    function getPiece(square: string) {
        const file = files.indexOf(square[0]);
        const rank = 8 - Number(square[1]);

        let column = 0;

        for (const character of board[rank]) {
            if (/\d/.test(character)) {
                column += Number(character);
            } else {
                if (column === file) return character;
                column++;
            }
        }

        return "";
    }

    return (
        <div className="w-full max-w-xl mx-auto">
            <div className="flex justify-between items-center mb-4">
                <div>
                    <p className="text-sm text-gray-400">You are playing as</p>
                    <h2 className="text-lg font-semibold capitalize">
                        {color}
                    </h2>
                </div>

                <p className="text-sm text-gray-300">
                    {message}
                </p>
            </div>

            <div className="grid grid-cols-8 aspect-square overflow-hidden rounded-lg border border-white/10">
                {orderedRanks.flatMap((rank) =>
                    orderedFiles.map((file) => {
                        const square = `${file}${rank}`;
                        const piece = getPiece(square);
                        const isLight =
                            (files.indexOf(file) + Number(rank)) % 2 === 0;

                        const isSelected = selected === square;
                        const isTarget = targets.includes(square);

                        return (
                            <button
                                key={square}
                                onClick={() => handleSquareClick(square)}
                                disabled={pending || gameRef.current.isGameOver()}
                                aria-label={`${square} ${piece || "empty"}`}
                                className={[
                                    "relative flex items-center justify-center",
                                    "aspect-square text-[clamp(1.5rem,6vw,3.5rem)]",
                                    isLight ? "bg-[#f0d9b5]" : "bg-[#b58863]",
                                    isSelected ? "ring-4 ring-inset ring-yellow-400" : "",
                                ].join(" ")}
                            >
                                {piece && (
                                    <span
                                        className={
                                            piece === piece.toUpperCase()
                                                ? "text-white drop-shadow-[0_2px_2px_#222]"
                                                : "text-[#171717]"
                                        }
                                    >
                                        {pieces[piece]}
                                    </span>
                                )}

                                {isTarget && (
                                    <span
                                        className={
                                            piece
                                                ? "absolute inset-1 rounded-full border-4 border-green-700/70"
                                                : "absolute w-3 h-3 rounded-full bg-green-800/70"
                                        }
                                    />
                                )}
                            </button>
                        );
                    })
                )}
            </div>

            <div className="flex justify-between mt-4 text-sm text-gray-400">
                <span>Room: {roomId.slice(0, 8)}</span>
                <span>
                    {isMyTurn ? "Your turn" : "Opponent's turn"}
                </span>
            </div>
        </div>
    );
}
