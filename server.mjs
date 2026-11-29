
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { Server } from "socket.io";
import { Chess } from "chess.js";

const httpServer = createServer();

// Add your Vercel domain to Render's CLIENT_URL environment variable.
const allowedOrigins = [
    "http://localhost:3000",
    process.env.CLIENT_URL,
].filter(Boolean);

const io = new Server(httpServer, {
    cors: {
        origin: allowedOrigins,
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

    if (!gender) return null;

    const preferredGender = gender === "girl" ? "boy" : "girl";

    // First preference: opposite gender.
    let index = waitingQueue.findIndex(
        (id) => id !== socketId && users.get(id) === preferredGender
    );

    // Fallback: same gender.
    if (index === -1) {
        index = waitingQueue.findIndex(
            (id) => id !== socketId && users.get(id) === gender
        );
    }

    if (index === -1) return null;

    return waitingQueue.splice(index, 1)[0];
}

function tryMatch(socketId) {
    if (!users.has(socketId)) return;
    if (matches.has(socketId)) return;

    const socket = io.sockets.sockets.get(socketId);

    if (!socket || !socket.connected) return;

    const partnerId = findPartner(socketId);

    if (!partnerId) {
        addToQueue(socketId);

        socket.emit("queue-status", {
            status: "searching",
        });

        console.log("Waiting:", socketId);
        return;
    }

    const partner = io.sockets.sockets.get(partnerId);

    if (!partner || !partner.connected) {
        tryMatch(socketId);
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

    // Remove the match for both players first.
    for (const playerId of match.players) {
        matches.delete(playerId);
    }

    // Notify both players and put connected users back in queue.
    for (const playerId of match.players) {
        const playerSocket = io.sockets.sockets.get(playerId);

        if (!playerSocket || !playerSocket.connected) continue;

        playerSocket.leave(roomId);

        playerSocket.emit("match-cancelled", {
            reason,
        });

        addToQueue(playerId);
    }

    console.log("Match cancelled:", roomId, reason);

    // Try to find new partners.
    for (const playerId of match.players) {
        if (users.has(playerId)) {
            tryMatch(playerId);
        }
    }
}

io.on("connection", (socket) => {
    console.log("Connected:", socket.id);

    // JOIN MATCHMAKING QUEUE
    socket.on("join-queue", ({ gender } = {}) => {
        console.log("Join queue:", socket.id, gender);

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

    // ACCEPT MATCH
    socket.on("play", ({ roomId } = {}) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;

        match.accepted.add(socket.id);

        io.to(roomId).emit("player-ready", {
            acceptedCount: match.accepted.size,
        });

        console.log(
            "Player accepted:",
            socket.id,
            match.accepted.size
        );

        if (match.accepted.size === 2) {
            for (const playerId of match.players) {
                const playerSocket =
                    io.sockets.sockets.get(playerId);

                if (!playerSocket) continue;

                playerSocket.emit("game-start", {
                    roomId,
                    color:
                        playerId === match.players[0]
                            ? "white"
                            : "black",
                    fen: match.game.fen(),
                });
            }

            console.log("Chess game started:", roomId);
        }
    });

    // SKIP MATCH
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

    // CHESS MOVE
    socket.on("make-move", ({ roomId, from, to, promotion } = {}) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;
        if (match.accepted.size !== 2) return;

        const playerColor =
            socket.id === match.players[0] ? "w" : "b";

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
        } catch (error) {
            socket.emit("move-error", {
                message: "Illegal move.",
            });
        }
    });

    // WEBRTC: PEER READY
    socket.on("video-ready", ({ roomId } = {}) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;
        if (match.accepted.size !== 2) return;

        socket.to(roomId).emit("peer-ready");
    });

    // WEBRTC: OFFER
    socket.on("video-offer", ({ roomId, offer } = {}) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;
        if (match.accepted.size !== 2) return;

        socket.to(roomId).emit("video-offer", {
            offer,
        });
    });

    // WEBRTC: ANSWER
    socket.on("video-answer", ({ roomId, answer } = {}) => {
        const match = matches.get(socket.id);

        if (!match || match.roomId !== roomId) return;
        if (match.accepted.size !== 2) return;

        socket.to(roomId).emit("video-answer", {
            answer,
        });
    });

    // WEBRTC: ICE CANDIDATE
    socket.on(
        "video-ice-candidate",
        ({ roomId, candidate } = {}) => {
            const match = matches.get(socket.id);

            if (!match || match.roomId !== roomId) return;
            if (match.accepted.size !== 2) return;

            socket.to(roomId).emit("video-ice-candidate", {
                candidate,
            });
        }
    );

    // DISCONNECT
    socket.on("disconnect", () => {
        console.log("Disconnected:", socket.id);

        removeFromQueue(socket.id);

        const match = matches.get(socket.id);

        if (match) {
            const roomId = match.roomId;

            const remainingPlayer = match.players.find(
                (id) => id !== socket.id
            );

            // Remove both match references.
            for (const playerId of match.players) {
                matches.delete(playerId);
            }

            if (remainingPlayer) {
                const partnerSocket =
                    io.sockets.sockets.get(remainingPlayer);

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
});

// RENDER PORT
const PORT = process.env.PORT || 4001;

httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Socket.IO server running on port ${PORT}`);
});
