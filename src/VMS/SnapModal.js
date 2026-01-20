import React from "react";
import axios from "axios";
import "../VidsMap/LiveStreamPopup.css";

export default function SnapModal({ showSnap, dataUrl, onClose }) {
    const nodeApi = localStorage.getItem("api_node");

    if (!showSnap) return null;

    const downloadImage = async (e) => {
        e?.preventDefault?.();
        const formData = new FormData();
        formData.append("name", dataUrl?.[1] ?? "");
        formData.append("time", dataUrl?.[2] ?? "");
        if (dataUrl?.[0]) {
            formData.append("image", dataUrl[0], "img.png");
        }

        // Create a temporary link for downloading the image
        const a = document.createElement("a");
        a.download = "snapshot.png";
        if (dataUrl?.[3]) {
            a.href = dataUrl[3];
            a.click();
        }

        try {
            const res = await axios.post(nodeApi + "uploadSnap", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            console.log("Success: ", res.data);
        } catch (err) {
            console.error("Error: ", err);
        }
    };

    return (
        <div className="live-stream-popup" role="dialog" aria-modal="true">
            <div className="live-stream-popup-shell">
                <div className="live-stream-popup-header">
                    <div className="live-stream-popup-title" title="Snapshot">Snapshot</div>
                    <div className="live-stream-popup-actions">
                        <button className="live-stream-popup-btn primary" onClick={downloadImage} type="button">
                            Download
                        </button>
                        <button className="live-stream-popup-btn" onClick={onClose} type="button">
                            Close
                        </button>
                    </div>
                </div>

                <div className="live-stream-popup-body">
                    {dataUrl?.[3] ? (
                        <img className="live-stream-popup-video" src={dataUrl[3]} alt="Snapshot" />
                    ) : (
                        <div className="live-stream-tile-placeholder" style={{ width: "100%", height: "100%" }}>
                            <div className="live-stream-tile-placeholder-text">NO SNAPSHOT</div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
