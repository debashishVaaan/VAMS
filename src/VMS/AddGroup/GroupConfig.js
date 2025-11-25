import React, { useEffect, useState } from "react";
import axios from "axios";
import { BiSolidMessageSquareEdit } from "react-icons/bi";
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

    // older group edit boilerplate removed — this page now only changes res/frame for whole group

    return (
        <div>
            <header className="bg-white shadow">
                <div className="max-full mx-auto py-1 px-5">
                    <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <BiSolidMessageSquareEdit className="inline text-xl" /> Group Configuration
                    </h1>
                </div>
            </header>
            <ToastContainer />
            <div className="mt-8 m-auto bg-gray-100 p-6 flex items-center justify-center">
                <div className="w-full max-w-2xl bg-white shadow-md rounded-lg p-6">
                    <h1 className="text-2xl font-semibold text-gray-700 mb-4">
                        Edit Group Config
                    </h1>

                    <div className="mb-4">
                        <label
                            htmlFor="group_name"
                            className="block text-sm font-medium text-gray-600 mb-1"
                        >
                            Group Name
                        </label>
                        <div>
                            {groupName}
                        </div>
                    </div>

                    <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">Resolution</label>
                            <div className="flex gap-2">
                                <select
                                    value={selectedResolution}
                                    onChange={(e) => setSelectedResolution(e.target.value)}
                                    className="w-full border border-gray-300 rounded-md p-2 bg-white"
                                >
                                    <option value="">Select resolution</option>
                                    <option value="1920x1080">1920x1080</option>
                                    <option value="1280x720">1280x720</option>
                                    <option value="1024x576">1024x576</option>
                                    <option value="640x480">640x480</option>
                                </select>
                                <button
                                    onClick={() => changeResAll(selectedResolution)}
                                    className="px-3 py-2 bg-customBlue text-white rounded-md hover:bg-blue-700"
                                >
                                    Apply
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">Framerate</label>
                            <div className="flex gap-2">
                                <select
                                    value={selectedFrame}
                                    onChange={(e) => setSelectedFrame(e.target.value)}
                                    className="w-full border border-gray-300 rounded-md p-2 bg-white"
                                >
                                    <option value="">Select fps</option>
                                    <option value="10">10</option>
                                    <option value="15">15</option>
                                    <option value="20">20</option>
                                    <option value="25">25</option>
                                    {/* <option value="30">30</option> */}
                                    {/* <option value="60">60</option> */}
                                </select>
                                <button
                                    onClick={() => changeFrameAll(selectedFrame)}
                                    className="px-3 py-2 bg-customBlue text-white rounded-md hover:bg-blue-700"
                                >
                                    Apply
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-600 mb-1">Cameras in this group</label>
                        <div className="p-3 bg-white border border-gray-200 rounded text-sm text-gray-700">
                            {getGroupCameraNames().length > 0 ? (
                                <div>{getGroupCameraNames().length} camera(s) — {getGroupCameraNames().slice(0, 5).join(', ')}{getGroupCameraNames().length > 5 ? ', ...' : ''}</div>
                            ) : (
                                <div className="text-gray-400">No cameras found in this group</div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end space-x-4">
                        <button
                            onClick={() => navigate("/AddGroup")}
                            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                        >
                            Back
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GroupConfig;
