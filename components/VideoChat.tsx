
"use client";

import { useEffect, useRef, useState } from "react";
import { socket } from "@/lib/socket";

type Props = {
    roomId: string;
    color: "white" | "black";
};

export default function VideoChat({ roomId, color }: Props) {
    const localVideo = useRef<HTMLVideoElement>(null);
    const remoteVideo = useRef<HTMLVideoElement>(null);
    const localStreamRef = useRef<MediaStream | null>(null);

    const [connected, setConnected] = useState(false);
    const [error, setError] = useState("");
    const [muted, setMuted] = useState(false);
    const [cameraOff, setCameraOff] = useState(false);

    useEffect(() => {
        let disposed = false;
        let peerReady = false;
        let makingOffer = false;

        const pendingCandidates: RTCIceCandidateInit[] = [];

        const pc = new RTCPeerConnection({
            iceServers: [
                { urls: "stun:stun.l.google.com:19302" },
                { urls: "stun:stun1.l.google.com:19302" },
            ],
        });

        async function addPendingCandidates() {
            while (pendingCandidates.length > 0) {
                const candidate = pendingCandidates.shift();

                if (candidate && pc.remoteDescription) {
                    await pc.addIceCandidate(
                        new RTCIceCandidate(candidate)
                    );
                }
            }
        }

        async function createOffer() {
            if (color !== "white" || !peerReady || makingOffer) return;
            if (!localStreamRef.current) return;

            makingOffer = true;

            try {
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);

                socket.emit("video-offer", {
                    roomId,
                    offer: pc.localDescription,
                });
            } catch (err) {
                console.error("Offer error:", err);
                setError("Could not start the video connection.");
            } finally {
                makingOffer = false;
            }
        }

        async function onPeerReady() {
            peerReady = true;
            await createOffer();
        }

        async function onVideoOffer(data: {
            offer: RTCSessionDescriptionInit;
        }) {
            try {
                await pc.setRemoteDescription(
                    new RTCSessionDescription(data.offer)
                );

                await addPendingCandidates();

                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);

                socket.emit("video-answer", {
                    roomId,
                    answer: pc.localDescription,
                });
            } catch (err) {
                console.error("Offer handling error:", err);
                setError("Could not receive the video connection.");
            }
        }

        async function onVideoAnswer(data: {
            answer: RTCSessionDescriptionInit;
        }) {
            try {
                await pc.setRemoteDescription(
                    new RTCSessionDescription(data.answer)
                );

                await addPendingCandidates();
            } catch (err) {
                console.error("Answer handling error:", err);
            }
        }

        async function onIceCandidate(data: {
            candidate: RTCIceCandidateInit;
        }) {
            try {
                if (pc.remoteDescription) {
                    await pc.addIceCandidate(
                        new RTCIceCandidate(data.candidate)
                    );
                } else {
                    pendingCandidates.push(data.candidate);
                }
            } catch (err) {
                console.error("ICE candidate error:", err);
            }
        }

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit("video-ice-candidate", {
                    roomId,
                    candidate: event.candidate.toJSON(),
                });
            }
        };

        pc.ontrack = (event) => {
            if (remoteVideo.current && event.streams[0]) {
                remoteVideo.current.srcObject = event.streams[0];
                setConnected(true);
            }
        };

        pc.onconnectionstatechange = () => {
            if (pc.connectionState === "connected") {
                setConnected(true);
                setError("");
            } else if (
                pc.connectionState === "failed" ||
                pc.connectionState === "disconnected"
            ) {
                setConnected(false);
                setError("Video connection interrupted.");
            }
        };

        socket.on("peer-ready", onPeerReady);
        socket.on("video-offer", onVideoOffer);
        socket.on("video-answer", onVideoAnswer);
        socket.on("video-ice-candidate", onIceCandidate);

        async function startCamera() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: true,
                });

                if (disposed) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }

                localStreamRef.current = stream;

                if (localVideo.current) {
                    localVideo.current.srcObject = stream;
                }

                stream.getTracks().forEach((track) => {
                    pc.addTrack(track, stream);
                });

                // Tell the other player that this client is ready.
                socket.emit("video-ready", { roomId });

                // Handles the case where the other player was ready first.
                await createOffer();
            } catch (err) {
                console.error("Camera error:", err);
                setError(
                    "Camera or microphone access was denied or unavailable."
                );
            }
        }

        startCamera();

        return () => {
            disposed = true;

            socket.off("peer-ready", onPeerReady);
            socket.off("video-offer", onVideoOffer);
            socket.off("video-answer", onVideoAnswer);
            socket.off("video-ice-candidate", onIceCandidate);

            localStreamRef.current?.getTracks().forEach((track) => {
                track.stop();
            });

            localStreamRef.current = null;
            pc.close();
        };
    }, [roomId, color]);

    function toggleMic() {
        const tracks = localStreamRef.current?.getAudioTracks() || [];
        const next = !muted;

        tracks.forEach((track) => {
            track.enabled = !next;
        });

        setMuted(next);
    }

    function toggleCamera() {
        const tracks = localStreamRef.current?.getVideoTracks() || [];
        const next = !cameraOff;

        tracks.forEach((track) => {
            track.enabled = !next;
        });

        setCameraOff(next);
    }

    return (
        <section className="w-full">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative overflow-hidden rounded-2xl bg-[#192326] aspect-video">
                    <video
                        ref={localVideo}
                        autoPlay
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                    />

                    <span className="absolute bottom-3 left-3 text-sm bg-black/60 px-3 py-1 rounded-full">
                        You ({color})
                    </span>
                </div>

                <div className="relative overflow-hidden rounded-2xl bg-[#192326] aspect-video">
                    <video
                        ref={remoteVideo}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                    />

                    {!connected && (
                        <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                            Waiting for opponent's video...
                        </div>
                    )}

                    <span className="absolute bottom-3 left-3 text-sm bg-black/60 px-3 py-1 rounded-full">
                        Opponent
                    </span>
                </div>
            </div>

            <div className="flex justify-center gap-3 mt-4">
                <button
                    onClick={toggleMic}
                    className="secondary-button"
                >
                    {muted ? "Unmute" : "Mute"}
                </button>

                <button
                    onClick={toggleCamera}
                    className="secondary-button"
                >
                    {cameraOff ? "Turn camera on" : "Turn camera off"}
                </button>
            </div>

            {error && (
                <p className="text-sm text-red-400 text-center mt-3">
                    {error}
                </p>
            )}
        </section>
    );
}
