import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { BiSolidMessageSquareEdit, BiTime } from "react-icons/bi";
import { useLocation, useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import { logActivity } from "../logActivity";

// Fallback values if API fails
const FALLBACK_RESOLUTIONS = ["1920x1080", "1280x720", "1024x576", "640x480"];
const FALLBACK_FRAME_RATES = { min: 10, max: 25 };
const FALLBACK_CODECS = ["H264", "H265"];

const CameraConfig = () => {
    const location = useLocation();
    const { data } = location.state || {};
    const navigate = useNavigate();
    const api = localStorage.getItem("api");
    const trying = useRef(false);

    const cameraLabel = data?.device_name || data?.ip_address || "Unknown camera";

    const [primaryResolution, setPrimaryResolution] = useState("");
    const [primaryFrame, setPrimaryFrame] = useState("");
    const [primaryCodec, setPrimaryCodec] = useState("");

    const [secondaryResolution, setSecondaryResolution] = useState("");
    const [secondaryFrame, setSecondaryFrame] = useState("");
    const [secondaryCodec, setSecondaryCodec] = useState("");
    const [recordingEnabled, setRecordingEnabled] = useState(false);

    const parseScheduleValue = (value) => {
        if (value === true || value === "true" || value === "True") {
            return { mode: "True", from: "", to: "" };
        }
        if (value === false || value === "false" || value === "False") {
            return { mode: "False", from: "", to: "" };
        }
        if (typeof value === "string") {
            const trimmed = value.trim();
            if (trimmed === "True" || trimmed === "False") {
                return { mode: trimmed, from: "", to: "" };
            }
            const match = trimmed.match(/^(\d{2}:\d{2})-(\d{2}:\d{2})$/);
            if (match) {
                return { mode: "Custom", from: match[1], to: match[2] };
            }
        }
        return { mode: "True", from: "", to: "" };
    };

    const scheduleDays = [
        { key: "mon", label: "Monday", payloadKey: "mon_rec" },
        { key: "tue", label: "Tuesday", payloadKey: "tues_rec" },
        { key: "wed", label: "Wednesday", payloadKey: "wed_rec" },
        { key: "thu", label: "Thursday", payloadKey: "thurs_rec" },
        { key: "fri", label: "Friday", payloadKey: "fri_rec" },
        { key: "sat", label: "Saturday", payloadKey: "sat_rec" },
        { key: "sun", label: "Sunday", payloadKey: "sun_rec" },
    ];

    const [recordingSchedule, setRecordingSchedule] = useState(() => ({
        mon: parseScheduleValue(data?.mon_rec),
        tue: parseScheduleValue(data?.tues_rec),
        wed: parseScheduleValue(data?.wed_rec),
        thu: parseScheduleValue(data?.thurs_rec),
        fri: parseScheduleValue(data?.fri_rec),
        sat: parseScheduleValue(data?.sat_rec),
        sun: parseScheduleValue(data?.sun_rec),
    }));

    useEffect(() => {
        if (!data) return;
        setRecordingSchedule({
            mon: parseScheduleValue(data.mon_rec),
            tue: parseScheduleValue(data.tues_rec),
            wed: parseScheduleValue(data.wed_rec),
            thu: parseScheduleValue(data.thurs_rec),
            fri: parseScheduleValue(data.fri_rec),
            sat: parseScheduleValue(data.sat_rec),
            sun: parseScheduleValue(data.sun_rec),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    const getScheduleValue = (dayState) => {
        if (!dayState) return "True";
        if (dayState.mode === "True" || dayState.mode === "False") return dayState.mode;
        const from = dayState.from;
        const to = dayState.to;
        if (!from || !to) return null;
        if (from >= to) return "__INVALID_RANGE__";
        return `${from}-${to}`;
    };

    const updateSchedule = (dayKey, patch) => {
        setRecordingSchedule((prev) => ({
            ...prev,
            [dayKey]: {
                ...prev[dayKey],
                ...patch,
            },
        }));
    };

    // Dynamic resolution and frame rate options
    const [resolutions, setResolutions] = useState(FALLBACK_RESOLUTIONS);
    const [resolutions2, setResolutions2] = useState(FALLBACK_RESOLUTIONS);

    const [minFrame, setMinFrame] = useState(FALLBACK_FRAME_RATES.min);
    const [maxFrame, setMaxFrame] = useState(FALLBACK_FRAME_RATES.max);
    const [codecs, setCodecs] = useState(FALLBACK_CODECS);
    const [loadingSource, setLoadingSource] = useState(true);

    const isDark = false;

    useEffect(() => {
        const callRecordingCommand = async () => {
            if (!data) {
                toast.warn("No camera data available");
                return;
            }
            if (!api) {
                console.warn("API base url missing (localStorage 'api')");
                return;
            }

            const ip = (data.ip_address || "").split(":")[0];
            // Dummy API call
            const url = `${api}recording_command/${ip}/${"get_status/"}`;
            try {
                console.log("Calling dummy API:", url);
                const state = await axios.get(url); // or axios.post depending on API
                console.log("Recording toggle response:", state?.data?.message);
                setRecordingEnabled(state?.data?.message);
                // toast.success(`Recording ${enabled ? "started" : "stopped"} successfully`);
            } catch (e) {
                console.error("toggleRecording error", e);
                toast.error("Failed to get recording status");
            }
        };
        callRecordingCommand();
    }, [data, api]);

    const encodePath = (value) => String(value ?? "");

    const getNodeBase = () => {
        const api_node = localStorage.getItem("api_node");
        if (!api_node) return null;
        return api_node.endsWith("/") ? api_node : `${api_node}/`;
    };

    const getCameraCreds = () => {
        if (!data) return null;
        const ip = (data.ip_address || "").split(":")[0];
        const user = data.username || "";
        const pass = data.password || "";
        if (!ip || !user || !pass) return null;
        return { ip, user, pass };
    };

    // Fetch video source info (resolutions, frame rates) from camera
    useEffect(() => {
        const fetchVideoSource = async () => {
            if (!data) {
                setLoadingSource(false);
                return;
            }

            const base = getNodeBase();
            if (!base) {
                setLoadingSource(false);
                return;
            }

            const creds = getCameraCreds();
            if (!creds) {
                setLoadingSource(false);
                return;
            }

            const { ip, user, pass } = creds;

            try {
                const res = await axios.get(`${base}vidSource/${encodePath(ip)}/${encodePath(user)}/${encodePath(pass)}`);
                const responseData = res.data;
                console.log("Video source data:", responseData);

                // Set resolutions from API or fallback
                if (responseData.resolutions && responseData.resolutions.length > 0) {
                    // Convert resolution objects {width, height} to strings "widthxheight"
                    const resArray = responseData.resolutions.map((r) => {
                        if (typeof r === 'string') return r;
                        if (r && r.width && r.height) return `${r.width}X${r.height}`;
                        return null;
                    }).filter(Boolean);
                    const resArray2 = responseData.resolutions2.map((r) => {
                        if (typeof r === 'string') return r;
                        if (r && r.width && r.height) return `${r.width}X${r.height}`;
                        return null;
                    }).filter(Boolean);

                    if (resArray2.length > 0) {
                        setResolutions2(resArray2);
                    }

                    if (resArray.length > 0) {
                        setResolutions(resArray);
                    }
                }

                // Set frame rate range from API or fallback
                if (responseData.frameRateRange) {
                    const frameRates = responseData.frameRateRange.split(" ").map(Number);
                    setMinFrame(Math.min(...frameRates));
                    setMaxFrame(Math.max(...frameRates));
                }

                // Set codec options from API (if available) or fallback
                const apiCodecs =
                    responseData?.codecs ||
                    responseData?.codecOptions ||
                    responseData?.supportedCodecs ||
                    null;

                if (Array.isArray(apiCodecs) && apiCodecs.length > 0) {
                    const normalized = apiCodecs
                        .map((c) => (typeof c === "string" ? c.trim() : String(c ?? "").trim()))
                        .filter(Boolean);
                    if (normalized.length > 0) setCodecs(normalized);
                }
            } catch (e) {
                console.error("Failed to fetch video source info, using fallback values:", e);
                // Fallback values are already set as initial state
            } finally {
                setLoadingSource(false);
            }
        };

        fetchVideoSource();
    }, [data]);

    // Generate frame rate options based on min/max
    const getFrameRateOptions = () => {
        const options = [];
        for (let fps = minFrame; fps <= maxFrame; fps++) {
            if (fps % 5 === 0)
                options.push(fps);
        }
        // Ensure maxFrame is included if not already
        if (!options.includes(maxFrame)) {
            options.push(maxFrame);
        }
        return options.sort((a, b) => a - b);
    };

    const changeRes = async (value) => {
        if (!value) {
            toast.warn("Please select a resolution before applying");
            return;
        }
        const base = getNodeBase();
        if (!base) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        const creds = getCameraCreds();
        if (!creds) {
            toast.warn("Missing camera credentials");
            return;
        }

        const { ip, user, pass } = creds;
        const url = `${base}changeRes/${encodePath(ip)}/${encodePath(user)}/${encodePath(pass)}/${encodePath(value)}`;
        try {
            await axios.get(url);
            toast.success("Resolution change request sent successfully");
            logActivity(`Changed primary resolution to ${value} for ${cameraLabel}`);
        } catch (e) {
            console.error("changeRes error", e);
            toast.error("Resolution change request failed");
        }
    };

    const changeFrame = async (value) => {
        if (!value) {
            toast.warn("Please select a framerate before applying");
            return;
        }
        const base = getNodeBase();
        if (!base) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        const creds = getCameraCreds();
        if (!creds) {
            toast.warn("Missing camera credentials");
            return;
        }

        const { ip, user, pass } = creds;
        const url = `${base}changeFrame/${encodePath(ip)}/${encodePath(user)}/${encodePath(pass)}/${encodePath(value)}`;
        try {
            await axios.get(url);
            toast.success("Framerate change request sent successfully");
            logActivity(`Changed primary framerate to ${value} fps for ${cameraLabel}`);
        } catch (e) {
            console.error("changeFrame error", e);
            toast.error("Framerate change request failed");
        }
    };

    const changeCodec = async (value) => {
        if (!value) {
            toast.warn("Please select a codec before applying");
            return;
        }

        const base = getNodeBase();
        if (!base) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        const creds = getCameraCreds();
        if (!creds) {
            toast.warn("Missing camera credentials");
            return;
        }

        const { ip, user, pass } = creds;
        const url = `${base}changeCodec/${encodePath(ip)}/${encodePath(user)}/${encodePath(pass)}/${encodePath(value)}`;
        try {
            await axios.get(url);
            toast.success("Codec change request sent successfully");
            logActivity(`Changed primary codec to ${value} for ${cameraLabel}`);
        } catch (e) {
            console.error("changeCodec error", e);
            toast.error("Codec change request failed");
        }
    };

    // Secondary stream (dummy API for now)
    const changeResSecondary = async (value) => {
        if (!value) {
            toast.warn("Please select a resolution before applying");
            return;
        }

        const base = getNodeBase();
        if (!base) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        const creds = getCameraCreds();
        if (!creds) {
            toast.warn("Missing camera credentials");
            return;
        }

        const { ip, user, pass } = creds;
        const url = `${base}changeRes2/${encodePath(ip)}/${encodePath(user)}/${encodePath(pass)}/${encodePath(value)}`;
        try {
            await axios.get(url);
            toast.success("Secondary stream resolution request sent");
            logActivity(`Changed secondary resolution to ${value} for ${cameraLabel}`);
        } catch (e) {
            console.error("changeResSecondary error", e);
            toast.error("Secondary stream resolution request failed");
        }
    };

    const changeFrameSecondary = async (value) => {
        if (!value) {
            toast.warn("Please select a framerate before applying");
            return;
        }

        const base = getNodeBase();
        if (!base) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        const creds = getCameraCreds();
        if (!creds) {
            toast.warn("Missing camera credentials");
            return;
        }

        const { ip, user, pass } = creds;
        const url = `${base}changeFrame2/${encodePath(ip)}/${encodePath(user)}/${encodePath(pass)}/${encodePath(value)}`;
        try {
            await axios.get(url);
            toast.success("Secondary stream framerate request sent");
            logActivity(`Changed secondary framerate to ${value} fps for ${cameraLabel}`);
        } catch (e) {
            console.error("changeFrameSecondary error", e);
            toast.error("Secondary stream framerate request failed");
        }
    };

    const changeCodecSecondary = async (value) => {
        if (!value) {
            toast.warn("Please select a codec before applying");
            return;
        }

        const base = getNodeBase();
        if (!base) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        const creds = getCameraCreds();
        if (!creds) {
            toast.warn("Missing camera credentials");
            return;
        }

        const { ip, user, pass } = creds;
        const url = `${base}changeCodec2/${encodePath(ip)}/${encodePath(user)}/${encodePath(pass)}/${encodePath(value)}`;
        try {
            await axios.get(url);
            toast.success("Secondary stream codec request sent");
            logActivity(`Changed secondary codec to ${value} for ${cameraLabel}`);
        } catch (e) {
            console.error("changeCodecSecondary error", e);
            toast.error("Secondary stream codec request failed");
        }
    };

    // Toggle recording for single camera (dummy API)
    const toggleRecording = async (enabled) => {
        if (!data) {
            toast.warn("No camera data available");
            return;
        }
        if (trying.current) {
            toast.info("Please wait, operation in progress");
            return;
        }

        const ip = (data.ip_address || "").split(":")[0];
        // Dummy API call
        const url = `${api}recording_command/${ip}/${enabled ? "start/" : "stop/"}`;
        try {
            trying.current = true;
            console.log("Calling dummy API:", url);
            await axios.post(url); // Uncomment when API is ready
            setRecordingEnabled(enabled);
            trying.current = false;
            toast.success(`Recording ${enabled ? "started" : "stopped"} successfully`);
            logActivity(`Recording ${enabled ? "started" : "stopped"} for ${cameraLabel}`);
        } catch (e) {
            trying.current = false;
            console.error("toggleRecording error", e);
            toast.error("Failed to toggle recording");
        }
    };

    // Apply schedule (same PUT + payload shape as VidsEdit.js)
    const applySchedule = async () => {
        if (!data) {
            toast.warn("No camera data available");
            return;
        }

        if (!api) {
            toast.error("API base url missing (localStorage 'api')");
            return;
        }

        const requiredFields = [
            "username",
            "device_name",
            "password",
            "ip_address",
            "latitude",
            "longitude",
            "storage_days",
            "device_id",
        ];
        for (const key of requiredFields) {
            if (data[key] === undefined || data[key] === null || data[key] === "") {
                toast.error(`Missing required field: ${key}`);
                return;
            }
        }

        const schedulePayload = {};
        for (const day of scheduleDays) {
            const value = getScheduleValue(recordingSchedule[day.key]);
            if (value === null) {
                toast.error(`${day.label}: Please select From and To time.`);
                return;
            }
            if (value === "__INVALID_RANGE__") {
                toast.error(`${day.label}: From time must be before To time.`);
                return;
            }
            schedulePayload[day.payloadKey] = value;
        }

        const payload = {
            username: data.username,
            device_name: data.device_name,
            password: data.password,
            ip_address: data.ip_address,
            latitude: data.latitude,
            longitude: data.longitude,
            device_category: "CAMERA",
            project: "VIDS",
            storage_days: data.storage_days,
            device_id: data.device_id,
            ...schedulePayload,
        };

        const url = `${api}equipments/`;
        try {
            const response = await axios.put(url, payload);
            console.log("Apply schedule response:", response.data);
            toast.success("Recording schedule applied successfully");
            logActivity(`Recording schedule applied for ${cameraLabel}`);
        } catch (e) {
            console.error("applySchedule error", e);
            toast.error("Failed to apply schedule");
        }
    };

    return (
        <div className={isDark ? "h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-gray-100" : "bg-gray-50 text-gray-900"}>
            <header className={isDark ? "backdrop-blur-sm  bg-gradient-to-r from-indigo-500 to-blue-500" : "text-white bg-gradient-to-r from-indigo-800 to-blue-500"}>
                <div className="max-full mx-auto py-4 px-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-2 rounded-md bg-gray-400/60">
                            <BiSolidMessageSquareEdit className="text-2xl" />
                        </div>
                        <div>
                            <h1 className="text-lg font-semibold">Camera Configuration</h1>
                            <div className={isDark ? "text-sm text-gray-300" : "text-sm text-white"}>Apply configuration changes to the camera</div>
                        </div>
                    </div>
                </div>
            </header>

            <ToastContainer position="top-right" autoClose={3000} theme={isDark ? "dark" : "light"} />

            <div className=" mx-auto overflow-y-auto p-6 flex items-center justify-center">
                <div className={isDark ? "w-full max-w-6xl max-h-[80vh] overflow-y-auto bg-gray-850/60 shadow-2xl rounded-2xl p-8 border border-gray-700" : "w-full max-w-6xl max-h-[80vh] overflow-y-auto bg-white shadow-2xl rounded-2xl p-8"}>
                    <h1 className={isDark ? "text-3xl font-bold text-gray-100 mb-4" : "text-2xl font-semibold text-gray-700 mb-4"}>
                        Edit Camera Config
                    </h1>

                    <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className={isDark ? "border border-gray-700 rounded-lg text-gray-200 text-lg font-medium" : "p-2 border border-gray-300 rounded-lg text-gray-800 text-lg font-medium"}>
                            <label className="block text-sm font-medium mb-2">Camera Name</label>
                            {data?.device_name || "Unknown"}
                        </div>

                        <div className={isDark ? "border border-gray-700 rounded-lg text-gray-200 text-lg font-medium" : "p-2 border border-gray-300 rounded-lg text-gray-800 text-lg font-medium"}>
                            <label className="block text-sm font-medium mb-2">IP Address</label>
                            {data?.ip_address || "Unknown"}
                        </div>
                    </div>

                    {/* Primary Stream */}
                    <div className="mb-6">
                        <div className={isDark ? "text-sm font-semibold text-gray-200 mb-3" : "text-sm font-semibold text-gray-700 mb-3"}>Primary Stream (Recording)</div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Resolution</label>
                                <div className="flex gap-3">
                                    <select
                                        value={primaryResolution}
                                        onChange={(e) => setPrimaryResolution(e.target.value)}
                                        className={isDark ? "w-full border border-gray-700 rounded-lg p-3 bg-gray-900 text-gray-100 transition" : "w-full border border-gray-300 rounded-lg p-3 bg-white transition"}
                                        disabled={loadingSource}
                                    >
                                        <option value="">{loadingSource ? "Loading..." : "Select resolution"}</option>
                                        {resolutions.map((res) => (
                                            <option key={res} value={res}>{res}</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={() => changeRes(primaryResolution)}
                                        className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
                                        disabled={loadingSource}
                                    >
                                        Apply
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Framerate</label>
                                <div className="flex gap-3">
                                    <select
                                        value={primaryFrame}
                                        onChange={(e) => setPrimaryFrame(e.target.value)}
                                        className={isDark ? "w-full border border-gray-700 rounded-lg p-3 bg-gray-900 text-gray-100 transition" : "w-full border border-gray-300 rounded-lg p-3 bg-white transition"}
                                        disabled={loadingSource}
                                    >
                                        <option value="">{loadingSource ? "Loading..." : "Select fps"}</option>
                                        {getFrameRateOptions().map((fps) => (
                                            <option key={fps} value={fps}>{fps}</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={() => changeFrame(primaryFrame)}
                                        className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
                                        disabled={loadingSource}
                                    >
                                        Apply
                                    </button>
                                </div>
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-2">Codec</label>
                                <div className="flex gap-3">
                                    <select
                                        value={primaryCodec}
                                        onChange={(e) => setPrimaryCodec(e.target.value)}
                                        className={isDark ? "w-full border border-gray-700 rounded-lg p-3 bg-gray-900 text-gray-100 transition" : "w-full border border-gray-300 rounded-lg p-3 bg-white transition"}
                                        disabled={loadingSource}
                                    >
                                        <option value="">{loadingSource ? "Loading..." : "Select codec"}</option>
                                        {codecs.map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={() => changeCodec(primaryCodec)}
                                        className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
                                        disabled={loadingSource}
                                    >
                                        Apply
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Secondary Stream */}
                    <div className="mb-4">
                        <div className={isDark ? "text-sm font-semibold text-gray-200 mb-3" : "text-sm font-semibold text-gray-700 mb-3"}>Secondary Stream (Live)</div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Resolution</label>
                                <div className="flex gap-3">
                                    <select
                                        value={secondaryResolution}
                                        onChange={(e) => setSecondaryResolution(e.target.value)}
                                        className={isDark ? "w-full border border-gray-700 rounded-lg p-3 bg-gray-900 text-gray-100 transition" : "w-full border border-gray-300 rounded-lg p-3 bg-white transition"}
                                        disabled={loadingSource}
                                    >
                                        <option value="">{loadingSource ? "Loading..." : "Select resolution"}</option>
                                        {resolutions2.map((res) => (
                                            <option key={res} value={res}>{res}</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={() => changeResSecondary(secondaryResolution)}
                                        className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
                                        disabled={loadingSource}
                                    >
                                        Apply
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Framerate</label>
                                <div className="flex gap-3">
                                    <select
                                        value={secondaryFrame}
                                        onChange={(e) => setSecondaryFrame(e.target.value)}
                                        className={isDark ? "w-full border border-gray-700 rounded-lg p-3 bg-gray-900 text-gray-100 transition" : "w-full border border-gray-300 rounded-lg p-3 bg-white transition"}
                                        disabled={loadingSource}
                                    >
                                        <option value="">{loadingSource ? "Loading..." : "Select fps"}</option>
                                        {getFrameRateOptions().map((fps) => (
                                            <option key={fps} value={fps}>{fps}</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={() => changeFrameSecondary(secondaryFrame)}
                                        className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
                                        disabled={loadingSource}
                                    >
                                        Apply
                                    </button>
                                </div>
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-2">Codec</label>
                                <div className="flex gap-3">
                                    <select
                                        value={secondaryCodec}
                                        onChange={(e) => setSecondaryCodec(e.target.value)}
                                        className={isDark ? "w-full border border-gray-700 rounded-lg p-3 bg-gray-900 text-gray-100 transition" : "w-full border border-gray-300 rounded-lg p-3 bg-white transition"}
                                        disabled={loadingSource}
                                    >
                                        <option value="">{loadingSource ? "Loading..." : "Select codec"}</option>
                                        {codecs.map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={() => changeCodecSecondary(secondaryCodec)}
                                        className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
                                        disabled={loadingSource}
                                    >
                                        Apply
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Recording Toggle */}
                    <div className="mb-6">
                        <label className="block text-sm font-medium mb-3">Recording</label>
                        <div className={`flex items-center justify-between p-2 rounded-xl border ${isDark ? "bg-gray-800 border-gray-700" : "bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200"}`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${recordingEnabled ? "bg-red-500 animate-pulse" : "bg-gray-400"}`} />
                                <span className="font-medium">{recordingEnabled ? "Recording Active" : "Recording Off"}</span>
                            </div>
                            <button
                                onClick={() => toggleRecording(!recordingEnabled)}
                                className={`relative w-14 h-7 rounded-full transition-all duration-300 ${recordingEnabled ? "bg-gradient-to-r from-red-500 to-red-600" : "bg-gray-300"}`}
                            >
                                <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300 ${recordingEnabled ? "left-8" : "left-1"}`} />
                            </button>
                        </div>
                    </div>

                    {/* Recording Scheduler */}
                    <div className="mb-6">
                        <label className="block text-sm font-medium mb-3 flex items-center gap-2">
                            <BiTime className="text-lg" />
                            Recording Schedule
                        </label>
                        <div className={`p-5 rounded-xl border ${isDark ? "bg-gray-800 border-gray-700" : "bg-gradient-to-br from-white to-gray-50 border-gray-200"} shadow-sm`}>

                            <div className="w-full pt-1">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {scheduleDays.map((day) => {
                                        const dayState = recordingSchedule[day.key];
                                        const isCustom = dayState?.mode === "Custom";
                                        const mode = dayState?.mode || "True";
                                        return (
                                            <div
                                                key={day.key}
                                                className={`p-3 rounded-lg border shadow-sm ${isDark ? "bg-gray-900 border-gray-700" : "bg-white border-gray-100"}`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <div className={isDark ? "text-sm font-medium text-gray-100" : "text-sm font-medium text-gray-800"}>{day.label}</div>
                                                        <div className={isDark ? "text-xs text-gray-400" : "text-xs text-gray-500"}>Recording</div>
                                                    </div>

                                                    <div className={`inline-flex rounded-md p-1 ${isDark ? "bg-gray-800" : "bg-gray-100"}`}>
                                                        <button
                                                            type="button"
                                                            onClick={() => updateSchedule(day.key, { mode: "True", from: "", to: "" })}
                                                            className={`px-3 py-1 rounded-md text-xs font-medium ${mode === "True"
                                                                ? isDark
                                                                    ? "bg-gray-700 text-green-300 shadow-sm"
                                                                    : "bg-white text-green-700 shadow-sm"
                                                                : isDark
                                                                    ? "text-gray-300"
                                                                    : "text-gray-700"}`}
                                                        >
                                                            Always
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => updateSchedule(day.key, { mode: "False", from: "", to: "" })}
                                                            className={`px-3 py-1 rounded-md text-xs font-medium ${mode === "False"
                                                                ? isDark
                                                                    ? "bg-gray-700 text-gray-200 shadow-sm"
                                                                    : "bg-white text-gray-600 shadow-sm"
                                                                : isDark
                                                                    ? "text-gray-300"
                                                                    : "text-gray-700"}`}
                                                        >
                                                            Off
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => updateSchedule(day.key, { mode: "Custom" })}
                                                            className={`px-3 py-1 rounded-md text-xs font-medium ${mode === "Custom"
                                                                ? isDark
                                                                    ? "bg-gray-700 text-indigo-300 shadow-sm"
                                                                    : "bg-white text-indigo-600 shadow-sm"
                                                                : isDark
                                                                    ? "text-gray-300"
                                                                    : "text-gray-700"}`}
                                                        >
                                                            Custom
                                                        </button>
                                                    </div>
                                                </div>

                                                {isCustom && (
                                                    <div className="mt-3 grid grid-cols-2 gap-2 items-end">
                                                        <div>
                                                            <label className={isDark ? "block text-xs font-medium text-gray-300" : "block text-xs font-medium text-gray-600"}>From</label>
                                                            <input
                                                                type="time"
                                                                value={dayState.from}
                                                                onChange={(e) => updateSchedule(day.key, { from: e.target.value })}
                                                                className={`mt-1 block w-full rounded-md border p-1 text-sm ${isDark ? "border-gray-700 bg-gray-800 text-white" : "border-gray-200 bg-gray-50"}`}
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className={isDark ? "block text-xs font-medium text-gray-300" : "block text-xs font-medium text-gray-600"}>To</label>
                                                            <input
                                                                type="time"
                                                                value={dayState.to}
                                                                onChange={(e) => updateSchedule(day.key, { to: e.target.value })}
                                                                className={`mt-1 block w-full rounded-md border p-1 text-sm ${isDark ? "border-gray-700 bg-gray-800 text-white" : "border-gray-200 bg-gray-50"}`}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Apply Schedule Button */}
                            <button
                                onClick={applySchedule}
                                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg font-medium shadow-md hover:shadow-lg hover:opacity-95 transition-all duration-200"
                            >
                                Apply Schedule
                            </button>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            onClick={() => navigate("/VidsList")}
                            className={isDark ? "px-4 py-2 bg-gray-700 text-gray-100 rounded-lg hover:bg-gray-600 transition" : "px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"}
                        >
                            Back
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CameraConfig;
