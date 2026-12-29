import { useEffect, useRef, useState } from "react";
import socket from "../../socket/socket";

const rtcConfig = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" }
    ]
};

const VoiceChannel = ({ channel, user }) => {
    const [participants, setParticipants] = useState([]);
    const [remoteStreams, setRemoteStreams] = useState({});
    const [muted, setMuted] = useState(false);
    const [deafened, setDeafened] = useState(false);
    const [joined, setJoined] = useState(false);
    const [joining, setJoining] = useState(true);
    const [error, setError] = useState("");
    const localStreamRef = useRef(null);
    const peersRef = useRef(new Map());
    const callEndedRef = useRef(false);
    const startVoiceRef = useRef(null);

    useEffect(() => {
        if (!channel?._id) return;

        let active = true;
        callEndedRef.current = false;

        const closePeers = () => {
            peersRef.current.forEach((peer) => peer.close());
            peersRef.current.clear();
            setRemoteStreams({});
        };

        const setRemoteStream = (socketId, stream) => {
            setRemoteStreams((previous) => ({
                ...previous,
                [socketId]: stream
            }));
        };

        const createPeer = (remoteSocketId, createOffer) => {
            if (peersRef.current.has(remoteSocketId)) {
                return peersRef.current.get(remoteSocketId);
            }

            const peer = new RTCPeerConnection(rtcConfig);

            localStreamRef.current?.getTracks().forEach((track) => {
                peer.addTrack(track, localStreamRef.current);
            });

            peer.onicecandidate = (event) => {
                if (event.candidate) {
                    socket.emit("voice_ice_candidate", {
                        channelId: channel._id,
                        targetSocketId: remoteSocketId,
                        candidate: event.candidate
                    });
                }
            };

            peer.ontrack = (event) => {
                setRemoteStream(remoteSocketId, event.streams[0]);
            };

            peersRef.current.set(remoteSocketId, peer);

            if (createOffer) {
                peer.createOffer()
                    .then((offer) => peer.setLocalDescription(offer))
                    .then(() => {
                        socket.emit("voice_offer", {
                            channelId: channel._id,
                            targetSocketId: remoteSocketId,
                            description: peer.localDescription
                        });
                    })
                    .catch((offerError) => setError(offerError.message));
            }

            return peer;
        };

        const handleVoiceJoined = ({ participants: existing = [] }) => {
            if (callEndedRef.current) return;
            setJoining(false);
            setJoined(true);
            setParticipants(existing);
            existing.forEach(({ socketId: remoteSocketId }) => {
                if (remoteSocketId !== socket.id) {
                    createPeer(remoteSocketId, true);
                }
            });
        };

        const handleParticipantJoined = (participant) => {
            if (callEndedRef.current) return;
            setParticipants((previous) =>
                previous.some((item) => item.socketId === participant.socketId)
                    ? previous
                    : [...previous, participant]
            );
        };

        const handleParticipantLeft = ({ socketId }) => {
            if (callEndedRef.current) return;
            setParticipants((previous) =>
                previous.filter((item) => item.socketId !== socketId)
            );
            peersRef.current.get(socketId)?.close();
            peersRef.current.delete(socketId);
            setRemoteStreams((previous) => {
                const next = { ...previous };
                delete next[socketId];
                return next;
            });
        };

        const handleOffer = async ({ fromSocketId, description }) => {
            if (callEndedRef.current) return;
            const peer = createPeer(fromSocketId, false);
            await peer.setRemoteDescription(description);
            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            socket.emit("voice_answer", {
                channelId: channel._id,
                targetSocketId: fromSocketId,
                description: peer.localDescription
            });
        };

        const handleAnswer = async ({ fromSocketId, description }) => {
            if (callEndedRef.current) return;
            await peersRef.current
                .get(fromSocketId)
                ?.setRemoteDescription(description);
        };

        const handleIceCandidate = ({ fromSocketId, candidate }) => {
            if (callEndedRef.current) return;
            peersRef.current
                .get(fromSocketId)
                ?.addIceCandidate(candidate)
                .catch(() => {});
        };

        const handleSocketError = ({ message }) => {
            if (callEndedRef.current) return;
            setError(message || "Unable to connect to this voice channel.");
            setJoining(false);
            setJoined(false);
            localStreamRef.current?.getTracks().forEach((track) => track.stop());
            localStreamRef.current = null;
            closePeers();
        };

        const startVoice = async () => {
            try {
                setError("");
                setJoining(true);
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: true,
                    video: false
                });
                if (!active || callEndedRef.current) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }

                localStreamRef.current = stream;

                if (socket.connected) {
                    socket.emit("join_voice_channel", { channelId: channel._id });
                } else {
                    socket.connect();
                }
            } catch (mediaError) {
                setJoining(false);
                setError(
                    mediaError?.name === "NotAllowedError"
                        ? "Microphone permission was denied."
                        : "Unable to access your microphone."
                );
            }
        };

        const handleConnect = () => {
            if (localStreamRef.current && !callEndedRef.current) {
                socket.emit("join_voice_channel", { channelId: channel._id });
            }
        };

        socket.on("voice_joined", handleVoiceJoined);
        socket.on("voice_participant_joined", handleParticipantJoined);
        socket.on("voice_participant_left", handleParticipantLeft);
        socket.on("voice_offer", handleOffer);
        socket.on("voice_answer", handleAnswer);
        socket.on("voice_ice_candidate", handleIceCandidate);
        socket.on("socket_error", handleSocketError);
        socket.on("connect", handleConnect);
        startVoiceRef.current = startVoice;
        startVoice();

        return () => {
            active = false;
            if (socket.connected) {
                socket.emit("leave_voice_channel", { channelId: channel._id });
            }
            callEndedRef.current = true;
            socket.off("connect", handleConnect);
            socket.off("voice_joined", handleVoiceJoined);
            socket.off("voice_participant_joined", handleParticipantJoined);
            socket.off("voice_participant_left", handleParticipantLeft);
            socket.off("voice_offer", handleOffer);
            socket.off("voice_answer", handleAnswer);
            socket.off("voice_ice_candidate", handleIceCandidate);
            socket.off("socket_error", handleSocketError);
            closePeers();
            localStreamRef.current?.getTracks().forEach((track) => track.stop());
            localStreamRef.current = null;
            startVoiceRef.current = null;
        };
    }, [channel?._id]);

    const toggleMute = () => {
        const nextMuted = !muted;
        localStreamRef.current?.getAudioTracks().forEach((track) => {
            track.enabled = !nextMuted;
        });
        setMuted(nextMuted);
    };

    const toggleDeafen = () => {
        setDeafened((previous) => !previous);
    };

    const endCall = () => {
        callEndedRef.current = true;
        if (socket.connected && joined) {
            socket.emit("leave_voice_channel", { channelId: channel._id });
        }
        peersRef.current.forEach((peer) => peer.close());
        peersRef.current.clear();
        localStreamRef.current?.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
        setRemoteStreams({});
        setParticipants([]);
        setMuted(false);
        setDeafened(false);
        setJoining(false);
        setJoined(false);
    };

    const rejoinCall = () => {
        callEndedRef.current = false;
        setError("");
        setMuted(false);
        setDeafened(false);
        startVoiceRef.current?.();
    };

    return (
        <div className="voice-channel-card">
            <div className="direct-message-header">
                <div className="conversation-avatar">♪</div>
                <div>
                    <h2>{channel.name}</h2>
                    <p>{channel.description || "Voice channel"}</p>
                </div>
                <div className={`voice-connection-status${joined ? " is-connected" : ""}`}>
                    <span />
                    {joined ? "Voice Connected" : joining ? "Connecting..." : "Not connected"}
                </div>
            </div>

            {error && <p className="error-message">{error}</p>}

            {joined ? (
                <>
                    <div className="voice-participant-count">
                        {participants.length + 1} in voice
                    </div>

                    <div className="voice-participants">
                        <div className={`voice-participant ${muted ? "is-muted" : ""}`}>
                            <div className="voice-avatar">
                                {user?.name?.charAt(0).toUpperCase() || "Y"}
                            </div>
                            <span>{user?.name || "You"}</span>
                        </div>

                        {participants.map((participant) => (
                            <div
                                className="voice-participant"
                                key={participant.socketId}
                            >
                                <div className="voice-avatar">
                                    {participant.name?.trim().charAt(0).toUpperCase() || "?"}
                                </div>
                                <span>{participant.name || "Member"}</span>
                                {remoteStreams[participant.socketId] && (
                                    <audio
                                        autoPlay
                                        muted={deafened}
                                        ref={(element) => {
                                            if (element) {
                                                element.srcObject =
                                                    remoteStreams[participant.socketId];
                                            }
                                        }}
                                    />
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="voice-control-bar" aria-label="Voice call controls">
                        <button
                            type="button"
                            className={`voice-control-button${muted ? " is-active" : ""}`}
                            onClick={toggleMute}
                            aria-pressed={muted}
                        >
                            <span aria-hidden="true">{muted ? "🎙️" : "🎤"}</span>
                            {muted ? "Unmute" : "Mute"}
                        </button>
                        <button
                            type="button"
                            className={`voice-control-button${deafened ? " is-active" : ""}`}
                            onClick={toggleDeafen}
                            aria-pressed={deafened}
                        >
                            <span aria-hidden="true">🎧</span>
                            {deafened ? "Undeafen" : "Deafen"}
                        </button>
                        <button
                            type="button"
                            className="voice-control-button voice-end-call"
                            onClick={endCall}
                        >
                            <span aria-hidden="true">☎</span>
                            Leave Call
                        </button>
                    </div>
                </>
            ) : (
                <div className="voice-call-ended">
                    <p>{joining ? "Connecting to voice..." : "You are not connected to this voice channel."}</p>
                    {!joining && (
                        <button
                            type="button"
                            className="voice-control-button voice-rejoin-button"
                            onClick={rejoinCall}
                        >
                            Join Voice
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default VoiceChannel;
