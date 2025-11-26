import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCogs,
  faPencilSquare,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import "./VidsList.css";
import "./paginationvidslist.css";
import { usePagination, DOTS } from "./usePagination";
import { useNavigate, useSearchParams } from "react-router-dom";
import { GiCctvCamera } from "react-icons/gi";
import { ToastContainer, toast } from "react-toastify"; // Import Toast components
import "react-toastify/dist/ReactToastify.css";
import { logActivity } from "../logActivity";
import { usePermission } from "../PermissionContext";


const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};



function VidsList() {
  const { hasPermission } = usePermission();
  const [tableData, setData] = useState([]);
  const [tableInfo, setInfo] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const apiUrl = localStorage.getItem("api");
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "Settings";


  // const apiUrl = "http://192.168.0.165:8000/";

  const apiNode = localStorage.getItem("api_node");

  const navigate = useNavigate();
  const loginUserRole = localStorage.getItem("role");

  const handleTabSwitch = (tabName) => {
    setSearchParams({ tab: tabName }); // Update query param
  };

  const getData = async () => {
    try {
      const { data } = await axios.get(apiUrl + `equipments/`);
      data.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      setData(data);
      console.log("Cameras: ", data);

    } catch (error) {
      if (error.response) {
        console.error("Server error. Please try again later.");
      } else if (error.request) {
        console.error('Caught error:", error.message');
      } else {
        console.error("An unknown error occurred. Please try again.");
      }
    }
  };

  const getInfo = async () => {
    try {
      const { data } = await axios.get(apiUrl + `cameras_info/`);
      // data.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      setInfo(data);
      console.log("Cameras: ", data);

    } catch (error) {
      if (error.response) {
        console.error("Server error. Please try again later.");
      } else if (error.request) {
        console.error('Caught error:", error.message');
      } else {
        console.error("An unknown error occurred. Please try again.");
      }
    }
  };

  useEffect(() => {
    getData();
    getInfo();
  }, [activeTab]);

  const handleNewCam = (moduleName, activityName) => {
    if (!hasPermission(moduleName, activityName)) {
      toast.error(`You do not have permission for ${activityName} in ${moduleName}`);
      return;
    }
    navigate("/AddCamera");
  };

  const handleEditCamera = (moduleName, activityName) => {
    if (!hasPermission(moduleName, activityName)) {
      toast.error(`You do not have permission for ${activityName} in ${moduleName}`);
      return;
    }
  };

  const deleteUser = async (data) => {
    if (!hasPermission("camera", "delete")) {
      toast.error(`You do not have permission for delete camera devices`);
      return;
    }

    //   const confirmMessage = "Are you sure you want to delete?";
    //   if (window.confirm(confirmMessage)) {

    try {
      const response = await axios.delete(apiUrl + `equipments/`, {
        data: data,
      });
      if (response.status === 200) {
        setData((prevData) =>
          prevData.filter((item) => item.device_name !== data.device_name)
        );
        logActivity(`Camera Deleted with IP ${data.ip_address}`);
        axios.post(apiNode + 'stream' + (data.device_id % 5) + "/cameraDeleted", { data: data }).then(res => { console.log(res) }).catch(err => { console.log(err) });
        const event = new CustomEvent("cameraDeleted", { detail: data });
        document.dispatchEvent(event);
      }
    } catch (err) {
      console.error(err);
    }
    //   }

  };

  const totalCount = tableData.length;
  const paginationRange = usePagination({
    totalCount,
    pageSize,
    currentPage,
    siblingCount: 1,
  });

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };


  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentData = tableData.slice(startIndex, endIndex);
  const currentInfo = tableInfo.slice(startIndex, endIndex)

  return (
    <>
      <ToastContainer />
      <header className="bg-white shadow">
        <div className="max-full mx-auto py-1 px-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <GiCctvCamera className="inline text-xl" />
            Camera List
          </h1>
        </div>
      </header>

      <div className="flex border-b border-gray-300 items-center">
        <button
          onClick={() => handleTabSwitch("Info")}
          className={`py-2 px-4 focus:outline-none ${activeTab === "Info"
            ? "border-b-2 border-blue-500 text-blue-500"
            : "text-gray-500"
            }`}
        >
          Info
        </button>
        <button
          onClick={() => handleTabSwitch("Settings")}
          className={`py-2 px-4 focus:outline-none ${activeTab === "Settings"
            ? "border-b-2 border-blue-500 text-blue-500"
            : "text-gray-500"
            }`}
        >
          Settings
        </button>
      </div>

      {
        activeTab == 'Settings' ?
          <div className="vids-page-table-wrapper">
            <div className="vids-page-header w-full flex items-center justify-end">
              {/* <Link to="/AddCamera" className="add-camera-button"> */}
              <button className="add-camera-button" onClick={() => handleNewCam("camera", "add")}>
                <FontAwesomeIcon icon={faPlus} /> New Camera
              </button>
            </div>

            <table className="vids-page-fl-table">
              <thead>
                <tr>
                  <th>S.N</th>
                  <th>Device Name</th>
                  <th>User Name</th>
                  <th>Password</th>
                  <th>IP</th>
                  {/* <th>Created At</th> */}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentData.map((data, index) => (
                  <tr className="vids-page-trtable" key={index}>
                    <td>{startIndex + index + 1}</td>
                    <td>{data.device_name}</td>
                    <td>{data.username}</td>
                    <td>{data.password}</td>
                    <td>{data.ip_address}</td>
                    {/* <td>{formatDate(data.created_at)}</td> */}
                    <td>
                      <Link
                        className="vids-page-edit-td"
                        to={!hasPermission("camera", "edit") ? "#" : "/VidsEdit"}
                        state={{ data }}
                        onClick={(e) => handleEditCamera("camera", "edit")}
                      >
                        <FontAwesomeIcon icon={faPencilSquare} size="1x" />
                      </Link>
                      <button
                        className="vids-page-delete-td"
                        onClick={() => deleteUser(data)}
                      // disabled={!hasPermission("camera", "delete")}
                      >
                        <FontAwesomeIcon icon={faTrash} size="1x" />
                      </button>
                      <Link
                        className="vids-page-edit-td"
                        to="/cameraConfig"
                        state={{ data }}
                      >
                        <FontAwesomeIcon icon={faCogs} size="1x" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="md:hidden">
              {currentData.map((data, index) => (
                <div
                  key={index}
                  className="bg-white shadow-md p-4 mb-4 border rounded-lg user-card"
                >
                  <div className="user-card-item">
                    <span className="data-label">S.N:</span>
                    <span className="data-label-data">
                      {startIndex + index + 1}
                    </span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">Device Name:</span>
                    <span className="data-label-data">{data.device_name}</span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">User Name:</span>
                    <span className="data-label-data">{data.username}</span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">Password:</span>
                    <span className="data-label-data">{data.password}</span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">IP:</span>
                    <span className="data-label-data">{data.ip_address}</span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">Created At:</span>
                    <span className="data-label-data">
                      {formatDate(data.created_at)}
                    </span>
                  </div>

                  <div className="user-card-item actions">
                    <div className="tooltip-wrapper inline-block">
                      <Link
                        className="users-page-edit-td"
                        to="/VidsEdit"
                        state={{ data }}
                        onClick={(e) => {
                          if (!handleEditCamera(data)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <FontAwesomeIcon icon={faPencilSquare} />
                        <span className="tooltip-text">Edit</span>
                      </Link>
                    </div>
                    <div className="tooltip-wrapper inline-block ml-2">
                      <button
                        className="users-page-edit-td-delete"
                        onClick={() => deleteUser(data)}
                      >
                        <FontAwesomeIcon icon={faTrash} />
                        <span className="tooltip-text">Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="vids-page-pagination-container">
              <button
                className={`vids-page-pagination-item ${currentPage === 1 ? "disabled" : ""
                  }`}
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                &lt;
              </button>
              {paginationRange &&
                paginationRange.map((page) => {
                  if (page === DOTS) {
                    return (
                      <span className="vids-page-pagination-item dots" key={page}>
                        &#8230;
                      </span>
                    );
                  }

                  return (
                    <button
                      key={page}
                      className={`vids-page-pagination-item ${currentPage === page ? "active" : ""
                        }`}
                      onClick={() => handlePageChange(page)}
                    >
                      {page}
                    </button>
                  );
                })}
              <button
                className={`vids-page-pagination-item ${currentPage === Math.ceil(totalCount / pageSize) ? "disabled" : ""
                  }`}
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === Math.ceil(totalCount / pageSize)}
              >
                &gt;
              </button>
            </div>
          </div >
          :
          <div className="vids-page-table-wrapper">

            <table className="vids-page-fl-table">
              <thead>
                <tr>
                  <th>S.N</th>
                  <th>IP</th>
                  <th>Manufacturer</th>
                  <th>Model</th>
                  <th>MAC</th>
                  <th>Resolution</th>
                  <th>Codec</th>
                  <th>Frame-rate</th>
                  <th>Bitrate</th>
                  {/* <th>Created At</th> */}
                </tr>
              </thead>
              <tbody>
                {currentInfo.map((data, index) => (
                  <tr className="vids-page-trtable" key={index}>
                    <td>{startIndex + index + 1}</td>
                    <td>{data.ip_address}</td>
                    <td>{data.manufacturer}</td>
                    <td>{data.cam_model}</td>
                    <td>{data.mac_address}</td>
                    <td>{data.resolution}</td>
                    <td>{data.codec}</td>
                    <td>{data.frame_rate}</td>
                    <td>{data.bitrate}</td>

                    {/* <td>{formatDate(data.created_at)}</td> */}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="md:hidden">
              {currentInfo.map((data, index) => (
                <div
                  key={index}
                  className="bg-white shadow-md p-4 mb-4 border rounded-lg user-card"
                >
                  <div className="user-card-item">
                    <span className="data-label">S.N:</span>
                    <span className="data-label-data">
                      {startIndex + index + 1}
                    </span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">Device Name:</span>
                    <span className="data-label-data">{data.device_name}</span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">User Name:</span>
                    <span className="data-label-data">{data.username}</span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">Password:</span>
                    <span className="data-label-data">{data.password}</span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">IP:</span>
                    <span className="data-label-data">{data.ip_address}</span>
                  </div>
                  <div className="user-card-item">
                    <span className="data-label">Created At:</span>
                    <span className="data-label-data">
                      {formatDate(data.created_at)}
                    </span>
                  </div>

                  <div className="user-card-item actions">
                    <div className="tooltip-wrapper inline-block">
                      <Link
                        className="users-page-edit-td"
                        to="/VidsEdit"
                        state={{ data }}
                        onClick={(e) => {
                          if (!handleEditCamera(data)) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <FontAwesomeIcon icon={faPencilSquare} />
                        <span className="tooltip-text">Edit</span>
                      </Link>
                    </div>
                    <div className="tooltip-wrapper inline-block ml-2">
                      <button
                        className="users-page-edit-td-delete"
                        onClick={() => deleteUser(data)}
                      >
                        <FontAwesomeIcon icon={faTrash} />
                        <span className="tooltip-text">Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="vids-page-pagination-container">
              <button
                className={`vids-page-pagination-item ${currentPage === 1 ? "disabled" : ""
                  }`}
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                &lt;
              </button>
              {paginationRange &&
                paginationRange.map((page) => {
                  if (page === DOTS) {
                    return (
                      <span className="vids-page-pagination-item dots" key={page}>
                        &#8230;
                      </span>
                    );
                  }

                  return (
                    <button
                      key={page}
                      className={`vids-page-pagination-item ${currentPage === page ? "active" : ""
                        }`}
                      onClick={() => handlePageChange(page)}
                    >
                      {page}
                    </button>
                  );
                })}
              <button
                className={`vids-page-pagination-item ${currentPage === Math.ceil(totalCount / pageSize) ? "disabled" : ""
                  }`}
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === Math.ceil(totalCount / pageSize)}
              >
                &gt;
              </button>
            </div>
          </div >
      }
    </>
  );
}

export default VidsList;

// import React, { useEffect, useState, useContext, useRef } from "react";
// import { Link, useLocation, useNavigate } from "react-router-dom";
// import { initFlowbite } from "flowbite";
// import { UserCircleIcon } from "@heroicons/react/24/solid";
// import { Configuration } from "./Configuration";

// export default function AlternateNav() {
//   const navigate = useNavigate();
//   const config = useContext(Configuration);
//   const permissions = config;
//   const [drawerOpen, setDrawerOpen] = useState(false);
//   const [surveillanceDropdownOpen, setSurveillanceDropdownOpen] =
//     useState(false);
//   const [usersDropdownOpen, setUsersDropdownOpen] = useState(false);
//   const [currentTime, setCurrentTime] = useState("");

//   const loginUserRole = localStorage.getItem("role");
//   const loginUserName = localStorage.getItem("loginUser");

//   useEffect(() => {
//     const updateTime = () => {
//       const now = new Date();
//       const hours = String(now.getHours()).padStart(2, "0");
//       const minutes = String(now.getMinutes()).padStart(2, "0");
//       const seconds = String(now.getSeconds()).padStart(2, "0");
//       setCurrentTime(`${hours}:${minutes}:${seconds}`);
//     };
//     updateTime();
//     const interval = setInterval(updateTime, 1000); // Update every minute
//     return () => clearInterval(interval);
//   }, []);
//   // ----------------------click anywhere close sidebar------------------------>

//   const sidebarRef = useRef(null);
//   useEffect(() => {
//     const handleClickOutside = (event) => {
//       if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
//         setDrawerOpen(false);
//       }
//     };

//     document.addEventListener("mousedown", handleClickOutside);
//     return () => {
//       document.removeEventListener("mousedown", handleClickOutside);
//     };
//   }, []);
//   // ----------------------click anywhere close sidebar------------------------>

//   const masterdropdown = (menu) => {
//     setUsersDropdownOpen(menu);
//     setSurveillanceDropdownOpen(false);
//     // setReportDropdownOpen(false)
//   };
//   const DashboardDropdown = (menu) => {
//     setSurveillanceDropdownOpen(menu);
//     setUsersDropdownOpen(false);
//     // setReportDropdownOpen(false)
//   };

//   function logout() {
//     localStorage.setItem("user-token", "undefined");
//     localStorage.clear();
//     setTimeout(() => {
//       navigate("/Login");
//     }, 500);
//   }

//   useEffect(() => {
//     initFlowbite();
//   }, []);

//   const location = useLocation();

//   // Function to determine if a nav link is active
//   const isActive = (path) => location.pathname === path;

//   return (
//     <>
//       <div className="flex items-center justify-between px-4 py-2 bg-gray-900 h-12 z-50">
//         {/* Left side (Menu Icon and Logo) */}
//         <div className="flex items-center">
//           {/* Sidebar Icon */}
//           <button
//             onClick={() => setDrawerOpen(true)}
//             className="text-white hover:text-blue-500 focus:outline-none"
//           >
//             <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
//               <path
//                 fillRule="evenodd"
//                 d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
//                 clipRule="evenodd"
//               ></path>
//             </svg>
//           </button>

//           {/* Logo */}
//           <Link to="/" className="ml-4 mt-1">
//             <img
//               title="Home"
//               className="h-10 w-auto"
//               src={process.env.PUBLIC_URL + "/VaaanLogo.png"}
//               alt="VaaanInfra"
//             />
//           </Link>
//         </div>

//         {/* Center Title - Always visible, responsive */}
//         <div className="text-center flex-grow">
//           <span className="text-white font-bold text-sm sm:text-base md:text-lg lg:text-xl xl:text-xl">
//             Medusa Analytics Platform
//           </span>
//         </div>
//         <div className="flex items-center space-x-2">
//           {/* Username and Current Time */}

//           {/* User Icon with Dropdown */}
//           <div className="relative flex items-center gap-1">
//             <div className="text-right text-white">
//               <span className="text-sm font-bold px-1">{loginUserName}</span>

//               <span className="text-xs text-gray-400">{currentTime}</span>
//             </div>
//             <button
//               id="dropdownNavbarLink"
//               data-dropdown-toggle="dropdownNavbar4"
//               className="text-white hover:text-blue-500 focus:outline-none"
//             >
//               <UserCircleIcon
//                 className="h-6 w-6"
//                 aria-hidden="true"
//                 color="#FFFFFF"
//               />
//             </button>

//             {/* Dropdown */}
//             <div
//               id="dropdownNavbar4"
//               className="absolute right-0 top-full mt-2 hidden font-normal divide-y rounded-lg shadow-lg w-44 bg-gray-700 divide-gray-600 z-10"
//             >
//               {/* Profile Header */}
//               <div className="profile-header text-center my-4 ">
//                 <h2 className="username text-xl font-semibold text-gray-300">
//                   {loginUserName}
//                 </h2>
//                 <span className="role text-sm text-gray-500">
//                   {loginUserRole}
//                 </span>
//               </div>

//               {/* Menu Options */}
//               <ul className="py-2 text-sm text-center text-gray-400">
//                 <li>
//                   <Link
//                     to="/Users"
//                     className="block px-4 py-2 hover:bg-gray-600 hover:text-white"
//                   >
//                     Your Profile
//                   </Link>
//                 </li>
//                 <li className="block px-4 py-2 hover:bg-gray-600 hover:text-white">
//                   <button onClick={logout}>Sign out</button>
//                 </li>
//               </ul>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* <div className="flex items-center ml-auto p-0 bg-gray-900 h-12 z-50">
//         <button
//           onClick={() => setDrawerOpen(true)}
//           className="ml-4 text-white hover:text-blue-500 pr-10"
//         >
//           <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
//             <path
//               fillRule="evenodd"
//               d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
//               clipRule="evenodd"
//             ></path>
//           </svg>
//         </button>
//         <Link to="/">
//           <img
//             title="Home"
//             className="h-10 w-auto p-4"
//             src={process.env.PUBLIC_URL + "/VaaanLogo.png"}
//             alt="VaaanInfra"
//           />
//         </Link>

//         <div className="absolute left-1/2 transform -translate-x-1/2">
//           <span className="text-white lg:text-lg sm:text-sm md:text-base  font-bold">
//             Medusa VaaaN Infra Pvt Ltd Analytics Platform
//           </span>
//         </div>

//         <div className="absolute inset-y-0 right-0 flex items-center pr-2 sm:static sm:inset-auto sm:ml-auto sm:pr-16 text-white">
//           <button
//             id="dropdownNavbarLink"
//             data-dropdown-toggle="dropdownNavbar4"
//             className="flex items-center w-full py-2 pl-3 pr-4 border-b md:border-0 md:p-0 md:w-auto text-white md:hover:text-blue-500 focus:text-white border-gray-700 hover:bg-gray-700 md:hover:bg-transparent"
//           >
//             <UserCircleIcon
//               className="h-6 w-6"
//               aria-hidden="true"
//               color="#FFFFFF"
//             />
//           </button>
//           <div
//             id="dropdownNavbar4"
//             className="z-10 hidden font-normal divide-y rounded-lg shadow w-44 bg-gray-700 divide-gray-600"
//           >
//             <ul
//               className="py-2 text-sm text-gray-400"
//               aria-labelledby="dropdownLargeButton"
//             >
//               <li>
//                 <Link
//                   to="/Users"
//                   className="block px-4 py-2 hover:bg-gray-600 hover:text-white"
//                 >
//                   Your Profile
//                 </Link>
//               </li>
//               <li>
//                 <Link
//                   onClick={() => {
//                     logout();
//                   }}
//                   className="block px-4 py-2 hover:bg-gray-600 hover:text-white"
//                 >
//                   Sign out
//                 </Link>
//               </li>
//             </ul>
//           </div>
//         </div>
//       </div> */}
//       {drawerOpen && (
//         <div
//           ref={sidebarRef}
//           className="navbox absolute left-0 top-0 h-full w-64 bg-gray-900 shadow-lg z-50"
//         >
//           <div className="w-64 bg-gray-900 h-full shadow-lg p-4 relative overflow-y-auto max-h-screen ">
//             <button
//               onClick={() => setDrawerOpen(false)}
//               className="absolute top-4 right-4 text-gray-500 hover:text-white pt-8"
//             >
//               <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
//                 <path
//                   fillRule="evenodd"
//                   d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
//                   clipRule="evenodd"
//                 ></path>
//               </svg>
//             </button>
//             <nav className="p-4">
//               <div className="max-w-screen-xl flex flex-wrap items-center mx-auto p-2">
//                 <Link to="/">
//                   <img
//                     title="Home"
//                     className="h-14 w-auto"
//                     src={process.env.PUBLIC_URL + "/VaaanLogo.png"}
//                     alt="VaaanInfra"
//                   />
//                 </Link>
//                 <div className="w-full mt-4 pt-10">
//                   <ul className="text-white space-y-4">
//                     {permissions.toString().includes(1) && (
//                       <li>
//                         <button
//                           onClick={() => masterdropdown(!usersDropdownOpen)}
//                           className="flex items-center w-full py-2 pl-3 pr-4 border-b md:border-0 md:p-0 md:w-auto text-white md:hover:text-blue-500 focus:text-white border-gray-700 hover:bg-gray-700 md:hover:bg-transparent"
//                         >
//                           Master Module
//                           <svg
//                             className={`w-5 h-5 ml-1 transition-transform duration-200 ${
//                               usersDropdownOpen ? "rotate-0" : "-rotate-90"
//                             }`}
//                             aria-hidden="true"
//                             fill="currentColor"
//                             viewBox="0 0 20 20"
//                           >
//                             <path
//                               fillRule="evenodd"
//                               d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
//                               clipRule="evenodd"
//                             ></path>
//                           </svg>
//                         </button>
//                         <div
//                           className={`z-10 font-normal divide-y rounded-lg shadow w-44 bg-white divide-gray-600 ${
//                             usersDropdownOpen ? "" : "hidden"
//                           }`}
//                         >
//                           <ul className="py-2 text-sm text-gray-700 text-black">
//                             <li>
//                               <Link
//                                 onClick={() => setDrawerOpen(false)}
//                                 to="/Users"
//                                 className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
//                               >
//                                 Users
//                               </Link>
//                             </li>
//                             {permissions.toString().includes(2) && (
//                               <li>
//                                 <Link
//                                   onClick={() => setDrawerOpen(false)}
//                                   to="/VidsList"
//                                   className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
//                                 >
//                                   Camera
//                                 </Link>
//                               </li>
//                             )}
//                             {permissions.toString().includes(3) && (
//                               <li>
//                                 <Link
//                                   onClick={() => setDrawerOpen(false)}
//                                   to="/EventsList"
//                                   className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
//                                 >
//                                   Events
//                                 </Link>
//                               </li>
//                             )}
//                           </ul>
//                         </div>
//                       </li>
//                     )}

//                     {permissions.toString().includes(2) && (
//                       <li>
//                         <button
//                           onClick={() =>
//                             DashboardDropdown(!surveillanceDropdownOpen)
//                           }
//                           className="flex items-center w-full py-2 pl-3 pr-4 border-b md:border-0 md:p-0 md:w-auto text-white md:hover:text-blue-500 focus:text-white border-gray-700 hover:bg-gray-700 md:hover:bg-transparent"
//                         >
//                           Dashboard
//                           <svg
//                             className={`w-5 h-5 ml-1 transition-transform duration-200 ${
//                               surveillanceDropdownOpen
//                                 ? "rotate-0"
//                                 : "-rotate-90"
//                             }`}
//                             aria-hidden="true"
//                             fill="currentColor"
//                             viewBox="0 0 20 20"
//                           >
//                             <path
//                               fillRule="evenodd"
//                               d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
//                               clipRule="evenodd"
//                             ></path>
//                           </svg>
//                         </button>
//                         <div
//                           className={`z-10 font-normal divide-y rounded-lg shadow w-44 bg-white divide-gray-600 ${
//                             surveillanceDropdownOpen ? "" : "hidden"
//                           }`}
//                         >
//                           <ul className="py-2 text-sm text-gray-700 text-black">
//                             <li>
//                               <Link
//                                 onClick={() => setDrawerOpen(false)}
//                                 to="/live"
//                                 className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
//                               >
//                                 Live Stream
//                               </Link>
//                             </li>
//                             <li>
//                               <Link
//                                 onClick={() => setDrawerOpen(false)}
//                                 to="/Replay"
//                                 className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
//                               >
//                                 Replay
//                               </Link>
//                             </li>
//                             <li>
//                               <Link
//                                 onClick={() => setDrawerOpen(false)}
//                                 to="/graphdashboard"
//                                 className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
//                               >
//                                 Graphical Dashboard
//                               </Link>
//                             </li>
//                           </ul>
//                         </div>
//                       </li>
//                     )}
//                     {permissions.toString().includes(2) && (
//                       <li>
//                         <Link to="/Reports">
//                           <button
//                             onClick={() => setDrawerOpen(false)}
//                             className={`${
//                               isActive("/Reports")
//                                 ? "text-blue-500"
//                                 : "text-white"
//                             } flex items-center w-full py-2 pl-3 pr-4 border-b md:border-0 md:p-0 md:w-auto md:hover:text-blue-500 focus:text-white border-gray-700 hover:bg-gray-700 md:hover:bg-transparent`}
//                           >
//                             Reports
//                           </button>
//                         </Link>
//                       </li>
//                     )}
//                   </ul>
//                 </div>
//               </div>
//             </nav>
//           </div>
//         </div>
//       )}
//     </>
//   );
// }
