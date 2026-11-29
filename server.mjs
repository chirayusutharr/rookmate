
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { Server } from "socket.io";
import { Chess } from "chess.js";

const httpServer = createServer();

const io = new Server(httpServer, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
    },
});


const waitingQueue = [];
const users = new Map();
const matches = new Map();

function removeFromQueue(socketId) {
    const index = waitingQueue.indexOf(socketId);

    if (index !== -1) {
        waitingQueue.splice(index, 1);
    }
}

function addToQueue(socketId) {
    if (!users.has(socketId)) return;
    if (matches.has(socketId)) return;
    if (waitingQueue.includes(socketId)) return;

    waitingQueue.push(socketId);
}

function findPartner(socketId) {
    const gender = users.get(socketId);
    const preferredGender = gender === "girl" ? "boy" : "girl";

    // First preference: opposite gender
    let index = waitingQueue.findIndex(
        (id) => users.get(id) === preferredGender
    );

    // Fallback: same gender
    if (index === -1) {
        index = waitingQueue.findIndex(
            (id) => users.get(id) === gender
        );
    }

    if (index === -1) return null;

    return waitingQueue.splice(index, 1)[0];
}

function tryMatch(socketId) {
    if (!users.has(socketId)) return;
    if (matches.has(socketId)) return;

    const partnerId = findPartner(socketId);

    if (!partnerId) {
        addToQueue(socketId);

        io.to(socketId).emit("queue-status", {
            status: "searching",
        });

        return;
    }

    const roomId = randomUUID();

    const match = {
        roomId,
        players: [socketId, partnerId],
        accepted: new Set(),
        game: new Chess(),
    };

    matches.set(socketId, match);
    matches.set(partnerId, match);

    const socket = io.sockets.sockets.get(socketId);
    const partner = io.sockets.sockets.get(partnerId);

    if (!socket || !partner) {
        cancelMatch(roomId, "disconnect");
        return;
    }

    socket.join(roomId);
    partner.join(roomId);

    socket.emit("matched", {
        roomId,
        partnerGender: users.get(partnerId),
    });

    partner.emit("matched", {
        roomId,
        partnerGender: users.get(socketId),
    });

    console.log("Match created:", roomId);
}

function cancelMatch(roomId, reason) {
    const match = [...matches.values()].find(
        (item) => item.roomId === roomId
    );

    if (!match) return;

    for (const playerId of match.players) {
        matches.delete(playerId);
    }

    for (const playerId of match.players) {
        const socket = io.sockets.sockets.get(playerId);

        if (!socket || !users.has(playerId)) continue;

        socket.leave(roomId);

        socket.emit("match-cancelled", { reason });
        addToQueue(playerId);
    }

    // Try to pair both users again
    for (const playerId of match.players) {
        tryMatch(playerId);
    }

    console.log("Match cancelled:", roomId, reason);
}

io.on("connection", (socket) => {
    console.log("Connected:", socket.id);

    socket.on("join-queue", ({ gender }) => {
        if (gender !== "girl" && gender !== "boy") {
            socket.emit("queue-error", {
                message: "Please select a valid gender.",
            });
            return;
        }

        if (matches.has(socket.id)) return;

        users.set(socket.id, gender);

        removeFromQueue(socket.id);
        tryMatch(socket.id);
    });

    socket.on("play", ({ roomId }) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;

        match.accepted.add(socket.id);

        io.to(roomId).emit("player-ready", {
            acceptedCount: match.accepted.size,
        });

        if (match.accepted.size === 2) {
            for (const playerId of match.players) {
                const playerSocket = io.sockets.sockets.get(playerId);

                if (!playerSocket) continue;

                playerSocket.emit("game-start", {
                    roomId,
                    color: playerId === match.players[0] ? "white" : "black",
                    fen: match.game.fen(),
                });
            }

            console.log("Chess game started:", roomId);
        }
    });

    socket.on("skip", ({ roomId } = {}) => {
        const match = matches.get(socket.id);

        if (match && (!roomId || match.roomId === roomId)) {
            cancelMatch(match.roomId, "skipped");
            return;
        }

        removeFromQueue(socket.id);

        socket.emit("queue-status", {
            status: "idle",
        });
    });

    socket.on("disconnect", () => {
        console.log("Disconnected:", socket.id);

        removeFromQueue(socket.id);

        const match = matches.get(socket.id);

        if (match) {
            const roomId = match.roomId;
            const remainingPlayer = match.players.find(
                (id) => id !== socket.id
            );

            for (const playerId of match.players) {
                matches.delete(playerId);
            }

            if (remainingPlayer) {
                const partnerSocket = io.sockets.sockets.get(remainingPlayer);

                if (partnerSocket && users.has(remainingPlayer)) {
                    partnerSocket.leave(roomId);

                    partnerSocket.emit("partner-left");

                    addToQueue(remainingPlayer);
                    tryMatch(remainingPlayer);
                }
            }
        }

        users.delete(socket.id);
    });

    socket.on("make-move", ({ roomId, from, to, promotion }) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;

        // Both players must accept first
        if (match.accepted.size !== 2) return;

        const playerColor =
            socket.id === match.players[0] ? "w" : "b";

        // Only the player whose turn it is can move
        if (match.game.turn() !== playerColor) {
            socket.emit("move-error", {
                message: "It is not your turn.",
            });
            return;
        }

        try {
            const move = match.game.move({
                from,
                to,
                promotion: promotion || "q",
            });

            if (!move) return;

            io.to(roomId).emit("move-made", {
                move: {
                    from: move.from,
                    to: move.to,
                    san: move.san,
                    promotion: move.promotion,
                },
                fen: match.game.fen(),
                turn: match.game.turn(),
                isGameOver: match.game.isGameOver(),
                isCheck: match.game.isCheck(),
                isCheckmate: match.game.isCheckmate(),
                isDraw: match.game.isDraw(),
            });

            console.log(
                `${move.color}: ${move.san} | Room: ${roomId}`
            );
        } catch {
            socket.emit("move-error", {
                message: "Illegal move.",
            });
        }
    });


    socket.on("video-ready", ({ roomId }) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;
        if (match.accepted.size !== 2) return;

        socket.to(roomId).emit("peer-ready");
    });

    socket.on("video-offer", ({ roomId, offer }) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;
        if (match.accepted.size !== 2) return;

        socket.to(roomId).emit("video-offer", { offer });
    });

    socket.on("video-answer", ({ roomId, answer }) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;
        if (match.accepted.size !== 2) return;

        socket.to(roomId).emit("video-answer", { answer });
    });

    socket.on("video-ice-candidate", ({ roomId, candidate }) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;
        if (match.accepted.size !== 2) return;

        socket.to(roomId).emit("video-ice-candidate", { candidate });
    });

});

const PORT = process.env.PORT || 4001;

httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Socket.IO server running on port ${PORT}`);
});