import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar";
import { HiUserAdd } from "react-icons/hi";
import { BiSolidHide, BiShow } from "react-icons/bi";
import { logActivity } from "../logActivity";
import "./NewUser.css";
import { CheckCircle, X } from "lucide-react";


function NewUser() {
  const apiUrl = localStorage.getItem("api");
  const url = apiUrl + "users/";
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [rolename, setRolename] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pass, setPass] = useState("");
  const [errors, setErrors] = useState({});
  const [successModel, setSuccessModel] = useState(false)
  const navigate = useNavigate()
  const [cameras, setCameras] = useState([]);
  const [selectedCameras, setSelectedCameras] = useState([]);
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
            // Some responses have `all_cameras`, others may have `all_cameras_group`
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
        console.log('Error fetching camera groups:', e);
      }
    }
    getCamerasList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCameraSelection = (name) => {
    setSelectedCameras((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const filteredCameras = cameras.filter((cam) =>
    cam.name.toLowerCase().includes(cameraSearch.trim().toLowerCase())
  );

  const selectAllFiltered = () => {
    const filteredNames = filteredCameras.map((c) => c.name);
    setSelectedCameras((prev) => {
      const set = new Set(prev);
      filteredNames.forEach((name) => set.add(name));
      return Array.from(set);
    });
  };

  const clearAllFiltered = () => {
    const filteredNames = new Set(filteredCameras.map((c) => c.name));
    setSelectedCameras((prev) => prev.filter((name) => !filteredNames.has(name)));
  };

  // useEffect(() => {
  //   axios
  //     .get(url)
  //     .then((response) => {
  //       console.log("Fetched Data:", response.data[0]);
  //     })
  //     .catch((err) => {
  //       console.error("Error fetching data:", err);
  //     });
  // }, []);

  const validateForm = () => {
    let formErrors = {};

    if (!name.trim()) {
      formErrors.name = "Full Name is required.";
    }

    if (email && !/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(email)) {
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
    } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      formErrors.username = "Username can only contain letters, numbers, and underscores.";
    }

    if (!pass.trim()) {
      formErrors.pass = "Password is required.";
    } else if (pass.length < 6) {
      formErrors.pass = "Password must be at least 6 characters long.";
    }

    // if (phone && !/^\d{10}$/.test(phone)) {
    //   formErrors.phone = "Phone number must be 10 digits.";
    // } else if (!phone.trim()) {
    //   formErrors.phone = "Phone number is required.";
    // }

    if (!rolename) {
      formErrors.rolename = "Role Name is required.";
    }

    setErrors(formErrors);
    return Object.keys(formErrors).length === 0; // No errors
  };

  function addUser(e) {
    e.preventDefault();

    if (!validateForm()) {
      return; // Stop if validation fails
    }

    const data = {
      username: username,
      fullname: name,
      password: pass,
      role_name: rolename,
      camera_access: selectedCameras.join(","),
    };
    console.log("Sending data:", data);
    axios
      .post(url, data)
      .then((response) => {
        if (response.status === 201 || response.status === 200) {
          logActivity(`User added: Username (${data.username})`);
          setSuccessModel(true)
          setTimeout(() => {
            navigate("/Users");
          }, 1000)
          // alert("User created successfully");
        }
      })
      .catch((err) => {
        console.log(err);
      });
  }

  const handleInputChange = (field, value) => {
    // Update the corresponding state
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

    // Remove the error for the current field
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
      <div className="newuserContainer flex items-center justify-center py-10 px-4 sm:px-6 lg:px-20 h-[84vh]   sm:h-auto overflow-y-auto">
        <div className="newuserinner xs:mt-0 mt-15 sm:mt-0 md:mt-0  lg:mt-0 bg-white shadow-lg rounded-lg p-8 w-full max-w-4xl sm:max-w-none">
          <div className="flex items-center mb-3 md:mb-5">
            <h2 className="text-lg sm:text-lg md:text-lg lg:text-2xl xl:text-3xl  font-bold text-gray-800">
              User Information
            </h2>
          </div>

          <form onSubmit={addUser} className="space-y-6">
            {/* First Row: Full Name, Email, Username */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {/* Full Name */}
              <div>
                <label
                  htmlFor="fullname"
                  className="block text-sm font-medium text-gray-700"
                >
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="fullname"
                  value={name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Enter full name"
                // required
                />
                {errors.name && (
                  <p className="text-red-500 text-sm">{errors.name}</p>
                )}
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700"
                >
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
                {errors.email && (
                  <p className="text-red-500 text-sm">{errors.email}</p>
                )}
              </div>

              {/* Username */}
              <div>
                <label
                  htmlFor="username"
                  className="block text-sm font-medium text-gray-700"
                >
                  Username <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) =>
                    handleInputChange("username", e.target.value)
                  }
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Enter username"
                // required
                />
                {errors.username && (
                  <p className="text-red-500 text-sm">{errors.username}</p>
                )}
              </div>
            </div>

            {/* Second Row: Password, Phone, Role Name */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700"
                >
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
                  // required
                  />
                  <span
                    className="absolute right-3 top-2 cursor-pointer text-grey-400"
                    onClick={togglePasswordVisibility}
                  >
                    {pass !== "" &&
                      (passwordVisible ? (
                        <BiShow size={20} />
                      ) : (
                        <BiSolidHide size={20} />
                      ))}
                  </span>
                  {errors.pass && (
                    <p className="text-red-500 text-sm">{errors.pass}</p>
                  )}
                </div>
              </div>

              {/* Phone */}
              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-700"
                >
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
                {errors.phone && (
                  <p className="text-red-500 text-sm">{errors.phone}</p>
                )}
              </div>

              {/* Role Name */}
              <div>
                <label
                  htmlFor="rolename"
                  className="block text-sm font-medium text-gray-700"
                >
                  Role Name <span className="text-red-500">*</span>
                </label>
                <select
                  id="rolename"
                  value={rolename}
                  onChange={(e) =>
                    handleInputChange("rolename", e.target.value)
                  }
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                // required
                >

                  <option value="">Select Role</option>
                  <option value="admin">admin</option>
                  <option value="supervisor">supervisor</option>
                  <option value="operator">Operator</option>
                  {/* <option value="ATMS Supervisor">ATMS Supervisor</option>
                  <option value="Authority Engineer">Authority Engineer</option>
                  <option value="CSO">CSO</option>
                  <option value="ECB Operator">ECB Operator</option>
                  <option value="Enforcement Team">Enforcement Team</option>
                  <option value="EPC Contractor">EPC Contractor</option>
                  <option value="NCCL Safety Team">NCCL Safety Team</option> */}
                </select>
                {errors.rolename && (
                  <p className="text-red-500 text-sm">{errors.rolename}</p>
                )}
              </div>
            </div>

            {/* Camera selection: show all cameras and allow multiple selection */}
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
                    onClick={selectAllFiltered}
                    className="px-3 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={clearAllFiltered}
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
            </div>

            {/* Submit Button */}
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
