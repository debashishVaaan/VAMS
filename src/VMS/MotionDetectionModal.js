import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Mpegts from "mpegts.js";
import "../VidsMap/LiveStreamPopup.css";
import { useEvents } from "../EventsContext";

function isVideoLossType(type) {
    const raw = String(type ?? "").trim().toLowerCase();
    if (!raw) return false;
    const normalized = raw
        .replace(/[_\s]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^[-]+|[-]+$/g, "");
    return (
        normalized === "video-loss" ||
        normalized === "videoloss" ||
        (normalized.includes("video") && normalized.includes("loss"))
    );
}

function safeFilenamePart(value) {
    return (
        String(value ?? "")
            .trim()
            .replace(/[^a-z0-9._-]+/gi, "_")
            .replace(/^_+|_+$/g, "")
            .slice(0, 80) || "camera"
    );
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
    const preferred = ["video/webm;codecs=h264", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];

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

export default function MotionDetectionModal(props) {

    const wsUrl = localStorage.getItem("ws");
    const storedEventLabel = localStorage.getItem("event");
    const storedCameraName = localStorage.getItem("videoURL");

    const { events } = useEvents();

    const autoCloseTimeoutRef = useRef(null);
    const openedAtRef = useRef(0);
    const seenEventIdsRef = useRef(new Set());
    const prevShowMotionRef = useRef(false);

    const [tiles, setTiles] = useState([]);

    const config = useMemo(
        () => ({
            liveBufferLatencyChasing: true,
            liveBufferLatencyChasingOnPaused: true,
            liveBufferLatencyMaxLatency: 1,
            liveBufferLatencyMinRemain: 0.5,
            liveSync: true,
            liveSyncTargetLatency: 0.5,
            liveSyncMaxLatency: 1,
            liveSyncPlaybackRate: 2,
            deferLoadAfterSourceOpen: false,
            autoCleanupSourceBuffer: true,
            autoCleanupMaxBackwardDuration: 10,
            autoCleanupMinBackwardDuration: 5,
        }),
        []
    );

    const normalizeEventToTile = useCallback((ev) => {
        if (!ev) return null;
        const camName = ev.camName || ev.device || ev.payload?.device_name || "";
        const streamPath = ev.streamPath || "";
        const type = ev.type || ev.payload?.event || "motion";
        const id = ev.id || `${camName}-${ev.time || ""}`;
        if (!streamPath) return null;
        return {
            id,
            camName,
            streamPath,
            type,
            time: ev.time,
        };
    }, []);

    useEffect(() => {
        // Reset state whenever modal closes.
        if (!props.showMotion) {
            prevShowMotionRef.current = false;
            setTiles([]);
            seenEventIdsRef.current = new Set();
            return;
        }

        // Seed ONLY on transition false -> true.
        if (prevShowMotionRef.current) return;
        prevShowMotionRef.current = true;

        openedAtRef.current = Date.now();
        seenEventIdsRef.current = new Set();

        const latestPopupEvent = events.find((e) => e && e.streamPath && e.popupEnabled);
        const seeded = normalizeEventToTile(latestPopupEvent);

        if (seeded) {
            seenEventIdsRef.current.add(seeded.id);
            setTiles([seeded]);
            return;
        }

        // Fallback: if modal was opened but events store hasn't received the popup event yet.
        const fallbackStreamPath = props.video;
        if (wsUrl && fallbackStreamPath) {
            const fallback = {
                id: `fallback-${Date.now()}`,
                camName: storedCameraName || "",
                streamPath: fallbackStreamPath,
                type: storedEventLabel || "motion",
                time: new Date().toISOString(),
            };
            seenEventIdsRef.current.add(fallback.id);
            setTiles([fallback]);
        } else {
            setTiles([]);
        }
    }, [props.showMotion, events, normalizeEventToTile, props.video, wsUrl, storedCameraName, storedEventLabel]);

    useEffect(() => {
        if (!props.showMotion) return;

        const threshold = openedAtRef.current - 2000;
        const candidates = [];

        // Only scan the newest N events for performance.
        for (const ev of events.slice(0, 25)) {
            if (!ev?.streamPath) continue;
            if (!ev?.popupEnabled) continue;
            const t = Date.parse(ev.time || "");
            if (!Number.isFinite(t) || t < threshold) continue;
            const tile = normalizeEventToTile(ev);
            if (!tile) continue;
            if (seenEventIdsRef.current.has(tile.id)) continue;
            candidates.push(tile);
        }

        if (!candidates.length) return;

        // Events are newest-first; append oldest-first for a stable “keeps adding” feel.
        candidates.reverse();
        for (const t of candidates) {
            seenEventIdsRef.current.add(t.id);
        }
        setTiles((prev) => [...prev, ...candidates]);
    }, [events, props.showMotion, normalizeEventToTile]);

    useEffect(() => {
        if (!props.showMotion) {
            if (autoCloseTimeoutRef.current) {
                clearTimeout(autoCloseTimeoutRef.current);
                autoCloseTimeoutRef.current = null;
            }
            return;
        }

        if (autoCloseTimeoutRef.current) {
            clearTimeout(autoCloseTimeoutRef.current);
        }

        autoCloseTimeoutRef.current = setTimeout(() => {
            props.onClose?.();
            setTiles([]);
            seenEventIdsRef.current = new Set();
        }, 30000);

        return () => {
            if (autoCloseTimeoutRef.current) {
                clearTimeout(autoCloseTimeoutRef.current);
                autoCloseTimeoutRef.current = null;
            }
        };
    }, [props.showMotion, props.onClose]);

    const eventTypeSummary = useMemo(() => {
        const set = new Set();
        for (const t of tiles) {
            const type = String(t?.type || "").trim();
            if (type) set.add(type);
        }
        const list = Array.from(set);
        list.sort();
        return list;
    }, [tiles]);

    const gridSize = useMemo(() => {
        const n = tiles.length;
        if (n <= 1) return 1;
        return Math.min(4, Math.ceil(Math.sqrt(n)));
    }, [tiles.length]);

    if (!props.showMotion) {
        return null;
    }

    const headerTitle = tiles.length
        ? `Events (${tiles.length})${eventTypeSummary.length ? ` · ${eventTypeSummary.join(", ")}` : ""}`
        : "Events";

    const scrollAfter4x4 = tiles.length > 16;

    const handleClose = () => {
        props.onClose?.();
        setTiles([]);
        seenEventIdsRef.current = new Set();
    };

    return (
        <div className="live-stream-popup" role="dialog" aria-modal="true">
            <div className="live-stream-popup-shell">
                <div className="live-stream-popup-header">
                    <div className="live-stream-popup-title" title={headerTitle}>{headerTitle}</div>
                    <div className="live-stream-popup-actions">
                        <button className="live-stream-popup-btn" onClick={handleClose} type="button">
                            Close
                        </button>
                    </div>
                </div>

                <div className="live-stream-popup-body">
                    <div
                        className="live-stream-popup-grid"
                        data-scroll={scrollAfter4x4 ? "1" : "0"}
                        style={{ "--live-stream-grid-size": String(gridSize) }}
                    >
                        {tiles.map((tile) => (
                            <MotionTile
                                key={tile.id}
                                wsUrl={wsUrl}
                                config={config}
                                tile={tile}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function MotionTile({ wsUrl, config, tile }) {
    const playerRef = useRef(null);
    const videoElRef = useRef(null);
    const generationRef = useRef(0);

    const mediaRecorderRef = useRef(null);
    const recordedChunksRef = useRef([]);

    const [isRecording, setIsRecording] = useState(false);
    const [errorText, setErrorText] = useState("");

    const isVideoLoss = isVideoLossType(tile?.type);

    const cleanupPlayer = useCallback(() => {
        try {
            const player = playerRef.current;
            if (player) {
                try {
                    player.detachMediaElement?.();
                } catch (e) { }
                try {
                    player.destroy?.();
                } catch (e) { }
            }
        } finally {
            playerRef.current = null;
            try {
                const vid = videoElRef.current;
                if (vid) {
                    vid.removeAttribute("src");
                    vid.load?.();
                }
            } catch (e) { }
        }
    }, []);

    const stopRecording = useCallback(() => {
        setErrorText("");
        const mediaRecorder = mediaRecorderRef.current;
        if (!mediaRecorder) {
            setIsRecording(false);
            recordedChunksRef.current = [];
            return;
        }
        try {
            if (mediaRecorder.state !== "inactive") {
                mediaRecorder.stop();
            }
        } catch (e) {
            // ignore
        }
    }, []);

    const startRecording = useCallback(() => {
        setErrorText("");
        const videoEl = videoElRef.current;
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
            console.log("MotionDetectionModal MediaRecorder init error:", e);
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

            const name = safeFilenamePart(tile.camName);
            const time = timestampForFilename();
            const blob = new Blob(chunks, { type: "video/webm" });
            downloadBlob(blob, `${name}_${time}.webm`);
        };

        try {
            mediaRecorder.start();
            setIsRecording(true);
        } catch (e) {
            setErrorText("Recording failed to start.");
            console.log("MotionDetectionModal MediaRecorder start error:", e);
        }
    }, [isRecording, tile.camName]);

    const snapshot = useCallback(() => {
        setErrorText("");
        const videoEl = videoElRef.current;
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
        const name = safeFilenamePart(tile.camName);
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
    }, [tile.camName]);

    useEffect(() => {
        const vid = videoElRef.current;

        cleanupPlayer();
        // For video-loss events, explicitly show a black screen (no livestream player).
        if (isVideoLoss) {
            return;
        }

        if (!vid || !wsUrl || !tile.streamPath) {
            return;
        }

        const myGeneration = ++generationRef.current;
        vid.controls = false;

        const player = Mpegts.createPlayer(
            {
                type: "mpegts",
                isLive: true,
                url: wsUrl + tile.streamPath + "*",
                hasAudio: false,
            },
            config
        );

        playerRef.current = player;
        player.attachMediaElement(vid);
        player.on(Mpegts.Events.ERROR, (e) => {
            console.log(e);
        });
        player.load();

        try {
            const playPromise = vid.play?.();
            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.catch((err) => {
                    if (generationRef.current !== myGeneration) return;
                    const name = err?.name;
                    const message = String(err?.message || "");
                    if (name === "AbortError") return;
                    if (message.includes("interrupted by a call to pause")) return;
                    console.log("MotionTile: video.play() failed", err);
                });
            }
        } catch (e) { }

        return () => {
            stopRecording();
            cleanupPlayer();
        };
    }, [cleanupPlayer, config, isVideoLoss, stopRecording, tile.streamPath, wsUrl]);

    const eventLabel = String(tile.type || "motion").toUpperCase();

    return (
        <div className="live-stream-tile">
            <div className="live-stream-tile-header">
                <div className="live-stream-tile-title" title={`${eventLabel} · ${tile.camName}`}>
                    {eventLabel} · {tile.camName}
                </div>
                <div className="live-stream-tile-actions">
                    <button className="live-stream-popup-btn compact" onClick={snapshot} type="button" disabled={isVideoLoss}>
                        Snapshot
                    </button>
                    {!isRecording ? (
                        <button className="live-stream-popup-btn primary compact" onClick={startRecording} type="button" disabled={isVideoLoss}>
                            Record
                        </button>
                    ) : (
                        <button className="live-stream-popup-btn danger compact" onClick={stopRecording} type="button">
                            Stop
                        </button>
                    )}
                </div>
            </div>
            <div className="live-stream-tile-body">
                {isVideoLoss ? (
                    <div className="live-stream-tile-video live-stream-tile-placeholder" role="img" aria-label="Video loss">
                        <div className="live-stream-tile-placeholder-text">VIDEO LOSS</div>
                    </div>
                ) : (
                    <video
                        ref={videoElRef}
                        autoPlay
                        muted
                        playsInline
                        controls={false}
                        className="live-stream-tile-video"
                    ></video>
                )}
                {errorText ? <div className="live-stream-tile-error">{errorText}</div> : null}
            </div>
        </div>
    );
}