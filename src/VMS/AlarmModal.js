import React, { useMemo, useRef, useState, useEffect } from "react";
import axios from "axios";

const loadJsPdf = async () => {
    const [{ jsPDF }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
    ]);
    return jsPDF;
};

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
    const [filterDevice, setFilterDevice] = useState(""); // camera IP (preferred) or camera id fallback
    const [timeFrom, setTimeFrom] = useState("");
    const [timeTo, setTimeTo] = useState("");
    const [selectedLogIds, setSelectedLogIds] = useState(new Set());

    const [apiLogs, setApiLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(false);
    const [logsError, setLogsError] = useState("");
    const didInitRangeRef = useRef(false);

    const API_BASE = localStorage.getItem("api_node") || "";
    const ENDPOINTS = {
        vids: `${API_BASE}vids`,
        motion: `${API_BASE}motion_detection`,
        videoLoss: `${API_BASE}vams_video_loss`,
        speed: `${API_BASE}csvds`,
    };

    const MONTHS = useMemo(
        () => ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        []
    );
    const MONTH_INDEX = useMemo(
        () => MONTHS.reduce((acc, m, idx) => {
            acc[m.toLowerCase()] = idx;
            return acc;
        }, {}),
        [MONTHS]
    );

    const pad2 = (value) => String(value).padStart(2, "0");

    const pad3 = (value) => String(value).padStart(3, "0");

    const toDisplayTimestamp = (epochMs) => {
        if (Number.isNaN(epochMs) || epochMs == null) return "";
        const d = new Date(epochMs);
        const day = pad2(d.getDate());
        const mon = MONTHS[d.getMonth()];
        const year = d.getFullYear();
        const hh = pad2(d.getHours());
        const mm = pad2(d.getMinutes());
        const ss = pad2(d.getSeconds());
        return `${day}-${mon}-${year} ${hh}:${mm}:${ss}`;
    };

    const clampInt = (value, min, max) => {
        const n = Number.parseInt(value, 10);
        if (Number.isNaN(n)) return min;
        return Math.min(max, Math.max(min, n));
    };

    const parseTimestampToEpoch = (raw) => {
        if (!raw) return Number.NaN;
        if (raw instanceof Date) return raw.getTime();
        if (typeof raw === "number") return raw < 1e12 ? raw * 1000 : raw;
        const s = String(raw).trim();
        if (!s) return Number.NaN;

        if (/^\d+$/.test(s)) {
            const n = Number(s);
            if (!Number.isNaN(n)) return n < 1e12 ? n * 1000 : n;
        }

        let m = s.match(
            /^(\d{1,2})-([A-Za-z]{3})-(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})(?:\.(\d+))?$/
        );
        if (m) {
            const day = clampInt(m[1], 1, 31);
            const month = MONTH_INDEX[m[2].toLowerCase()];
            const year = clampInt(m[3], 1970, 2100);
            const hh = clampInt(m[4], 0, 23);
            const mm = clampInt(m[5], 0, 59);
            const ss = clampInt(m[6], 0, 59);
            const ms = m[7] ? clampInt(m[7].slice(0, 3), 0, 999) : 0;
            if (month != null) return new Date(year, month, day, hh, mm, ss, ms).getTime();
        }

        m = s.match(
            /^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2}):(\d{2})(?:\.(\d+))?$/
        );
        if (m) {
            const year = clampInt(m[1], 1970, 2100);
            const month = clampInt(m[2], 1, 12) - 1;
            const day = clampInt(m[3], 1, 31);
            const hh = clampInt(m[4], 0, 23);
            const mm = clampInt(m[5], 0, 59);
            const ss = clampInt(m[6], 0, 59);
            const ms = m[7] ? clampInt(m[7].slice(0, 3), 0, 999) : 0;
            return new Date(year, month, day, hh, mm, ss, ms).getTime();
        }

        m = s.match(
            /^(\d{1,2})([-/])(\d{1,2})\2(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?$/
        );
        if (m) {
            const a = clampInt(m[1], 1, 31);
            const b = clampInt(m[3], 1, 12);
            const year = clampInt(m[4], 1970, 2100);

            let day = a;
            let month1 = b;
            if (a <= 12 && b > 12) {
                day = b;
                month1 = a;
            }

            const hh = m[5] != null ? clampInt(m[5], 0, 23) : 0;
            const mm = m[6] != null ? clampInt(m[6], 0, 59) : 0;
            const ss = m[7] != null ? clampInt(m[7], 0, 59) : 0;
            const ms = m[8] ? clampInt(m[8].slice(0, 3), 0, 999) : 0;
            return new Date(year, month1 - 1, day, hh, mm, ss, ms).getTime();
        }

        const fallback = Date.parse(s);
        return Number.isNaN(fallback) ? Number.NaN : fallback;
    };

    const toApiFromTo = (date) => {
        if (!(date instanceof Date)) return "";
        if (Number.isNaN(date.getTime())) return "";

        // Match Events.js API date format.
        const yyyy = date.getFullYear();
        const mm = pad2(date.getMonth() + 1);
        const dd = pad2(date.getDate());
        const hh = pad2(date.getHours());
        const mi = pad2(date.getMinutes());
        const ss = pad2(date.getSeconds());
        const ms = pad3(date.getMilliseconds());
        return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}.${ms}`;
    };

    const formatDateForPdf = (date) => {
        const d = date instanceof Date ? date : new Date(date);
        if (Number.isNaN(d.getTime())) return "";
        return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    };

    const loadImage = (url) => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "Anonymous";
            img.src = url;
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("Image failed to load"));
        });
    };

    const toDatetimeLocalValue = (date) => {
        const d = date instanceof Date ? date : new Date();
        const yyyy = d.getFullYear();
        const mm = pad2(d.getMonth() + 1);
        const dd = pad2(d.getDate());
        const hh = pad2(d.getHours());
        const mi = pad2(d.getMinutes());
        return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
    };

    const selectedRange = useMemo(() => {
        const now = new Date();
        const defaultFrom = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const from = timeFrom ? new Date(timeFrom) : defaultFrom;
        const to = timeTo ? new Date(timeTo) : now;
        if (timeTo) {
            to.setSeconds(59, 999);
        }
        return { from, to };
    }, [timeFrom, timeTo]);

    const cameraIpToName = useMemo(() => {
        const map = new Map();
        (cameraList || []).forEach((c) => {
            if (c && typeof c === "object") {
                const ip = (c.ip || c.ip_address || c.cameraIp || c.camera_ip || "").toString().trim();
                const name = (c.name || c.device_name || c.id || "").toString();
                if (ip) map.set(ip, name);
            }
        });
        return map;
    }, [cameraList]);

    const buildCommonParams = () => {
        return {
            from: toApiFromTo(selectedRange.from),
            to: toApiFromTo(selectedRange.to),
        };
    };

    const normalizeLogId = (parts) => parts.filter(Boolean).map(String).join("|");

    const fetchAlarmLogs = async () => {
        if (!API_BASE) {
            setLogsError("Platform API base (localStorage 'platform') is not configured.");
            setApiLogs([]);
            return;
        }

        const fromEpoch = selectedRange.from.getTime();
        const toEpoch = selectedRange.to.getTime();
        if (!Number.isNaN(fromEpoch) && !Number.isNaN(toEpoch) && fromEpoch > toEpoch) {
            setLogsError("From must be earlier than To.");
            setApiLogs([]);
            return;
        }

        setLogsLoading(true);
        setLogsError("");
        try {
            const ip = String(filterDevice || "").trim();

            const paramsVids = buildCommonParams();
            if (ip) paramsVids.cameraIp = ip;
            const paramsVideoLoss = buildCommonParams();
            if (ip) paramsVideoLoss.cameraIp = ip;
            const paramsMotion = buildCommonParams();
            if (ip) paramsMotion.camera_ip = ip;

            const [vidsRes, motionRes, videoLossRes] = await Promise.allSettled([
                axios.get(ENDPOINTS.vids, { params: paramsVids }),
                axios.get(ENDPOINTS.motion, { params: paramsMotion }),
                axios.get(ENDPOINTS.videoLoss, { params: paramsVideoLoss }),
            ]);

            const vidsData = vidsRes.status === "fulfilled" ? (Array.isArray(vidsRes.value.data) ? vidsRes.value.data : []) : [];
            const motionData = motionRes.status === "fulfilled" ? (Array.isArray(motionRes.value.data) ? motionRes.value.data : []) : [];
            const videoLossData = videoLossRes.status === "fulfilled" ? (Array.isArray(videoLossRes.value.data) ? videoLossRes.value.data : []) : [];

            const allowedVidsValues = new Set(["Vehicle Stop", "Accident Detected"]);

            const normalized = [];

            vidsData.forEach((item) => {
                const eventValue = item.EventValue || item.eventValue || "";
                if (!allowedVidsValues.has(String(eventValue))) return;
                const rawTs = item.EventDate || item.timestamp || item.eventDate;
                const epoch = parseTimestampToEpoch(rawTs);
                const camIp = item.CamIP || item.CamIp || item.CameraIP || item.cameraIp || item.camera_ip || item.camIp || "";
                const deviceName = cameraIpToName.get(String(camIp)) || "";
                normalized.push({
                    id: normalizeLogId(["VIDS", item.entry_id ?? item.id ?? "", epoch, camIp, eventValue]),
                    deviceId: camIp || "",
                    deviceName: deviceName || camIp || "",
                    timestamp: epoch,
                    timestampEpoch: epoch,
                    type: String(eventValue),
                    details: String(item.ReferenceNo || item.reference_no || ""),
                    source: "VIDS",
                });
            });

            motionData.forEach((item) => {
                const rawTs = item.timestamp;
                const epoch = parseTimestampToEpoch(rawTs);
                const camIp = item.camera_ip || item.cameraIp || "";
                const deviceName = cameraIpToName.get(String(camIp)) || "";
                normalized.push({
                    id: normalizeLogId(["Motion", item.entry_id ?? item.id ?? "", epoch, camIp]),
                    deviceId: camIp || "",
                    deviceName: deviceName || camIp || "",
                    timestamp: epoch,
                    timestampEpoch: epoch,
                    type: "Motion",
                    details: "Motion detected",
                    source: "Motion",
                });
            });

            videoLossData.forEach((item) => {
                const rawTs = item.timestamp;
                const epoch = parseTimestampToEpoch(rawTs);
                const camIp = item.cameraIp || item.camera_ip || "";
                const deviceName = cameraIpToName.get(String(camIp)) || "";
                normalized.push({
                    id: normalizeLogId(["Video Loss", item.entry_id ?? item.id ?? "", epoch, camIp]),
                    deviceId: camIp || "",
                    deviceName: deviceName || camIp || "",
                    timestamp: epoch,
                    timestampEpoch: epoch,
                    type: "Video Loss",
                    details: "Video loss detected",
                    source: "Video Loss",
                });
            });

            // Client-side filters, mirroring Events.js behavior
            let filtered = normalized;
            if (ip) {
                const needle = ip.toLowerCase();
                filtered = filtered.filter((r) => String(r.deviceId || "").toLowerCase().includes(needle));
            }
            if (!Number.isNaN(fromEpoch)) {
                filtered = filtered.filter((r) => !Number.isNaN(r.timestampEpoch) && r.timestampEpoch >= fromEpoch);
            }
            if (!Number.isNaN(toEpoch)) {
                filtered = filtered.filter((r) => !Number.isNaN(r.timestampEpoch) && r.timestampEpoch <= toEpoch);
            }

            // Sort desc
            filtered.sort((a, b) => (Number(b.timestampEpoch) || 0) - (Number(a.timestampEpoch) || 0));

            setApiLogs(filtered);

            const rejectedCount = [vidsRes, motionRes, videoLossRes].filter((r) => r.status === "rejected").length;
            if (rejectedCount > 0 && filtered.length === 0) {
                setLogsError("Failed to fetch logs from one or more sources.");
            }
        } catch (e) {
            console.error("AlarmModal: failed to fetch logs", e);
            setLogsError("Failed to fetch logs.");
            setApiLogs([]);
        } finally {
            setLogsLoading(false);
        }
    };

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
            didInitRangeRef.current = false;
        }
    }, [show]);

    useEffect(() => {
        if (!show) return;
        if (activeTab !== "logs") return;

        // Initialize default From/To on first time opening Logs tab (like Events.js: last 24h)
        if (!didInitRangeRef.current) {
            didInitRangeRef.current = true;
            const now = new Date();
            const from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            if (!timeFrom) setTimeFrom(toDatetimeLocalValue(from));
            if (!timeTo) setTimeTo(toDatetimeLocalValue(now));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, show]);

    useEffect(() => {
        if (!show) return;
        if (activeTab !== "logs") return;

        const t = setTimeout(() => {
            fetchAlarmLogs();
        }, 250);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, show, filterDevice, timeFrom, timeTo, API_BASE]);


    // Helpers for log filtering
    const filteredLogs = useMemo(() => {
        // Prefer API-backed logs; fall back to provided logs prop if API not configured.
        const base = apiLogs.length > 0 || logsError || logsLoading ? apiLogs : (Array.isArray(logs) ? logs : []);
        let list = [...base];

        const ip = String(filterDevice || "").trim();
        if (ip) {
            const needle = ip.toLowerCase();
            list = list.filter((l) => {
                const hay = String(l.deviceId || l.deviceName || "").toLowerCase();
                return hay.includes(needle);
            });
        }

        const fromEpoch = selectedRange.from ? selectedRange.from.getTime() : Number.NaN;
        const toEpoch = selectedRange.to ? selectedRange.to.getTime() : Number.NaN;
        if (!Number.isNaN(fromEpoch)) {
            list = list.filter((l) => {
                const epoch = l.timestampEpoch ?? parseTimestampToEpoch(l.timestamp);
                return !Number.isNaN(epoch) && epoch >= fromEpoch;
            });
        }
        if (!Number.isNaN(toEpoch)) {
            list = list.filter((l) => {
                const epoch = l.timestampEpoch ?? parseTimestampToEpoch(l.timestamp);
                return !Number.isNaN(epoch) && epoch <= toEpoch;
            });
        }

        list.sort((a, b) => {
            const ae = a.timestampEpoch ?? parseTimestampToEpoch(a.timestamp);
            const be = b.timestampEpoch ?? parseTimestampToEpoch(b.timestamp);
            return (Number(be) || 0) - (Number(ae) || 0);
        });
        return list;
    }, [apiLogs, logs, logsError, logsLoading, filterDevice, selectedRange, cameraList]);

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

    const handlePrint = async () => {
        if (!filteredLogs || filteredLogs.length === 0) return;

        const jsPDF = await loadJsPdf();
        const doc = new jsPDF({
            unit: "mm",
            format: [297, 210],
            orientation: "landscape",
        });

        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;
        const centerX = pageWidth / 2;

        const logoPath = `${process.env.PUBLIC_URL}/VaaanNHAI.png`;
        const companyName = "VaaaN Infra Pvt Limited";
        const reportTitle = "Alarm Logs Report";
        const locationName = "VaaaN Infra Pvt Limited";

        let logoImg = null;
        try {
            logoImg = await loadImage(logoPath);
        } catch {
            logoImg = null;
        }

        if (logoImg) {
            try {
                doc.addImage(logoImg, "PNG", 10, 10, 50, 20);
            } catch {
                // ignore addImage failures
            }
        }

        doc.setFontSize(18);
        doc.setFont("helvetica", "normal");
        doc.text(companyName, centerX, 20, null, null, "center");

        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text(reportTitle, centerX, 30, null, null, "center");

        doc.setLineWidth(0.5);
        doc.line(10, 45, pageWidth - 10, 45);

        const fromText = selectedRange?.from ? toDisplayTimestamp(selectedRange.from.getTime()) : "";
        const toText = selectedRange?.to ? toDisplayTimestamp(selectedRange.to.getTime()) : "";
        doc.setFontSize(12);
        doc.setFont("helvetica", "normal");
        doc.text(`Report Date Range: ${fromText || "N/A"} to ${toText || "N/A"}`, 10, 40);
        doc.text(`Location Name: ${locationName}`, 10, 55);

        let totalPages = 0;

        doc.autoTable({
            head: [["S.N", "Timestamp", "Device", "Type", "Details", "Source"]],
            body: filteredLogs.map((l, index) => {
                const epoch = l.timestampEpoch ?? parseTimestampToEpoch(l.timestamp);
                const ts = Number.isFinite(epoch) ? toDisplayTimestamp(epoch) : "";
                return [
                    index + 1,
                    String(ts),
                    String(l.deviceName || l.deviceId || ""),
                    String(l.type || ""),
                    String(l.details || ""),
                    String(l.source || ""),
                ];
            }),
            startY: 65,
            theme: "grid",
            styles: {
                cellPadding: 2,
                lineColor: [0, 0, 0],
                lineWidth: 0.2,
                fontSize: 8,
                overflow: "linebreak",
                valign: "middle",
            },
            columnStyles: {
                0: { cellWidth: 10 },
                1: { cellWidth: 35 },
                2: { cellWidth: 40 },
                3: { cellWidth: 35 },
                4: { cellWidth: 120 },
                5: { cellWidth: 25 },
            },
            margin: { top: 10, bottom: 20, left: 10, right: 10 },
            pageBreak: "auto",
            didDrawPage: () => {
                const pageCount = doc.internal.getNumberOfPages();
                totalPages = pageCount;
                doc.setFontSize(10);
                doc.text(`Page ${pageCount}`, pageWidth - 20, pageHeight - 10);
            },
        });

        const currentDate = formatDateForPdf(new Date());
        doc.setFontSize(10);
        doc.text(`Generated on: ${currentDate}`, 10, pageHeight - 10);

        doc.setPage(totalPages || 1);
        if (logoImg) {
            try {
                doc.addImage(logoImg, "PNG", 10, pageHeight - 18, 10, 10);
            } catch {
                // ignore
            }
        }
        doc.setFontSize(10);
        doc.text("Copyright © Developed by VaaaN Infra PVT LTD", 20, pageHeight - 5);

        doc.save("Alarm_Logs_Report.pdf");
    };

    const handleExportCSV = () => {
        const rows = [
            ["timestamp", "deviceId", "deviceName", "type", "details"],
            ...filteredLogs.map(l => [
                (() => {
                    const epoch = l.timestampEpoch ?? parseTimestampToEpoch(l.timestamp);
                    const d = new Date(epoch);
                    return Number.isFinite(d.getTime()) ? d.toISOString() : "";
                })(),
                l.deviceId,
                (l.deviceName || "").replace(/\"/g, '"'),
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
                                        <th className="  p-2">Enable</th>
                                        <th className="  p-2">Popup</th>
                                        <th className="  p-2">Sound</th>
                                        {/* <th className="  p-2">Default Pre-record</th> */}
                                        {/* <th className=" p-2">Per-camera Pre-record</th> */}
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
                                            {/* <td className="w-auto p-2">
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
                                            </td> */}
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
                                    {cameraList.map((c) => {
                                        const isObj = c && typeof c === 'object';
                                        const ip = isObj ? (c.ip || c.ip_address || c.cameraIp || c.camera_ip || c.id || '') : String(c);
                                        const name = isObj ? (c.name || c.device_name || c.id || ip) : String(c);
                                        return <option key={ip || name} value={ip}>{name}</option>;
                                    })}
                                </select>
                            </div>
                            <div />
                            <div>
                                <label className="block text-sm">From</label>
                                <input type="datetime-local" value={timeFrom} onChange={e => setTimeFrom(e.target.value)} className="mt-1 border p-1 w-full" />
                            </div>
                            <div>
                                <label className="block text-sm">To</label>
                                <input type="datetime-local" value={timeTo} onChange={e => setTimeTo(e.target.value)} className="mt-1 border p-1 w-full" />
                            </div>
                        </div>

                        {logsError && <div className="mt-2 text-sm text-red-700">{logsError}</div>}
                        {logsLoading && <div className="mt-2 text-sm text-gray-600">Loading logs…</div>}

                        <div className="mt-3 flex items-center justify-between">
                            <div>
                                <button className="px-3 py-1 mr-2 bg-blue-600 text-white rounded" onClick={handleExportCSV}>Export CSV</button>
                                <button className="px-3 py-1 mr-2 bg-yellow-500 text-white rounded" onClick={handlePrint}>Print</button>
                                <button className="px-3 py-1 bg-gray-300 rounded" onClick={() => { setFilterDevice(''); setTimeFrom(''); setTimeTo(''); }}>Clear filters</button>
                            </div>
                            {/* <div>
                                <button className="px-3 py-1 bg-red-600 text-white rounded" onClick={handleArchive}>Archive selected</button>
                            </div> */}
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
                                        <th className="p-2">Type</th>
                                        <th className="p-2">Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredLogs.map(l => (
                                        <tr key={l.id} className="border-b">
                                            <td className="p-2"><input type="checkbox" checked={selectedLogIds.has(l.id)} onChange={() => toggleLogSelection(l.id)} /></td>
                                            <td className="p-2">{(() => {
                                                const epoch = l.timestampEpoch ?? parseTimestampToEpoch(l.timestamp);
                                                return Number.isFinite(epoch) ? toDisplayTimestamp(epoch) : '';
                                            })()}</td>
                                            <td className="p-2">{l.deviceName || l.deviceId}</td>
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
