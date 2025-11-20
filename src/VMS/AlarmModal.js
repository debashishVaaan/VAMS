import React, { useMemo, useState, useEffect } from "react";

// AlarmModal
// Props (recommended shapes):
// - show: boolean
// - onClose: () => void
// - alarms: [{ id, type, name, enabled, popup, sound, preRecordByCamera: { cameraId: seconds }, preRecordDefault: seconds }]
// - cameraList: [{ id, name, groupId }]
// - deviceGroups: [{ id, name, group_name }]
// - logs: [{ id, deviceId, deviceName, groupId, timestamp, type, details }]
// - onSaveSettings: (updatedAlarms) => void
// - onArchive: (logIds) => void
export default function AlarmModal(props) {
    const { show, onClose, alarms = [], cameraList = [], deviceGroups = [], logs = [] } = props;

    const [localAlarms, setLocalAlarms] = useState([]);
    const [selectedCamera, setSelectedCamera] = useState(null);
    const [selectedCameraPerAlarm, setSelectedCameraPerAlarm] = useState({});

    // Log filters
    const [activeTab, setActiveTab] = useState("settings");
    const [filterDevice, setFilterDevice] = useState("");
    const [filterGroup, setFilterGroup] = useState("");
    const [timeFrom, setTimeFrom] = useState("");
    const [timeTo, setTimeTo] = useState("");
    const [selectedLogIds, setSelectedLogIds] = useState(new Set());

    // Duration options: from 1s up to 600s (10m) with some steps; include labels for <=2s and >=5min
    const durationOptions = useMemo(() => [
        { value: 1, label: "1 s (<=2 s)" },
        { value: 2, label: "2 s" },
        { value: 3, label: "3 s" },
        { value: 5, label: "5 s" },
        { value: 10, label: "10 s" },
        { value: 15, label: "15 s" },
        { value: 30, label: "30 s" },
        { value: 60, label: "1 min" },
        { value: 120, label: "2 min" },
        { value: 180, label: "3 min" },
        { value: 300, label: "5 min (>=5 min)" },
        { value: 600, label: "10 min" },
    ], []);

    const ALARM_TYPES = useMemo(() => ([
        { id: 'MOTION', name: 'motion' },
        { id: 'ACCIDENT', name: 'accident' },
        { id: 'STOPPED_VEHICLE', name: 'stopped-vehicle' },
        { id: 'VIDEO_LOSS', name: 'video-loss' },
    ]), []);

    // Normalize incoming alarms and ensure we have one entry per expected alarm type
    useEffect(() => {
        if (!show) return;
        const byType = {};
        // If alarms is an array of objects which may have .id, .type or .name
        (alarms || []).forEach(a => {
            const key = (a.type || a.id || a.name || '').toString().toUpperCase();
            byType[key] = { ...a };
        });

        const initial = ALARM_TYPES.map(t => {
            const existing = byType[t.id];
            if (existing) {
                // normalize fields we expect
                return {
                    id: t.id,
                    name: t.name,
                    enabled: !!existing.enabled,
                    popup: !!existing.popup,
                    sound: !!existing.sound,
                    preRecordDefault: typeof existing.preRecordDefault === 'number' ? existing.preRecordDefault : (existing.preRecordDefault ? parseInt(existing.preRecordDefault) || 0 : 0),
                    preRecordByCamera: existing.preRecordByCamera ? { ...existing.preRecordByCamera } : {},
                };
            }
            return {
                id: t.id,
                name: t.name,
                enabled: false,
                popup: false,
                sound: false,
                preRecordDefault: 0,
                preRecordByCamera: {},
            };
        });

        setLocalAlarms(initial);

        return () => {
            setLocalAlarms([]);
        }
    }, [alarms, ALARM_TYPES, show]);

    useEffect(() => {
        if (!show) {
            setSelectedLogIds(new Set());
            setActiveTab("settings");
        }
    }, [show]);


    // Helpers for log filtering
    const filteredLogs = useMemo(() => {
        let list = [...logs];
        if (filterDevice) list = list.filter(l => l.deviceId === filterDevice);
        if (filterGroup) list = list.filter(l => l.groupId === filterGroup);
        if (timeFrom) {
            const from = new Date(timeFrom).getTime();
            list = list.filter(l => new Date(l.timestamp).getTime() >= from);
        }
        if (timeTo) {
            const to = new Date(timeTo).getTime();
            list = list.filter(l => new Date(l.timestamp).getTime() <= to);
        }
        // sort desc
        list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        return list;
    }, [logs, filterDevice, filterGroup, timeFrom, timeTo]);

    // Toggle alarm enabled
    const toggleAlarmEnabled = (alarmId) => {
        setLocalAlarms(prev => prev.map(a => a.id === alarmId ? { ...a, enabled: !a.enabled } : a));
    };

    const toggleAlarmPopup = (alarmId) => {
        setLocalAlarms(prev => prev.map(a => a.id === alarmId ? { ...a, popup: !a.popup } : a));
    };

    const toggleAlarmSound = (alarmId) => {
        setLocalAlarms(prev => prev.map(a => a.id === alarmId ? { ...a, sound: !a.sound } : a));
    };

    // Reusable styled toggle button (visual only) — keeps the same checked state and calls onToggle
    const ToggleButton = ({ checked, onToggle, labelOn = 'On', labelOff = 'Off', idPrefix = 'toggle' }) => {
        return (
            <button
                onClick={onToggle}
                className="mt-1.5 ml-2 mb-1.5 text-black focus:ring-4 rounded-md text-xs px-2.5 pt-[0.4rem]  pb-1 mr-2 hover:bg-blue-600 focus:outline-none focus:ring-blue-800"
            >
                <label className="inline-flex items-center cursor-pointer">
                    <span className="relative">
                        <span className="block w-10 h-4 bg-gray-400 rounded-full shadow-inner"></span>
                        <span className={"absolute block w-4 h-2 mt-1 ml-1 rounded-full shadow inset-y-0 left-0 transition-transform duration-300 ease-in-out " + (checked ? 'bg-blue-500 transform translate-x-full' : 'bg-white')}>
                            <input id={`${idPrefix}-${checked ? 'checked' : 'unchecked'}`} type="checkbox" className="absolute opacity-0 w-0 h-0" aria-hidden="true" />
                        </span>
                    </span>
                    <span className="ml-3 text-xs whitespace-nowrap">{checked ? labelOn : labelOff}</span>
                </label>
            </button>
        );
    };

    const setAlarmPreRecordForCamera = (alarmId, cameraId, seconds) => {
        setLocalAlarms(prev => prev.map(a => {
            if (a.id !== alarmId) return a;
            const next = { ...a };
            next.preRecordByCamera = { ...(next.preRecordByCamera || {}) };
            next.preRecordByCamera[cameraId] = seconds;
            return next;
        }));
    };

    const setAlarmDefaultPreRecord = (alarmId, seconds) => {
        setLocalAlarms(prev => prev.map(a => a.id === alarmId ? { ...a, preRecordDefault: seconds } : a));
    };

    const handleSaveSettings = () => {
        // Emit localAlarms to parent in a compact shape
        const out = localAlarms.map(a => ({
            type: a.id,
            name: a.name,
            enabled: !!a.enabled,
            popup: !!a.popup,
            sound: !!a.sound,
            preRecordDefault: a.preRecordDefault || 0,
            preRecordByCamera: a.preRecordByCamera || {},
        }));

        if (props.onSaveSettings) props.onSaveSettings(out);
        if (props.onClose) props.onClose();
    };

    const toggleLogSelection = (logId) => {
        setSelectedLogIds(prev => {
            const next = new Set(prev);
            if (next.has(logId)) next.delete(logId); else next.add(logId);
            return next;
        });
    };

    const handleArchive = () => {
        const ids = Array.from(selectedLogIds);
        if (ids.length === 0) {
            alert("No logs selected to archive.");
            return;
        }
        if (props.onArchive) props.onArchive(ids);
        setSelectedLogIds(new Set());
    };

    const handlePrint = () => {
        // Open a new window with the table HTML and call print. Keep simple to avoid heavy dependencies.
        const win = window.open("", "_blank");
        if (!win) return alert("Popup blocked. Please allow popups to use Print.");
        const html = `
            <html>
            <head><title>Alarm Log Print</title>
                <style>table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px;text-align:left}</style>
            </head>
            <body>
                <h2>Alarm Log</h2>
                <table>
                    <thead><tr><th>Time</th><th>Device</th><th>Group</th><th>Type</th><th>Details</th></tr></thead>
                    <tbody>
                        ${filteredLogs.map(l => `<tr><td>${new Date(l.timestamp).toLocaleString()}</td><td>${l.deviceName || l.deviceId}</td><td>${(deviceGroups.find(g => g.id === l.groupId) || {}).name || l.groupId || ''}</td><td>${l.type || ''}</td><td>${l.details || ''}</td></tr>`).join('')}
                    </tbody>
                </table>
            </body>
            </html>`;
        win.document.write(html);
        win.document.close();
        win.focus();
        setTimeout(() => { win.print(); }, 500);
    };

    const handleExportCSV = () => {
        const rows = [
            ["timestamp", "deviceId", "deviceName", "groupId", "type", "details"],
            ...filteredLogs.map(l => [
                new Date(l.timestamp).toISOString(),
                l.deviceId,
                (l.deviceName || "").replace(/\"/g, '"'),
                l.groupId || "",
                l.type || "",
                (l.details || "").replace(/\"/g, '"')
            ])
        ];
        const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'alarm_log.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    if (!show) return null;

    console.log("Rendering AlarmModal with", { show, alarms, cameraList, deviceGroups, logs });

    return (
        <div className="alarm-modal fixed inset-0 z-[99] flex items-center justify-center bg-black bg-opacity-50">
            <div className="alarm-modal-content bg-white rounded shadow-lg w-11/12 p-4">
                <div className="flex items-start justify-between">
                    <h2 className="text-xl font-bold">Alarm Control & Logs</h2>
                    <div>
                        <button className="px-3 py-1 mr-2 bg-gray-200 rounded" onClick={() => setActiveTab('settings')}>Settings</button>
                        <button className="px-3 py-1 mr-2 bg-gray-200 rounded" onClick={() => setActiveTab('logs')}>Logs</button>
                        <button className="px-2 py-1 bg-red-500 text-white rounded" onClick={onClose}>Close</button>
                    </div>
                </div>

                {activeTab === 'settings' && (
                    <div className="mt-4">
                        <div className="mb-3">
                            <label className="block font-semibold">Camera scope</label>
                            <select value={selectedCamera || ""} onChange={e => setSelectedCamera(e.target.value)} className="text-black mt-1 border p-1">
                                <option value="">(Global defaults / Per-alarm settings)</option>
                                {cameraList.map(c => <option className="text-black" key={c.id || c} value={c.id || c}>{c.name || c.id || c}</option>)}
                            </select>
                            <div className="text-sm text-gray-600 mt-1">Select a camera to configure per-camera pre-record durations and flags. Leave blank to edit defaults.</div>
                        </div>

                        <div className="alarm-table overflow-auto border rounded">
                            <table className="min-w-full">
                                <thead className="bg-gray-100 sticky top-0">
                                    <tr>
                                        <th className="  p-2 text-left">Type</th>
                                        <th className="  p-2">Enabled</th>
                                        <th className="  p-2">Popup</th>
                                        <th className="  p-2">Sound</th>
                                        <th className="  p-2">Default Pre-record</th>
                                        <th className=" p-2">Per-camera Pre-record</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {localAlarms.map(alarm => (
                                        <tr key={alarm.id} className="border-b">
                                            <td className="w-auto p-2 align-top">{alarm.name || alarm.id}</td>
                                            <td className="w-auto p-2 text-center">
                                                <ToggleButton
                                                    checked={!!alarm.enabled}
                                                    onToggle={() => toggleAlarmEnabled(alarm.id)}
                                                    labelOn="Enabled"
                                                    labelOff="Disabled"
                                                    idPrefix={`enabled-${alarm.id}`}
                                                />
                                            </td>
                                            <td className="w-auto p-2 text-center">
                                                <ToggleButton
                                                    checked={!!alarm.popup}
                                                    onToggle={() => toggleAlarmPopup(alarm.id)}
                                                    labelOn="Pop-Up On"
                                                    labelOff="Pop-Up Off"
                                                    idPrefix={`popup-${alarm.id}`}
                                                />
                                            </td>
                                            <td className="w-auto p-2 text-center">
                                                <ToggleButton
                                                    checked={!!alarm.sound}
                                                    onToggle={() => toggleAlarmSound(alarm.id)}
                                                    labelOn="Sound On"
                                                    labelOff="Sound Off"
                                                    idPrefix={`sound-${alarm.id}`}
                                                />
                                            </td>
                                            <td className="w-auto p-2">
                                                <select value={alarm.preRecordDefault || 0} onChange={e => setAlarmDefaultPreRecord(alarm.id, parseInt(e.target.value || 0))} className="border p-1">
                                                    <option value={0}>(none)</option>
                                                    {durationOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                                </select>
                                            </td>
                                            <td className="p-2">
                                                <div className="grid grid-cols-2 gap-2">
                                                    <select value={selectedCameraPerAlarm[alarm.id] || selectedCamera || ""} onChange={e => {
                                                        const cam = e.target.value || "";
                                                        setSelectedCameraPerAlarm(prev => ({ ...prev, [alarm.id]: cam }));
                                                    }} className="border p-1 w-full">
                                                        <option value="">(select camera)</option>
                                                        {cameraList.map(c => <option key={c.id || c} value={c.id || c}>{c.name || c.id || c}</option>)}
                                                    </select>

                                                    <select value={(alarm.preRecordByCamera && alarm.preRecordByCamera[selectedCameraPerAlarm[alarm.id] || selectedCamera]) || ""} onChange={e => {
                                                        const cam = selectedCameraPerAlarm[alarm.id] || selectedCamera;
                                                        const v = e.target.value ? parseInt(e.target.value) : 0;
                                                        if (!cam) return alert('Select a camera first');
                                                        setAlarmPreRecordForCamera(alarm.id, cam, v);
                                                    }} className="border p-1 w-full">
                                                        <option value="">(use default)</option>
                                                        {durationOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                                    </select>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {localAlarms.length === 0 && <div className="p-3 text-gray-600">No alarms defined.</div>}
                        </div>

                        <div className="flex justify-end space-x-2 mt-3">
                            <button className="px-3 py-1 bg-gray-200 rounded" onClick={onClose}>Cancel</button>
                            <button className="px-3 py-1 bg-green-600 text-white rounded" onClick={handleSaveSettings}>Save settings</button>
                        </div>
                    </div>
                )}

                {activeTab === 'logs' && (
                    <div className="mt-4">
                        <div className="grid grid-cols-4 gap-3">
                            <div>
                                <label className="block text-sm">Device</label>
                                <select value={filterDevice} onChange={e => setFilterDevice(e.target.value)} className="mt-1 border p-1 w-full">
                                    <option value="">All devices</option>
                                    {cameraList.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm">Device Group</label>
                                <select value={filterGroup} onChange={e => setFilterGroup(e.target.value)} className="mt-1 border p-1 w-full">
                                    <option value="">All groups</option>
                                    {deviceGroups.map(g => g.group_name &&
                                        <option key={g.group_name} value={g.group_name}>{g.group_name}</option>)
                                    }
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm">From</label>
                                <input type="datetime-local" value={timeFrom} onChange={e => setTimeFrom(e.target.value)} className="mt-1 border p-1 w-full" />
                            </div>
                            <div>
                                <label className="block text-sm">To</label>
                                <input type="datetime-local" value={timeTo} onChange={e => setTimeTo(e.target.value)} className="mt-1 border p-1 w-full" />
                            </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                            <div>
                                <button className="px-3 py-1 mr-2 bg-blue-600 text-white rounded" onClick={handleExportCSV}>Export CSV</button>
                                <button className="px-3 py-1 mr-2 bg-yellow-500 text-white rounded" onClick={handlePrint}>Print</button>
                                <button className="px-3 py-1 bg-gray-300 rounded" onClick={() => { setFilterDevice(''); setFilterGroup(''); setTimeFrom(''); setTimeTo(''); }}>Clear filters</button>
                            </div>
                            <div>
                                <button className="px-3 py-1 bg-red-600 text-white rounded" onClick={handleArchive}>Archive selected</button>
                            </div>
                        </div>

                        <div className="mt-4 max-h-80 overflow-auto border rounded">
                            <table className="min-w-full">
                                <thead className="bg-gray-100 sticky top-0">
                                    <tr>
                                        <th className="p-2"><input type="checkbox" onChange={e => {
                                            if (e.target.checked) setSelectedLogIds(new Set(filteredLogs.map(l => l.id))); else setSelectedLogIds(new Set());
                                        }} checked={filteredLogs.length > 0 && selectedLogIds.size === filteredLogs.length} /></th>
                                        <th className="p-2">Time</th>
                                        <th className="p-2">Device</th>
                                        <th className="p-2">Group</th>
                                        <th className="p-2">Type</th>
                                        <th className="p-2">Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredLogs.map(l => (
                                        <tr key={l.id} className="border-b">
                                            <td className="p-2"><input type="checkbox" checked={selectedLogIds.has(l.id)} onChange={() => toggleLogSelection(l.id)} /></td>
                                            <td className="p-2">{new Date(l.timestamp).toLocaleString()}</td>
                                            <td className="p-2">{l.deviceName || l.deviceId}</td>
                                            <td className="p-2">{(deviceGroups.find(g => g.id === l.groupId) || {}).name || ''}</td>
                                            <td className="p-2">{l.type}</td>
                                            <td className="p-2">{l.details}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {filteredLogs.length === 0 && <div className="p-3 text-gray-600">No logs match the filters.</div>}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}