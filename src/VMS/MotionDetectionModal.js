import React, { useEffect, useMemo, useRef } from "react";
import Mpegts from "mpegts.js";
export default function MotionDetectionModal(props) {

    const wsUrl = localStorage.getItem("ws");
    const event = localStorage.getItem("event");
    const videoURL = localStorage.getItem("videoURL");

    const playerRef = useRef(null);
    const videoElRef = useRef(null);
    const autoCloseTimeoutRef = useRef(null);
    const generationRef = useRef(0);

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

    function cleanupPlayer() {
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
                    // Helps cancel any pending play() and releases MSE.
                    vid.removeAttribute("src");
                    vid.load?.();
                }
            } catch (e) { }
        }
    }

    useEffect(() => {
        if (!props.showMotion) {
            cleanupPlayer();
            return;
        }

        const vid = videoElRef.current;
        const streamPath = props.video;
        // Always cleanup when modal is open and inputs change.
        // This prevents the previous stream from leaking when streamPath becomes empty/undefined.
        cleanupPlayer();

        if (!vid || !wsUrl || !streamPath) {
            return;
        }

        const myGeneration = ++generationRef.current;
        vid.controls = false;

        const player = Mpegts.createPlayer(
            {
                type: "mpegts",
                isLive: true,
                url: wsUrl + streamPath + "*",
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

        // Drive playback from the HTMLVideoElement and silence expected race rejections.
        // Rapid stream switches can pause/detach while play() is still pending.
        try {
            const playPromise = vid.play?.();
            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.catch((err) => {
                    // Ignore if a newer stream has already been started.
                    if (generationRef.current !== myGeneration) return;

                    const name = err?.name;
                    const message = String(err?.message || "");
                    if (name === "AbortError") return;
                    if (message.includes("interrupted by a call to pause")) return;

                    // Keep other failures visible for debugging.
                    console.log("MotionDetectionModal: video.play() failed", err);
                });
            }
        } catch (e) { }

        return () => {
            cleanupPlayer();
        };
    }, [props.showMotion, props.video, wsUrl, config]);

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
            props.onClose?.(playerRef, playerRef.current);
        }, 30000);

        return () => {
            if (autoCloseTimeoutRef.current) {
                clearTimeout(autoCloseTimeoutRef.current);
                autoCloseTimeoutRef.current = null;
            }
        };
    }, [props.showMotion, props.onClose]);

    if (!props.showMotion) {
        return null;
    }

    return (
        <div className="motion-detection-modal">
            <div className="motion-detection-modal-content">
                {event} Detected on {videoURL}
                <button className="modal-button" onClick={() => props.onClose?.(playerRef, playerRef.current)}>
                    X
                </button>
                <div className="modal-body mt-0">
                    <video ref={videoElRef} autoPlay muted id="motion-detection-video" className="vid"></video>
                </div>
            </div>
        </div>
    );
}