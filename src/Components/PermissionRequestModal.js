import React, { useState } from 'react';
import { usePermission } from '../PermissionContext';

export default function PermissionRequestModal({ open, onClose, moduleName = 'camera', activityName = 'ptz', defaultMinutes = 5, onResult }) {
    const [minutes, setMinutes] = useState(defaultMinutes);
    const [loading, setLoading] = useState(false);
    const { requestTemporaryPermission } = usePermission();

    if (!open) return null;

    const submit = async () => {
        setLoading(true);
        try {
            const res = await requestTemporaryPermission(moduleName, activityName, Number(minutes));
            // res: { granted: bool, source, id?, expiresAt?, requestId?, message? }
            onResult && onResult(res);
        } catch (e) {
            console.error('Request failed', e);
            onResult && onResult({ granted: false, error: e });
        } finally {
            setLoading(false);
            onClose && onClose();
        }
    };

    return (
        <div className="permission-request-modal fixed inset-0 z-[99] flex items-center justify-center">
            <div className="modal-backdrop absolute inset-0 bg-black opacity-50" onClick={onClose}></div>
            <div className="modal-content bg-white dark:bg-gray-800 rounded-lg p-6 z-10 w-96">
                <h3 className="text-lg font-semibold mb-3">Request Permission</h3>
                <p className="text-sm mb-3">You don't have permission to perform this action. Request temporary access:</p>
                <div className="mb-3">
                    <label className="block text-sm mb-1">Duration (minutes)</label>
                    <div className="flex gap-2">
                        <input
                            type="number"
                            min={1}
                            value={minutes}
                            onChange={(e) => setMinutes(e.target.value)}
                            className="w-full p-2 border rounded"
                        />
                        <div className="flex flex-col gap-1">
                            <button className="px-2 py-1 bg-gray-200 rounded" onClick={() => setMinutes(1)}>1</button>
                            <button className="px-2 py-1 bg-gray-200 rounded" onClick={() => setMinutes(5)}>5</button>
                            <button className="px-2 py-1 bg-gray-200 rounded" onClick={() => setMinutes(15)}>15</button>
                        </div>
                    </div>
                </div>
                <div className="flex justify-end gap-2">
                    <button className="px-3 py-1 rounded" onClick={onClose} disabled={loading}>Cancel</button>
                    <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={submit} disabled={loading}>
                        {loading ? 'Requesting...' : 'Request'}
                    </button>
                </div>
            </div>
        </div>
    );
}
