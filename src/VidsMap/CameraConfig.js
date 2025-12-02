import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { BiSolidMessageSquareEdit, BiTime } from "react-icons/bi";
import { useLocation, useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Fallback values if API fails
const FALLBACK_RESOLUTIONS = ["1920x1080", "1280x720", "1024x576", "640x480"];
const FALLBACK_FRAME_RATES = { min: 10, max: 25 };

const CameraConfig = () => {
    const location = useLocation();
    const { data } = location.state || {};
    const navigate = useNavigate();
    const api = localStorage.getItem("api");
    const trying = useRef(false);

    const [selectedResolution, setSelectedResolution] = useState("");
    const [selectedFrame, setSelectedFrame] = useState("");
    const [recordingEnabled, setRecordingEnabled] = useState(false);
    const [selectedDays, setSelectedDays] = useState([]);
    const [scheduleFrom, setScheduleFrom] = useState("09:00");
    const [scheduleTo, setScheduleTo] = useState("18:00");

    // Dynamic resolution and frame rate options
    const [resolutions, setResolutions] = useState(FALLBACK_RESOLUTIONS);
    const [minFrame, setMinFrame] = useState(FALLBACK_FRAME_RATES.min);
    const [maxFrame, setMaxFrame] = useState(FALLBACK_FRAME_RATES.max);
    const [loadingSource, setLoadingSource] = useState(true);

    const isDark = false;

    useEffect(() => {
        let cancelled = false;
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

        return () => {
            cancelled = true;
        };

    }, [data, api]);

    // Fetch video source info (resolutions, frame rates) from camera
    useEffect(() => {
        const fetchVideoSource = async () => {
            if (!data) {
                setLoadingSource(false);
                return;
            }

            const api_node = localStorage.getItem("api_node");
            if (!api_node) {
                setLoadingSource(false);
                return;
            }

            const ip = (data.ip_address || "").split(":")[0];
            const user = data.username || "";
            const pass = data.password || "";

            if (!ip || !user || !pass) {
                setLoadingSource(false);
                return;
            }

            try {
                const res = await axios.get(`${api_node}vidSource/${ip}/${user}/${pass}`);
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
        const api_node = localStorage.getItem("api_node");
        if (!api_node) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        if (!data) {
            toast.warn("No camera data available");
            return;
        }

        const ip = (data.ip_address || "").split(":")[0];
        const user = data.username || "";
        const pass = data.password || "";

        const url = `${api_node}changeRes/${ip}/${user}/${pass}/${value}`;
        try {
            await axios.get(url);
            toast.success("Resolution change request sent successfully");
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
        const api_node = localStorage.getItem("api_node");
        if (!api_node) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        if (!data) {
            toast.warn("No camera data available");
            return;
        }

        const ip = (data.ip_address || "").split(":")[0];
        const user = data.username || "";
        const pass = data.password || "";

        const url = `${api_node}changeFrame/${ip}/${user}/${pass}/${value}`;
        try {
            await axios.get(url);
            toast.success("Framerate change request sent successfully");
        } catch (e) {
            console.error("changeFrame error", e);
            toast.error("Framerate change request failed");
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
        } catch (e) {
            trying.current = false;
            console.error("toggleRecording error", e);
            toast.error("Failed to toggle recording");
        }
    };

    // Toggle day selection
    const toggleDay = (day) => {
        setSelectedDays((prev) =>
            prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
        );
    };

    // Apply schedule (dummy API)
    const applySchedule = async () => {
        if (selectedDays.length === 0) {
            toast.warn("Please select at least one day");
            return;
        }
        if (!scheduleFrom || !scheduleTo) {
            toast.warn("Please set both start and end times");
            return;
        }

        const api_node = localStorage.getItem("api_node");
        if (!data) {
            toast.warn("No camera data available");
            return;
        }

        const ip = (data.ip_address || "").split(":")[0];
        const scheduleData = {
            ip,
            days: selectedDays,
            from: scheduleFrom,
            to: scheduleTo,
        };

        // Dummy API call
        const url = `${api_node || "/api/"}recording/schedule`;
        try {
            console.log("Calling dummy schedule API:", url, scheduleData);
            // await axios.post(url, scheduleData); // Uncomment when API is ready
            toast.success("Recording schedule applied successfully");
        } catch (e) {
            console.error("applySchedule error", e);
            toast.error("Failed to apply schedule");
        }
    };

    return (
        <div className={isDark ? "min-h-screen h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-gray-100" : "min-h-screen bg-gray-50 text-gray-900"}>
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

            <div className=" mx-auto p-6 flex items-center justify-center">
                <div className={isDark ? "w-full max-w-3xl bg-gray-850/60 shadow-2xl rounded-2xl p-8 border border-gray-700" : "w-full max-w-3xl bg-white shadow-2xl rounded-2xl p-8"}>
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

                    <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">Resolution</label>
                            <div className="flex gap-3">
                                <select
                                    value={selectedResolution}
                                    onChange={(e) => setSelectedResolution(e.target.value)}
                                    className={isDark ? "w-full border border-gray-700 rounded-lg p-3 bg-gray-900 text-gray-100 transition" : "w-full border border-gray-300 rounded-lg p-3 bg-white transition"}
                                    disabled={loadingSource}
                                >
                                    <option value="">{loadingSource ? "Loading..." : "Select resolution"}</option>
                                    {resolutions.map((res) => (
                                        <option key={res} value={res}>{res}</option>
                                    ))}
                                </select>
                                <button
                                    onClick={() => changeRes(selectedResolution)}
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
                                    value={selectedFrame}
                                    onChange={(e) => setSelectedFrame(e.target.value)}
                                    className={isDark ? "w-full border border-gray-700 rounded-lg p-3 bg-gray-900 text-gray-100 transition" : "w-full border border-gray-300 rounded-lg p-3 bg-white transition"}
                                    disabled={loadingSource}
                                >
                                    <option value="">{loadingSource ? "Loading..." : "Select fps"}</option>
                                    {getFrameRateOptions().map((fps) => (
                                        <option key={fps} value={fps}>{fps}</option>
                                    ))}
                                </select>
                                <button
                                    onClick={() => changeFrame(selectedFrame)}
                                    className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
                                    disabled={loadingSource}
                                >
                                    Apply
                                </button>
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
                            {/* Days Selection */}
                            <div className="mb-4">
                                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Select Days</span>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {DAYS.map((day) => (
                                        <button
                                            key={day}
                                            onClick={() => toggleDay(day)}
                                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${selectedDays.includes(day)
                                                ? "bg-gradient-to-r from-indigo-500 to-blue-500 text-white shadow-md scale-105"
                                                : isDark
                                                    ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                                }`}
                                        >
                                            {day}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Time Selection */}
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div>
                                    <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">From</span>
                                    <input
                                        type="time"
                                        value={scheduleFrom}
                                        onChange={(e) => setScheduleFrom(e.target.value)}
                                        className={`w-full mt-2 p-3 rounded-lg border ${isDark ? "bg-gray-900 border-gray-700 text-white" : "bg-white border-gray-300"} focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition`}
                                    />
                                </div>
                                <div>
                                    <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">To</span>
                                    <input
                                        type="time"
                                        value={scheduleTo}
                                        onChange={(e) => setScheduleTo(e.target.value)}
                                        className={`w-full mt-2 p-3 rounded-lg border ${isDark ? "bg-gray-900 border-gray-700 text-white" : "bg-white border-gray-300"} focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition`}
                                    />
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
