import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { Link } from "react-router-dom";
import UserRights from "./UserRights";
import "../UserRoles/Usersedit.css";
import { FaUsersRectangle } from "react-icons/fa6";
import { BiSolidHide, BiShow } from "react-icons/bi";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { logActivity } from "../logActivity";
import Messidata from "../messidata";

function Usersedit() {
  const apiUrl = localStorage.getItem("api");
  const url = apiUrl + "users/";
  // const url = "http://192.168.0.165:8000/equipments";

  const location = useLocation();
  const navigate = useNavigate();
  const [testData, setTestData] = useState(location.state.data);
  const username = testData.username;
  const [name, setName] = useState(testData.fullname);
  const [rolename, setRolename] = useState(testData.role_name);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState(testData.password);

  // State to control active tab
  const [activeTab, setActiveTab] = useState("editUser");
  const [passwordVisible, setPasswordVisible] = useState(false);

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };



  function editUser(e) {
    e.preventDefault();

    const data = {
      password: address,
      username: username,
      fullname: name,
      role_name: rolename,
    };
    console.log("before", data);
    axios.get(url).then((response) => {
      console.log("feth", response.data);
    });
    // Calculate changes
    const changes = {};
    for (const key in data) {
      if (testData[key] !== data[key]) {
        changes[key] = {
          oldValue: testData[key],
          newValue: data[key],
        };
      }
    }

    console.log("Detected Changes:", changes); // Debugging changes

    axios
      .put(url, data)
      .then((response) => {
        console.log("put", data);
        console.log("response", response);


        if (response.status === 201 || response.status === 200) {
          toast.success("User Edit successful");
          // If there are changes, log them
          if (Object.keys(changes).length > 0) {
            console.log("Detected Changes:", changes);

            // Send the log activity with detailed changes
            logActivity(
              `User Updated: Changes - ${Object.keys(changes)
                .map(
                  (key) =>
                    `${key} (from "${changes[key].oldValue}" to "${changes[key].newValue}")`
                )
                .join(", ")}`
            );
          }
          navigate("/Users");
        }
      })
      .catch((err) => {
        console.log(err);
      });
  }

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
      {/* Tab Buttons */}
      <div className="flex border-b border-gray-300 items-center">
        <button
          onClick={() => setActiveTab("editUser")}
          className={`py-2 px-4 focus:outline-none ${activeTab === "editUser"
            ? "border-b-2 border-blue-500 text-blue-500"
            : "text-gray-500"
            }`}
        >
          User Edit
        </button>
        <button
          onClick={() => setActiveTab("userRights")}
          className={`py-2 px-4 focus:outline-none ${activeTab === "userRights"
            ? "border-b-2 border-blue-500 text-blue-500"
            : "text-gray-500"
            }`}
        >
          User Rights
        </button>
      </div>
      {/* Conditional Rendering Based on Active Tab */}
      {activeTab === "editUser" && (
        <div className="bg-gray-100 flex items-center justify-center py-3 px-4 editWrapper overflow-y-auto">
          <div className="bg-white shadow-lg rounded-lg px-8 py-6 editinner">
            <h1 className="text-base sm:text-lg md:text-xl lg:text-2xl font-semibold text-gray-800 text-center mb-6">
              Edit User
            </h1>
            <form className="space-y-6">
              {/* First Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 px-4 sm:px-6 lg:px-8 ">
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
                    value={username}
                    readOnly
                  />
                </div>
              </div>

              {/* Second Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 px-4 sm:px-6 lg:px-8">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      className="mt-1 block w-full px-3 py-1 sm:py-1 md:py-1 lg:py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      type={passwordVisible ? "text" : "password"}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                    <span
                      className="absolute right-3 top-2 cursor-pointer text-gray-700"
                      onClick={togglePasswordVisibility}
                    >
                      {address &&
                        (passwordVisible ? (
                          <BiShow size={20} />
                        ) : (
                          <BiSolidHide size={20} />
                        ))}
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
                    {/* <option value="ATMS Supervisor">ATMS Supervisor</option>
                    <option value="Authority Engineer">
                      Authority Engineer
                    </option>
                    <option value="CSO">CSO</option>
                    <option value="ECB Operator">ECB Operator</option>
                    <option value="Enforcement Team">Enforcement Team</option>
                    <option value="EPC Contractor">EPC Contractor</option>
                    <option value="NCCL Safety Team">NCCL Safety Team</option> */}
                  </select>
                </div>
              </div>

              {/* Buttons */}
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
      {/* Render UserRights component when the tab is active */}
    </>
  );
}

export default Usersedit;
