import React, { useMemo } from "react";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
} from "recharts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const SERIES = [
    { key: "VIDS", label: "VIDS", color: "#31708f" },
    { key: "Motion", label: "Motion", color: "#28a745" },
    { key: "Video Loss", label: "Video Loss", color: "#dc3545" },
    { key: "Speed Violation", label: "Speed Violation", color: "#8884d8" },
];

function pad2(value) {
    return String(value).padStart(2, "0");
}

function formatShortDateTime(epochMs, bucketMs) {
    const d = new Date(epochMs);
    if (bucketMs >= 24 * 60 * 60 * 1000) {
        return `${pad2(d.getDate())}-${MONTHS[d.getMonth()]}`;
    }
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatRangeLabel(from, to) {
    if (!(from instanceof Date) || !(to instanceof Date)) return "";
    const fromTxt = `${pad2(from.getDate())}-${MONTHS[from.getMonth()]}-${from.getFullYear()} ${pad2(from.getHours())}:${pad2(from.getMinutes())}`;
    const toTxt = `${pad2(to.getDate())}-${MONTHS[to.getMonth()]}-${to.getFullYear()} ${pad2(to.getHours())}:${pad2(to.getMinutes())}`;
    return `${fromTxt} → ${toTxt}`;
}

function getBucketMs(rangeMs) {
    const minute = 60 * 1000;
    const hour = 60 * minute;
    const day = 24 * hour;

    if (rangeMs <= 6 * hour) return 5 * minute;
    if (rangeMs <= 24 * hour) return 15 * minute;
    if (rangeMs <= 7 * day) return 60 * minute;
    if (rangeMs <= 31 * day) return day;
    return 7 * day;
}

function numberOrZero(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

function DefaultTooltip({ active, payload, label, isDarkMode }) {
    if (!active || !payload || payload.length === 0) return null;
    return (
        <div
            className={`rounded-md border px-3 py-2 shadow-sm ${isDarkMode
                    ? "border-gray-700 bg-gray-900"
                    : "border-gray-200 bg-white"
                }`}
        >
            <div className={`text-xs font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-800"}`}>{label}</div>
            <div className="mt-1 space-y-0.5">
                {payload
                    .filter((p) => p && p.value != null)
                    .map((p) => (
                        <div
                            key={p.dataKey}
                            className={`text-xs flex items-center justify-between gap-4 ${isDarkMode ? "text-gray-200" : "text-gray-700"
                                }`}
                        >
                            <span className="truncate">{p.name ?? p.dataKey}</span>
                            <span className="font-semibold">{p.value}</span>
                        </div>
                    ))}
            </div>
        </div>
    );
}

export default function EventsCharts({
    rows,
    loading,
    selectedRange,
    normalizedEventTypes,
    normalizedCameraIps,
    variant = "dashboard",
    isDarkMode = false,
}) {
    const safeRows = Array.isArray(rows) ? rows : [];

    const computed = useMemo(() => {
        const from = selectedRange?.from instanceof Date ? selectedRange.from : null;
        const to = selectedRange?.to instanceof Date ? selectedRange.to : null;
        const rangeMs = from && to ? Math.max(0, to.getTime() - from.getTime()) : 0;
        const bucketMs = getBucketMs(rangeMs);

        const sourceCountMap = new Map();
        const cameraCountMap = new Map();
        const eventValueCountMap = new Map();
        const bucketMap = new Map();
        const hourCount = Array.from({ length: 24 }, () => 0);

        let withImage = 0;
        let withVideo = 0;

        for (const r of safeRows) {
            const source = String(r.source || "").trim() || "Unknown";
            const cam = String(r.cameraIp || "").trim() || "Unknown";
            const ev = String(r.eventValue || "").trim() || "Unknown";

            sourceCountMap.set(source, (sourceCountMap.get(source) || 0) + 1);
            cameraCountMap.set(cam, (cameraCountMap.get(cam) || 0) + 1);
            eventValueCountMap.set(ev, (eventValueCountMap.get(ev) || 0) + 1);

            if (r.imageUrl) withImage += 1;
            if (r.videoUrl) withVideo += 1;

            const epoch = r.timestampEpoch;
            if (Number.isFinite(epoch)) {
                const d = new Date(epoch);
                hourCount[d.getHours()] += 1;

                const bucketStart = Math.floor(epoch / bucketMs) * bucketMs;
                let entry = bucketMap.get(bucketStart);
                if (!entry) {
                    entry = { bucketStart, label: formatShortDateTime(bucketStart, bucketMs) };
                    for (const s of SERIES) entry[s.key] = 0;
                    entry.total = 0;
                    bucketMap.set(bucketStart, entry);
                }
                if (entry[source] != null) entry[source] += 1;
                entry.total += 1;
            }
        }

        const sourceCounts = Array.from(sourceCountMap.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);

        const topCamerasRaw = Array.from(cameraCountMap.entries())
            .map(([cameraIp, count]) => ({ cameraIp, count }))
            .sort((a, b) => b.count - a.count);

        const TOP_N = 10;
        const topCameras = topCamerasRaw.slice(0, TOP_N);
        const othersCount = topCamerasRaw.slice(TOP_N).reduce((acc, x) => acc + numberOrZero(x.count), 0);
        if (othersCount > 0) topCameras.push({ cameraIp: "Others", count: othersCount });

        const eventValuesRaw = Array.from(eventValueCountMap.entries())
            .map(([eventValue, count]) => ({ eventValue, count }))
            .sort((a, b) => b.count - a.count);

        const TOP_V = 8;
        const eventValues = eventValuesRaw.slice(0, TOP_V);
        const evOthers = eventValuesRaw.slice(TOP_V).reduce((acc, x) => acc + numberOrZero(x.count), 0);
        if (evOthers > 0) eventValues.push({ eventValue: "Others", count: evOthers });

        const timeSeries = Array.from(bucketMap.values())
            .sort((a, b) => a.bucketStart - b.bucketStart)
            .map((x) => {
                const out = { name: x.label, total: x.total };
                for (const s of SERIES) out[s.key] = numberOrZero(x[s.key]);
                return out;
            });

        const hourSeries = hourCount.map((count, hour) => ({ hour: `${pad2(hour)}:00`, count }));

        const mediaSeries = [
            { name: "Coverage", withImage, withVideo, noImage: Math.max(0, safeRows.length - withImage), noVideo: Math.max(0, safeRows.length - withVideo) },
        ];

        return {
            bucketMs,
            sourceCounts,
            topCameras,
            eventValues,
            timeSeries,
            hourSeries,
            mediaSeries,
            totals: {
                events: safeRows.length,
                cameras: cameraCountMap.size,
                withImage,
                withVideo,
            },
            rangeLabel: from && to ? formatRangeLabel(from, to) : "",
        };
    }, [safeRows, selectedRange]);

    const showEmpty = !loading && computed.totals.events === 0;

    const filterHint = useMemo(() => {
        const typeHint = Array.isArray(normalizedEventTypes) && !normalizedEventTypes.includes("All")
            ? `Types: ${normalizedEventTypes.join(", ")}`
            : "Types: All";

        const camHint = Array.isArray(normalizedCameraIps) && normalizedCameraIps.length > 0
            ? `Cameras: ${normalizedCameraIps.length}`
            : "Cameras: All";

        return `${typeHint} • ${camHint}`;
    }, [normalizedEventTypes, normalizedCameraIps]);

    const Card = ({ title, subtitle, children }) => (
        <div
            className={`rounded-lg shadow-sm p-3 border ${isDarkMode
                    ? "bg-gray-900 border-gray-700"
                    : "bg-white border-gray-200"
                }`}
        >
            <div className="flex items-center justify-between mb-2">
                <div className={`text-sm font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>{title}</div>
                {subtitle ? <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>{subtitle}</div> : null}
            </div>
            {children}
        </div>
    );

    if (variant === "sidebar") {
        const emptyTextClass = isDarkMode ? "text-gray-300" : "text-gray-600";
        const gridStroke = isDarkMode ? "#374151" : "#e5e7eb";
        const tickFill = isDarkMode ? "#d1d5db" : "#374151";
        const neutralA = isDarkMode ? "#334155" : "#e9ecef";
        const neutralB = isDarkMode ? "#1f2937" : "#f8f9fa";

        return (
            <div className="w-full flex flex-col gap-3">
                <div
                    className={`rounded-lg shadow-sm p-3 border ${isDarkMode
                            ? "bg-gray-900 border-gray-700"
                            : "bg-white border-gray-200"
                        }`}
                >
                    <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Events</div>
                    <div className={`text-2xl font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>{loading ? "…" : computed.totals.events}</div>
                    <div className={`text-xs truncate ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>{computed.rangeLabel || filterHint}</div>
                    <div className={`text-xs mt-1 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
                        {loading ? "…" : `${computed.totals.cameras} cameras • ${computed.totals.withImage} images • ${computed.totals.withVideo} videos`}
                    </div>
                </div>

                <Card title="Event Trend" subtitle="Auto-bucketed">
                    <div style={{ height: 180 }}>
                        {showEmpty ? (
                            <div className={`h-full flex items-center justify-center text-sm ${isDarkMode ? "text-gray-300" : "text-gray-600"}`}>No data to chart.</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={computed.timeSeries} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "#374151" : "#e5e7eb"} />
                                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDarkMode ? "#d1d5db" : "#374151" }} />
                                    <YAxis tick={{ fontSize: 11, fill: isDarkMode ? "#d1d5db" : "#374151" }} allowDecimals={false} />
                                    <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                    <Legend wrapperStyle={{ fontSize: 11, color: isDarkMode ? "#d1d5db" : "#374151" }} />
                                    {SERIES.map((s) => (
                                        <Area
                                            key={s.key}
                                            type="monotone"
                                            dataKey={s.key}
                                            name={s.label}
                                            stroke={s.color}
                                            fill={s.color}
                                            fillOpacity={0.15}
                                            strokeWidth={2}
                                        />
                                    ))}
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </Card>

                <Card title="Event Mix" subtitle="By source">
                    <div style={{ height: 190 }}>
                        {showEmpty ? (
                            <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                    <Legend wrapperStyle={{ fontSize: 11, color: tickFill }} />
                                    <Pie
                                        data={computed.sourceCounts}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius={45}
                                        outerRadius={75}
                                        paddingAngle={2}
                                    >
                                        {computed.sourceCounts.map((entry) => {
                                            const match = SERIES.find((s) => s.key === entry.name);
                                            const color = match ? match.color : "#31708f";
                                            return <Cell key={entry.name} fill={color} />;
                                        })}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </Card>

                <Card title="Top Cameras" subtitle="Top 10">
                    <div style={{ height: 240 }}>
                        {showEmpty ? (
                            <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={computed.topCameras} layout="vertical" margin={{ top: 5, right: 10, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: tickFill }} />
                                    <YAxis type="category" dataKey="cameraIp" width={90} tick={{ fontSize: 10, fill: tickFill }} />
                                    <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                    <Bar dataKey="count" name="Events" fill="#31708f" radius={[4, 4, 4, 4]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </Card>

                <Card title="Event Values" subtitle="Top 8">
                    <div style={{ height: 240 }}>
                        {showEmpty ? (
                            <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={computed.eventValues} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                                    <XAxis dataKey="eventValue" tick={{ fontSize: 10, fill: tickFill }} interval={0} angle={-15} height={55} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: tickFill }} />
                                    <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                    <Bar dataKey="count" name="Events" fill="#8884d8" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </Card>

                <Card title="By Hour of Day" subtitle="0–23">
                    <div style={{ height: 180 }}>
                        {showEmpty ? (
                            <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={computed.hourSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                                    <XAxis dataKey="hour" tick={{ fontSize: 10, fill: tickFill }} interval={3} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: tickFill }} />
                                    <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                    <Bar dataKey="count" name="Events" fill="#28a745" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </Card>

                <Card title="Media Availability" subtitle="Image vs Video">
                    <div style={{ height: 140 }}>
                        {showEmpty ? (
                            <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={computed.mediaSeries} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: tickFill }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: tickFill }} />
                                    <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                    <Legend wrapperStyle={{ fontSize: 11, color: tickFill }} />
                                    <Bar dataKey="withImage" name="With image" stackId="a" fill="#31708f" radius={[6, 6, 0, 0]} />
                                    <Bar dataKey="noImage" name="No image" stackId="a" fill={neutralA} radius={[6, 6, 0, 0]} />
                                    <Bar dataKey="withVideo" name="With video" stackId="b" fill="#28a745" radius={[6, 6, 0, 0]} />
                                    <Bar dataKey="noVideo" name="No video" stackId="b" fill={neutralB} radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="w-full">
            {(() => {
                // Local constants for the dashboard layout
                const emptyTextClass = isDarkMode ? "text-gray-300" : "text-gray-600";
                const gridStroke = isDarkMode ? "#374151" : "#e5e7eb";
                const tickFill = isDarkMode ? "#d1d5db" : "#374151";
                const neutralA = isDarkMode ? "#334155" : "#e9ecef";
                const neutralB = isDarkMode ? "#1f2937" : "#f8f9fa";

                return (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                            <div className={`rounded-lg shadow-sm p-3 border ${isDarkMode ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200"}`}>
                                <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Events</div>
                                <div className={`text-2xl font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                                    {loading ? "…" : computed.totals.events}
                                </div>
                                <div className={`text-xs truncate ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>{computed.rangeLabel || filterHint}</div>
                            </div>
                            <div className={`rounded-lg shadow-sm p-3 border ${isDarkMode ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200"}`}>
                                <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Cameras (in results)</div>
                                <div className={`text-2xl font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                                    {loading ? "…" : computed.totals.cameras}
                                </div>
                                <div className={`text-xs truncate ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>{filterHint}</div>
                            </div>
                            <div className={`rounded-lg shadow-sm p-3 border ${isDarkMode ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200"}`}>
                                <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Media Coverage</div>
                                <div className={`text-sm font-semibold mt-1 ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                                    {loading
                                        ? "…"
                                        : `${computed.totals.withImage}/${computed.totals.events} with image • ${computed.totals.withVideo}/${computed.totals.events} with video`}
                                </div>
                                <div className={`text-xs truncate ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Computed from current results</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 mb-3">
                            <div className={`rounded-lg shadow-sm p-3 border xl:col-span-2 ${isDarkMode ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200"}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <div className={`text-sm font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>Event Trend</div>
                                    <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Auto-bucketed</div>
                                </div>
                                <div style={{ height: 220 }}>
                                    {showEmpty ? (
                                        <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                                    ) : (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={computed.timeSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                                                <XAxis dataKey="name" tick={{ fontSize: 12, fill: tickFill }} />
                                                <YAxis tick={{ fontSize: 12, fill: tickFill }} allowDecimals={false} />
                                                <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                                <Legend wrapperStyle={{ fontSize: 12, color: tickFill }} />
                                                {SERIES.map((s) => (
                                                    <Area
                                                        key={s.key}
                                                        type="monotone"
                                                        dataKey={s.key}
                                                        name={s.label}
                                                        stroke={s.color}
                                                        fill={s.color}
                                                        fillOpacity={0.15}
                                                        strokeWidth={2}
                                                    />
                                                ))}
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                            </div>

                            <div className={`rounded-lg shadow-sm p-3 border ${isDarkMode ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200"}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <div className={`text-sm font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>Event Mix</div>
                                    <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>By source</div>
                                </div>
                                <div style={{ height: 220 }}>
                                    {showEmpty ? (
                                        <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                                    ) : (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                                <Legend wrapperStyle={{ fontSize: 12, color: tickFill }} />
                                                <Pie
                                                    data={computed.sourceCounts}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    innerRadius={50}
                                                    outerRadius={80}
                                                    paddingAngle={2}
                                                >
                                                    {computed.sourceCounts.map((entry) => {
                                                        const match = SERIES.find((s) => s.key === entry.name);
                                                        const color = match ? match.color : "#31708f";
                                                        return <Cell key={entry.name} fill={color} />;
                                                    })}
                                                </Pie>
                                            </PieChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                            <div className={`rounded-lg shadow-sm p-3 border ${isDarkMode ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200"}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <div className={`text-sm font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>Top Cameras</div>
                                    <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Top 10</div>
                                </div>
                                <div style={{ height: 220 }}>
                                    {showEmpty ? (
                                        <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                                    ) : (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={computed.topCameras} layout="vertical" margin={{ top: 5, right: 10, left: 20, bottom: 5 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: tickFill }} />
                                                <YAxis type="category" dataKey="cameraIp" width={90} tick={{ fontSize: 11, fill: tickFill }} />
                                                <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                                <Bar dataKey="count" name="Events" fill="#31708f" radius={[4, 4, 4, 4]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                            </div>

                            <div className={`rounded-lg shadow-sm p-3 border ${isDarkMode ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200"}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <div className={`text-sm font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>Event Values</div>
                                    <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Top 8</div>
                                </div>
                                <div style={{ height: 220 }}>
                                    {showEmpty ? (
                                        <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                                    ) : (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={computed.eventValues} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                                                <XAxis dataKey="eventValue" tick={{ fontSize: 11, fill: tickFill }} interval={0} angle={-15} height={50} />
                                                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickFill }} />
                                                <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                                <Bar dataKey="count" name="Events" fill="#8884d8" radius={[6, 6, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                            </div>

                            <div className={`rounded-lg shadow-sm p-3 border ${isDarkMode ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200"}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <div className={`text-sm font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>By Hour of Day</div>
                                    <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>0–23</div>
                                </div>
                                <div style={{ height: 220 }}>
                                    {showEmpty ? (
                                        <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                                    ) : (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={computed.hourSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                                                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: tickFill }} interval={2} />
                                                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickFill }} />
                                                <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                                <Bar dataKey="count" name="Events" fill="#28a745" radius={[6, 6, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className={`rounded-lg shadow-sm p-3 mt-3 border ${isDarkMode ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200"}`}>
                            <div className="flex items-center justify-between mb-2">
                                <div className={`text-sm font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>Media Availability</div>
                                <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Image vs Video</div>
                            </div>
                            <div style={{ height: 140 }}>
                                {showEmpty ? (
                                    <div className={`h-full flex items-center justify-center text-sm ${emptyTextClass}`}>No data to chart.</div>
                                ) : (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={computed.mediaSeries} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                                            <XAxis dataKey="name" tick={{ fontSize: 12, fill: tickFill }} />
                                            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickFill }} />
                                            <Tooltip content={<DefaultTooltip isDarkMode={isDarkMode} />} />
                                            <Legend wrapperStyle={{ fontSize: 12, color: tickFill }} />
                                            <Bar dataKey="withImage" name="With image" stackId="a" fill="#31708f" radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="noImage" name="No image" stackId="a" fill={neutralA} radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="withVideo" name="With video" stackId="b" fill="#28a745" radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="noVideo" name="No video" stackId="b" fill={neutralB} radius={[6, 6, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </div>
                    </>
                );
            })()}
        </div>
    );
}
