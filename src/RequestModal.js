import React, { useState } from "react";
import { usePermission } from "../PermissionContext";

export default function RequestControlModal({ cameraName, onClose }) {
    const { requestTemporaryPermission } = usePermission();
    const [minutes, setMinutes] = useState(5);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    const handleRequest = async () => {
        setLoading(true);
        const res = await requestTemporaryPermission("LiveStream", `control:${cameraName}`, minutes);
        setResult(res);
        setLoading(false);
    };

    return (
        <div className="modal">
            <h3>Request control for {cameraName}</h3>
            <label>Duration (minutes)</label>
            <input type="number" value={minutes} min={1} onChange={(e) => setMinutes(parseInt(e.target.value || "1"))} />
            <div>
                <button onClick={handleRequest} disabled={loading}>Request</button>
                <button onClick={onClose}>Close</button>
            </div>
            {result && <div>{result.granted ? "Granted" : result.message || "Pending"}</div>}
        </div>
    );
}