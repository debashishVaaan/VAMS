import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./LiveStreamPopup.css";
import Mpegts from "mpegts.js";

function safeFilenamePart(value) {
    return String(value ?? "")
        .trim()
        .replace(/[^a-z0-9._-]+/gi, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 80) || "camera";
}

function timestampForFilename() {
    const now = new Date();
    return now
        .toISOString()
        .replaceAll("/", "")
        .replaceAll("T", "_")
        .replaceAll(":", "")
        .slice(0, 15);
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
}

function pickMediaRecorderMimeType() {
    const preferred = [
        "video/webm;codecs=h264", // matches LLlivestream.js
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
    ];

    for (const mimeType of preferred) {
        try {
            if (window.MediaRecorder && MediaRecorder.isTypeSupported(mimeType)) {
                return mimeType;
            }
        } catch (e) {
            // ignore
        }
    }
    return "";
}

function LiveStreamPopup({ url, title, onClose }) {
    const videoRef = useRef(null);
    const playerRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const recordedChunksRef = useRef([]);

    const [isRecording, setIsRecording] = useState(false);
    const [errorText, setErrorText] = useState("");

    const mpegtsConfig = useMemo(
        () => ({
            isLive: true,
            liveBufferLatencyChasing: true,
            liveBufferLatencyChasingOnPaused: true,
            liveBufferLatencyMaxLatency: 1.0,
            liveBufferLatencyMinRemain: 0.3,
            liveSync: true,
            liveSyncTargetLatency: 0.3,
            liveSyncMaxLatency: 1.0,
            liveSyncPlaybackRate: 1.2,
            autoCleanupSourceBuffer: true,
            autoCleanupMaxBackwardDuration: 3,
            autoCleanupMinBackwardDuration: 2,
        }),
        []
    );

    useEffect(() => {
        setErrorText("");

        const videoEl = videoRef.current;
        if (!videoEl || !url) return;

        try {
            if (!Mpegts.getFeatureList().mseLivePlayback) {
                setErrorText("This browser does not support live playback (MSE).");
                return;
            }

            const player = Mpegts.createPlayer(
                {
                    type: "mpegts",
                    isLive: true,
                    url,
                    hasAudio: false,
                },
                mpegtsConfig
            );

            playerRef.current = player;
            player.attachMediaElement(videoEl);
            player.load();

            const playPromise = videoEl.play();
            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.catch(() => {
                    // Autoplay can be blocked; user can press play.
                });
            }
        } catch (e) {
            setErrorText("Failed to start livestream.");
            console.log("LiveStreamPopup init error:", e);
        }

        return () => {
            try {
                if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                    mediaRecorderRef.current.stop();
                }
            } catch (e) {
                // ignore
            } finally {
                mediaRecorderRef.current = null;
                recordedChunksRef.current = [];
                setIsRecording(false);
            }

            try {
                const player = playerRef.current;
                if (player) {
                    player.pause();
                    player.unload();
                    player.detachMediaElement();
                    player.destroy();
                }
            } catch (e) {
                // ignore
            } finally {
                playerRef.current = null;
            }
        };
    }, [url, mpegtsConfig]);

    const snapshot = useCallback(() => {
        setErrorText("");
        const videoEl = videoRef.current;
        if (!videoEl) return;
        if (!videoEl.videoWidth || !videoEl.videoHeight) {
            setErrorText("Video is not ready for snapshot yet.");
            return;
        }

        const canvas = document.createElement("canvas");
        canvas.width = videoEl.videoWidth;
        canvas.height = videoEl.videoHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            setErrorText("Snapshot failed (canvas unavailable).");
            return;
        }

        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

        const name = safeFilenamePart(title);
        const time = timestampForFilename();
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    setErrorText("Snapshot failed.");
                    return;
                }
                downloadBlob(blob, `${name}_${time}.png`);
            },
            "image/png",
            0.92
        );
    }, [title]);

    const startRecording = useCallback(() => {
        setErrorText("");
        const videoEl = videoRef.current;
        if (!videoEl) return;
        if (isRecording) return;

        const captureStream = videoEl.captureStream || videoEl.mozCaptureStream;
        if (!captureStream) {
            setErrorText("Recording is not supported in this browser.");
            return;
        }

        let stream;
        try {
            stream = captureStream.call(videoEl);
        } catch (e) {
            setErrorText("Unable to capture stream for recording.");
            return;
        }

        recordedChunksRef.current = [];

        const mimeType = pickMediaRecorderMimeType();
        let mediaRecorder;
        try {
            mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        } catch (e) {
            setErrorText("Recording failed to start.");
            console.log("MediaRecorder init error:", e);
            return;
        }

        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
                recordedChunksRef.current.push(e.data);
            }
        };

        mediaRecorder.onstop = () => {
            const chunks = recordedChunksRef.current;
            recordedChunksRef.current = [];
            setIsRecording(false);

            if (!chunks.length) return;

            const name = safeFilenamePart(title);
            const time = timestampForFilename();
            const blob = new Blob(chunks, { type: "video/webm" });
            downloadBlob(blob, `${name}_${time}.webm`);
        };

        try {
            mediaRecorder.start();
            setIsRecording(true);
        } catch (e) {
            setErrorText("Recording failed to start.");
            console.log("MediaRecorder start error:", e);
        }
    }, [isRecording, title]);

    const stopRecording = useCallback(() => {
        setErrorText("");
        const mediaRecorder = mediaRecorderRef.current;
        if (!mediaRecorder || mediaRecorder.state === "inactive") {
            setIsRecording(false);
            return;
        }
        try {
            mediaRecorder.stop();
        } catch (e) {
            console.log("MediaRecorder stop error:", e);
        }
    }, []);

    const headerTitle = title || "Livestream";

    return (
        <div className="live-stream-popup" role="dialog" aria-modal="true">
            <div className="live-stream-popup-shell">
                <div className="live-stream-popup-header">
                    <div className="live-stream-popup-title" title={headerTitle}>
                        {headerTitle}
                    </div>
                    <div className="live-stream-popup-actions">
                        <button className="live-stream-popup-btn" onClick={snapshot} type="button">
                            Snapshot
                        </button>
                        {!isRecording ? (
                            <button className="live-stream-popup-btn primary" onClick={startRecording} type="button">
                                Record
                            </button>
                        ) : (
                            <button className="live-stream-popup-btn danger" onClick={stopRecording} type="button">
                                Stop
                            </button>
                        )}
                        <button className="live-stream-popup-btn" onClick={onClose} type="button">
                            Close
                        </button>
                    </div>
                </div>

                <div className="live-stream-popup-body">
                    <video ref={videoRef} className="live-stream-popup-video" autoPlay muted playsInline controls={false} />
                    {errorText ? <div className="live-stream-popup-error">{errorText}</div> : null}
                </div>
            </div>
        </div>
    );
}

export default LiveStreamPopup;


