import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar";
import { HiUserAdd } from "react-icons/hi";
import { BiSolidHide, BiShow } from "react-icons/bi";
import { CheckCircle } from "lucide-react";
import { logActivity } from "../logActivity";
import {
  PAGE_ACCESS_OPTIONS,
  applyPtzAccessFlag,
  serializePageAccess,
} from "../pageAccess";
import "./NewUser.css";

function NewUser() {
  const apiUrl = localStorage.getItem("api");
  const url = apiUrl + "users/";
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("userInfo");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [rolename, setRolename] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pass, setPass] = useState("");
  const [errors, setErrors] = useState({});
  const [successModel, setSuccessModel] = useState(false);
  const [cameras, setCameras] = useState([]);
  const [selectedCameras, setSelectedCameras] = useState([]);
  const [selectedPages, setSelectedPages] = useState([]);
  const [ptzEnabled, setPtzEnabled] = useState(true);
  const [cameraSearch, setCameraSearch] = useState("");

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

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

  const validateForm = () => {
    const formErrors = {};

    if (!name.trim()) {
      formErrors.name = "Full Name is required.";
    } else if (name.trim().length > 50) {
      formErrors.name = "Full Name must be 50 characters or fewer.";
    }

    if (email && !/^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/.test(email)) {
      formErrors.email = "Invalid email format.";
    } else if (!email.trim()) {
      formErrors.email = "email is required.";
    }

    if (!phone.trim()) {
      formErrors.phone = "Phone number is required.";
    } else if (!/^\d{10}$/.test(phone)) {
      formErrors.phone = "Phone number must be 10 digits.";
    }

    if (!username.trim()) {
      formErrors.username = "Username is required.";
    } else if (username.length < 4) {
      formErrors.username = "Username must be at least 4 characters long.";
    } else if (username.length > 20) {
      formErrors.username = "Username must be 20 characters or fewer.";
    } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      formErrors.username = "Username can only contain letters, numbers, and underscores.";
    }

    if (!pass.trim()) {
      formErrors.pass = "Password is required.";
    } else if (pass.length < 6) {
      formErrors.pass = "Password must be at least 6 characters long.";
    }

    if (!rolename) {
      formErrors.rolename = "Role Name is required.";
    }

    setErrors(formErrors);
    return Object.keys(formErrors).length === 0;
  };

  const applyBackendErrors = (backendErrors) => {
    if (!backendErrors || typeof backendErrors !== "object") {
      return;
    }

    const nextErrors = {};

    if (backendErrors.fullname) {
      nextErrors.name = Array.isArray(backendErrors.fullname)
        ? backendErrors.fullname[0]
        : backendErrors.fullname;
    }

    if (backendErrors.username) {
      nextErrors.username = Array.isArray(backendErrors.username)
        ? backendErrors.username[0]
        : backendErrors.username;
    }

    if (backendErrors.password) {
      nextErrors.pass = Array.isArray(backendErrors.password)
        ? backendErrors.password[0]
        : backendErrors.password;
    }

    if (backendErrors.role_name) {
      nextErrors.rolename = Array.isArray(backendErrors.role_name)
        ? backendErrors.role_name[0]
        : backendErrors.role_name;
    }

    if (backendErrors.detail || backendErrors.error) {
      nextErrors.form = backendErrors.detail || backendErrors.error;
    }

    setErrors(nextErrors);
  };

  const addUser = (event) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    const data = {
      username,
      fullname: name,
      password: pass,
      role_name: rolename,
      camera_access: selectedCameras.join(","),
      page_access: serializePageAccess(applyPtzAccessFlag(selectedPages, ptzEnabled)),
    };

    axios
      .post(url, data)
      .then((response) => {
        if (response.status === 201 || response.status === 200) {
          logActivity(`User added: Username (${data.username})`);
          setSuccessModel(true);
          setTimeout(() => {
            navigate("/Users");
          }, 1000);
        }
      })
      .catch((err) => {
        applyBackendErrors(err?.response?.data);
        console.log("Create user failed:", err?.response?.data || err);
        console.log(err);
      });
  };

  const handleInputChange = (field, value) => {
    switch (field) {
      case "name":
        setName(value);
        break;
      case "email":
        setEmail(value);
        break;
      case "username":
        setUsername(value);
        break;
      case "pass":
        setPass(value);
        break;
      case "phone":
        setPhone(value);
        break;
      case "rolename":
        setRolename(value);
        break;
      default:
        break;
    }

    setErrors((prevErrors) => ({
      ...prevErrors,
      [field]: "",
    }));
  };

  return (
    <>
      {successModel && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm z-50">
          <div className="bg-white p-6 rounded-2xl shadow-lg w-96 max-w-[80%] text-center animate-fadeIn">
            <CheckCircle className="w-14 h-14 text-green-500 mx-auto" />
            <h2 className="text-xl font-semibold text-gray-800 mt-4">
              User Created Successfully!
            </h2>
            <p className="text-gray-600 mt-2">
              The user has been added successfully.
            </p>
            <button
              onClick={() => setSuccessModel(false)}
              className="mt-4 px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-all duration-300"
            >
              Okay
            </button>
          </div>
        </div>
      )}

      <Navbar />
      <header className="bg-white shadow">
        <div className="mx-auto py-1 px-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <HiUserAdd className="inline text-xl" />
            Add User
          </h1>
        </div>
      </header>

      <div className="newuserContainer flex items-center justify-center py-10 px-4 sm:px-6 lg:px-20 h-[84vh] sm:h-auto overflow-y-auto">
        <div className="newuserinner xs:mt-0 mt-15 sm:mt-0 md:mt-0 lg:mt-0 bg-white shadow-lg rounded-lg p-8 w-full max-w-4xl sm:max-w-none">
          <div className="flex items-center mb-3 md:mb-5">
            <h2 className="text-lg sm:text-lg md:text-lg lg:text-2xl xl:text-3xl font-bold text-gray-800">
              User Information
            </h2>
          </div>

          <div className="flex border-b border-gray-200 mb-6 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("userInfo")}
              className={`px-4 py-2 text-sm font-medium whitespace-nowrap ${activeTab === "userInfo" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500"}`}
            >
              User Info
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("cameraAccess")}
              className={`px-4 py-2 text-sm font-medium whitespace-nowrap ${activeTab === "cameraAccess" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500"}`}
            >
              Camera Access
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("pageAccess")}
              className={`px-4 py-2 text-sm font-medium whitespace-nowrap ${activeTab === "pageAccess" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500"}`}
            >
              Page Access
            </button>
          </div>

          <form onSubmit={addUser} className="space-y-6">
            {errors.form && (
              <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errors.form}
              </div>
            )}
            {activeTab === "userInfo" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label htmlFor="fullname" className="block text-sm font-medium text-gray-700">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="fullname"
                      value={name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      maxLength={50}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      placeholder="Enter full name"
                    />
                    {errors.name && <p className="text-red-500 text-sm">{errors.name}</p>}
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                      Email
                    </label>
                    <input
                      type="text"
                      id="email"
                      value={email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      placeholder="Enter email"
                    />
                    {errors.email && <p className="text-red-500 text-sm">{errors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                      Username <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="username"
                      value={username}
                      onChange={(e) => handleInputChange("username", e.target.value)}
                      maxLength={20}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      placeholder="Enter username"
                    />
                    {errors.username && <p className="text-red-500 text-sm">{errors.username}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={passwordVisible ? "text" : "password"}
                        id="password"
                        value={pass}
                        onChange={(e) => handleInputChange("pass", e.target.value)}
                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        placeholder="Enter password"
                      />
                      <span
                        className="absolute right-3 top-2 cursor-pointer text-grey-400"
                        onClick={togglePasswordVisibility}
                      >
                        {pass !== "" && (passwordVisible ? <BiShow size={20} /> : <BiSolidHide size={20} />)}
                      </span>
                      {errors.pass && <p className="text-red-500 text-sm">{errors.pass}</p>}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                      Phone
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      value={phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      placeholder="Enter phone number"
                    />
                    {errors.phone && <p className="text-red-500 text-sm">{errors.phone}</p>}
                  </div>

                  <div>
                    <label htmlFor="rolename" className="block text-sm font-medium text-gray-700">
                      Role Name <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="rolename"
                      value={rolename}
                      onChange={(e) => handleInputChange("rolename", e.target.value)}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    >
                      <option value="">Select Role</option>
                      <option value="admin">admin</option>
                      <option value="supervisor">supervisor</option>
                      <option value="operator">Operator</option>
                    </select>
                    {errors.rolename && <p className="text-red-500 text-sm">{errors.rolename}</p>}
                  </div>
                </div>
              </>
            )}

            {activeTab === "cameraAccess" && (
              <div>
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

            {activeTab === "pageAccess" && (
              <div>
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

            <div className="flex gap-3 items-center">
              <button
                type="submit"
                className="bg-customBlue text-white px-4 py-2 rounded-md hover:bg-slate-800 focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Create User
              </button>
              <Link to="/Users">
                <button
                  type="button"
                  className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 border border-gray-300"
                >
                  Back
                </button>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default NewUser;
