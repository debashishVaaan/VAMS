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
      mon_rec: "True",
      tues_rec: "True",
      wed_rec: "True",
      thurs_rec: "True",
      fri_rec: "14:35-16:10",
      sat_rec: "True",
      sun_rec: "True"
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
