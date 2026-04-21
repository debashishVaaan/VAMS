import React, { useCallback, useEffect, useState } from "react";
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
import "../UserRoles/Users.css";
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

const withTrailingSlash = (value = "") => {
  if (!value) {
    return "";
  }
  return value.endsWith("/") ? value : `${value}/`;
};

function CameraActiveStatus({ live }) {
  const status =
    live === true ? "active" : live === false ? "inactive" : "loading";

  return (
    <>
      <span
        className={
          "inline-flex items-center gap-2 " +
          (status === "active"
            ? "text-green-600"
            : status === "inactive"
              ? "text-red-600"
              : "text-blue-600")
        }
      >
        <span
          className={
            "inline-block h-2 w-2 rounded-full " +
            (status === "active"
              ? "bg-green-500"
              : status === "inactive"
                ? "bg-red-500"
                : "bg-blue-500 animate-pulse")
          }
        />
        {status === "active" ? "Active" : status === "inactive" ? "Inactive" : "Loading"}
      </span>
    </>
  );
}



function VidsList() {
  const { hasPermission } = usePermission();
  const [tableData, setData] = useState([]);
  const [tableInfo, setInfo] = useState([]);
  const [cameraStatuses, setCameraStatuses] = useState({});

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const apiUrl = localStorage.getItem("api");
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "Settings";


  // const apiUrl = "http://192.168.0.165:8000/";

  const apiNode = localStorage.getItem("api_node");
  const wsUrl = localStorage.getItem("ws") || apiNode || "";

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

  const refreshCameraStatuses = useCallback(async (devices) => {
    if (!Array.isArray(devices) || !devices.length) {
      setCameraStatuses({});
      return;
    }

    const nextStatuses = {};
    devices.forEach((device) => {
      if (device?.device_name) {
        nextStatuses[device.device_name] = { live: null };
      }
    });

    const shardIndexes = Array.from(
      new Set(
        devices
          .map((device) => Number(device?.device_id))
          .filter((deviceId) => Number.isInteger(deviceId))
          .map((deviceId) => deviceId % 5)
      )
    );

    const baseUrl = withTrailingSlash(wsUrl);
    if (!baseUrl || !shardIndexes.length) {
      setCameraStatuses(nextStatuses);
      return;
    }

    try {
      const results = await Promise.allSettled(
        shardIndexes.map((shardIndex) =>
          axios.get(`${baseUrl}stream${shardIndex}/camera-status`)
        )
      );

      results.forEach((result) => {
        if (result.status !== "fulfilled") {
          return;
        }

        const liveStatuses = Array.isArray(result.value?.data)
          ? result.value.data
          : [];

        liveStatuses.forEach((item) => {
          if (!item?.device_name || !(item.device_name in nextStatuses)) {
            return;
          }

          nextStatuses[item.device_name] = {
            live:
              item.is_live === false ? false : item.is_live === true ? true : null,
          };
        });
      });
    } catch (error) {
      console.error("Failed to load camera health statuses", error);
    }

    setCameraStatuses(nextStatuses);
  }, [wsUrl]);

  useEffect(() => {
    getData();
    getInfo();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "Settings") {
      return undefined;
    }

    refreshCameraStatuses(tableData);
    const intervalId = setInterval(() => {
      refreshCameraStatuses(tableData);
    }, 15000);

    return () => {
      clearInterval(intervalId);
    };
  }, [activeTab, refreshCameraStatuses, tableData]);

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
                  {/* <th>Password</th> */}
                  <th>IP</th>
                  <th>Status</th>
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
                    {/* <td>{data.password}</td> */}
                    <td>{data.ip_address}</td>
                    <td>
                      <CameraActiveStatus
                        live={cameraStatuses[data.device_name]?.live}
                      />
                    </td>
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
                    <span className="data-label">Status:</span>
                    <span className="data-label-data">
                      <CameraActiveStatus
                        live={cameraStatuses[data.device_name]?.live}
                      />
                    </span>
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
