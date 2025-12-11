import React, { useState, useEffect } from 'react';
import { usePermission } from '../PermissionContext';

export default function PermissionRequestModal({
    open,
    onClose,
    moduleName = 'camera',
    activityName = 'view',
    cameraName = null,
    groupName = null,
    cameras = [],
    onResult,
    onGroupRequest,
}) {
    const [hours, setHours] = useState(0);
    const [minutes, setMinutes] = useState(5); // Default 5 mins
    const [loading, setLoading] = useState(false);
    const { requestTemporaryPermission, requestTempCameraPermission } = usePermission();

    const isGroupRequest = Array.isArray(cameras) && cameras.length > 0;

    // Reset state when modal opens
    useEffect(() => {
        if (open) {
            setHours(0);
            setMinutes(5);
        }
    }, [open]);

    if (!open) return null;

    // Format display text for the permission being requested
    const getDisplayText = () => {
        if (isGroupRequest) {
            const label = groupName || 'Camera Group';
            return `${label} (${cameras.length} cameras)`;
        }
        if (cameraName) {
            const activityDisplay = activityName === 'view' ? 'View/Play' :
                activityName === 'ptz' ? 'PTZ Control' :
                    activityName === 'export' ? 'Export' : activityName;
            return `Camera "${cameraName}" - ${activityDisplay}`;
        }
        return `${moduleName} - ${activityName}`;
    };

    const submit = async () => {
        const totalMinutes = (parseInt(hours) || 0) * 60 + (parseInt(minutes) || 0);

        if (totalMinutes <= 0) {
            alert("Please enter a valid duration.");
            return;
        }

        if (totalMinutes > 72 * 60) {
            alert("Maximum duration is 72 hours.");
            return;
        }

        setLoading(true);
        try {
            let res;
            if (isGroupRequest) {
                if (typeof onGroupRequest !== 'function') {
                    res = { granted: false, message: "Group request handler not provided" };
                } else {
                    res = await onGroupRequest({ groupName, cameras, activityName, durationMinutes: totalMinutes });
                }
            } else {
                if (!cameraName) {
                    onResult && onResult({ granted: false, message: "Camera name is required for permission requests" });
                    return;
                }
                res = await requestTempCameraPermission(cameraName, activityName, totalMinutes);
            }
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
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
            {/* Backdrop with blur */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            ></div>

            {/* Modal Content */}
            <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6 m-4 border border-gray-100 dark:border-gray-800 transform transition-all scale-100">

                {/* Header */}
                <div className="mb-6 text-center">
                    <div className="mx-auto bg-blue-50 dark:bg-blue-900/30 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                        <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">Request Access</h3>
                    <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">
                        You need temporary permission to access <span className="font-medium text-gray-700 dark:text-gray-300">{getDisplayText()}</span>.
                    </p>
                </div>

                {/* Duration Inputs */}
                <div className="mb-8">
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 text-center">Select Duration</label>
                    <div className="flex items-center justify-center gap-4">
                        {/* Hours */}
                        <div className="flex flex-col items-center">
                            <div className="relative">
                                <input
                                    type="number"
                                    min="0"
                                    max="72"
                                    value={hours}
                                    onChange={(e) => setHours(Math.min(72, Math.max(0, parseInt(e.target.value) || 0)))}
                                    className="w-20 h-16 text-center text-2xl font-bold bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-blue-500 rounded-xl outline-none transition-colors text-gray-900 dark:text-white"
                                />
                                <span className="absolute right-1 top-1 text-[10px] text-gray-400">HRS</span>
                            </div>
                        </div>

                        <span className="text-2xl font-bold text-gray-300">:</span>

                        {/* Minutes */}
                        <div className="flex flex-col items-center">
                            <div className="relative">
                                <input
                                    type="number"
                                    min="0"
                                    max="60"
                                    value={minutes}
                                    onChange={(e) => setMinutes(Math.min(60, Math.max(0, parseInt(e.target.value) || 0)))}
                                    className="w-20 h-16 text-center text-2xl font-bold bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-blue-500 rounded-xl outline-none transition-colors text-gray-900 dark:text-white"
                                />
                                <span className="absolute right-1 top-1 text-[10px] text-gray-400">MIN</span>
                            </div>
                        </div>
                    </div>
                    <p className="text-center text-xs text-gray-400 mt-2">Max duration: 72 hours</p>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="flex-1 px-4 py-3 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-700"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={submit}
                        disabled={loading}
                        className="flex-1 px-4 py-3 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 shadow-lg shadow-blue-500/30 transition-all transform active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <span className="flex items-center justify-center gap-2">
                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Processing...
                            </span>
                        ) : 'Request Access'}
                    </button>
                </div>
            </div>
        </div>
    );
}
