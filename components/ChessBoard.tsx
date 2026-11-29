
"use client";

import { useState } from "react";
import { Chess, Square } from "chess.js";
import { RotateCcw } from "lucide-react";

const pieces: Record<string, string> = {
  K: "♔", Q: "♕", R: "♖", B: "♗",
  N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜",
  b: "♝", n: "♞", p: "♟",
};

export default function ChessBoard() {
  const [game, setGame] = useState(() => new Chess());
  const [selected, setSelected] = useState<Square | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  const board = game.board();

  function selectSquare(square: Square) {
    if (game.isGameOver()) return;

    const piece = game.get(square);

    if (!selected) {
      if (piece && piece.color === game.turn()) {
        setSelected(square);
      }
      return;
    }

    if (selected === square) {
      setSelected(null);
      return;
    }

    // Allow selecting another one of your own pieces.
    if (piece && piece.color === game.turn()) {
      setSelected(square);
      return;
    }

    try {
      const next = new Chess(game.fen());

      const move = next.move({
        from: selected,
        to: square,
        promotion: "q",
      });

      if (move) {
        setGame(next);
        setHistory(next.history());
      }
    } catch {
      // Illegal move: ignore.
    }

    setSelected(null);
  }

  function resetGame() {
    setGame(new Chess());
    setSelected(null);
    setHistory([]);
  }

  const status = game.isCheckmate()
    ? "Checkmate"
    : game.isDraw()
      ? "Draw"
      : game.isCheck()
        ? "Check!"
        : game.turn() === "w"
          ? "White to move"
          : "Black to move";

  return (
    <div className="w-full max-w-[540px]">

      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">{status}</p>
          <p className="mt-1 text-xs text-[#9baaa5]">
            {game.turn() === "w" ? "White" : "Black"} plays next
          </p>
        </div>

        <button
          onClick={resetGame}
          className="secondary-button !p-3"
          aria-label="Restart chess game"
        >
          <RotateCcw size={17} />
        </button>
      </div>

      <div className="grid grid-cols-8 overflow-hidden rounded-lg border border-white/10">
        {board.map((row, rowIndex) =>
          row.map((piece, colIndex) => {
            const square = `${"abcdefgh"[colIndex]}${8 - rowIndex}` as Square;

            const light = (rowIndex + colIndex) % 2 === 0;
            const isSelected = selected === square;

            const isTarget = selected
              ? game.moves({ square: selected, verbose: true })
                  .some((move) => move.to === square)
              : false;

            return (
              <button
                key={square}
                onClick={() => selectSquare(square)}
                className={`relative flex aspect-square items-center justify-center text-[clamp(24px,6vw,48px)] transition-colors ${
                  light ? "bg-[#e8dfc8]" : "bg-[#77967f]"
                } ${isSelected ? "!bg-[#c5bb60]" : ""}`}
                aria-label={`${square} ${piece ? piece.type : "empty"}`}
              >
                {piece && (
                  <span
                    className={
                      piece.color === "w"
                        ? "text-[#fffdf4] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]"
                        : "text-[#17221e] drop-shadow-[0_1px_1px_rgba(255,255,255,0.25)]"
                    }
                  >
                    {pieces[piece.color === "w"
                      ? piece.type.toUpperCase()
                      : piece.type]}
                  </span>
                )}

                {isTarget && (
                  <span className={`absolute h-3 w-3 rounded-full ${
                    piece ? "h-full w-full rounded-none border-4 border-[#b8d9c4]/70 bg-transparent" : "bg-[#203b2c]/50"
                  }`} />
                )}
              </button>
            );
          })
        )}
      </div>

      <div className="mt-5 rounded-xl border border-white/10 bg-[#192326] p-4">
        <p className="mb-3 text-sm font-semibold">Move history</p>

        <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
          {history.length === 0 ? (
            <span className="text-xs text-[#9baaa5]">
              No moves yet.
            </span>
          ) : (
            history.map((move, index) => (
              <span
                key={index}
                className="rounded-md bg-[#29383a] px-2 py-1 text-xs"
              >
                {Math.floor(index / 2) + 1}
                {index % 2 === 0 ? ". " : "... "}
                {move}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
