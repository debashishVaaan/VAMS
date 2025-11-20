import React, { useState } from "react";
import Navbar from "../Components/Navbar";
import axios from "axios";
import LoadingOverlay from "./AddLoadingOverlay";
import SuccessOverlay from "./AddSuccessOverlay";
import { AiOutlineVideoCameraAdd } from "react-icons/ai";
import { Link } from "react-router-dom";
import "./AddCamera.css";
import { BiSolidHide, BiShow } from "react-icons/bi";
import { format } from "date-fns";
import { logActivity } from "../logActivity";


export default function AddCamera() {
  const apiUrl = localStorage.getItem("api");
  // const apiUrl = "http://192.168.0.165:8000/";
  const nodeApi = localStorage.getItem("ws");
  const url = apiUrl + "equipments/";

  const [cameraName, setCamera] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [camIP, setCamIP] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [device_category, setDeviceCategory] = useState("CAMERA");
  const [project, setProject] = useState("VIDS");
  const [storage_days, setStorage] = useState(null);
  const [group_name, setGroup_name] = useState(null);
  const [device_id, setDevice_id] = useState(null);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);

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

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };
  function sendCamera(e) {
    e.preventDefault();
    setLoading(true);
    const data = {
      // loggedInUser: loggedInUser,
      device_name: cameraName,
      username: username,
      password: password,
      ip_address: camIP,
      latitude: latitude,
      longitude: longitude,
      device_category: device_category,
      project: project,
      storage_days: storage_days,
      group_name: group_name,
      device_id: device_id,
    };

    if (cameraName.includes(" ")) {
      setLoading(false);
      alert("Device Name must not contain spaces");
      return;
    }
    console.log("Sending JSON Packet:", data);
    axios
      .post(url, data)
      .then((response) => {
        console.log("hhh", response);
        setLoading(false);
        setSuccessMessage(response.data.message);
        if (response.data.message === "Camera added successfully") {
          console.log(`Camera added with IP address: (${data.ip_address})`);
          console.log(response.data)
          axios.get(url).then(res => {

            let camdatalist = res.data
            let cam = camdatalist[camdatalist.length - 1]

            axios
              .post(nodeApi + 'stream' + (cam.device_id % 5) + "/cameraAdded", { data: cam })
              .then((res) => {
                console.log("cameraAdded at port " + (cam.device_id) % 5);
              })
              .catch((err) => {
                console.log(err);
              });
          })
          logActivity(`Camera added with IP address: (${data.ip_address})`);
          // console.log("detail", activityData);

        }

        setTimeout(() => {
          setSuccessMessage("");
        }, 3000);
      })
      .catch((err) => {
        setLoading(false);
        console.log(err);
      });
  }

  return (
    <>
      {/* <Navbar /> */}
      <header className="bg-white shadow">
        <div className="max-full mx-auto py-1 px-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <AiOutlineVideoCameraAdd className="inline" />
            Add Camera
          </h1>
        </div>
      </header>
      <div className="min-h-screen flex flex-col">
        <main className="addCameraWrap flex justify-center items-center bg-gray-100 p-5 2xl:py-10 overflow-y-auto">
          <div className="addCamera flex flex-col bg-white rounded-lg shadow-lg w-full lg:w-4/5 2xl:w-11/12 sm:w-full py-5 2xl:py-10 px-10 2xl:px-20 ">
            <div className="flex items-center mb-3 md:mb-5 2xl:mb-10">
              <h2 className="text-lg sm:text-lg md:text-lg lg:text-xl xl:text-2xl 2xl:text-6xl  font-bold text-gray-800">
                Camera Information
              </h2>
            </div>

            <form
              id="add-camera-form"
              className="flex-grow grid grid-cols-1 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-3 2xl:gap-10 "
              onSubmit={sendCamera}
            >
              <div>
                <label
                  htmlFor="device-name"
                  className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  Device Name
                </label>
                <input
                  type="text"
                  name="device-name"
                  id="device-name"
                  value={cameraName}
                  onChange={(e) => setCamera(e.target.value)}
                  required
                  className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1   shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                />
              </div>

              <div>
                <label
                  htmlFor="username"
                  className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  Onvif Username
                </label>
                <input
                  type="text"
                  name="username"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1  shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  Onvif Password
                </label>
                <div className="relative">
                  <input
                    type={passwordVisible ? "text" : "password"}
                    name="password"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1  shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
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
              <div>
                <label
                  htmlFor="ip_address"
                  className="text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  IP Link
                </label>
                <input
                  id="ip_address"
                  name="ip_address"
                  type="text"
                  value={camIP}
                  onChange={(e) => setCamIP(e.target.value)}
                  required
                  className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1  shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                />
              </div>

              <div>
                <label
                  htmlFor="device_category"
                  className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  Camera Group
                </label>
                <select
                  id="group_name"
                  name="group_name"
                  value={group_name}
                  onChange={(e) =>
                    setGroup_name(
                      e.target.value === "null" ? null : e.target.value
                    )
                  }
                  required
                  className="text-sm 2xl:text-3xl mt-1 md:!text-sm 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-2 shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                >
                  <option value="CAMERA" className="hidden">
                    Select Group
                  </option>
                  <option value="null">None</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  Device Id
                </label>
                <input
                  type="number"
                  name="device_id"
                  id="device_id"
                  value={device_id}
                  onChange={(e) => setDevice_id(parseInt(e.target.value))}
                  // required
                  className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1  shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                />
              </div>
              <div>
                <label
                  htmlFor="storage_days"
                  className="block text-sm font-medium text-gray-700"
                >
                  Storage Days
                </label>
                <input
                  type="number"
                  name="storage_days"
                  id="storage_days"
                  value={storage_days}
                  onChange={(e) => setStorage(parseInt(e.target.value))}
                  required
                  className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1  shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                />
              </div>
              <div>
                <label
                  htmlFor="device_category"
                  className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  Device Category
                </label>
                <select
                  id="device_category"
                  name="device_category"
                  value={device_category}
                  onChange={(e) => setDeviceCategory(e.target.value)}
                  required
                  className="text-sm 2xl:text-3xl mt-1 md:!text-sm 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-2 shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                >
                  <option value="CAMERA">CAMERA</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="latitude"
                  className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  Latitude
                </label>
                <input
                  type="number"
                  name="latitude"
                  id="latitude"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  required
                  className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1  shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                />
              </div>

              <div>
                <label
                  htmlFor="longitude"
                  className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  Longitude
                </label>
                <input
                  type="number"
                  name="longitude"
                  id="longitude"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  required
                  className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1  shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                />
              </div>

              <div className="hidden">
                <label
                  htmlFor="project"
                  className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                >
                  Project
                </label>
                <select
                  id="project"
                  name="project"
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                  required
                  className="mt-1 2xl:mt-4 text-sm md:!text-sm 2xl:text-3xl  block w-full rounded-lg border border-gray-300 p-2 shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                >
                  <option value="VIDS">VIDS</option>
                </select>
              </div>
            </form>
            <div className="flex pt-5 gap-3">
              <button
                type="submit"
                form="add-camera-form"
                className="inline-flex w-40 md:w-32 2xl:w-72 items-center justify-center rounded-md bg-green-600 px-3 py-1 md:text-sm 2xl:text-xl text-white font-semibold hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
              >
                Add Camera
              </button>
              <Link to="/VidsList">
                <button className="inline-flex items-center justify-center rounded-md bg-gray-600 p-3 md:text-sm 2xl:text-xl text-white font-semibold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2">
                  Back
                </button>
              </Link>
            </div>
          </div>
        </main>
        {loading && <LoadingOverlay message="Loading..." />}
        {successMessage && <SuccessOverlay message={successMessage} />}
      </div>
    </>
  );
}
