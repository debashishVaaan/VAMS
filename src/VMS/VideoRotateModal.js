import React, { useEffect, useMemo, useState } from "react";
import "../VidsMap/LiveStreamPopup.css";

function parseNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function calculateScale(angle) {
  const radians = (angle * Math.PI) / 180;
  const denominator = Math.abs(Math.cos(radians)) + Math.abs(Math.sin(radians));
  if (!denominator) {
    return 1;
  }
  return Number((1 / denominator).toFixed(6));
}

export default function VideoRotateModal(props) {
  const [angleInput, setAngleInput] = useState("0");

  useEffect(() => {
    if (!props.showRotate) {
      return;
    }
    const savedAngle = sessionStorage.getItem(`${props.video}-angle`);
    setAngleInput(savedAngle ?? "0");
  }, [props.showRotate, props.video]);

  const parsedAngle = useMemo(() => parseNumber(angleInput), [angleInput]);
  const previewScale = useMemo(() => {
    if (parsedAngle == null) {
      return null;
    }
    return calculateScale(parsedAngle);
  }, [parsedAngle]);

  if (!props.showRotate) {
    return null;
  }

  const applyRotation = (angleValue) => {
    const angle = parseNumber(angleValue);
    if (angle == null) {
      return;
    }

    const targetIndex = Number.parseInt(props.video, 10);
    const targetVideo = props.refer?.[targetIndex];
    const scale = calculateScale(angle);

    if (targetVideo) {
      targetVideo.style.transform = `rotate(${angle}deg) scale(${scale})`;
    }

    sessionStorage.setItem(`${props.video}-angle`, String(angle));
    sessionStorage.setItem(`${props.video}-scale`, String(scale));
  };

  const handleApply = () => {
    applyRotation(parsedAngle);
    props.onClose?.();
  };

  const handleReset = () => {
    setAngleInput("0");
    applyRotation(0);
    props.onClose?.();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    handleApply();
  };

  return (
    <div className="live-stream-popup" role="dialog" aria-modal="true">
      <div
        className="live-stream-popup-shell"
        style={{ width: "min(560px, calc(100vw - 32px))", height: "auto" }}
      >
        <div className="live-stream-popup-header">
          <div className="live-stream-popup-title" title="Rotate Tile">
            Rotate Tile
          </div>
          <div className="live-stream-popup-actions">
            <button
              className="live-stream-popup-btn primary"
              onClick={handleApply}
              type="button"
            >
              Apply
            </button>
            <button className="live-stream-popup-btn" onClick={handleReset} type="button">
              Reset
            </button>
            <button className="live-stream-popup-btn" onClick={props.onClose} type="button">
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
              Enter angle in degrees
            </div>
            <input
              type="number"
              inputMode="numeric"
              value={angleInput}
              onChange={(event) => setAngleInput(event.target.value)}
              autoFocus
              placeholder="e.g. 90"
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
              {parsedAngle == null
                ? "Enter a valid angle to rotate this tile."
                : `Rotation ${parsedAngle}deg, auto scale ${previewScale}.`}
            </div>
            <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
          </form>
        </div>
      </div>
    </div>
  );
}
