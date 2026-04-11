import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import "../VidsMap/VidsList.css";
import "./Events.css";
import EventsCharts from "./EventsCharts";

const API_BASE = localStorage.getItem("api_node") || "";
const ENDPOINTS = {
    vids: `${API_BASE}vids`,
    motion: `${API_BASE}motion_detection`,
    videoLoss: `${API_BASE}vams_video_loss`,
    speed: `${API_BASE}csvds`,
};

const MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
];
const MONTH_INDEX = MONTHS.reduce((acc, m, idx) => {
    acc[m.toLowerCase()] = idx;
    return acc;
}, {});

const loadJsPdf = async () => {
    const [{ jsPDF }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
    ]);
    return jsPDF;
};

function pad2(value) {
    return String(value).padStart(2, "0");
}

function pad3(value) {
    return String(value).padStart(3, "0");
}

function toTimeHHMM(date) {
    if (!(date instanceof Date)) return "";
    if (Number.isNaN(date.getTime())) return "";
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function toDisplayTimestamp(epochMs) {
    if (Number.isNaN(epochMs) || epochMs == null) return "";
    const d = new Date(epochMs);
    const day = pad2(d.getDate());
    const mon = MONTHS[d.getMonth()];
    const year = d.getFullYear();
    const hh = pad2(d.getHours());
    const mm = pad2(d.getMinutes());
    const ss = pad2(d.getSeconds());
    return `${day}-${mon}-${year} ${hh}:${mm}:${ss}`;
}

function clampInt(value, min, max) {
    const n = Number.parseInt(value, 10);
    if (Number.isNaN(n)) return min;
    return Math.min(max, Math.max(min, n));
}

function parseTimestampToEpoch(raw) {
    if (!raw) return Number.NaN;
    if (raw instanceof Date) return raw.getTime();
    if (typeof raw === "number") return raw < 1e12 ? raw * 1000 : raw;
    const s = String(raw).trim();
    if (!s) return Number.NaN;

    // Numeric epoch in string (seconds or ms)
    if (/^\d+$/.test(s)) {
        const n = Number(s);
        if (!Number.isNaN(n)) return n < 1e12 ? n * 1000 : n;
    }

    // DD-MMM-YYYY HH:mm:ss(.SSS) e.g. 23-Dec-2025 00:00:00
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

    // YYYY-MM-DD HH:mm:ss(.SSS) e.g. 2024-01-16 07:51:15
    m = s.match(
        /^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2}):(\d{2})(?:\.(\d+))?$/
    );
    if (m) {
        const year = clampInt(m[1], 1970, 2100);
        const month = clampInt(m[2], 1, 12) - 1;
        const day = clampInt(m[3], 1, 31);
        const hh = clampInt(m[4], 0, 23);
        const mm = clampInt(m[5], 0, 59);
        // Some backends can send invalid 60 seconds; clamp.
        const ss = clampInt(m[6], 0, 59);
        const ms = m[7] ? clampInt(m[7].slice(0, 3), 0, 999) : 0;
        return new Date(year, month, day, hh, mm, ss, ms).getTime();
    }

    // DD-MM-YYYY or DD/MM/YYYY HH:mm:ss(.SSS)
    // Avoid Date.parse ambiguity where 10-12-2025 can be read as Oct 12.
    m = s.match(
        /^(\d{1,2})([-/])(\d{1,2})\2(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?$/
    );
    if (m) {
        const a = clampInt(m[1], 1, 31);
        const b = clampInt(m[3], 1, 12);
        const year = clampInt(m[4], 1970, 2100);

        // Prefer DD-MM-YYYY; flip only if clearly MM-DD-YYYY.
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

    // Fallback
    const fallback = Date.parse(s);
    return Number.isNaN(fallback) ? Number.NaN : fallback;
}

function toApiFromTo(date) {
    if (!(date instanceof Date)) return "";
    if (Number.isNaN(date.getTime())) return "";

    // ISO-ish SQL datetime with milliseconds.
    // Using a lexicographically sortable format prevents string-compare range bugs
    // on backends that store timestamps as VARCHAR.
    const yyyy = date.getFullYear();
    const mm = pad2(date.getMonth() + 1);
    const dd = pad2(date.getDate());
    const hh = pad2(date.getHours());
    const mi = pad2(date.getMinutes());
    const ss = pad2(date.getSeconds());
    const ms = pad3(date.getMilliseconds());
    return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}.${ms}`;
}

function toDatetimeLocalValue(date) {
    const d = date instanceof Date ? date : new Date();
    const yyyy = d.getFullYear();
    const mm = pad2(d.getMonth() + 1);
    const dd = pad2(d.getDate());
    const hh = pad2(d.getHours());
    const mi = pad2(d.getMinutes());
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

function safeJsonArray(input) {
    if (!input) return [];
    if (Array.isArray(input)) return input;
    const s = String(input).trim();
    try {
        const parsed = JSON.parse(s);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function normalizeUrl(url) {
    if (!url) return "";
    const s = String(url).trim();
    return s;
}

function joinBaseAndPath(base, path) {
    const b = String(base || "");
    const p = String(path || "");
    if (!b) return p.replace(/^\/+/, "");
    if (!p) return b;
    const needsSlash = !b.endsWith("/") && !p.startsWith("/");
    return `${b}${needsSlash ? "/" : ""}${p.replace(/^\/+/, "")}`;
}

function toProxyUrl(rawUrl, proxyName) {
    const s = normalizeUrl(rawUrl);
    if (!s) return "";

    // If already pointed at this API (including already proxied), keep as-is.
    if (API_BASE && s.startsWith(API_BASE)) return s;

    const proxy = String(proxyName || "").replace(/\/+$/, "");
    const proxyPrefix = proxy ? `${proxy}/` : "";

    // Absolute URL: keep only pathname (plus query/hash) and prepend proxy.
    try {
        const u = new URL(s);
        const path = `${u.pathname}${u.search || ""}${u.hash || ""}`.replace(/^\/+/, "");
        return joinBaseAndPath(API_BASE, `${proxyPrefix}${path}`);
    } catch {
        // Relative path (or non-URL string): strip leading slash and prepend proxy.
        const rel = s.replace(/^\/+/, "");
        return joinBaseAndPath(API_BASE, `${proxyPrefix}${rel}`);
    }
}

function csvEscape(value) {
    const s = value == null ? "" : String(value);
    return `"${s.replaceAll('"', '""')}"`;
}

function downloadTextFile({ content, filename, mimeType }) {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
}

function formatDateForPdf(date) {
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
}

function loadImage(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = url;
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Image failed to load"));
    });
}

function guessJsPdfImageType(url) {
    const s = String(url || "").toLowerCase();
    if (s.includes(".png")) return "PNG";
    return "JPEG";
}

export default function Events() {
    const [darkMode, setDarkMode] = useState(() => localStorage.getItem("darkMode"));
    const isDarkMode = darkMode !== "false";

    useEffect(() => {
        const onStorage = (e) => {
            if (e && e.key === "darkMode") setDarkMode(e.newValue);
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    const eventTypeOptions = useMemo(
        () => [
            { value: "All", label: "All" },
            { value: "VIDS", label: "VIDS" },
            { value: "Motion", label: "Motion" },
            { value: "Video Loss", label: "Video Loss" },
            { value: "Speed Violation", label: "Speed Violation" },
        ],
        []
    );

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [equipments, setEquipments] = useState([]);
    const [equipmentsLoading, setEquipmentsLoading] = useState(false);

    const didInitialFetchRef = useRef(false);

    const [selectedEventTypes, setSelectedEventTypes] = useState(["All"]);
    const [selectedCameraIps, setSelectedCameraIps] = useState([]);
    const [fromLocal, setFromLocal] = useState("");
    const [toLocal, setToLocal] = useState("");

    const [eventTypeDropdownOpen, setEventTypeDropdownOpen] = useState(false);
    const [cameraDropdownOpen, setCameraDropdownOpen] = useState(false);
    const eventTypeDropdownRef = useRef(null);
    const cameraDropdownRef = useRef(null);

    const [mediaModal, setMediaModal] = useState({ open: false, kind: "image", url: "" });

    const [exportModal, setExportModal] = useState({ open: false, row: null });
    const [exportPreMinutes, setExportPreMinutes] = useState(1);
    const [exportPostMinutes, setExportPostMinutes] = useState(1);
    const [exporting, setExporting] = useState(false);

    const closeMediaModal = () => setMediaModal({ open: false, kind: "image", url: "" });
    const openImageModal = (url) => setMediaModal({ open: true, kind: "image", url: String(url || "") });
    const openVideoModal = (url) => setMediaModal({ open: true, kind: "video", url: String(url || "") });

    const closeExportModal = () => {
        if (exporting) return;
        setExportModal({ open: false, row: null });
        setExportPreMinutes(1);
        setExportPostMinutes(1);
    };

    const openExportModal = (row) => {
        setExportModal({ open: true, row: row || null });
        setExportPreMinutes(1);
        setExportPostMinutes(1);
    };

    const normalizedEventTypes = useMemo(() => {
        if (!selectedEventTypes || selectedEventTypes.length === 0) return ["All"];
        if (selectedEventTypes.includes("All")) return ["All"];
        return selectedEventTypes;
    }, [selectedEventTypes]);

    const normalizedCameraIps = useMemo(() => {
        const ips = Array.isArray(selectedCameraIps) ? selectedCameraIps : [];
        return ips.filter(Boolean);
    }, [selectedCameraIps]);

    useEffect(() => {
        const onPointerDown = (e) => {
            // Keep in sync with any global dark-mode toggle that only updates localStorage.
            setDarkMode(localStorage.getItem("darkMode"));
            const t = e.target;
            if (eventTypeDropdownRef.current && !eventTypeDropdownRef.current.contains(t)) {
                setEventTypeDropdownOpen(false);
            }
            if (cameraDropdownRef.current && !cameraDropdownRef.current.contains(t)) {
                setCameraDropdownOpen(false);
            }
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, []);

    useEffect(() => {
        if (!mediaModal.open) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") closeMediaModal();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [mediaModal.open]);

    useEffect(() => {
        if (!exportModal.open) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") closeExportModal();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [exportModal.open, exporting]);

    const equipmentNameByIp = useMemo(() => {
        const map = new Map();
        for (const e of equipments) {
            if (!e?.ip_address) continue;
            const ip = String(e.ip_address).trim();
            if (!ip) continue;
            map.set(ip, String(e.device_name || "").trim());
        }
        return map;
    }, [equipments]);

    const resolveDeviceNameForCameraIp = (cameraIpRaw) => {
        const cam = String(cameraIpRaw || "").trim();
        if (!cam) return "";

        // Exact match first.
        if (equipmentNameByIp.has(cam)) return equipmentNameByIp.get(cam) || "";

        // Many feeds include additional text/ports; try substring match.
        for (const [ip, name] of equipmentNameByIp.entries()) {
            if (ip && cam.includes(ip)) return name || "";
        }
        return "";
    };

    const resolveDownloadUrl = (apiBase, maybePath) => {
        const s = String(maybePath || "").trim();
        if (!s) return "";
        if (/^https?:\/\//i.test(s)) return s;
        return joinBaseAndPath(apiBase, s);
    };

    const startExportForEvent = async () => {
        const r = exportModal.row;
        if (!r) return;

        const epoch = Number(r.timestampEpoch);
        if (!Number.isFinite(epoch)) {
            window.alert("Invalid event timestamp");
            return;
        }

        const cameraName = resolveDeviceNameForCameraIp(r.cameraIp);
        if (!cameraName) {
            window.alert("Unable to resolve device name for this camera.");
            return;
        }

        const preMin = clampInt(exportPreMinutes, 1, 5);
        const postMin = clampInt(exportPostMinutes, 1, 5);

        const eventDate = new Date(epoch);
        const startDateTime = new Date(epoch - preMin * 60 * 1000);
        const endDateTime = new Date(epoch + postMin * 60 * 1000);

        // Replay exportVideo contract is date + start/end times (HH:mm) for that date.
        // Keep it simple: reject cross-day ranges.
        if (
            startDateTime.getFullYear() !== endDateTime.getFullYear() ||
            startDateTime.getMonth() !== endDateTime.getMonth() ||
            startDateTime.getDate() !== endDateTime.getDate()
        ) {
            window.alert("Export range crosses midnight. Please choose a smaller range.");
            return;
        }

        const exportStart = toTimeHHMM(startDateTime);
        const exportEnd = toTimeHHMM(endDateTime);
        if (!exportStart || !exportEnd) {
            window.alert("Failed to compute export time range");
            return;
        }

        // Mimic Replay: date set to selected day at 06:00.
        const date = new Date(eventDate);
        date.setHours(6, 0, 0, 0);

        const apiBase = localStorage.getItem("api_node") || API_BASE || "";
        if (!apiBase) {
            window.alert("API base (api_node) is not configured");
            return;
        }

        const url = joinBaseAndPath(apiBase, "exportVideo/");
        const data = {
            date,
            start: exportStart,
            end: exportEnd,
            camera: cameraName,
        };

        setExporting(true);
        try {
            const res = await axios.post(url, data);
            const href = resolveDownloadUrl(apiBase, res?.data);
            if (!href) throw new Error("Missing export URL in response");

            const a = document.createElement("a");
            a.href = href;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);

            closeExportModal();
        } catch (err) {
            console.error(err);
            window.alert(err?.response?.data?.message || "Export failed");
        } finally {
            setExporting(false);
        }
    };

    const fetchEquipments = async () => {
        const apiBase = localStorage.getItem("api") || "";
        if (!apiBase) return;

        setEquipmentsLoading(true);
        try {
            const res = await axios.get(`${apiBase}equipments/`);
            const data = Array.isArray(res.data) ? res.data : [];

            const normalized = data
                .map((d) => ({
                    device_name: d.device_name ?? d.deviceName ?? "",
                    ip_address: d.ip_address ?? d.ipAddress ?? "",
                }))
                .filter((d) => d.ip_address)
                .sort((a, b) => {
                    const an = String(a.device_name || "").toLowerCase();
                    const bn = String(b.device_name || "").toLowerCase();
                    return an.localeCompare(bn);
                });
            setEquipments(normalized);
        } catch (e) {
            console.error("Failed to load equipments:", e);
            setEquipments([]);
        } finally {
            setEquipmentsLoading(false);
        }
    };

    const handleClearFilters = () => {
        const now = new Date();
        const from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        setSelectedEventTypes(["All"]);
        setSelectedCameraIps([]);
        setFromLocal(toDatetimeLocalValue(from));
        setToLocal(toDatetimeLocalValue(now));
        fetchAll();
    };

    const handleExportCSV = () => {
        const header = ["ID", "Timestamp", "Event Value", "Camera IP", "Image", "Video", "Source"];
        const lines = [header.map(csvEscape).join(",")];

        for (const r of rows) {
            const row = [
                r.id ?? "",
                r.timestampDisplay ?? "",
                r.eventValue ?? "",
                r.cameraIp ?? "",
                r.imageUrl ?? "",
                r.videoUrl ?? "",
                r.source ?? "",
            ];
            lines.push(row.map(csvEscape).join(","));
        }

        const now = new Date();
        const filename = `events_${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}.csv`;
        downloadTextFile({ content: lines.join("\n"), filename, mimeType: "text/csv;charset=utf-8;" });
    };

    const handlePrint = async () => {
        if (!rows || rows.length === 0) return;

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
        const reportTitle = "Unified Events Report";
        const locationName = "VaaaN Infra Pvt Limited";

        let logoImg = null;
        try {
            logoImg = await loadImage(logoPath);
        } catch {
            logoImg = null;
        }

        const imagePromises = rows.map((r) => {
            if (!r || !r.imageUrl) return Promise.resolve(null);
            return loadImage(r.imageUrl).catch(() => null);
        });
        const preloadedImages = await Promise.all(imagePromises);

        if (logoImg) {
            doc.addImage(logoImg, "PNG", 10, 10, 50, 20);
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
            head: [["S.N", "ID", "Timestamp", "Event Value", "Camera IP", "Image", "Video", "Source"]],
            body: rows.map((r, index) => [
                index + 1,
                String(r.id ?? ""),
                String(r.timestampDisplay ?? ""),
                String(r.eventValue ?? ""),
                String(r.cameraIp ?? ""),
                r.imageUrl ? "" : "No Image",
                String(r.videoUrl ?? ""),
                String(r.source ?? ""),
            ]),
            startY: 65,
            theme: "grid",
            styles: {
                cellPadding: 2,
                lineColor: [0, 0, 0],
                lineWidth: 0.2,
                fontSize: 7,
                overflow: "linebreak",
                valign: "middle",
            },
            columnStyles: {
                0: { cellWidth: 10 },
                1: { cellWidth: 20 },
                2: { cellWidth: 35 },
                3: { cellWidth: 35 },
                4: { cellWidth: 25 },
                5: { cellWidth: 25 },
                6: { cellWidth: 70 },
                7: { cellWidth: 25 },
            },
            margin: { top: 10, bottom: 20, left: 10, right: 10 },
            pageBreak: "auto",
            didDrawCell: (data) => {
                if (data.row.section !== "body") return;
                const rowIndex = data.row.index;
                if (data.column.index !== 5) return; // Image column
                const img = preloadedImages[rowIndex];
                if (!img) return;

                const cellWidth = data.cell.width;
                const cellHeight = data.cell.height;
                const aspectRatio = img.width / img.height;

                let imgWidth;
                let imgHeight;
                if (cellWidth < cellHeight * aspectRatio) {
                    imgWidth = Math.max(1, cellWidth - 2);
                    imgHeight = imgWidth / aspectRatio;
                } else {
                    imgHeight = Math.max(1, cellHeight - 2);
                    imgWidth = imgHeight * aspectRatio;
                }

                const xPos = data.cell.x + (cellWidth - imgWidth) / 2;
                const yPos = data.cell.y + (cellHeight - imgHeight) / 2;

                try {
                    doc.addImage(img, guessJsPdfImageType(rows[rowIndex]?.imageUrl), xPos, yPos, imgWidth, imgHeight);
                } catch {
                    // If image format/CORS causes addImage to fail, keep the cell empty.
                }
            },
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
            doc.addImage(logoImg, "PNG", 10, pageHeight - 18, 10, 10);
        }
        doc.setFontSize(10);
        doc.text("Copyright © Developed by VaaaN Infra PVT LTD", 20, pageHeight - 5);

        doc.save("Unified_Events_Report.pdf");
    };

    const selectedRange = useMemo(() => {
        const now = new Date();
        const defaultFrom = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const from = fromLocal ? new Date(fromLocal) : defaultFrom;
        const to = toLocal ? new Date(toLocal) : now;
        // datetime-local input doesn't include seconds; include the full selected minute.
        if (toLocal) {
            to.setSeconds(59, 999);
        }
        return { from, to };
    }, [fromLocal, toLocal]);

    const buildCommonParams = () => {
        const params = {
            from: toApiFromTo(selectedRange.from),
            to: toApiFromTo(selectedRange.to),
        };
        return params;
    };

    const fetchVids = async ({ cameraIp: cameraIpArg } = {}) => {
        const params = buildCommonParams();
        const ip = String(cameraIpArg || "").trim();
        if (ip) {
            // Implemented per requirement; if backend ignores this param, UI still filters client-side.
            params.cameraIp = ip;
        }
        const res = await axios.get(ENDPOINTS.vids, { params });
        const data = Array.isArray(res.data) ? res.data : [];
        return data.map((item) => {
            const rawTs = item.EventDate || item.timestamp || item.eventDate;
            const epoch = parseTimestampToEpoch(rawTs);
            const imageCandidates = safeJsonArray(item.EventImageUrl);
            const imageUrl = toProxyUrl(item.PlateImageURL || imageCandidates[0] || "", "proxyvids");
            const cam =
                item.CamIP ||
                item.CamIp ||
                item.CameraIP ||
                item.cameraIp ||
                item.camera_ip ||
                item.camIp ||
                "";
            return {
                id: item.entry_id ?? item.id ?? "",
                timestampEpoch: epoch,
                timestampDisplay: Number.isFinite(epoch) ? toDisplayTimestamp(epoch) : String(rawTs || ""),
                eventValue: item.EventValue || "",
                imageUrl,
                videoUrl: toProxyUrl(item.EventUrl || "", "proxyvids"),
                source: "VIDS",
                cameraIp: cam || "",
            };
        });
    };

    const fetchMotion = async ({ cameraIp: cameraIpArg } = {}) => {
        const params = buildCommonParams();
        const ip = String(cameraIpArg || "").trim();
        if (ip) params.camera_ip = ip;
        const res = await axios.get(ENDPOINTS.motion, { params });
        const data = Array.isArray(res.data) ? res.data : [];
        return data.map((item) => {
            const rawTs = item.timestamp;
            const epoch = parseTimestampToEpoch(rawTs);
            return {
                id: item.entry_id ?? item.id ?? "",
                timestampEpoch: epoch,
                timestampDisplay: Number.isFinite(epoch) ? toDisplayTimestamp(epoch) : String(rawTs || ""),
                eventValue: "Motion",
                imageUrl: toProxyUrl(item.image_url || "", "proxymotion"),
                videoUrl: toProxyUrl(item.full_video_url || item.short_video_url || "", "proxymotion"),
                source: "Motion",
                cameraIp: item.camera_ip || "",
            };
        });
    };

    const fetchVideoLoss = async ({ cameraIp: cameraIpArg } = {}) => {
        const params = buildCommonParams();
        const ip = String(cameraIpArg || "").trim();
        if (ip) params.cameraIp = ip;
        const res = await axios.get(ENDPOINTS.videoLoss, { params });
        const data = Array.isArray(res.data) ? res.data : [];
        return data.map((item) => {
            const rawTs = item.timestamp;
            const epoch = parseTimestampToEpoch(rawTs);
            return {
                id: item.entry_id ?? item.id ?? "",
                timestampEpoch: epoch,
                timestampDisplay: Number.isFinite(epoch) ? toDisplayTimestamp(epoch) : String(rawTs || ""),
                eventValue: "Video Loss",
                imageUrl: "",
                videoUrl: "",
                source: "Video Loss",
                cameraIp: item.cameraIp || item.camera_ip || "",
            };
        });
    };

    const fetchSpeed = async () => {
        const params = buildCommonParams();
        const res = await axios.get(ENDPOINTS.speed, { params });
        const data = Array.isArray(res.data) ? res.data : [];
        return data.map((item) => {
            const rawTs = item.timestamp;
            const epoch = parseTimestampToEpoch(rawTs);
            const imageCandidates = safeJsonArray(item.images);
            return {
                id: item.id ?? "",
                timestampEpoch: epoch,
                timestampDisplay: Number.isFinite(epoch) ? toDisplayTimestamp(epoch) : String(rawTs || ""),
                eventValue: item.violationType || "Speed Violation",
                imageUrl: toProxyUrl(imageCandidates[0] || "", "proxysvds"),
                videoUrl: toProxyUrl(item.video || "", "proxysvds"),
                source: "Speed Violation",
                cameraIp: item.cameraIp || item.camera_ip || item.CamIP || item.CameraIP || "",
                speedNumber: Number.isFinite(Number(item.speed)) ? Number(item.speed) : null,
                violationTypeRaw: item.violationType ?? "",
                vehicleNo: item.vehicleNo ?? "",
            };
        });
    };

    const applyClientFilters = (inputRows) => {
        let out = inputRows;

        if (!normalizedEventTypes.includes("All")) {
            const allowed = new Set(normalizedEventTypes.map((t) => String(t).toLowerCase()));
            out = out.filter((r) => allowed.has(String(r.source || "").toLowerCase()));
        }

        if (normalizedCameraIps.length > 0) {
            const needles = normalizedCameraIps.map((ip) => String(ip).toLowerCase());
            out = out.filter((r) => {
                const hay = String(r.cameraIp || "").toLowerCase();
                return needles.some((n) => n && hay.includes(n));
            });
        }

        const fromEpoch = selectedRange.from ? selectedRange.from.getTime() : Number.NaN;
        const toEpoch = selectedRange.to ? selectedRange.to.getTime() : Number.NaN;
        if (!Number.isNaN(fromEpoch)) {
            out = out.filter((r) => !Number.isNaN(r.timestampEpoch) && r.timestampEpoch >= fromEpoch);
        }
        if (!Number.isNaN(toEpoch)) {
            out = out.filter((r) => !Number.isNaN(r.timestampEpoch) && r.timestampEpoch <= toEpoch);
        }
        return out;
    };

    const dedupeRows = (inputRows) => {
        const seen = new Set();
        const out = [];
        for (const r of inputRows) {
            const key = [r.source ?? "", r.id ?? "", r.timestampEpoch ?? "", r.cameraIp ?? ""].join("|");
            if (seen.has(key)) continue;
            seen.add(key);
            out.push(r);
        }
        return out;
    };

    const fetchAll = async () => {
        setLoading(true);
        setError("");
        try {
            const fromEpoch = selectedRange.from.getTime();
            const toEpoch = selectedRange.to.getTime();
            if (!Number.isNaN(fromEpoch) && !Number.isNaN(toEpoch) && fromEpoch > toEpoch) {
                setError("From must be earlier than To.");
                setRows([]);
                return;
            }

            const typesToFetch = normalizedEventTypes.includes("All")
                ? ["VIDS", "Motion", "Video Loss", "Speed Violation"]
                : normalizedEventTypes;
            const cameraIpsToFetch = normalizedCameraIps.length > 0 ? normalizedCameraIps : [""];

            const requests = [];
            for (const type of typesToFetch) {
                if (type === "Speed Violation") {
                    // Speed endpoint isn't camera-filtered in this component; fetch once.
                    requests.push(fetchSpeed());
                    continue;
                }
                for (const ip of cameraIpsToFetch) {
                    if (type === "VIDS") requests.push(fetchVids({ cameraIp: ip }));
                    if (type === "Motion") requests.push(fetchMotion({ cameraIp: ip }));
                    if (type === "Video Loss") requests.push(fetchVideoLoss({ cameraIp: ip }));
                }
            }

            const settled = await Promise.allSettled(requests);
            const merged = settled
                .filter((r) => r.status === "fulfilled")
                .flatMap((r) => r.value);

            const filtered = applyClientFilters(dedupeRows(merged));
            filtered.sort((a, b) => {
                const ae = Number.isNaN(a.timestampEpoch) ? -Infinity : a.timestampEpoch;
                const be = Number.isNaN(b.timestampEpoch) ? -Infinity : b.timestampEpoch;
                return be - ae;
            });
            setRows(filtered);

            const rejectedCount = settled.filter((r) => r.status === "rejected").length;
            if (rejectedCount > 0 && merged.length === 0) {
                setError("Failed to fetch events from one or more sources.");
            }
        } catch (e) {
            console.error("Error fetching unified events:", e);
            setError("Failed to fetch events.");
            setRows([]);
        } finally {
            setLoading(false);
        }
    };

    // First load: last 24 hours for all events
    useEffect(() => {
        const now = new Date();
        const from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        setFromLocal(toDatetimeLocalValue(from));
        setToLocal(toDatetimeLocalValue(now));
        fetchEquipments();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        // Once defaults are set, fetch immediately (only once on first load).
        if (!fromLocal || !toLocal) return;
        if (didInitialFetchRef.current) return;
        didInitialFetchRef.current = true;
        fetchAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fromLocal, toLocal]);

    return (
        <>
            <header className={`${isDarkMode ? "bg-gray-900" : "bg-white"} shadow`}>
                <div className="max-full mx-auto py-1 px-5">
                    <h1 className={`text-xl font-bold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                        Event Viewer
                    </h1>
                </div>
            </header>

            <div className={`vids-page-table-wrapper events-page ${isDarkMode ? "events-dark" : ""}`}>
                <div className="vids-page-header w-full flex flex-col gap-3">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div>
                            <label className={`block text-sm mb-1 ${isDarkMode ? "text-gray-200" : "text-gray-700"}`}>
                                Event Type
                            </label>
                            <div ref={eventTypeDropdownRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() => setEventTypeDropdownOpen((v) => !v)}
                                    className={`w-full border rounded px-2 py-1 text-sm flex items-center justify-between ${isDarkMode
                                        ? "border-gray-700 bg-gray-800 text-gray-100"
                                        : "border-gray-300 bg-white text-gray-900"
                                        } ${eventTypeDropdownOpen ? (isDarkMode ? "ring-2 ring-gray-700" : "ring-2 ring-gray-200") : ""}`
                                    }
                                >
                                    <span className="truncate">
                                        {normalizedEventTypes.includes("All")
                                            ? "All event types"
                                            : normalizedEventTypes.join(", ") || "All event types"}
                                    </span>
                                    <span className={`ml-2 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>▾</span>
                                </button>

                                {eventTypeDropdownOpen ? (
                                    <div
                                        className={`absolute z-20 mt-1 w-full rounded-md border shadow-lg max-h-64 overflow-auto ${isDarkMode
                                            ? "border-gray-700 bg-gray-900"
                                            : "border-gray-200 bg-white"
                                            }`}
                                    >
                                        {eventTypeOptions.map((opt) => {
                                            const checked = normalizedEventTypes.includes(opt.value);
                                            return (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 ${isDarkMode
                                                        ? "text-gray-100 hover:bg-gray-800"
                                                        : "text-gray-900 hover:bg-gray-50"
                                                        }`}
                                                    onClick={() => {
                                                        if (opt.value === "All") {
                                                            setSelectedEventTypes(["All"]);
                                                            return;
                                                        }

                                                        setSelectedEventTypes((prev) => {
                                                            const current = Array.isArray(prev) ? prev : [];
                                                            const withoutAll = current.filter((v) => v !== "All");
                                                            const exists = withoutAll.includes(opt.value);
                                                            const next = exists
                                                                ? withoutAll.filter((v) => v !== opt.value)
                                                                : [...withoutAll, opt.value];
                                                            return next.length === 0 ? ["All"] : next;
                                                        });
                                                    }}
                                                >
                                                    <input type="checkbox" checked={checked} readOnly />
                                                    <span>{opt.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : null}
                            </div>
                        </div>

                        <div>
                            <label className={`block text-sm mb-1 ${isDarkMode ? "text-gray-200" : "text-gray-700"}`}>
                                Camera
                            </label>
                            <div ref={cameraDropdownRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() => setCameraDropdownOpen((v) => !v)}
                                    className={`w-full border rounded px-2 py-1 text-sm flex items-center justify-between ${isDarkMode
                                        ? "border-gray-700 bg-gray-800 text-gray-100"
                                        : "border-gray-300 bg-white text-gray-900"
                                        } ${cameraDropdownOpen ? (isDarkMode ? "ring-2 ring-gray-700" : "ring-2 ring-gray-200") : ""} ${equipmentsLoading ? "opacity-60 cursor-not-allowed" : ""}`
                                    }
                                    disabled={equipmentsLoading}
                                >
                                    <span className="truncate">
                                        {normalizedCameraIps.length === 0
                                            ? "All cameras"
                                            : (() => {
                                                const map = new Map(
                                                    equipments.map((d) => [
                                                        d.ip_address,
                                                        d.device_name
                                                            ? `${d.device_name} (${d.ip_address})`
                                                            : d.ip_address,
                                                    ])
                                                );
                                                const labels = normalizedCameraIps.map((ip) => map.get(ip) || ip);
                                                return labels.length <= 2
                                                    ? labels.join(", ")
                                                    : `${labels.slice(0, 2).join(", ")} +${labels.length - 2}`;
                                            })()}
                                    </span>
                                    <span className={`ml-2 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>▾</span>
                                </button>

                                {cameraDropdownOpen ? (
                                    <div
                                        className={`absolute z-20 mt-1 w-full rounded-md border shadow-lg max-h-64 overflow-auto ${isDarkMode
                                            ? "border-gray-700 bg-gray-900"
                                            : "border-gray-200 bg-white"
                                            }`}
                                    >
                                        <button
                                            type="button"
                                            className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 ${isDarkMode
                                                ? "text-gray-100 hover:bg-gray-800"
                                                : "text-gray-900 hover:bg-gray-50"
                                                }`}
                                            onClick={() => setSelectedCameraIps([])}
                                        >
                                            <input type="checkbox" checked={normalizedCameraIps.length === 0} readOnly />
                                            <span>All</span>
                                        </button>
                                        <div className={`border-t ${isDarkMode ? "border-gray-800" : "border-gray-100"}`} />
                                        {equipments.map((d) => {
                                            const label = d.device_name
                                                ? `${d.device_name} (${d.ip_address})`
                                                : d.ip_address;
                                            const checked = normalizedCameraIps.includes(d.ip_address);
                                            return (
                                                <button
                                                    key={d.ip_address}
                                                    type="button"
                                                    className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 ${isDarkMode
                                                        ? "text-gray-100 hover:bg-gray-800"
                                                        : "text-gray-900 hover:bg-gray-50"
                                                        }`}
                                                    onClick={() => {
                                                        setSelectedCameraIps((prev) => {
                                                            const current = Array.isArray(prev) ? prev.filter(Boolean) : [];
                                                            const exists = current.includes(d.ip_address);
                                                            const next = exists
                                                                ? current.filter((v) => v !== d.ip_address)
                                                                : [...current, d.ip_address];
                                                            // If none selected, treat as All (empty list).
                                                            return next;
                                                        });
                                                    }}
                                                >
                                                    <input type="checkbox" checked={checked} readOnly />
                                                    <span className="truncate">{label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : null}
                            </div>
                        </div>

                        <div>
                            <label className={`block text-sm mb-1 ${isDarkMode ? "text-gray-200" : "text-gray-700"}`}>
                                From
                            </label>
                            <input
                                type="datetime-local"
                                value={fromLocal}
                                onChange={(e) => setFromLocal(e.target.value)}
                                className={`w-full border rounded px-2 py-1 text-sm ${isDarkMode
                                    ? "border-gray-700 bg-gray-800 text-gray-100"
                                    : "border-gray-300 bg-white text-gray-900"
                                    }`}
                            />
                        </div>

                        <div>
                            <label className={`block text-sm mb-1 ${isDarkMode ? "text-gray-200" : "text-gray-700"}`}>
                                To
                            </label>
                            <input
                                type="datetime-local"
                                value={toLocal}
                                onChange={(e) => setToLocal(e.target.value)}
                                className={`w-full border rounded px-2 py-1 text-sm ${isDarkMode
                                    ? "border-gray-700 bg-gray-800 text-gray-100"
                                    : "border-gray-300 bg-white text-gray-900"
                                    }`}
                            />
                        </div>
                    </div>

                    <div className="w-full flex flex-wrap items-center justify-end gap-2">
                        <button
                            onClick={() => fetchAll()}
                            className={`add-camera-button ${loading ? "opacity-60 cursor-not-allowed" : ""}`}
                            disabled={loading}
                        >
                            Apply
                        </button>
                        <button
                            onClick={() => handleExportCSV()}
                            className={`add-camera-button ${(loading || rows.length === 0) ? "opacity-60 cursor-not-allowed" : ""}`}
                            disabled={loading || rows.length === 0}
                        >
                            Export CSV
                        </button>
                        <button
                            onClick={() => handlePrint()}
                            className={`add-camera-button ${(loading || rows.length === 0) ? "opacity-60 cursor-not-allowed" : ""}`}
                            disabled={loading || rows.length === 0}
                        >
                            Print
                        </button>
                        <button
                            onClick={() => handleClearFilters()}
                            className={`add-camera-button ${loading ? "opacity-60 cursor-not-allowed" : ""}`}
                            disabled={loading}
                        >
                            Clear Filters
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 flex-1 min-h-0">
                    <div className="xl:col-span-2 flex flex-col min-h-0">
                        {error ? <div className="text-red-600 mb-2 text-sm">{error}</div> : null}

                        <div className="events-table-scroll">
                            {loading ? (
                                <div className={`text-center py-6 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                                    Loading events...
                                </div>
                            ) : rows.length === 0 ? (
                                <div className={`text-center py-6 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                                    No events found.
                                </div>
                            ) : (
                                <table
                                    className={`vids-page-fl-table events-table ${isDarkMode ? "text-gray-100" : "text-gray-800"}`}
                                >
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Timestamp</th>
                                            <th>Event Value</th>
                                            <th>Camera IP</th>
                                            <th>Image</th>
                                            <th>Video</th>
                                            <th>Export</th>
                                            <th>Source</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((r) => (
                                            <tr
                                                key={`${r.source}-${r.id}-${r.timestampEpoch}`}
                                                className="vids-page-trtable"
                                            >
                                                <td>{r.id || ""}</td>
                                                <td>{r.timestampDisplay || ""}</td>
                                                <td>{r.eventValue || ""}</td>
                                                <td>{r.cameraIp || ""}</td>
                                                <td className="text-center">
                                                    {r.imageUrl ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => openImageModal(r.imageUrl)}
                                                            className={`${isDarkMode ? "text-blue-400" : "text-blue-600"} hover:underline`}
                                                        >
                                                            View
                                                        </button>
                                                    ) : (
                                                        ""
                                                    )}
                                                </td>
                                                <td className="text-center">
                                                    {r.videoUrl ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => openVideoModal(r.videoUrl)}
                                                            className={`${isDarkMode ? "text-blue-400" : "text-blue-600"} hover:underline`}
                                                        >
                                                            Watch
                                                        </button>
                                                    ) : (
                                                        ""
                                                    )}
                                                </td>
                                                <td className="text-center">
                                                    {Number.isFinite(Number(r.timestampEpoch)) &&
                                                        ["vids", "motion"].includes(String(r.source || "").toLowerCase()) ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => openExportModal(r)}
                                                            className={`${isDarkMode ? "text-blue-400" : "text-blue-600"} hover:underline`}
                                                        >
                                                            Export
                                                        </button>
                                                    ) : (
                                                        ""
                                                    )}
                                                </td>
                                                <td className="text-center">{r.source || ""}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>

                    <div className="xl:col-span-1 min-h-0 overflow-auto">
                        <EventsCharts
                            variant="sidebar"
                            rows={rows}
                            loading={loading}
                            selectedRange={selectedRange}
                            normalizedEventTypes={normalizedEventTypes}
                            normalizedCameraIps={normalizedCameraIps}
                            isDarkMode={isDarkMode}
                        />
                    </div>
                </div>
            </div>

            {mediaModal.open ? (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center px-4"
                    role="dialog"
                    aria-modal="true"
                    onMouseDown={(e) => {
                        // Close only when clicking the backdrop.
                        if (e.target === e.currentTarget) closeMediaModal();
                    }}
                >
                    <div className="absolute inset-0 bg-black/50" />
                    <div
                        className={`relative w-full max-w-4xl rounded-lg shadow-lg overflow-hidden ${isDarkMode ? "bg-gray-900" : "bg-white"
                            }`}
                    >
                        <div
                            className={`flex items-center justify-between px-4 py-2 border-b ${isDarkMode ? "border-gray-700" : "border-gray-200"
                                }`}
                        >
                            <div className={`text-sm font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-800"}`}>
                                {mediaModal.kind === "image" ? "Event Image" : "Event Video"}
                            </div>
                            <button
                                type="button"
                                onClick={closeMediaModal}
                                className={`${isDarkMode
                                    ? "text-gray-300 hover:text-white"
                                    : "text-gray-600 hover:text-gray-900"
                                    } px-2 py-1`}
                                aria-label="Close"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="bg-black flex items-center justify-center" style={{ maxHeight: "75vh" }}>
                            {mediaModal.kind === "image" ? (
                                // eslint-disable-next-line jsx-a11y/img-redundant-alt
                                <img
                                    src={mediaModal.url}
                                    alt="Event image"
                                    className="max-h-[75vh] w-auto object-contain"
                                />
                            ) : /\.(mp4|webm|ogg)(\?|#|$)/i.test(mediaModal.url) ? (
                                <video
                                    src={mediaModal.url}
                                    controls
                                    className="w-full max-h-[75vh]"
                                />
                            ) : (
                                <iframe
                                    title="Event video"
                                    src={mediaModal.url}
                                    className="w-full"
                                    style={{ height: "75vh" }}
                                    allow="autoplay; fullscreen; picture-in-picture"
                                    allowFullScreen
                                />
                            )}
                        </div>
                    </div>
                </div>
            ) : null}

            {exportModal.open ? (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center px-4"
                    role="dialog"
                    aria-modal="true"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) closeExportModal();
                    }}
                >
                    <div className="absolute inset-0 bg-black/50" />
                    <div
                        className={`relative w-full max-w-lg rounded-lg shadow-lg overflow-hidden ${isDarkMode ? "bg-gray-900" : "bg-white"}`}
                    >
                        <div
                            className={`flex items-center justify-between px-4 py-2 border-b ${isDarkMode ? "border-gray-700" : "border-gray-200"}`}
                        >
                            <div className={`text-sm font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-800"}`}>
                                Export Video
                            </div>
                            <button
                                type="button"
                                onClick={closeExportModal}
                                className={`${isDarkMode ? "text-gray-300 hover:text-white" : "text-gray-600 hover:text-gray-900"} px-2 py-1 ${exporting ? "opacity-50 cursor-not-allowed" : ""}`}
                                aria-label="Close"
                                disabled={exporting}
                            >
                                ✕
                            </button>
                        </div>

                        <div className="px-4 py-4">
                            <div className={`text-sm mb-3 ${isDarkMode ? "text-gray-200" : "text-gray-700"}`}>
                                Timestamp: <span className="font-semibold">{exportModal.row?.timestampDisplay || ""}</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className={`block text-sm mb-1 ${isDarkMode ? "text-gray-200" : "text-gray-700"}`}>
                                        Pre Record (minutes)
                                    </label>
                                    <select
                                        value={exportPreMinutes}
                                        onChange={(e) => setExportPreMinutes(clampInt(e.target.value, 1, 5))}
                                        disabled={exporting}
                                        className={`w-full border rounded px-2 py-1 text-sm ${isDarkMode ? "border-gray-700 bg-gray-800 text-gray-100" : "border-gray-300 bg-white text-gray-900"}`}
                                    >
                                        {[1, 2, 3, 4, 5].map((m) => (
                                            <option key={m} value={m}>
                                                {m} min
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className={`block text-sm mb-1 ${isDarkMode ? "text-gray-200" : "text-gray-700"}`}>
                                        Post Record (minutes)
                                    </label>
                                    <select
                                        value={exportPostMinutes}
                                        onChange={(e) => setExportPostMinutes(clampInt(e.target.value, 1, 5))}
                                        disabled={exporting}
                                        className={`w-full border rounded px-2 py-1 text-sm ${isDarkMode ? "border-gray-700 bg-gray-800 text-gray-100" : "border-gray-300 bg-white text-gray-900"}`}
                                    >
                                        {[1, 2, 3, 4, 5].map((m) => (
                                            <option key={m} value={m}>
                                                {m} min
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="mt-4 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={closeExportModal}
                                    disabled={exporting}
                                    className={`add-camera-button ${exporting ? "opacity-60 cursor-not-allowed" : ""}`}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={startExportForEvent}
                                    disabled={exporting}
                                    className={`add-camera-button ${exporting ? "opacity-60 cursor-not-allowed" : ""}`}
                                >
                                    {exporting ? "Exporting..." : "Export"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </>
    );
}
