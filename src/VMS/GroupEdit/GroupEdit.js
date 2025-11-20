import React, { useEffect, useState } from "react";
import axios from "axios";
import { BiSolidMessageSquareEdit } from "react-icons/bi";
import { useLocation, useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";

const GroupEdit = () => {
  const location = useLocation();
  const { data } = location.state || {};
  const navigate = useNavigate();

  const [groupName, setGroupName] = useState("");
  const [cameraList, setCameraList] = useState([]);
  const [selectedCameras, setSelectedCameras] = useState([]);
  const [equipData, setEquipData] = useState([]);
  const [h, setH] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const apiUrl = localStorage.getItem("api");

  useEffect(() => {
    axios
      .get(apiUrl + "equipments/")
      .then((res) => {
        setEquipData(res.data);
      })
      .catch((e) => {
        console.log(e);
      });
  }, []);

  const getCamerasList = async () => {
    try {
      const response = await axios.get(`${apiUrl}camera_group_list/`);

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
      console.log("Error fetching camera list:", error);
    }
  };
  console.log("cameraList:", cameraList);

  //specified data user data
  useEffect(() => {
    if (data) {
      setGroupName(data.group_name);
      setSelectedCameras(
        data.camera_groups.map((camera) => camera.device_name)
      );
      setH(data.camera_groups.map((camera) => camera.device_name));
    }
    getCamerasList();
  }, [data]);

  const handleCameraChange = (camera) => {
    setSelectedCameras((prevSelected) =>
      prevSelected.includes(camera)
        ? prevSelected.filter((id) => id !== camera)
        : [...prevSelected, camera]
    );
  };

  let previousCheckedCameras = [...h]; // This will store the cameras that were previously checked.
  const handleSave = async (e) => {
    e.preventDefault();
    let checkedCameras = [];
    let unCheckedCameras = [];
    let camerasList = document.getElementsByClassName("group-checkbox");

    // Step 1: Collect currently checked cameras
    for (let camera of camerasList) {
      if (camera.checked) {
        checkedCameras.push(camera.value);
      }
    }

    // Step 2: Identify cameras that were previously checked but now unchecked
    for (let prevCamera of previousCheckedCameras) {
      if (!checkedCameras.includes(prevCamera)) {
        unCheckedCameras.push(prevCamera);
      }
    }

    // Step 3: Update previousCheckedCameras to reflect the current state
    previousCheckedCameras = [...checkedCameras];

    console.log("Currently Checked Cameras:", checkedCameras);
    console.log("Recently Unchecked Cameras:", unCheckedCameras);

    // Step 4: Update equip data for checked cameras
    const checkedEquipData = equipData.filter((equip) =>
      checkedCameras.includes(equip.device_name)
    );

    // Combine requests for both checked and unchecked cameras
    const updatePromises = [];

    for (let equip of checkedEquipData) {
      equip["group_name"] = groupName; // Assign the selected group name

      const promise = axios
        .put(apiUrl + "equipments/", equip)
        .then((response) => {
          // toast.success("Group Updated successfully!");
          console.log("PUT Response for Checked:", response.data);
          // navigate("/AddGroup")
        })
        .catch((e) => {
          console.log("PUT Error for Checked:", e);
          throw e;
        });
      updatePromises.push(promise);
    }

    // Step 5: Update equip data for unchecked cameras
    const uncheckedEquipData = equipData.filter((equip) =>
      unCheckedCameras.includes(equip.device_name)
    );

    for (let equip of uncheckedEquipData) {
      equip["group_name"] = null; // Assign null for recently unchecked cameras

      const promise = axios
        .put(apiUrl + "equipments/", equip)
        .then((response) => {
          // toast.success("Group Updated successfully!");
          console.log("PUT Response for Unchecked:", response.data);
          // navigate("/AddGroup");
        })
        .catch((e) => {
          console.error("PUT Error for Unchecked:", e);
          throw e; // Propagate error
        });
      updatePromises.push(promise);
    }

    // Wait for all promises to complete
    try {
      await Promise.all(updatePromises);
      toast.success("Group updated successfully!");
      navigate("/addgroup?tab=groupList");
    } catch (error) {
      toast.error("An error occurred while updating the group.");
    }
  };

  return (
    <div>
      <header className="bg-white shadow">
        <div className="max-full mx-auto py-1 px-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <BiSolidMessageSquareEdit className="inline text-xl" /> Edit Camera
            Group
          </h1>
        </div>
      </header>
      <ToastContainer />
      <div className="mt-8 m-auto bg-gray-100 p-6 flex items-center justify-center">
        <div className="w-full max-w-2xl bg-white shadow-md rounded-lg p-6">
          <h1 className="text-2xl font-semibold text-gray-700 mb-4">
            Edit Group Details
          </h1>

          <div className="mb-4">
            <label
              htmlFor="group_name"
              className="block text-sm font-medium text-gray-600 mb-1"
            >
              Group Name
            </label>
            <input
              type="text"
              id="group_name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="mb-4">
            <label
              htmlFor="camera_groups"
              className="block text-sm font-medium text-gray-600 mb-1"
            >
              Camera Groups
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
                  className={`w-5 h-5 text-gray-500 transition-transform ${
                    isDropdownOpen ? "rotate-180" : ""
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

              <div
                className={`absolute mt-2 w-full bg-white border border-gray-300 shadow-md rounded-md max-h-60 overflow-auto z-10 ${
                  isDropdownOpen ? "block" : "hidden"
                }`}
              >
                {cameraList.map((camera, index) => (
                  <div key={index} className="flex items-center px-4 py-2">
                    <input
                      type="checkbox"
                      id={`camera-${camera}`}
                      value={camera}
                      checked={selectedCameras.includes(camera)}
                      onChange={() => handleCameraChange(camera)}
                      className="mr-2 group-checkbox"
                    />
                    <label
                      htmlFor={`camera-${camera}`}
                      className="text-sm text-gray-700"
                    >
                      {camera}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-4">
            <button
              onClick={() => navigate("/AddGroup")}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-customBlue text-white rounded-md hover:bg-gray-700"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroupEdit;
