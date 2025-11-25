import React, { useEffect, useState } from "react";
import axios from "axios";
import { BiSolidMessageSquareEdit, BiSearch, BiX } from "react-icons/bi";
import { useLocation, useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";

const GroupConfig = () => {
    const location = useLocation();
    const { data } = location.state || {};
    const navigate = useNavigate();

    const [groupName, setGroupName] = useState("");
    const [equipData, setEquipData] = useState([]);
    const [selectedResolution, setSelectedResolution] = useState("");
    const [selectedFrame, setSelectedFrame] = useState("");

    const apiUrl = localStorage.getItem("api");

    // load equipments list
    useEffect(() => {
        axios
            .get(apiUrl + "equipments/")
            .then((res) => {
                setEquipData(res.data);
            })
            .catch((e) => {
                console.log(e);
            });
    }, [apiUrl]);

    // set group name from incoming data
    useEffect(() => {
        if (data) {
            setGroupName(data.group_name || "");
        }
    }, [data]);

    // Helper: return device_name list for the current group
    const getGroupCameraNames = () => {
        try {
            if (!data) return [];
            if (Array.isArray(data.camera_groups) && data.camera_groups.length > 0)
                return data.camera_groups.map((c) => c.device_name);
            if (Array.isArray(data.all_cameras) && data.all_cameras.length > 0)
                return data.all_cameras.map((c) => c.device_name);
            return [];
        } catch (e) {
            console.warn("Failed to derive group cameras", e);
            return [];
        }
    };

    const changeResAll = async (value) => {
        if (!value) {
            toast.warn("Please select a resolution before applying");
            return;
        }
        const api_node = localStorage.getItem("api_node");
        if (!api_node) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        const groupCams = getGroupCameraNames();
        if (!groupCams || groupCams.length === 0) {
            toast.warn("No cameras found in this group");
            return;
        }

        const promises = [];
        for (const cameraName of groupCams) {
            const equip = equipData.find((e) => e.device_name === cameraName);
            if (!equip) {
                console.warn("No equipment entry for", cameraName);
                continue;
            }

            const ip = (equip.ip_address || "").split(":")[0];
            const user = equip.username || "";
            const pass = equip.password || "";

            const url = `${api_node}changeRes/${ip}/${user}/${pass}/${value}`;
            promises.push(
                axios.get(url).then((res) => {
                    console.log(`changeRes success for ${cameraName}`, res?.data);
                })
                    .catch((err) => {
                        console.error(`changeRes error for ${cameraName}`, err);
                        throw err;
                    })
            );
        }

        try {
            await Promise.all(promises);
            toast.success("Resolution change request sent to group cameras");
        } catch (e) {
            toast.error("One or more resolution requests failed (check console)");
        }
    };

    const changeFrameAll = async (value) => {
        if (!value) {
            toast.warn("Please select a framerate before applying");
            return;
        }
        const api_node = localStorage.getItem("api_node");
        if (!api_node) {
            toast.error("Node API not configured (api_node missing)");
            return;
        }

        const groupCams = getGroupCameraNames();
        if (!groupCams || groupCams.length === 0) {
            toast.warn("No cameras found in this group");
            return;
        }

        const promises = [];
        for (const cameraName of groupCams) {
            const equip = equipData.find((e) => e.device_name === cameraName);
            if (!equip) {
                console.warn("No equipment entry for", cameraName);
                continue;
            }

            const ip = (equip.ip_address || "").split(":")[0];
            const user = equip.username || "";
            const pass = equip.password || "";

            const url = `${api_node}changeFrame/${ip}/${user}/${pass}/${value}`;
            promises.push(
                axios.get(url).then((res) => {
                    console.log(`changeFrame success for ${cameraName}`, res?.data);
                })
                    .catch((err) => {
                        console.error(`changeFrame error for ${cameraName}`, err);
                        throw err;
                    })
            );
        }

        try {
            await Promise.all(promises);
            toast.success("Framerate change request sent to group cameras");
        } catch (e) {
            toast.error("One or more framerate requests failed (check console)");
        }
    };

    // UI state for modal and search. Light mode is fixed.
    const isDark = false;
    const [showAll, setShowAll] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === "Escape") setShowAll(false);
        };
        if (showAll) window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [showAll]);

    // (dark mode is fixed; no persistence needed)

    const cameraNames = getGroupCameraNames();
    const filteredCameraNames = cameraNames.filter((n) => n.toLowerCase().includes(searchTerm.trim().toLowerCase()));

    return (
        <div className={isDark ? "min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-gray-100" : "min-h-screen bg-gray-50 text-gray-900"}>
            <header className={isDark ? "backdrop-blur-sm bg-gradient-to-r from-blue-800 to-gray-500/10" : "bg-white shadow"}>
                <div className="max-full mx-auto py-4 px-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className={isDark ? "p-2 rounded-md bg-gray-700/60" : "p-2 rounded-md bg-gray-700/60"}>
                            <BiSolidMessageSquareEdit className="text-2xl" />
                        </div>
                        <div>
                            <h1 className="text-lg font-semibold">Group Configuration</h1>
                            <div className={isDark ? "text-sm text-gray-300" : "text-sm text-white-600"}>Apply changes to config to the whole group</div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3" />
                </div>
            </header>

            <ToastContainer position="top-right" autoClose={3000} theme={isDark ? "dark" : "light"} />

            <div className="mt-10 mx-auto p-6 flex items-center justify-center">
                <div className={isDark ? "w-full max-w-3xl bg-gray-850/60 shadow-2xl rounded-2xl p-8 border border-gray-700" : "w-full max-w-3xl bg-white shadow-2xl rounded-2xl p-8"}>
                    <h1 className={isDark ? "text-3xl font-bold text-gray-100 mb-4" : "text-2xl font-semibold text-gray-700 mb-4"}>
                        Edit Group Config
                    </h1>

                    <div className="mb-6">
                        <label
                            htmlFor="group_name"
                            className="block text-sm font-medium mb-2"
                        >
                            Group Name
                        </label>
                        <div className={isDark ? "text-gray-200 text-lg font-medium" : "text-gray-800 text-lg font-medium"}>
                            {groupName}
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
                                    onClick={() => changeResAll(selectedResolution)}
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
                                    onClick={() => changeFrameAll(selectedFrame)}
                                    className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg shadow-md hover:opacity-95 transition"
                                >
                                    Apply
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="mb-6">
                        <div className="flex items-center justify-between mb-3">
                            <label className="block text-sm font-medium mb-0">Cameras in this group</label>
                            <div className="text-sm">
                                <button
                                    onClick={() => { setShowAll(true); setSearchTerm(""); }}
                                    className={isDark ? "px-3 py-1 bg-gray-700 rounded-md text-sm shadow" : "px-3 py-1 bg-gray-200 rounded-md text-sm shadow"}
                                >
                                    View all ({cameraNames.length})
                                </button>
                            </div>
                        </div>

                        <div className={isDark ? "p-3 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200" : "p-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-700"}>
                            {cameraNames.length > 0 ? (
                                <div className="flex flex-wrap">
                                    {cameraNames.slice(0, 6).map((n, i) => (
                                        <span key={i} className={isDark ? "inline-flex items-center px-3 py-1 mr-2 mb-2 text-sm font-medium bg-gray-900 text-gray-100 rounded-full border border-gray-700" : "inline-flex items-center px-3 py-1 mr-2 mb-2 text-sm font-medium bg-white text-gray-700 rounded-full border border-gray-200"}>{n}</span>
                                    ))}
                                    {cameraNames.length > 6 && <span className={isDark ? "inline-flex items-center px-3 py-1 mr-2 mb-2 text-sm text-gray-400" : "inline-flex items-center px-3 py-1 mr-2 mb-2 text-sm text-gray-500"}>+{cameraNames.length - 6} more</span>}
                                </div>
                            ) : (
                                <div className="text-gray-400">No cameras found in this group</div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            onClick={() => navigate("/AddGroup")}
                            className={isDark ? "px-4 py-2 bg-gray-700 text-gray-100 rounded-lg hover:bg-gray-600 transition" : "px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"}
                        >
                            Back
                        </button>
                    </div>
                </div>
            </div>

            {showAll && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
                    <div className="absolute inset-0 bg-black/60" onClick={() => setShowAll(false)} />
                    <div className={isDark ? "relative w-full max-w-4xl max-h-[80vh] overflow-auto bg-gray-900 rounded-xl p-6 z-60 border border-gray-700 shadow-xl" : "relative w-full max-w-4xl max-h-[80vh] overflow-auto bg-white rounded-xl p-6 z-60 border border-gray-200 shadow-xl"}>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className={isDark ? "text-lg font-semibold text-gray-100" : "text-lg font-semibold text-gray-900"}>All cameras in {groupName || 'group'}</h3>
                            <div className="flex items-center gap-2">
                                <div className={isDark ? "flex items-center bg-gray-800 rounded-md px-3 py-1" : "flex items-center bg-gray-100 rounded-md px-3 py-1"}>
                                    <BiSearch className={isDark ? "text-gray-300 mr-2" : "text-gray-500 mr-2"} />
                                    <input
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="Search cameras"
                                        className={isDark ? "bg-transparent text-gray-100 outline-none text-sm" : "bg-transparent text-gray-900 outline-none text-sm"}
                                    />
                                </div>
                                <button onClick={() => setShowAll(false)} className={isDark ? "p-2 bg-gray-800 rounded-md" : "p-2 bg-gray-100 rounded-md"}><BiX /></button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredCameraNames.length > 0 ? filteredCameraNames.map((name, idx) => {
                                const equip = equipData.find((e) => e.device_name === name) || {};
                                return (
                                    <div key={idx} className={isDark ? "p-4 bg-gray-800 rounded-md border border-gray-700 hover:scale-[1.01] transition" : "p-4 bg-gray-50 rounded-md border border-gray-200 hover:scale-[1.01] transition"}>
                                        <div className={isDark ? "text-sm font-semibold text-gray-100" : "text-sm font-semibold text-gray-900"}>{name}</div>
                                        <div className={isDark ? "text-xs text-gray-300 mt-1" : "text-xs text-gray-600 mt-1"}>{equip.ip_address || 'IP unknown'}</div>
                                        <div className={isDark ? "text-xs text-gray-300" : "text-xs text-gray-600"}>{equip.username ? `User: ${equip.username}` : ''}</div>
                                    </div>
                                );
                            }) : (
                                <div className={isDark ? "text-gray-300" : "text-gray-600"}>No cameras match your search</div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GroupConfig;
