import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { FaUsersRectangle } from "react-icons/fa6";
import { BiSolidHide, BiShow } from "react-icons/bi";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { logActivity } from "../logActivity";
import Messidata from "../messidata";
import {
  PAGE_ACCESS_OPTIONS,
  applyPtzAccessFlag,
  getVisiblePageAccess,
  isPtzAccessEnabled,
  serializePageAccess,
} from "../pageAccess";
import "../UserRoles/Usersedit.css";

function Usersedit() {
  const apiUrl = localStorage.getItem("api");
  const apiNode = localStorage.getItem("api_node");
  const url = apiUrl + "users/";
  const location = useLocation();
  const navigate = useNavigate();
  const initialData = useMemo(() => location.state?.data || {}, [location.state]);

  const [testData] = useState(initialData);
  const [name, setName] = useState(initialData.fullname || "");
  const [rolename, setRolename] = useState(initialData.role_name || "");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [cameras, setCameras] = useState([]);
  const [cameraSearch, setCameraSearch] = useState("");
  const [selectedCameras, setSelectedCameras] = useState(
    initialData.camera_access ? initialData.camera_access.split(",").map((cam) => cam.trim()).filter(Boolean) : []
  );
  const [selectedPages, setSelectedPages] = useState(
    getVisiblePageAccess(initialData.page_access)
  );
  const [ptzEnabled, setPtzEnabled] = useState(
    isPtzAccessEnabled(initialData.page_access)
  );
  const [activeTab, setActiveTab] = useState("editUser");
  const [activeSection, setActiveSection] = useState("userInfo");
  const [passwordVisible, setPasswordVisible] = useState(false);

  const username = initialData.username;

  useEffect(() => {
    if (!username) {
      navigate("/Users");
    }
  }, [navigate, username]);

  useEffect(() => {
    async function getCamerasList() {
      try {
        const groupData = await axios.get(apiUrl + "camera_group_list/");
        const list = [];
        if (groupData && groupData.data && Array.isArray(groupData.data)) {
          groupData.data.forEach((group) => {
            if (group.all_cameras_group) {
              const devices = group.all_cameras || [];
              if (Array.isArray(devices)) {
                devices.forEach((device) => {
                  if (device && device.device_id && device.device_name) {
                    list.push({ id: device.device_id, name: device.device_name });
                  }
                });
              }
            }
          });
        }
        setCameras(list);
      } catch (e) {
        console.log("Error fetching camera groups:", e);
      }
    }

    getCamerasList();
  }, [apiUrl]);

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  const toggleCameraSelection = (cameraName) => {
    setSelectedCameras((prev) =>
      prev.includes(cameraName)
        ? prev.filter((name) => name !== cameraName)
        : [...prev, cameraName]
    );
  };

  const filteredCameras = cameras.filter((cam) =>
    cam.name.toLowerCase().includes(cameraSearch.trim().toLowerCase())
  );

  const selectAllFilteredCameras = () => {
    const filteredNames = filteredCameras.map((camera) => camera.name);
    setSelectedCameras((prev) => Array.from(new Set([...prev, ...filteredNames])));
  };

  const clearFilteredCameras = () => {
    const filteredNames = new Set(filteredCameras.map((camera) => camera.name));
    setSelectedCameras((prev) => prev.filter((name) => !filteredNames.has(name)));
  };

  const togglePageSelection = (pageKey) => {
    setSelectedPages((prev) =>
      prev.includes(pageKey)
        ? prev.filter((key) => key !== pageKey)
        : [...prev, pageKey]
    );
  };

  const selectAllPages = () => {
    setSelectedPages(PAGE_ACCESS_OPTIONS.map(({ key }) => key));
  };

  const clearAllPages = () => {
    setSelectedPages([]);
  };

  const editUser = (event) => {
    event.preventDefault();

    const data = {
      username,
      fullname: name,
      role_name: rolename,
      camera_access: rolename === "admin" ? testData.camera_access : selectedCameras.join(","),
      page_access: serializePageAccess(applyPtzAccessFlag(selectedPages, ptzEnabled)),
    };

    if (password.trim()) {
      data.password = password;
    }

    const changes = {};
    Object.keys(data).forEach((key) => {
      if ((testData[key] || "") !== (data[key] || "")) {
        changes[key] = {
          oldValue: testData[key],
          newValue: data[key],
        };
      }
    });

    axios
      .put(url, data)
      .then((response) => {
        if (response.status === 201 || response.status === 200) {
          toast.success("User Edit successful");

          if (Object.keys(changes).length > 0) {
            logActivity(
              `User Updated: Changes - ${Object.keys(changes)
                .map(
                  (key) =>
                    `${key} (from "${changes[key].oldValue}" to "${changes[key].newValue}")`
                )
                .join(", ")}`
            );
          }

          if (changes.camera_access && apiNode) {
            const camsRaw = data.camera_access || "";
            const camsArray = Array.isArray(camsRaw)
              ? camsRaw
              : typeof camsRaw === "string" && camsRaw.trim().length > 0
                ? camsRaw.split(",").map((cam) => cam.trim()).filter(Boolean)
                : [];

            axios
              .post(apiNode + "user_camera_access", {
                username,
                cameras: camsArray,
              })
              .then(() => {
                toast.success("User camera access update broadcasted");
              })
              .catch((err) => {
                console.warn("user_camera_access API failed", err);
                toast.error("Failed to broadcast camera access update");
              });
          }

          navigate("/Users");
        }
      })
      .catch((err) => {
        console.log(err);
      });
  };

  return (
    <>
      <ToastContainer />
      <header className="bg-white shadow">
        <div className="max-full mx-auto py-1 px-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <FaUsersRectangle className="inline text-xl" />
            User Control Panel
          </h1>
        </div>
      </header>

      <div className="flex border-b border-gray-300 items-center">
        <button
          onClick={() => setActiveTab("editUser")}
          className={`py-2 px-4 focus:outline-none ${activeTab === "editUser" ? "border-b-2 border-blue-500 text-blue-500" : "text-gray-500"}`}
        >
          User Edit
        </button>
        <button
          onClick={() => setActiveTab("userRights")}
          className={`py-2 px-4 focus:outline-none ${activeTab === "userRights" ? "border-b-2 border-blue-500 text-blue-500" : "text-gray-500"}`}
        >
          User Rights
        </button>
      </div>

      {activeTab === "editUser" && (
        <div className="bg-gray-100 flex items-center justify-center py-3 px-4 editWrapper overflow-y-auto">
          <div className="bg-white shadow-lg rounded-lg px-8 py-6 editinner">
            <h1 className="text-base sm:text-lg md:text-xl lg:text-2xl font-semibold text-gray-800 text-center mb-6">
              Edit User
            </h1>

            <div className="flex border-b border-gray-200 mb-6 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveSection("userInfo")}
                className={`px-4 py-2 text-sm font-medium whitespace-nowrap ${activeSection === "userInfo" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500"}`}
              >
                User Info
              </button>
              <button
                type="button"
                onClick={() => setActiveSection("cameraAccess")}
                className={`px-4 py-2 text-sm font-medium whitespace-nowrap ${activeSection === "cameraAccess" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500"}`}
              >
                Camera Access
              </button>
              <button
                type="button"
                onClick={() => setActiveSection("pageAccess")}
                className={`px-4 py-2 text-sm font-medium whitespace-nowrap ${activeSection === "pageAccess" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500"}`}
              >
                Page Access
              </button>
            </div>

            <form className="space-y-6">
              {activeSection === "userInfo" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 px-4 sm:px-6 lg:px-8">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Full Name
                      </label>
                      <input
                        className="mt-1 block w-full px-3 py-1 sm:py-1 md:py-1 lg:py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Email
                      </label>
                      <input
                        className="mt-1 block w-full px-3 py-1 sm:py-1 md:py-1 lg:py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Username
                      </label>
                      <input
                        className="mt-1 block w-full px-3 py-1 sm:py-1 md:py-1 lg:py-2 border border-gray-300 rounded-md bg-gray-100 cursor-not-allowed sm:text-sm"
                        type="text"
                        value={username || ""}
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 px-4 sm:px-6 lg:px-8">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          className="mt-1 block w-full px-3 py-1 sm:py-1 md:py-1 lg:py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          type={passwordVisible ? "text" : "password"}
                          value={password}
                          placeholder="Leave blank to keep current password"
                          onChange={(e) => setPassword(e.target.value)}
                        />
                        <span
                          className="absolute right-3 top-2 cursor-pointer text-gray-700"
                          onClick={togglePasswordVisibility}
                        >
                          {password && (passwordVisible ? <BiShow size={20} /> : <BiSolidHide size={20} />)}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Phone
                      </label>
                      <input
                        className="mt-1 block w-full px-3 py-1 sm:py-1 md:py-1 lg:py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Role Name
                      </label>
                      <select
                        className="mt-1 block w-full px-3 py-1 sm:py-1 md:py-1 lg:py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        value={rolename}
                        required
                        onChange={(e) => setRolename(e.target.value)}
                      >
                        <option value="">Choose here</option>
                        <option value="admin">Admin</option>
                        <option value="supervisor">Supervisor</option>
                        <option value="operator">Operator</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {activeSection === "cameraAccess" && (
                <div className="px-4 sm:px-6 lg:px-8">
                  <label className="block text-sm font-medium text-gray-700">
                    Select Cameras
                  </label>
                  <div className="mt-1">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Search cameras..."
                        value={cameraSearch}
                        onChange={(e) => setCameraSearch(e.target.value)}
                        className="flex-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      />
                      <button
                        type="button"
                        onClick={selectAllFilteredCameras}
                        className="px-3 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={clearFilteredCameras}
                        className="px-3 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-sm"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="mt-2 border border-gray-300 rounded-lg p-2 max-h-44 overflow-auto">
                      {filteredCameras.length === 0 ? (
                        <p className="text-sm text-gray-500">No cameras available</p>
                      ) : (
                        filteredCameras.map((cam) => (
                          <label
                            key={cam.name}
                            className="flex items-center gap-2 p-1 hover:bg-gray-50 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={selectedCameras.includes(cam.name)}
                              onChange={() => toggleCameraSelection(cam.name)}
                              className="h-4 w-4"
                            />
                            <span className="text-sm">{cam.name}</span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-gray-500 mt-2">Selected: {selectedCameras.length}</p>
                  <label className="mt-4 flex items-start gap-3 rounded-lg border border-gray-200 p-3">
                    <input
                      type="checkbox"
                      checked={ptzEnabled}
                      onChange={(e) => setPtzEnabled(e.target.checked)}
                      className="mt-1 h-4 w-4"
                    />
                    <span>
                      <span className="block text-sm font-medium text-gray-700">PTZ access</span>
                      <span className="block text-xs text-gray-500">
                        Allows PTZ/Image sidebar actions and fullscreen click-to-move.
                      </span>
                    </span>
                  </label>
                </div>
              )}

              {activeSection === "pageAccess" && (
                <div className="px-4 sm:px-6 lg:px-8">
                  <label className="block text-sm font-medium text-gray-700">
                    Select Pages
                  </label>
                  <div className="mt-1">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={selectAllPages}
                        className="px-3 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={clearAllPages}
                        className="px-3 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-sm"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="mt-2 border border-gray-300 rounded-lg p-2 max-h-44 overflow-auto">
                      {PAGE_ACCESS_OPTIONS.map((page) => (
                        <label
                          key={page.key}
                          className="flex items-center gap-2 p-1 hover:bg-gray-50 rounded"
                        >
                          <input
                            type="checkbox"
                            checked={selectedPages.includes(page.key)}
                            onChange={() => togglePageSelection(page.key)}
                            className="h-4 w-4"
                          />
                          <span className="text-sm">{page.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-gray-500 mt-2">Selected: {selectedPages.length}</p>
                </div>
              )}

              <div className="flex justify-center space-x-4">
                <button
                  className="bg-blue-600 text-white font-semibold py-1.5 px-4 rounded-md shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  type="submit"
                  onClick={editUser}
                >
                  Submit
                </button>
                <Link to="/Users">
                  <button
                    className="bg-gray-500 text-white font-semibold py-1.5 px-4 rounded-md shadow hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-400"
                    type="button"
                  >
                    Back
                  </button>
                </Link>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTab === "userRights" && <Messidata />}
    </>
  );
}

export default Usersedit;
