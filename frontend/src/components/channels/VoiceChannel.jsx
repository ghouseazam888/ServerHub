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
    const [error, setError] = useState("");
    const localStreamRef = useRef(null);
    const peersRef = useRef(new Map());

    useEffect(() => {
        if (!channel?._id) return;

        let active = true;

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
            setParticipants(existing);
            existing.forEach((remoteSocketId) => {
                if (remoteSocketId !== socket.id) {
                    createPeer(remoteSocketId, true);
                }
            });
        };

        const handleParticipantJoined = ({ socketId }) => {
            setParticipants((previous) =>
                previous.includes(socketId)
                    ? previous
                    : [...previous, socketId]
            );
        };

        const handleParticipantLeft = ({ socketId }) => {
            setParticipants((previous) =>
                previous.filter((item) => item !== socketId)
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
            await peersRef.current
                .get(fromSocketId)
                ?.setRemoteDescription(description);
        };

        const handleIceCandidate = ({ fromSocketId, candidate }) => {
            peersRef.current
                .get(fromSocketId)
                ?.addIceCandidate(candidate)
                .catch(() => {});
        };

        const startVoice = async () => {
            try {
                setError("");
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: true,
                    video: false
                });
                if (!active) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }

                localStreamRef.current = stream;

                socket.on("voice_joined", handleVoiceJoined);
                socket.on("voice_participant_joined", handleParticipantJoined);
                socket.on("voice_participant_left", handleParticipantLeft);
                socket.on("voice_offer", handleOffer);
                socket.on("voice_answer", handleAnswer);
                socket.on("voice_ice_candidate", handleIceCandidate);

                if (socket.connected) {
                    socket.emit("join_voice_channel", { channelId: channel._id });
                } else {
                    socket.connect();
                }
            } catch (mediaError) {
                setError(
                    mediaError?.name === "NotAllowedError"
                        ? "Microphone permission was denied."
                        : "Unable to access your microphone."
                );
            }
        };

        const handleConnect = () => {
            socket.emit("join_voice_channel", { channelId: channel._id });
        };

        socket.on("connect", handleConnect);
        startVoice();

        return () => {
            active = false;
            socket.emit("leave_voice_channel", { channelId: channel._id });
            socket.off("connect", handleConnect);
            socket.off("voice_joined", handleVoiceJoined);
            socket.off("voice_participant_joined", handleParticipantJoined);
            socket.off("voice_participant_left", handleParticipantLeft);
            socket.off("voice_offer", handleOffer);
            socket.off("voice_answer", handleAnswer);
            socket.off("voice_ice_candidate", handleIceCandidate);
            closePeers();
            localStreamRef.current?.getTracks().forEach((track) => track.stop());
        };
    }, [channel?._id]);

    const toggleMute = () => {
        const nextMuted = !muted;
        localStreamRef.current?.getAudioTracks().forEach((track) => {
            track.enabled = !nextMuted;
        });
        setMuted(nextMuted);
    };

    return (
        <div className="voice-channel-card">
            <div className="direct-message-header">
                <div className="conversation-avatar">♪</div>
                <div>
                    <h2>{channel.name}</h2>
                    <p>{channel.description || "Voice channel"}</p>
                </div>
            </div>

            {error && <p className="error-message">{error}</p>}

            <div className="voice-participants">
                <div className={`voice-participant ${muted ? "is-muted" : ""}`}>
                    <div className="voice-avatar">
                        {user?.name?.charAt(0).toUpperCase() || "Y"}
                    </div>
                    <span>{user?.name || "You"}</span>
                </div>

                {participants.map((socketId) => (
                    <div className="voice-participant" key={socketId}>
                        <div className="voice-avatar">U</div>
                        <span>Member</span>
                        {remoteStreams[socketId] && (
                            <audio
                                autoPlay
                                ref={(element) => {
                                    if (element) element.srcObject = remoteStreams[socketId];
                                }}
                            />
                        )}
                    </div>
                ))}
            </div>

            <button
                type="button"
                className="voice-mute-button"
                onClick={toggleMute}
            >
                {muted ? "Unmute" : "Mute"}
            </button>
        </div>
    );
};

export default VoiceChannel;
