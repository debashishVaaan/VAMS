import React, { useState } from "react";
import axios from "axios";
import { BiSolidMessageSquareEdit } from "react-icons/bi";
import { useLocation, useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";

const CameraConfig = () => {
    const location = useLocation();
    const { data } = location.state || {};
    const navigate = useNavigate();

    const [selectedResolution, setSelectedResolution] = useState("");
    const [selectedFrame, setSelectedFrame] = useState("");

    const isDark = false;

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

    return (
        <div className={isDark ? "min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-gray-100" : "min-h-screen bg-gray-50 text-gray-900"}>
            <header className={isDark ? "backdrop-blur-sm bg-gradient-to-r from-blue-800 to-gray-500/10" : "bg-white shadow"}>
                <div className="max-full mx-auto py-4 px-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-2 rounded-md bg-gray-700/60">
                            <BiSolidMessageSquareEdit className="text-2xl" />
                        </div>
                        <div>
                            <h1 className="text-lg font-semibold">Camera Configuration</h1>
                            <div className={isDark ? "text-sm text-gray-300" : "text-sm text-gray-600"}>Apply configuration changes to the camera</div>
                        </div>
                    </div>
                </div>
            </header>

            <ToastContainer position="top-right" autoClose={3000} theme={isDark ? "dark" : "light"} />

            <div className="mt-10 mx-auto p-6 flex items-center justify-center">
                <div className={isDark ? "w-full max-w-3xl bg-gray-850/60 shadow-2xl rounded-2xl p-8 border border-gray-700" : "w-full max-w-3xl bg-white shadow-2xl rounded-2xl p-8"}>
                    <h1 className={isDark ? "text-3xl font-bold text-gray-100 mb-4" : "text-2xl font-semibold text-gray-700 mb-4"}>
                        Edit Camera Config
                    </h1>

                    <div className="mb-6">
                        <label className="block text-sm font-medium mb-2">Camera Name</label>
                        <div className={isDark ? "text-gray-200 text-lg font-medium" : "text-gray-800 text-lg font-medium"}>
                            {data?.device_name || "Unknown"}
                        </div>
                    </div>

                    <div className="mb-6">
                        <label className="block text-sm font-medium mb-2">IP Address</label>
                        <div className={isDark ? "text-gray-200 text-lg font-medium" : "text-gray-800 text-lg font-medium"}>
                            {data?.ip_address || "Unknown"}
                        </div>
                    </div>

                    <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">Resolution</label>
                            <div className="flex gap-3">
                                <select
                                    value={selectedResolution}
                                    onChange={(e) => setSelectedResolution(e.target.value)}
                                    className={isDark ? "w-full border border-gray-700 rounded-lg p-3 bg-gray-900 text-gray-100 transition" : "w-full border border-gray-300 rounded-lg p-3 bg-white transition"}
                                >
                                    <option value="">Select resolution</option>
                                    <option value="1920x1080">1920x1080</option>
                                    <option value="1280x720">1280x720</option>
                                    <option value="1024x576">1024x576</option>
                                    <option value="640x480">640x480</option>
                                </select>
                                <button
                                    onClick={() => changeRes(selectedResolution)}
                                    className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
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
                                >
                                    <option value="">Select fps</option>
                                    <option value="10">10</option>
                                    <option value="15">15</option>
                                    <option value="20">20</option>
                                    <option value="25">25</option>
                                </select>
                                <button
                                    onClick={() => changeFrame(selectedFrame)}
                                    className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
                                >
                                    Apply
                                </button>
                            </div>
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
