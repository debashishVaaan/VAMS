import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { Link } from "react-router-dom";
import Navbar from "../Components/Navbar";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./VidsEdit.css";
import { MdOutlineCameraswitch } from "react-icons/md";
import { BiSolidHide, BiShow } from "react-icons/bi";
import { logActivity } from "../logActivity";

function VidsEdit() {
  const apiUrl = localStorage.getItem("api");
  // const apiUrl = "http://192.168.0.165:8000/";
  const url = apiUrl + "equipments/";
  const navigate = useNavigate();
  const location = useLocation();
  const [testData] = useState(location.state.data);

  // State for form fields
  const [device_name, setDeviceName] = useState(testData.device_name);
  const [originalDeviceName] = useState(testData.device_name); // Track the original device name
  const [password, setPassword] = useState(testData.password);
  const [ip_address, setIp] = useState(testData.ip_address);
  const [deviceId, setDeviceId] = useState(testData.device_id);
  const [latitude, setLatitude] = useState(testData.latitude);
  const [longitude, setLongitude] = useState(testData.longitude);
  const [storage_days, setStorage] = useState(testData.storage_days);
  // console.log(testData.device_id);
  const [passwordVisible, setPasswordVisible] = useState(false);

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

  const [recordingSchedule, setRecordingSchedule] = useState({
    mon: parseScheduleValue(testData.mon_rec),
    tue: parseScheduleValue(testData.tues_rec),
    wed: parseScheduleValue(testData.wed_rec),
    thu: parseScheduleValue(testData.thurs_rec),
    fri: parseScheduleValue(testData.fri_rec),
    sat: parseScheduleValue(testData.sat_rec),
    sun: parseScheduleValue(testData.sun_rec),
  });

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

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };
  const username = testData.username;

  // const formateActivityDate = (date) => {
  //   const year = date.getFullYear();
  //   const month = String(date.getMonth() + 1).padStart(2, "0"); // Add leading 0
  //   const day = String(date.getDate()).padStart(2, "0");
  //   const hours = String(date.getHours()).padStart(2, "0");
  //   const minutes = String(date.getMinutes()).padStart(2, "0");
  //   const seconds = String(date.getSeconds()).padStart(2, "0");

  //   return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
  // };

  // const now = new Date();
  // const formattedTime = formateActivityDate(now);

  // const logActivity = async (activity_action) => {
  //   const loggedInUser = localStorage.getItem("username"); // Assuming 'username' is stored in localStorage
  //   const activity = {
  //     loggedInUser: loggedInUser,
  //     activity_action,
  //     timestamp: formattedTime,
  //   };

  //   try {
  //     console.log(apiUrl + "api/log-activity/");
  //     const response = await fetch(apiUrl + "api/log-activity/", {
  //       method: "POST",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify(activity),
  //     });
  //     console.log(activity);

  //     if (!response.ok) {
  //       const errorDetails = await response.json();
  //       console.error("Failed to log activity:", errorDetails);
  //     } else {
  //       console.log("Activity logged successfully:", activity);
  //     }
  //   } catch (error) {
  //     console.error("Error logging activity:", error);
  //   }
  // };

  // Edit device info function
  function editUser(e) {
    e.preventDefault();

    // Check if the device name has been changed
    if (device_name !== originalDeviceName) {
      toast.error("Editing the device name is not allowed.");
      return;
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

    const data = {
      username,
      device_name,
      password,
      ip_address,
      latitude,
      longitude,
      device_category: "CAMERA",
      project: "VIDS",
      storage_days,
      device_id: deviceId,
      ...schedulePayload,
    };


    const changes = {};
    for (const key in data) {
      if (testData[key] !== data[key]) {
        changes[key] = {
          oldValue: testData[key],
          newValue: data[key],
        };
      }
    }
    axios
      .put(url, data)
      .then((response) => {
        // console.log("22", response);
        toast.success("Edited Successfully");
        if (Object.keys(changes).length > 0) {
          console.log("Detected Changes:", changes);
        }
        // Send the log activity with detailed changes
        logActivity(
          `Camera Updated: Changes - ${Object.keys(changes)
            .map(
              (key) =>
                `${key} (from "${changes[key].oldValue}" to "${changes[key].newValue}")`
            )
            .join(", ")}`
        );
        setTimeout(() => {
          navigate("/VidsList");
        }, 500);
      })
      .catch((err) => {
        console.log(err);
        toast.error("Edit Failed");
      });
  }

  return (
    <>
      <Navbar />
      <ToastContainer />
      <div>
        <header className="bg-white shadow">
          <div className="max-full mx-auto py-1 px-5">
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <MdOutlineCameraswitch className="inline text-xl" />
              Edit Camera
            </h1>
          </div>
        </header>
        <form
          className="bg-white shadow-md rounded-lg px-8 py-8 md:m-3 lg:m-6 editCameraWrapper"
          onSubmit={editUser}
        >
          <div className="flex flex-col md:flex-row justify-between mb-4">
            <div className="w-full md:w-1/2 md:pr-2">
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                Username
              </label>
              <input
                type="text"
                value={username}
                readOnly
                className="w-full bg-gray-200 text-gray-700 border border-gray-300 rounded-lg py-2 px-4 focus:outline-none focus:bg-gray-100"
              />
            </div>

            <div className="w-full md:w-1/2 md:pl-2">
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={passwordVisible ? "text" : "password"}
                  onChange={(e) => setPassword(e.target.value)}
                  value={password}
                  // readOnly
                  className="w-full bg-white text-gray-700 border border-gray-300 rounded-lg py-2 px-4 focus:outline-none focus:bg-gray-100"
                />
                <span
                  className="absolute right-3 top-2 cursor-pointer text-gray-700"
                  onClick={togglePasswordVisibility}
                >
                  {password &&
                    (passwordVisible ? (
                      <BiShow size={20} />
                    ) : (
                      <BiSolidHide size={20} />
                    ))}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between mb-4">
            <div className="w-full md:w-1/2 md:pr-2">
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                Device Name
              </label>
              <input
                type="text"
                onChange={(e) => setDeviceName(e.target.value)}
                value={device_name}
                className="w-full bg-gray-200 text-gray-700 border border-gray-300 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-400"
                readOnly
              />
            </div>

            <div className="w-full md:w-1/2 md:pl-2">
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                IP Address
              </label>
              <input
                type="text"
                onChange={(e) => setIp(e.target.value)}
                value={ip_address}
                required
                className="w-full bg-white text-gray-700 border border-gray-300 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between mb-4">
            <div className="w-full md:w-1/2 md:pl-0">
              <label
                htmlFor="password"
                className="block text-gray-700 text-sm font-semibold mb-2"
              >
                Device Id
              </label>
              <input
                type="text"
                name="deviceId"
                id="deviceId"
                value={deviceId}
                onChange={(e) => setDeviceId(parseInt(e.target.value))}
                // required
                className="w-full bg-white text-gray-700 border border-gray-300 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            <div className="w-full md:w-2/12 md:pl-2">
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                Storage Days
              </label>
              <input
                type="text"
                onChange={(e) => setStorage(e.target.value)}
                value={storage_days}
                required
                className="w-full bg-white text-gray-700 border border-gray-300 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            <div className="w-full md:w-2/12 md:pl-2">
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                Latitude
              </label>
              <input
                type="text"
                onChange={(e) => setLatitude(e.target.value)}
                value={latitude}
                required
                className="w-full bg-white text-gray-700 border border-gray-300 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            <div className="w-full md:w-2/12 md:pl-2">
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                Longitude
              </label>
              <input
                type="text"
                onChange={(e) => setLongitude(e.target.value)}
                value={longitude}
                required
                className="w-full bg-white text-gray-700 border border-gray-300 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>

          <div className="w-full pt-2">
            <h3 className="text-sm font-semibold text-gray-800 mb-2">Recording Schedule</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {scheduleDays.map((day) => {
                const dayState = recordingSchedule[day.key];
                const isCustom = dayState?.mode === "Custom";
                const mode = dayState?.mode || "True";
                return (
                  <div
                    key={day.key}
                    className="day-card p-3 bg-white rounded-lg border border-gray-100 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-gray-800">{day.label}</div>
                        <div className="text-xs text-gray-500">Recording</div>
                      </div>

                      <div className="segmented-control inline-flex rounded-md bg-gray-100 p-1">
                        <button
                          type="button"
                          onClick={() => updateSchedule(day.key, { mode: "True", from: "", to: "" })}
                          className={`px-3 py-1 rounded-md text-xs font-medium ${mode === "True" ? "bg-white text-green-700 shadow-sm" : "text-gray-700"}`}
                        >
                          Always
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSchedule(day.key, { mode: "False", from: "", to: "" })}
                          className={`px-3 py-1 rounded-md text-xs font-medium ${mode === "False" ? "bg-white text-gray-600 shadow-sm" : "text-gray-700"}`}
                        >
                          Off
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSchedule(day.key, { mode: "Custom" })}
                          className={`px-3 py-1 rounded-md text-xs font-medium ${mode === "Custom" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-700"}`}
                        >
                          Custom
                        </button>
                      </div>
                    </div>

                    {isCustom && (
                      <div className="mt-3 grid grid-cols-2 gap-2 items-end">
                        <div>
                          <label className="block text-xs font-medium text-gray-600">From</label>
                          <input
                            type="time"
                            value={dayState.from}
                            onChange={(e) => updateSchedule(day.key, { from: e.target.value })}
                            className="mt-1 block w-full rounded-md border border-gray-200 bg-gray-50 p-1 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600">To</label>
                          <input
                            type="time"
                            value={dayState.to}
                            onChange={(e) => updateSchedule(day.key, { to: e.target.value })}
                            className="mt-1 block w-full rounded-md border border-gray-200 bg-gray-50 p-1 text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="w-full md:pr-2 pt-3 flex item-center gap-3">
            <button
              type="submit"
              className="bg-green-600  py-1.5 h-max w-36 hover:bg-green-700 text-white font-semibold rounded-lg focus:outline-none focus:shadow-outline"
            >
              Submit
            </button>
            <Link to="/VidsList">
              <button
                type="button"
                className="bg-gray-500 w-36  hover:bg-gray-600 text-white font-semibold py-1.5 rounded-lg focus:outline-none focus:shadow-outline"
              >
                Back
              </button>
            </Link>
          </div>
          {/* </div> */}
        </form>
      </div>
    </>
  );
}

export default VidsEdit;

//...........................FINALLLL CODE.............................................................

// import React, { useEffect, useState } from 'react';
// import { useLocation } from 'react-router-dom';
// import axios from 'axios';
// import { Link } from 'react-router-dom';
// import Navbar from '../Components/Navbar';
// import { ToastContainer, toast } from 'react-toastify';
// import 'react-toastify/dist/ReactToastify.css';

// function VidsEdit() {
//   const apiUrl = localStorage.getItem('api');
//   const url = apiUrl + 'equipments/';

//   const location = useLocation();
//   const [testData, setTestData] = useState(location.state.data);

//   // State for form fields
//   const [device_name, setDeviceName] = useState(testData.device_name);
//   const [originalDeviceName] = useState(testData.device_name); // Track the original device name
//   const [password, setPassword] = useState(testData.password);
//   const [ip_address, setIp] = useState(testData.ip_address);
//   const [latitude, setLatitude] = useState(testData.latitude);
//   const [longitude, setLongitude] = useState(testData.longitude);
//   const [storage_days, setStorage] = useState(testData.storage_days);

//   const username = testData.username;

//   // Edit device info function
//   function editUser(e) {
//     e.preventDefault();

//     // Check if the device name has been changed
//     if (device_name !== originalDeviceName) {
//       toast.error('Editing the device name is not allowed.');
//       return;
//     }

//     const data = {
//       username,
//       device_name,
//       password,
//       ip_address,
//       latitude,
//       longitude,
//       device_category: 'CAMERA',
//       project: 'VIDS',
//       storage_days,
//     };

//     axios.put(url, data)
//       .then(response => {
//         console.log(response);
//         toast.success('Edited Successfully');
//       })
//       .catch(err => {
//         console.log(err);
//         toast.error('Edit Failed');
//       });
//   }

//   return (
//     <>
//       <Navbar/>
//       <ToastContainer />
//       <div>
//         <header className="bg-white shadow">
//           <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
//             <h1 className="text-3xl font-bold tracking-tight text-gray-900">Edit VIDS</h1>
//           </div>
//         </header>
//         <form className="vids-form" onSubmit={editUser}>
//           <br />
//           <div className="form-ele">
//             <label>Username </label>
//             <input type="text" value={username} readOnly className="form-ele-input" />
//           </div>
//           <div className="form-ele">
//             <label>Password</label>
//             <input type="password" onChange={(e) => setPassword(e.target.value)} value={password} readOnly className="form-ele-input" />
//           </div>
//           <div className="form-ele">
//             <label>Device Name </label>
//             <input type="text" onChange={(e) => setDeviceName(e.target.value)} value={device_name} className="form-ele-input" />
//           </div>
//           <div className="form-ele">
//             <label>IP Address</label>
//             <input type="text" onChange={(e) => setIp(e.target.value)} value={ip_address} required className="form-ele-input" />
//           </div>
//           <div className="form-ele">
//             <label>Storage Days</label>
//             <input type="text" onChange={(e) => setStorage(e.target.value)} value={storage_days} required className="form-ele-input" />
//           </div>
//           <div className="form-ele">
//             <label>Latitude</label>
//             <input type="text" onChange={(e) => setLatitude(e.target.value)} value={latitude} required className="form-ele-input" />
//           </div>
//           <div className="form-ele">
//             <label>Longitude</label>
//             <input type="text" onChange={(e) => setLongitude(e.target.value)} value={longitude} required className="form-ele-input" />
//           </div>
//           <div className="form-ele"></div>
//           <div className="vids-submit">
//             <input type="submit" />
//             <Link to="/VidsList">
//               <button className="back-button">Back</button>
//             </Link>
//           </div>
//         </form>
//       </div>
//     </>
//   );
// }

// export default VidsEdit;
