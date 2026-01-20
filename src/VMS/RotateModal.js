import React, { useMemo, useState } from "react";
import "../VidsMap/LiveStreamPopup.css";

export default function RotateModal(props) {
    const [seconds, setSeconds] = useState("");

    const parsedSeconds = useMemo(() => {
        const n = Number.parseInt(String(seconds), 10);
        return Number.isFinite(n) ? n : NaN;
    }, [seconds]);

    if (!props.showRotate) {
        return null;
    }

    const handleClose = () => {
        props.onClose?.();
    };

    const handleSubmit = (e) => {
        e?.preventDefault?.();

        if (Number.isFinite(parsedSeconds) && parsedSeconds > 0) {
            props.setRotate?.(parsedSeconds);
        }

        props.onClose?.();
    };

    return (
        <div className="live-stream-popup" role="dialog" aria-modal="true">
            <div className="live-stream-popup-shell" style={{ width: "min(560px, calc(100vw - 32px))", height: "auto" }}>
                <div className="live-stream-popup-header">
                    <div className="live-stream-popup-title" title="Rotate Settings">Rotate Settings</div>
                    <div className="live-stream-popup-actions">
                        <button
                            className="live-stream-popup-btn primary"
                            onClick={handleSubmit}
                            type="button"
                        >
                            Set Rotate
                        </button>
                        <button className="live-stream-popup-btn" onClick={handleClose} type="button">
                            Close
                        </button>
                    </div>
                </div>

                <div className="live-stream-popup-body" style={{ background: "rgba(0, 0, 0, 0.35)" }}>
                    <form
                        onSubmit={handleSubmit}
                        style={{
                            height: "100%",
                            padding: 16,
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                            justifyContent: "center",
                        }}
                    >
                        <div style={{ color: "rgba(255, 255, 255, 0.9)", fontWeight: 600, fontSize: 14 }}>
                            Enter time in seconds
                        </div>
                        <input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            value={seconds}
                            onChange={(e) => setSeconds(e.target.value)}
                            autoFocus
                            placeholder="e.g. 10"
                            style={{
                                width: "100%",
                                padding: "10px 12px",
                                borderRadius: 10,
                                border: "1px solid rgba(255, 255, 255, 0.14)",
                                background: "rgba(255, 255, 255, 0.08)",
                                color: "rgba(255, 255, 255, 0.92)",
                                outline: "none",
                            }}
                        />
                        <div style={{ color: "rgba(255, 255, 255, 0.65)", fontSize: 12 }}>
                            Rotates cameras every {Number.isFinite(parsedSeconds) && parsedSeconds > 0 ? parsedSeconds : "…"} seconds.
                        </div>
                        {/* Keep the submit button for Enter-key submission, but hide it visually since actions are in header */}
                        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
                    </form>
                </div>
            </div>
        </div>
    );
}