import axios from "axios";
import React, { useEffect, useState } from "react";
import "./AddGroup.css";
import "../../UserRoles/Users.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { AiOutlineVideoCameraAdd } from "react-icons/ai";
import { faCogs, faPencilSquare, faS, faTrash } from "@fortawesome/free-solid-svg-icons";
import { Link, useSearchParams } from "react-router-dom";
import { usePagination, DOTS } from "../../VidsMap/usePagination";
import { toast, ToastContainer } from "react-toastify";
import { logActivity } from "../../logActivity";

const AddGroup = () => {
  const [tableData, setData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;
  const [equipData, setEquipData] = useState([]);
  const [groupName, setGroupName] = useState(""); // State for group name
  const [cameraList, setCameraList] = useState([]); // State for camera list
  const [selectedCameras, setSelectedCameras] = useState([]); // State for selected cameras

  const [error, setError] = useState(false)
  // const [activeTab, setActiveTab] = useState("addGroup");
  // Default to 'addGroup'
  const [deletedUpdate, setDeletedUpdate] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "addGroup";

  const apiUrl = localStorage.getItem("api");
  const [isModalOpen, setIsModalOpen] = useState(false);
  // const [cameraList, setCameraList] = useState([]);

  const openCameraListModal = (cameraGroups) => {
    setCameraList(cameraGroups);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false); // Close the modal
    setCameraList([])
  };

  const handleTabSwitch = (tabName) => {
    setSearchParams({ tab: tabName }); // Update query param
  };

  // Fetch the list of cameras from the API
  const getCamerasList = async () => {
    try {
      const response = await axios.get(`${apiUrl}camera_group_list/`);
      setData(response.data);
      setCameraList(() => {
        let retlist = [];
        let list = response.data.map((group) => {
          if (group.all_cameras_group) {
            group.all_cameras.map((device) => {
              retlist.push(device.device_name);
            });
          }
        });
        return retlist;
      });
    } catch (error) {
      // console.error("Error fetching camera list:", error);
    }
  };
  useEffect(() => {
    getCamerasList();
  }, [activeTab, deletedUpdate]);

  // Handle checkbox change
  const handleCameraChange = (camera) => {
    setSelectedCameras(
      (prevSelected) =>
        prevSelected.includes(camera)
          ? prevSelected.filter((id) => id !== camera) // Remove if already selected
          : [...prevSelected, camera] // Add if not selected
    );
  };

  const url = apiUrl + "camera_group_create/";


  // Handle form submission
  function createGroup(e) {
    e.preventDefault();
    let cameraData = { group_name: groupName, camera_groups: [] };
    let camerasList = document.getElementsByClassName("group-checkbox");

    for (let camera of camerasList) {
      if (camera.checked) {
        cameraData["camera_groups"].push(camera.value);
      }
    }
    if (!groupName.trim()) {
      setError('*group name is required!');
      return;
    }
    axios
      .post(url, cameraData)
      .then((response) => {
        toast.success("Group created successfully!");
        logActivity(`Group created: ${groupName}`)
        console.log("POST Response:", response.data);
      })
      .catch((e) => {
        toast.error("Failed to create the group. Please try again.");
        console.log("POST Error:", e);
      });

    for (let equip of equipData) {
      // console.log("equip", equip);
      for (let camera of camerasList) {
        // console.log("camera", camera);
        if (equip.device_name === camera.value && camera.checked) {
          equip["group_name"] = groupName;
          axios
            .put(apiUrl + "equipments/", equip)
            .then((response) => logActivity(`Group Updated: ${groupName}`))
            .catch((e) => {
              console.log("PUT Error:", e);
              toast.error("Failed to update camera. Please try again."); // Error toast for PUT request
            });
        }
      }
    }
  }
  useEffect(() => {
    getCamerasList();
    axios
      .get(apiUrl + "equipments/")
      .then((res) => {
        // console.log("equip is " + res.data);
        setEquipData(res.data);
      })
      .catch((e) => {
        console.log(e);
      });
  }, []);

  //  deleting device function by storing deleting device data into del

  const deleteUser = (data) => {
    // console.log(data);
    const del = {
      group_name: data.group_name,
    };
    const confirmMessage = "Are you sure you want to delete?";
    if (window.confirm(confirmMessage)) {
      axios
        .delete(apiUrl + `camera_group_delete/`, { data: data })
        .then((response) => {
          // setDeletedUpdate("Deleted");
          toast.success("Group deleted successfully!");
          logActivity(`Group Deleted: ${data.group_name}`)
          setData((prevData) =>
            prevData.filter((item) => item.group_name !== data.group_name)
          );
          // if (response.status === "200") {
          //   setData((prevData) => {
          //     return prevData.filter(
          //       (item) => item.group_name !== data.group_name
          //     );
          //   });
          // }
        })
        .catch((err) => {
          // console.log(err);
          toast.error("Failed to delete the group. Please try again.");
        });
    }
  };
  // paggination Logic.............................................
  const totalCount = tableData.length;
  const paginationRange = usePagination({
    totalCount,
    pageSize: itemsPerPage,
    currentPage,
    siblingCount: 1,
  });

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = tableData.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <>
      <header className="bg-white shadow">
        <div className="max-full mx-auto py-1 px-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <AiOutlineVideoCameraAdd className="inline text-xl" />
            Camera Groups
          </h1>
        </div>
      </header>
      <ToastContainer />
      {/* Tab Buttons */}
      <div className="flex border-b border-gray-300 items-center">
        <button
          onClick={() => handleTabSwitch("addGroup")}
          className={`py-2 px-4 focus:outline-none ${activeTab === "addGroup"
            ? "border-b-2 border-blue-500 text-blue-500"
            : "text-gray-500"
            }`}
        >
          Add Group
        </button>
        <button
          onClick={() => handleTabSwitch("groupList")}
          className={`py-2 px-4 focus:outline-none ${activeTab === "groupList"
            ? "border-b-2 border-blue-500 text-blue-500"
            : "text-gray-500"
            }`}
        >
          Group List
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-lg w-96 p-6 relative">
            <h3 className="text-lg font-semibold text-gray-700 border-b pb-2">
              Camera List
            </h3>
            <ul className="mt-4 max-h-60 overflow-y-auto">
              {cameraList.map((device, idx) => (
                <li
                  key={idx}
                  className="py-2 px-3 border-b last:border-b-0 text-sm text-gray-600 hover:bg-gray-100 rounded-md"
                >
                  {device.device_name}
                </li>
              ))}
            </ul>
            <button
              onClick={closeModal}
              className="absolute top-3 right-3 bg-red-500 text-white text-sm px-3 py-1 rounded hover:bg-red-600"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {activeTab === "addGroup" ? (
        <div className="max-w-3xl mx-auto mt-8 bg-gray-50 p-6 shadow-lg rounded-lg">
          <form className="space-y-4 mt-6">
            <div>
              <label
                htmlFor="groupName"
                className="block text-sm font-medium text-gray-700"
              >
                Group Name <span className="text-red-600">*</span>
              </label>
              <input
                id="groupName"
                type="text"
                value={groupName}
                onChange={(e) => {
                  setGroupName(e.target.value)
                  setError(false)
                }}
                className="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-400 focus:outline-none"
                placeholder="Enter group name"
                required
              />
              {error && <p className="text-red-500 text-sm mt-1">Group name is required!</p>}

            </div>

            {/* Camera Selection */}
            <div>
              <label
                htmlFor="cameras"
                className="block text-sm font-medium text-gray-700"
              >
                Select Cameras
              </label>
              <div className="relative">
                <div
                  className="w-full px-4 py-2 border border-gray-300 rounded-md text-left flex justify-between items-center"
                  style={{ background: "whitesmoke" }}
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                >
                  <span>
                    {selectedCameras.length > 0
                      ? `Selected ${selectedCameras.length} camera(s)`
                      : "Select Cameras"}
                  </span>
                  <svg
                    className={`w-5 h-5 text-gray-500 transition-transform ${isDropdownOpen ? "rotate-180" : ""
                      }`}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>

                {/* {isDropdownOpen && ( */}
                <div
                  className={`absolute mt-2 w-full bg-white border border-gray-300 shadow-md rounded-md max-h-60 overflow-auto z-10 ${isDropdownOpen ? "block" : "hidden"
                    }`}
                >
                  {cameraList.map((camera) => (
                    <div
                      key={camera.ip_address}
                      className="flex items-center px-4 py-2"
                    >
                      <input
                        type="checkbox"
                        id={`camera-${camera.ip_address}`}
                        value={camera}
                        name={camera}
                        // checked={selectedCameras.includes(camera)}
                        onChange={() => handleCameraChange(camera)}
                        className="mr-2 group-checkbox"
                      />
                      <label
                        htmlFor={`camera-${camera.ip_address}`}
                        className="text-sm text-gray-700"
                      >
                        {camera}
                      </label>
                    </div>
                  ))}
                </div>
                {/* )} */}
              </div>
            </div>

            {/* Submit Button */}
            <div>
              <button
                onClick={(e) => createGroup(e)}
                type="submit"
                className="w-full bg-customBlue text-white py-2 rounded-md mt-4 hover:bg-gray-700 focus:ring-2 focus:bg-gray-700 focus:outline-none"
              >
                Create Group
              </button>
            </div>
          </form>
        </div>
      ) : (


        <div className="group-list-table-wrapper py-4">
          {/* Table View for Larger Screens */}
          <div className="hidden md:block">
            <table className="group-list-fl-table">
              <thead>
                <tr>
                  <th>S.N</th>
                  <th>Group Name</th>
                  <th>Cameras List</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>


                {currentItems.map((data, index) => {
                  // console.log("data", data);
                  if (data.group_name)
                    return (
                      <tr className="trtable" key={index}>
                        <td>{indexOfFirstItem + index}</td>
                        <td className="w-60">{data.group_name}</td>
                        <td className="camera-list-cell">
                          <div className="camera-list-preview">
                            {data.camera_groups
                              .slice(0, 3)
                              .map((device, idx) => (
                                <span key={idx} className="camera-badge">
                                  {device.device_name}
                                </span>
                              ))}
                            {data.camera_groups.length > 3 && (
                              <button
                                className="view-more-button"
                                onClick={() =>
                                  openCameraListModal(data.camera_groups)
                                }
                              >
                                +{data.camera_groups.length - 3} more
                              </button>
                            )}
                          </div>
                        </td>

                        <td>
                          <div className="tooltip-wrapper">
                            <Link
                              className="users-page-edit-td"
                              to="/groupEdit"
                              state={{ data }}
                            >
                              <FontAwesomeIcon
                                icon={faPencilSquare}
                                size="1px"
                              // color="#31708f"
                              />
                              <span className="tooltip-text">Edit</span>
                            </Link>
                          </div>
                          <div className="tooltip-wrapper">
                            <button
                              className="users-page-edit-td-delete"
                              onClick={() => {
                                deleteUser(data);
                              }}
                            >
                              <FontAwesomeIcon
                                icon={faTrash}
                                size="1px"
                              // color="#31708f"
                              />
                              <span className="tooltip-text">Delete</span>
                            </button>
                          </div>
                          <div className="tooltip-wrapper">
                            <Link
                              className="users-page-edit-td"
                              to="/groupConfig"
                              state={{ data }}
                            >
                              <FontAwesomeIcon
                                icon={faCogs}
                                size="1px"
                              // color="#31708f"
                              />
                              <span className="tooltip-text">Config</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                })}
              </tbody>
            </table>
          </div>

          {/* Card View for Small Screens */}
          <div className="block md:hidden space-y-4">
            {isModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                <div className="bg-white rounded-lg shadow-lg w-96 p-6 relative">
                  <h3 className="text-lg font-semibold text-gray-700 border-b pb-2">
                    Camera List
                  </h3>
                  <ul className="mt-4 max-h-60 overflow-y-auto">
                    {cameraList.map((device, idx) => (
                      <li
                        key={idx}
                        className="py-2 px-3 border-b last:border-b-0 text-sm text-gray-600 hover:bg-gray-100 rounded-md"
                      >
                        {device.device_name}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={closeModal}
                    className="absolute top-3 right-3 bg-red-500 text-white text-sm px-3 py-1 rounded hover:bg-red-600"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
            {currentItems.map((data, index) => {
              if (data.group_name)
                return (
                  <div
                    key={index + 1}
                    className="bg-white shadow rounded-lg p-4 border border-gray-200"
                  >
                    <div className="text-sm text-gray-500">
                      S.N:{" "}
                      <span className="text-md font-semibold">
                        {indexOfFirstItem + index}
                      </span>
                    </div>
                    <div className=" text-gray-800 mt-2">
                      Group:
                      <span className="text-md font-semibold">
                        {data.group_name}
                      </span>
                    </div>
                    <div className="mt-2">
                      {/* <div className="text-sm font-medium text-gray-600">
                        Cameras:
                      </div> */}
                      <div className="flex flex-wrap gap-2 mt-1">
                        {(data.camera_groups || [])
                          .slice(0, 2)
                          .map((device, idx) => (
                            <span
                              key={idx}
                              className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded"
                            >
                              {device.device_name}
                            </span>
                          ))}
                        {data.camera_groups &&
                          data.camera_groups.length > 2 && (
                            <button
                              className="text-blue-500 text-xs hover:underline"
                              onClick={() =>
                                openCameraListModal(data.camera_groups)
                              }

                            >
                              +{data.camera_groups.length - 2} more
                            </button>
                          )}
                      </div>
                    </div>
                    <div className="mt-4 flex justify-between">
                      <Link
                        to="/groupEdit"
                        state={{ data }}
                        className="text-blue-500 text-sm hover:underline"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => deleteUser(data)}
                        className="text-red-500 text-sm hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
            })}
          </div>


          <div className="users-page-pagination-container">
            <button
              className={`users-page-pagination-item ${currentPage === 1 ? "disabled" : ""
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
                    <span
                      className="users-page-pagination-item dots"
                      key={page}
                    >
                      &#8230;
                    </span>
                  );
                }

                return (
                  <button
                    key={page}
                    className={`users-page-pagination-item ${currentPage === page ? "active" : ""
                      }`}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                );
              })}
            <button
              className={`users-page-pagination-item ${currentPage === Math.ceil(totalCount / itemsPerPage)
                ? "disabled"
                : ""
                }`}
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === Math.ceil(totalCount / itemsPerPage)}
            >
              &gt;
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AddGroup;
