import React, { useRef, useEffect, useCallback, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCamera,
  faRectangleXmark,
  faSpinner,
  faSquare,
  faTh,
} from "@fortawesome/free-solid-svg-icons";
import {
  FaExpand,
  FaStepBackward,
  FaStepForward,
  FaVideo,
  FaFastForward,
  FaFastBackward,
  FaPlay,
  FaPause,
  FaMoon,
  FaSun,
} from "react-icons/fa";
import Calendar from "react-calendar";
import { toast } from "react-toastify";

import "../App.css";
import "./custom-calendar.css";
import Navbar from "../Components/Navbar";
import ArchiveModal from "./ArchiveModal";
import PermissionRequestModal from "../Components/PermissionRequestModal";
import { usePermission } from "../PermissionContext";
import { logActivity } from "../logActivity";

// Constants - moved outside component to avoid recreation on each render
const MONTH_NAMES = {
  1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr", 5: "May", 6: "Jun",
  7: "Jul", 8: "Aug", 9: "Sep", 10: "Oct", 11: "Nov", 12: "Dec"
};

const MAX_VIDEO_SLOTS = 6;
const GRID_SIZE_4 = 4;

export default function Replay() {
  const [selectedDate, setSelectedDate] = useState(new Date());

  const { hasPermission, hasCameraPermission, getCameraAccess } = usePermission();
  const [permModalOpen, setPermModalOpen] = useState(false);
  const permModuleRef = useRef(null);
  const permActivityRef = useRef(null);
  const permActionRef = useRef(null);
  const permCameraRef = useRef(null); // Track camera for camera-specific permission requests

  const ensurePermission = useCallback((moduleName, activityName, action) => {
    try {
      if (hasPermission(moduleName, activityName)) {
        console.log("Permission granted");
        action && action();
        return;
      }
    } catch (e) {
      console.error('hasPermission check failed', e);
    }
    console.log("Permission asking");
    permActionRef.current = action;
    permModuleRef.current = moduleName;
    permActivityRef.current = activityName;
    permCameraRef.current = null; // Clear camera ref for module-level requests

    const toastId = toast.error(
      <div className="flex flex-col gap-2">
        <span>You do not have permission for {activityName} in {moduleName}</span>
        <button
          onClick={() => {
            setPermModalOpen(true);
            toast.dismiss(toastId);
          }}
          className="bg-white text-red-600 px-3 py-1 rounded text-xs font-bold hover:bg-gray-100 transition-colors w-fit"
        >
          Request Permission
        </button>
      </div>,
      {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: false, // Prevent closing when clicking the button
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "colored",
      }
    );
  }, [hasPermission]);

  // Camera-specific permission check for view/export operations
  const ensureCameraPermission = useCallback((cameraName, activityType, action) => {
    try {
      if (hasCameraPermission(cameraName, activityType)) {
        console.log(`Camera permission granted for ${cameraName}:${activityType}`);
        action && action();
        return;
      }
    } catch (e) {
      console.error('hasCameraPermission check failed', e);
    }
    console.log(`Camera permission asking for ${cameraName}:${activityType}`);
    permActionRef.current = action;
    permCameraRef.current = cameraName;
    permActivityRef.current = activityType;
    permModuleRef.current = null; // Clear module ref for camera-level requests

    const toastId = toast.error(
      <div className="flex flex-col gap-2">
        <span>You do not have permission to {activityType} camera: {cameraName}</span>
        <button
          onClick={() => {
            setPermModalOpen(true);
            toast.dismiss(toastId);
          }}
          className="bg-white text-red-600 px-3 py-1 rounded text-xs font-bold hover:bg-gray-100 transition-colors w-fit"
        >
          Request Permission
        </button>
      </div>,
      {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: false,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "colored",
      }
    );
  }, [hasCameraPermission]);

  const handlePermResult = (res) => {
    if (res && res.granted) {
      try {
        permActionRef.current && permActionRef.current();
      } catch (e) {
        console.error('permission action failed', e);
      }
    }
    permActionRef.current = null;
    permCameraRef.current = null; // Reset camera ref
    setPermModalOpen(false);
  };

  const [showDropdown, setShowDropdown] = useState();

  const mode = localStorage.getItem("darkMode");
  const [darkMode, setDarkMode] = useState(mode);
  const [recordingDates, setRecordingDates] = useState([]);

  const apiUrl = localStorage.getItem("api_node");
  const apiDjango = localStorage.getItem("api");

  let set = useRef(new Set());

  const [exportStart, setExportStart] = useState("");
  const [tag, setTag] = useState("Default");
  const [exportEnd, setExportEnd] = useState("");
  const [currentCount, setCurrentCount] = useState(0);

  const [cameraList, setCameraList] = useState([]);
  const [cameraName, setCameraName] = useState("");
  const [bookmarkList, setBookmarkList] = useState([
    [],
    [],
    [],
    [],
    [],
    []
  ])
  const [filteredList, setFilteredList] = useState([
    [],
    [],
    [],
    [],
    [],
    [],
  ]);
  const [vidListsarr, setVidsListarr] = useState([[], [], [], [], [], []]);
  const [grid, setGrid] = useState(1);
  const gridRef = useRef(1);
  const [isActive, setIsActive] = useState(false);
  const [bookmarkFlag, setbookmarkFlag] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [showPlaybackDropdown, setShowPlaybackDropdown] = useState(false);

  const [playbackRate, setPlaybackRate] = useState(1);

  function setPlaybackRateAll(rate) {
    setPlaybackRate(rate);
    const total = (grid + 1) * (grid + 1);
    for (let j = 0; j < total; j++) {
      let videoplayer = document.getElementById("hls-" + parseInt(j + 1));
      let videoplayerx = document.getElementById("hls-" + parseInt(j + 1) + "x");
      if (!videoplayer) continue;
      if (videoplayer.classList && videoplayer.classList.contains("hidden")) {
        let temp = videoplayer;
        videoplayer = videoplayerx || videoplayer;
        videoplayerx = temp;
      }
      try {
        if (videoplayer) videoplayer.playbackRate = rate;
        if (videoplayerx) videoplayerx.playbackRate = rate;
      } catch (e) {
        console.log("setPlaybackRateAll error", e);
      }
    }
  }


  function handleArchiveClose() {
    setShowArchive(false);
    getVideoList(cameraName, currentCount)
  }
  function handleArchiveOpen() {
    setShowArchive(true);
  }



  const handleClick = (event) => {
    // 👇️ toggle isActive state on click
    setIsActive((current) => !current);
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    filterbyDate(date);
  };

  async function getCamerasList() {
    try {
      const groupData = await axios.get(apiDjango + "camera_group_list/");
      if (!groupData?.data) return;

      const cameras = [];
      groupData.data.forEach((group) => {
        if (group.all_cameras_group) {
          group.all_cameras.forEach((device) => {
            cameras.push(device.device_name);
          });
        }
      });
      setCameraList(cameras);
    } catch (e) {
      console.error("Failed to fetch camera list:", e);
    }
  }

  function dragStartHandle(ev) {
    const dd = ev.target.getElementsByTagName("span");
    ev.dataTransfer.setData("text", dd[0].innerText);
  }

  function dragOverHandler(ev) {
    ev.preventDefault();
  }

  function dropHandler(ev) {
    const camera = ev.dataTransfer.getData("text");
    const id = ev.target.id;
    const id_number = parseInt(id[id.length - 1]) - 1;
    // Check camera-specific permission for view before proceeding
    ensureCameraPermission(camera, "view", () => {
      setCameraName(camera);
      getVideoList(camera, id_number);
    });
  }

  function getVideoList(cameraName, count = videoCount) {
    logActivity("Replay viewed for camera: " + cameraName);
    const url = apiUrl + "Recordings/" + cameraName;
    const url2 = apiUrl + "Archive/" + cameraName;

    axios.get(url)
      .then((res) => {
        const uniqueDates = [
          ...new Set(
            res.data.map((filename) => {
              const datePart = filename.substring(0, 8);
              const day = datePart.substring(6, 8);
              const month = datePart.substring(4, 6);
              const year = datePart.substring(0, 4);
              return `${day}-${month}-${year}`;
            })
          ),
        ];
        setRecordingDates((recordingDates) => {
          let temp = [...recordingDates];
          temp[count] = uniqueDates;
          return temp;
        });

        const sorted = res.data.sort();
        setFilteredList((vidsarr) => {
          let temp = [...vidsarr];
          temp[count] = sorted;
          return temp;
        });
        addVideo(cameraName, sorted, count);
        setVidsListarr((vidsarr) => {
          let temp = [...vidsarr];
          temp[count] = sorted;
          return temp;
        });
      })
      .catch((e) => {
        console.error("Failed to fetch recordings:", e);
      });

    axios.get(url2).then(res => {
      const sorted = res.data.sort();
      setBookmarkList((vidsarr) => {
        let temp = [...vidsarr];
        temp[count] = sorted;
        return temp;
      });
    }).catch((e) => {
      console.error("Failed to fetch bookmarks:", e);
    });
  }

  const filterbyDate = (date) => {
    const query = convertDateToVideoName(date).split("T")[0].slice(0, 8);
    const updatedList = vidListsarr.map((list) => {
      if (!list) return [];
      return list.filter((item) =>
        item.split("T")[0].slice(0, 8).toLowerCase().includes(query.toLowerCase())
      );
    });
    setFilteredList(updatedList);
  };

  const clearSearch = () => {
    const search = document.getElementById("by-date-2");
    if (search) search.value = "";
    setFilteredList([...vidListsarr]);
  };

  useEffect(() => {
    getCamerasList();
  }, []);

  // Keep gridRef in sync with grid state
  useEffect(() => {
    gridRef.current = grid;
  }, [grid]);

  const [videoCount, setVideoCount] = useState(0);
  const [vidLoadArr, setVidLoadArr] = useState([
    false,
    false,
    false,
    false,
    false,
    false,
  ]);

  function playvideo(videoName, synchro = true, camera, count) {
    let video = document.getElementById("hls-" + parseInt(count + 1));
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(count + 1) + "x"
    );
    if (video.classList.contains("hidden")) {
      video = videoplayerx;
    }
    video.setAttribute(
      "src",
      apiUrl + "Archive/" + camera + "/" + videoName
    );
    video.load();
    video.addEventListener("canplay", () => {
      video.play();
    });
  }

  function convertVideoNameToDate(videoName) {
    const dateTimeString = videoName;
    const year = dateTimeString.slice(0, 4);
    const month = dateTimeString.slice(4, 6) - 1; // Months are 0-indexed in JavaScript Date
    const day = dateTimeString.slice(6, 8);
    const hours = dateTimeString.slice(9, 11);
    const minutes = dateTimeString.slice(11, 13);
    const seconds = dateTimeString.slice(13, 15);

    return new Date(year, month, day, hours, minutes, seconds);
  }

  function convertDateToVideoName(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}${month}${day}T${hours}${minutes}`;
  }

  function updateDatetime(e) {
    // Time value is read directly from the input in startPlaying()
    // This handler is kept for potential future use
  }

  function startPlaying(date) {
    let inputDateTime;
    if (date) {
      inputDateTime = date;
    } else {
      const jumpTime = document.getElementById("jump-time");
      const timeValue = jumpTime.value;
      const [hours, minutes] = timeValue.split(":");
      inputDateTime = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        parseInt(hours),
        parseInt(minutes)
      );
    }

    let durationArr = [0, 0, 0, 0];

    for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
      for (let i = 0; i <= 30; i++) {
        let timeToCheck = inputDateTime.valueOf() - i * 60 * 1000;
        let videoToCheck = convertDateToVideoName(new Date(timeToCheck));
        let ans = vidListsarr[j].filter((vid) => {
          let videochecker = vid.slice(0, -6);
          return videoToCheck.localeCompare(videochecker) === 0;
        });

        if (ans.length >= 1 && vidLoadArr[j]) {
          let val = j;
          let videoName = ans;
          let videochecker = ans[0].slice(0, -6);
          let minutes = videochecker.slice(11, 13);
          let seconds = ans[0].slice(-6, -4);
          let duration = inputDateTime.getMinutes() - minutes;
          duration = parseInt(parseInt(duration * 60) + parseInt(seconds));
          durationArr[j] = duration;

          let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
          let videoplayerx = document.getElementById(
            "hls-" + parseInt(val + 1) + "x"
          );
          if (videoplayer.classList.contains("hidden")) {
            let temp = videoplayer;
            videoplayer = videoplayerx;
            videoplayerx = temp;
          }
          videoplayerx.controls = false;
          videoplayer.controls = false;
          const nextVideo = videoName;
          const center = document.getElementById("cen-" + parseInt(val + 1));
          videoplayerx.pause();
          videoplayerx.removeAttribute("src");
          videoplayerx.setAttribute(
            "src",
            apiUrl + "Recordings/" + center.innerText + "/" + nextVideo
          );
          videoplayerx.load();
          const oldSeekbar = document.getElementById("custom-seekbar-" + val);
          const newSeekbar = document.createElement("div");
          const span = document.createElement("span");
          newSeekbar.id = "custom-seekbar-" + val;
          newSeekbar.appendChild(span);
          if (oldSeekbar?.parentNode) {
            oldSeekbar.parentNode.replaceChild(newSeekbar, oldSeekbar);
            // Clear the listener ref so it can be re-added to the new element
            seekbarListenersRef.current.delete("custom-seekbar-" + val);
          }

          videoplayerx.addEventListener("canplay", () => {
            videoplayerx.classList.remove("hidden");
            videoplayer.classList.add("hidden");
            videoplayer.pause();
            videoplayer.removeAttribute("src");
            videoplayerx.play();
          });
          i = 31;
        }
      }
    }

    durationArr.forEach((duration, index) => {
      try {
        let videoplayer = document.getElementById("hls-" + parseInt(index + 1));
        let videoplayerx = document.getElementById(
          "hls-" + parseInt(index + 1) + "x"
        );
        if (videoplayer.classList.contains("hidden")) {
          let temp = videoplayer;
          videoplayer = videoplayerx;
          videoplayerx = temp;
        }
        if (vidLoadArr[index]) {
          videoplayerx.currentTime = duration;
        }
      } catch (e) {
        console.error(e);
      }
    });
  }

  function addVideo(camera, videos, count = videoCount) {
    ensureCameraPermission(camera, "view", () => {
      const center = document.getElementById("cen-" + parseInt(count + 1));
      center.innerText = camera;
      let video = document.getElementById("hls-" + parseInt(count + 1));
      let videoplayerx = document.getElementById(
        "hls-" + parseInt(count + 1) + "x"
      );
      if (video.classList.contains("hidden")) {
        video = videoplayerx;
      }
      if (vidLoadArr[count]) {
        video.pause();
        video.removeAttribute("src");
        video.load();
        video.setAttribute(
          "src",
          apiUrl + "Recordings/" + camera + "/" + videos[0]
        );
        video.load();
        video.addEventListener("canplay", () => {
          video.play();
        });
        setVideoCount((count + 1) % 4);
        setCurrentCount(count % 4);
        return;
      }

      setVidLoadArr((vidLoadArr) => {
        let tempArr = vidLoadArr;
        tempArr[count] = true;
        return tempArr;
      });
      video.setAttribute(
        "src",
        apiUrl + "Recordings/" + camera + "/" + videos[0]
      );
      video.load();
      video.addEventListener("canplay", () => {
        video.play();
      });
      setVideoCount((count + 1) % 4);
      setCurrentCount(count % 4);
    });
  }

  function removeVideo(videoC) {
    if (!vidLoadArr[videoC]) return;

    setVidLoadArr((vidLoadArr) => {
      let tempArr = [...vidLoadArr];
      tempArr[videoC] = false;
      return tempArr;
    });
    setVidsListarr((vidsarr) => {
      let temp = [...vidsarr];
      temp[videoC] = [];
      return temp;
    });
    setFilteredList((filteredList) => {
      let temp = [...filteredList];
      temp[videoC] = [];
      return temp;
    });
    setBookmarkList((list) => {
      let temp = [...list];
      temp[videoC] = [];
      return temp;
    });
    setRecordingDates((dates) => {
      let temp = [...dates];
      temp[videoC] = [];
      return temp;
    });
    // Reset seekbar
    const oldSeekbar = document.getElementById("custom-seekbar-" + videoC);
    const newSeekbar = document.createElement("div");
    const span = document.createElement("span");
    newSeekbar.id = "custom-seekbar-" + videoC;
    newSeekbar.appendChild(span);
    if (oldSeekbar?.parentNode) {
      oldSeekbar.parentNode.replaceChild(newSeekbar, oldSeekbar);
      // Clear the listener ref so it can be re-added to the new element
      seekbarListenersRef.current.delete("custom-seekbar-" + videoC);
    }

    // Clear video elements
    let video = document.getElementById("hls-" + parseInt(videoC + 1));
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(videoC + 1) + "x"
    );
    if (video?.classList.contains("hidden")) {
      let temp = video;
      video = videoplayerx;
      videoplayerx = temp;
    }

    const center = document.getElementById("cen-" + parseInt(videoC + 1));
    if (center) center.innerText = "";

    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.setAttribute("src", "");
      video.load();
    }

    const time = document.getElementById("time-" + parseInt(videoC));
    if (time) time.innerText = "";

    setCameraName("");
  }

  function RenderSideList() {
    let render;

    if (!bookmarkFlag) {
      render = filteredList[Math.abs(currentCount) % 4].map(
        (videoName, index) => {
          return (
            <tr
              className="!bg-gray-800 !text-gray-200 !hover:bg-gray-600 !py-2 !px-2"
              key={videoName}
            >
              <td>
                <div class="flex items-start justify-center">
                  <div class="flex items-center">
                    <input
                      id={"check-" + index}
                      onClick={(e) => {
                        if (e.target.checked) set.current.add(videoName);
                        else set.current.delete(videoName);
                      }}
                      type="checkbox"
                      value={videoName}
                      class="h-4 border z-90 rounded dark:bg-gray-700 border-gray-600 focus:ring-blue-600 ring-offset-gray-800 focus:ring-offset-gray-800"
                    />
                  </div>
                </div>
              </td>
              <td
                onClick={() => {
                  startPlaying(convertVideoNameToDate(videoName));
                }}
              >
                {videoName.split("T")[0].slice(6, 8) +
                  " " +
                  MONTH_NAMES[parseInt(videoName.split("T")[0].slice(4, 6))] +
                  " " +
                  videoName.split("T")[0].slice(0, 4)}
              </td>
              <td
                onClick={() => {
                  startPlaying(convertVideoNameToDate(videoName));
                }}
              >
                {videoName.split("T")[1].slice(0, 2) +
                  ":" +
                  videoName.split("T")[1].slice(2, 4)}
              </td>
            </tr>
          );
        }
      );
    }

    else {
      render = bookmarkList[Math.abs(currentCount) % 4].map(
        (videoName, index) => {
          return (
            <tr
              className="!bg-gray-800 !text-gray-200 !hover:bg-gray-600 !py-2 !px-2"
              key={videoName}
            >
              <td>
                <div class="flex items-start justify-center">
                  <div class="flex items-center">
                    <input
                      id={"check-" + index}
                      onClick={(e) => {
                        if (e.target.checked) set.current.add(videoName);
                        else set.current.delete(videoName);
                      }}
                      type="checkbox"
                      value={videoName}
                      class="h-4 border z-90 rounded dark:bg-gray-700 border-gray-600 focus:ring-blue-600 ring-offset-gray-800 focus:ring-offset-gray-800"
                    />
                  </div>
                </div>
              </td>
              <td
                onClick={() => playvideo(videoName, false, cameraName, currentCount)}
              >
                {videoName.split("_")[0]}
              </td>
              <td
                onClick={() => playvideo(videoName, false, cameraName, currentCount)}
              >
                {videoName.split("_")[1].slice(6, 8) +
                  "/" +
                  videoName.split("_")[1].slice(4, 6) +
                  "/" +
                  videoName.split("_")[1].slice(2, 4) + " " +
                  videoName.split("_")[1].split("T")[1].slice(0, 2) +
                  ":" +
                  videoName.split("_")[1].split("T")[1].slice(2, 4)}
              </td>
            </tr>
          );
        }
      );

    }
    return render;
  }

  // Track seekbar click listeners to prevent duplicates
  const seekbarListenersRef = useRef(new Set());

  function setIST(val) {
    try {
      const time = document.getElementById("time-" + parseInt(val));
      let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
      let videoplayerx = document.getElementById(
        "hls-" + parseInt(val + 1) + "x"
      );
      if (videoplayer?.classList.contains("hidden")) {
        videoplayer = videoplayerx;
      }
      if (!videoplayer) return;

      const percentage = (videoplayer.currentTime / videoplayer.duration) * 100;
      const customSeekbar = document.querySelector(
        "#custom-seekbar-" + parseInt(val) + " span"
      );
      if (customSeekbar) customSeekbar.style.width = percentage + "%";

      // Add seekbar click listener only once per seekbar
      const seekbarId = "custom-seekbar-" + parseInt(val);
      if (!seekbarListenersRef.current.has(seekbarId)) {
        const seekbar = document.getElementById(seekbarId);
        if (seekbar) {
          seekbar.addEventListener("click", function (e) {
            // Get the current active video player (not the captured reference)
            let currentPlayer = document.getElementById("hls-" + parseInt(val + 1));
            let currentPlayerx = document.getElementById("hls-" + parseInt(val + 1) + "x");
            if (currentPlayer?.classList.contains("hidden")) {
              currentPlayer = currentPlayerx;
            }
            if (!currentPlayer || !currentPlayer.duration) return;

            const offset = e.currentTarget.getBoundingClientRect();
            const left = e.pageX - offset.left;
            const totalWidth = e.currentTarget.clientWidth;
            const pct = left / totalWidth;
            const vidTime = currentPlayer.duration * pct;
            // Use gridRef.current to get the latest grid value
            const currentGrid = gridRef.current;
            for (let j = 0; j < (currentGrid + 1) * (currentGrid + 1); j++) {
              let playerj = document.getElementById("hls-" + parseInt(j + 1));
              let playerjx = document.getElementById("hls-" + parseInt(j + 1) + "x");
              if (playerj?.classList.contains("hidden")) {
                playerj = playerjx;
              }
              if (vidTime && playerj && playerj.currentSrc) playerj.currentTime = vidTime;
            }
          });
          seekbarListenersRef.current.add(seekbarId);
        }
      }

      // Update time display
      const currvidTime = videoplayer.currentSrc.slice(-19);
      const vidDuration = videoplayer.duration;
      const varDate = new Date();
      varDate.setHours(parseInt(currvidTime.split("T")[1]?.slice(0, 2) || 0));
      varDate.setMinutes(parseInt(currvidTime.split("T")[1]?.slice(2, 4) || 0));
      varDate.setSeconds(parseInt(currvidTime.split("T")[1]?.slice(4, 6) || 0));

      const forDuration = new Date(varDate);
      const timeinseconds = videoplayer.currentTime;

      forDuration.setHours(forDuration.getHours() + vidDuration / 60 / 60);
      forDuration.setMinutes(forDuration.getMinutes() + vidDuration / 60);
      forDuration.setSeconds(forDuration.getSeconds() + (vidDuration % 60));

      varDate.setHours(varDate.getHours() + timeinseconds / 60 / 60);
      varDate.setMinutes(varDate.getMinutes() + timeinseconds / 60);
      varDate.setSeconds(varDate.getSeconds() + (timeinseconds % 60));

      if (time) {
        time.innerText = varDate.toLocaleTimeString() + "/" + forDuration.toLocaleTimeString();
      }
    } catch (e) {
      console.error(e);
    }
  }

  function prevfunction(val) {
    if (val < 0) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        prevfunction(j);
      }
      return;
    }

    let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(val + 1) + "x"
    );
    if (videoplayer?.classList.contains("hidden")) {
      let temp = videoplayer;
      videoplayer = videoplayerx;
      videoplayerx = temp;
    }
    if (!videoplayer || !videoplayerx) return;

    videoplayerx.controls = false;
    videoplayer.controls = false;
    const currentsource = videoplayer.currentSrc;
    const currentIndex = vidListsarr[val].indexOf(currentsource.split("/")[5]);
    const nextIndex = currentIndex - 1;

    if (nextIndex >= 0) {
      const nextVideo = vidListsarr[val][nextIndex];
      const center = document.getElementById("cen-" + parseInt(val + 1));
      videoplayerx.removeAttribute("src");
      videoplayerx.setAttribute(
        "src",
        apiUrl + "Recordings/" + center.innerText + "/" + nextVideo
      );
      videoplayerx.load();

      videoplayerx.addEventListener("canplay", () => {
        videoplayerx.classList.remove("hidden");
        videoplayer.classList.add("hidden");
        videoplayer.removeAttribute("src");
        videoplayerx.play();
        videoplayer.load();
      }, { once: true });
    }
  }

  async function endfunction(val) {
    if (val < 0) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        endfunction(j);
      }
      return;
    }

    let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(val + 1) + "x"
    );
    if (videoplayer?.classList.contains("hidden")) {
      let temp = videoplayer;
      videoplayer = videoplayerx;
      videoplayerx = temp;
    }
    if (!videoplayer || !videoplayerx) return;

    videoplayerx.controls = false;
    videoplayer.controls = false;
    const currentsource = videoplayer.currentSrc;
    const currentIndex = vidListsarr[val].indexOf(currentsource.split("/")[5]);
    const nextIndex = currentIndex + 1;

    if (nextIndex < vidListsarr[val].length) {
      const nextVideo = vidListsarr[val][nextIndex];
      const center = document.getElementById("cen-" + parseInt(val + 1));
      videoplayerx.removeAttribute("src");
      videoplayerx.setAttribute(
        "src",
        apiUrl + "Recordings/" + center.innerText + "/" + nextVideo
      );
      videoplayerx.load();

      videoplayerx.addEventListener("canplay", () => {
        videoplayerx.classList.remove("hidden");
        videoplayer.classList.add("hidden");
        videoplayer.removeAttribute("src");
        videoplayerx.play();
        videoplayer.load();
      }, { once: true });
    }
  }

  function pausefunction(val) {
    if (val < 0) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        pausefunction(j);
      }
      return;
    }
    let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(val + 1) + "x"
    );
    if (videoplayer?.classList.contains("hidden")) {
      videoplayer = videoplayerx;
    }
    if (videoplayer) videoplayer.pause();
  }

  function playfunction(val) {
    if (val < 0) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        playfunction(j);
      }
      return;
    }
    let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(val + 1) + "x"
    );
    if (videoplayer?.classList.contains("hidden")) {
      videoplayer = videoplayerx;
    }
    if (videoplayer?.currentSrc) videoplayer.play();
  }

  function fullscrn(val) {
    let videoContainer = document.getElementById("hls-" + parseInt(val + 1));
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(val + 1) + "x"
    );
    if (videoContainer?.classList.contains("hidden")) {
      videoContainer = videoplayerx;
    }
    if (!videoContainer) return;
    if (videoContainer.requestFullscreen) {
      videoContainer.requestFullscreen();
    } else if (videoContainer.mozRequestFullScreen) {
      videoContainer.mozRequestFullScreen();
    } else if (videoContainer.webkitRequestFullscreen) {
      videoContainer.webkitRequestFullscreen();
    } else if (videoContainer.msRequestFullscreen) {
      videoContainer.msRequestFullscreen();
    }
  }

  function deleteVideos() {
    removeVideo(videoCount);
    const videosToDelete = [...set.current];
    axios
      .delete(apiUrl + (bookmarkFlag ? "Archive/" : "Recordings/") + cameraName + "/delete", {
        data: videosToDelete,
      })
      .then((res) => {
        if (res.status === 200) {
          setVidsListarr((vidsarr) => {
            let temp = [...vidsarr];
            temp[videoCount] = [];
            return temp;
          });
          setFilteredList((vidsarr) => {
            let temp = [...vidsarr];
            temp[videoCount] = [];
            return temp;
          });
          setBookmarkList((vidsarr) => {
            let temp = [...vidsarr];
            temp[videoCount] = [];
            return temp;
          });
          getVideoList(cameraName, currentCount);
        }
      })
      .catch((err) => {
        console.error("Failed to delete videos:", err);
      });
    set.current.clear();
  }

  function updateExportstart(e) {
    const start = e.target.value;
    setExportStart(start);
  }
  function updateExportend(e) {
    const end = e.target.value;
    setExportEnd(end);
  }
  function startArchive() {
    const date = new Date(selectedDate);
    date.setHours(6);
    if (!cameraName) {
      window.alert("Please Select a Camera");
      return;
    }
    if (!exportStart || !exportEnd || !selectedDate) {
      window.alert("Please Provide Values for all fields");
      return;
    }
    if (exportStart > exportEnd) {
      window.alert("Choose Valid Time Ranges");
      return;
    }
    const loader = document.getElementById("loader");
    loader?.classList.toggle("hidden");
    const data = {
      date: date,
      start: exportStart,
      end: exportEnd,
      camera: cameraName,
      tag: tag,
    };
    axios
      .post(apiUrl + "archiveVideo/", data)
      .then(() => {
        loader?.classList.toggle("hidden");

        // const a = document.createElement("a");
      })
      .catch((err) => {
        const loader = document.getElementById("loader");
        loader?.classList.toggle("hidden");
        console.error(err);
        window.alert(err?.response?.data?.message || "Archive failed");
      });
  }

  function startExport() {
    const date = new Date(selectedDate);
    date.setHours(6);
    if (!cameraName) {
      window.alert("Please Select a Camera");
      return;
    }
    if (!exportStart || !exportEnd || !selectedDate) {
      window.alert("Please Provide Values for all fields");
      return;
    }
    if (exportStart > exportEnd) {
      window.alert("Choose Valid Time Ranges");
      return;
    }
    const loader = document.getElementById("loader");
    loader?.classList.toggle("hidden");
    const data = {
      date: date,
      start: exportStart,
      end: exportEnd,
      camera: cameraName,
    };
    axios
      .post(apiUrl + "exportVideo/", data)
      .then((res) => {
        loader?.classList.toggle("hidden");

        const a = document.createElement("a");
        a.href = apiUrl + res.data;
        document.body.appendChild(a);
        a.click();

        logActivity("Exported Video from " + exportStart + " to " + exportEnd + " on " + selectedDate.toDateString() + " from camera " + cameraName);
        document.body.removeChild(a);
      })
      .catch((err) => {
        loader?.classList.toggle("hidden");
        console.error(err);
        window.alert(err?.response?.data?.message || "Export failed");
      });
  }

  function skipbackward(val) {
    if (val < 0) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        skipbackward(j);
      }
      return;
    }
    let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
    let videoplayerx = document.getElementById("hls-" + parseInt(val + 1) + "x");
    if (!videoplayer || !videoplayerx) return;

    if (videoplayer.classList.contains("hidden")) {
      [videoplayer, videoplayerx] = [videoplayerx, videoplayer];
    }
    const time = videoplayer.currentTime;
    if (time - 10 < 0) {
      prevfunction(val);
      setTimeout(() => {
        if (videoplayer.classList.contains("hidden")) {
          [videoplayer, videoplayerx] = [videoplayerx, videoplayer];
        }
        if (videoplayer.duration) {
          videoplayer.currentTime = videoplayer.duration - 10;
        }
      }, 250);
    } else {
      videoplayer.currentTime = time - 10;
    }
  }

  function skipforward(val) {
    if (val < 0) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        skipforward(j);
      }
      return;
    }
    let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
    let videoplayerx = document.getElementById("hls-" + parseInt(val + 1) + "x");
    if (!videoplayer || !videoplayerx) return;

    if (videoplayer.classList.contains("hidden")) {
      [videoplayer, videoplayerx] = [videoplayerx, videoplayer];
    }
    videoplayer.currentTime = videoplayer.currentTime + 10;
  }

  function maxmize(num) {
    const videobox = document.getElementById("box-" + parseInt(num + 1));
    if (!videobox) return;
    setVideoCount(num);
    setCurrentCount(num);
    const center = document.getElementById("cen-" + parseInt(num + 1));
    setCameraName(center.innerText);

    const isMaximized = videobox.classList.contains("fbr-100");
    const totalSlots = (grid + 1) * (grid + 1);

    for (let j = 0; j < totalSlots; j++) {
      const box = document.getElementById("box-" + parseInt(j + 1));
      if (!box) continue;

      if (isMaximized) {
        box.classList.add("fbr-50");
        if (box.id === videobox.id) {
          box.classList.remove("fbr-100");
        } else {
          box.classList.remove("hidden");
        }
      } else {
        box.classList.remove("fbr-50");
        if (box.id === videobox.id) {
          box.classList.add("fbr-100");
        } else {
          box.classList.add("hidden");
        }
      }
    }
  }

  return (
    <>
      <Navbar />
      <div
        id="loader"
        class=" hidden w-full h-full text-lg fixed top-0 left-0 bg-white opacity-75 z-[99]"
      >
        <div class="flex justify-center items-center mt-[50vh]">
          Generating...
          {/* <div class="fas fa-circle-notch fa-spin fa-5x text-violet-600"></div> */}
          <FontAwesomeIcon className="ml-4" icon={faSpinner} spinPulse />
        </div>
      </div>
      <div className="relative">
        <div
          style={{ padding: "2px 0" }}
          className="fixed z-90 w-full bg-gray-800"
        >
          <div className="flex z-90 justify-between w-full text-left bg-gray-800">
            <div>
              <button
                onClick={() => setIsActive((current) => !current)}
                className="mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                type="button"
                data-drawer-target="drawer-navigation"
                data-drawer-show="drawer-navigation"
                aria-controls="drawer-navigation"
              >
                Select Cameras{" "}
                <FontAwesomeIcon className="ml-2" icon={faCamera} />
              </button>
              <div className="hidden xxxl:inline-flex">
                <button
                  onClick={() => {
                    if (grid == 0) setGrid(1);
                    else setGrid(0);
                  }}
                  id="dropdownNavbarLink"
                  class="w-fit inline-flex items-center mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                >
                  Grid{" "}
                  {grid == 0 ? (
                    <FontAwesomeIcon className="ml-2" icon={faTh} />
                  ) : (
                    <FontAwesomeIcon className="ml-2" icon={faSquare} />
                  )}
                </button>

                <span
                  className="w-fit inline-flex items-center mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                >
                  Select:
                  <span
                    type="datetime-local"
                    id="by-date"
                    className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 "
                    name="date-search"
                  >
                    {selectedDate.toDateString()}
                  </span>
                  Time:
                  <input
                    onChange={(e) => {
                      updateDatetime(e);
                    }}
                    type="time"
                    id="jump-time"
                    className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 "
                    name="date-search"
                  />
                  <button
                    onClick={() => {
                      startPlaying();
                    }}
                    className="ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-700 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    Jump
                  </button>
                </span>

                <span
                  className="w-fit inline-flex items-center mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800
                    "
                >
                  Date:
                  <span
                    type="datetime-local"
                    id="by-date"
                    className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 "
                    name="date-search"
                  >
                    {selectedDate.toDateString()}
                  </span>
                  Start:
                  <input
                    onChange={(e) => {
                      updateExportstart(e);
                    }}
                    type="time"
                    id="export-start"
                    className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 "
                    name="date-search"
                  />
                  End:
                  <input
                    onChange={(e) => {
                      updateExportend(e);
                    }}
                    type="time"
                    id="export-end"
                    className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 "
                    name="date-search"
                  />
                  <button
                    onClick={() => {
                      if (!cameraName) {
                        window.alert("Please Select a Camera");
                        return;
                      }
                      ensureCameraPermission(cameraName, "export", () => {
                        startExport();
                      });
                    }}
                    className="ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-700 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    Export
                  </button>
                  <span className="text-lg">/</span>
                  <button
                    onClick={() => {
                      handleArchiveOpen();
                    }}
                    className="ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-700 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    Archive
                  </button>
                </span>
                <button
                  onClick={() => prevfunction(-1)}
                  className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                >
                  <FaFastBackward />
                </button>
                <button
                  onClick={() => skipbackward(-1)}
                  className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                >
                  <FaStepBackward />
                </button>
                <button
                  onClick={() => pausefunction(-1)}
                  className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                >
                  <FaPause />
                </button>
                <button
                  onClick={() => playfunction(-1)}
                  className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                >
                  <FaPlay />
                </button>
                <button
                  onClick={() => skipforward(-1)}
                  className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                >
                  <FaStepForward />
                </button>
                <button
                  onClick={() => endfunction(-1)}
                  className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                >
                  <FaFastForward />
                </button>
                <span>
                  <button
                    type="button"
                    className="w-fit mt-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2 py-2.5 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                    id="options-menu"
                    aria-haspopup="true"
                    aria-expanded="true"
                    onClick={() => setShowPlaybackDropdown((prev) => !prev)}
                  >
                    {playbackRate}X
                  </button>
                  {showPlaybackDropdown && (
                    <div className="absolute mt-2 w-24 rounded-md shadow-lg bg-gray-700 ring-1 ring-black ring-opacity-5 z-[100]">
                      <div
                        className="py-1"
                        role="menu"
                        aria-orientation="vertical"
                        aria-labelledby="options-menu"
                      >
                        <a
                          href="#"
                          className="block px-4 py-2 text-xs text-gray-200 hover:bg-gray-600"
                          role="menuitem"
                          onClick={() => {
                            setPlaybackRateAll(0.5);
                            setShowPlaybackDropdown(false);
                          }}
                        >
                          0.5x
                        </a>
                        <a
                          href="#"
                          className="block px-4 py-2 text-xs text-gray-200 hover:bg-gray-600"
                          role="menuitem"
                          onClick={() => {
                            setPlaybackRateAll(1);
                            setShowPlaybackDropdown(false);
                          }}
                        >
                          1x
                        </a>
                        <a
                          href="#"
                          className="block px-4 py-2 text-xs text-gray-200 hover:bg-gray-600"
                          role="menuitem"
                          onClick={() => {
                            setPlaybackRateAll(1.5);
                            setShowPlaybackDropdown(false);
                          }}
                        >
                          1.5x
                        </a>
                        <a
                          href="#"
                          className="block px-4 py-2 text-xs text-gray-200 hover:bg-gray-600"
                          role="menuitem"
                          onClick={() => {
                            setPlaybackRateAll(2);
                            setShowPlaybackDropdown(false);
                          }}
                        >
                          2x
                        </a>
                        <a
                          href="#"
                          className="block px-4 py-2 text-xs text-gray-200 hover:bg-gray-600"
                          role="menuitem"
                          onClick={() => {
                            setPlaybackRateAll(4);
                            setShowPlaybackDropdown(false);
                          }}
                        >
                          4x
                        </a>
                      </div>
                    </div>
                  )}
                </span>
              </div>
              <button
                className="xxxl:hidden text-white focus:ring-4 font-medium rounded-md text-xs px-3 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                onClick={() => setShowDropdown((prev) => !prev)}
              >
                Show All
              </button>
              {showDropdown && (
                <div className="absolute left-0 mt-2 w-min bg-gray-700 rounded-md shadow-lg z-50">
                  <div className="flex flex-wrap ">
                    {/* Playback speed buttons also in dropdown */}
                    <div className="inline-flex items-center ml-2 mb-2">
                      <button onClick={() => setPlaybackRateAll(0.5)} className={`px-2 py-1 text-xs ${playbackRate === 0.5 ? 'bg-blue-700 text-white' : 'bg-gray-600 text-gray-200'}`}>0.5x</button>
                      <button onClick={() => setPlaybackRateAll(1)} className={`px-2 py-1 text-xs ${playbackRate === 1 ? 'bg-blue-700 text-white' : 'bg-gray-600 text-gray-200'}`}>1x</button>
                      <button onClick={() => setPlaybackRateAll(1.5)} className={`px-2 py-1 text-xs ${playbackRate === 1.5 ? 'bg-blue-700 text-white' : 'bg-gray-600 text-gray-200'}`}>1.5x</button>
                      <button onClick={() => setPlaybackRateAll(2)} className={`px-2 py-1 text-xs ${playbackRate === 2 ? 'bg-blue-700 text-white' : 'bg-gray-600 text-gray-200'}`}>2x</button>
                    </div>
                    <button
                      onClick={() => {
                        if (grid == 0) setGrid(1);
                        else setGrid(0);
                      }}
                      id="dropdownNavbarLink"
                      class="w-fit inline-flex items-center mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                    >
                      Grid{" "}
                      {grid == 0 ? (
                        <FontAwesomeIcon className="ml-2" icon={faTh} />
                      ) : (
                        <FontAwesomeIcon className="ml-2" icon={faSquare} />
                      )}
                    </button>
                    <button
                      onClick={() => prevfunction(-1)}
                      className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                    >
                      <FaFastBackward />
                    </button>
                    <button
                      onClick={() => skipbackward(-1)}
                      className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                    >
                      <FaStepBackward />
                    </button>
                    <button
                      onClick={() => pausefunction(-1)}
                      className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                    >
                      <FaPause />
                    </button>
                    <button
                      onClick={() => playfunction(-1)}
                      className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                    >
                      <FaPlay />
                    </button>
                    <button
                      onClick={() => skipforward(-1)}
                      className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                    >
                      <FaStepForward />
                    </button>
                    <button
                      onClick={() => endfunction(-1)}
                      className="w-fit mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-2 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800"
                    >
                      <FaFastForward />
                    </button>
                    <span
                      className="w-fit flex items-center mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800
                    whitespace-nowrap"
                    >
                      Select:
                      <span
                        type="datetime-local"
                        id="by-date"
                        className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 whitespace-nowrap"
                        name="date-search"
                      >
                        {selectedDate.toDateString()}
                      </span>
                      Time:
                      <input
                        onChange={(e) => {
                          updateDatetime(e);
                        }}
                        type="time"
                        id="jump-time"
                        className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 whitespace-nowrap"
                        name="date-search"
                      />
                      <button
                        onClick={() => {
                          startPlaying();
                        }}
                        className="ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-700 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                      >
                        Jump
                      </button>
                    </span>

                    <span
                      className="w-fit flex items-center mt-1 mb-1 ml-2 text-white hover:ring-2 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-600 focus:outline-none hover:ring-blue-800
                    whitespace-nowrap"
                    >
                      Date:
                      <span
                        type="datetime-local"
                        id="by-date"
                        className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 whitespace-nowrap"
                        name="date-search"
                      >
                        {selectedDate.toDateString()}
                      </span>
                      Start:
                      <input
                        onChange={(e) => {
                          updateExportstart(e);
                        }}
                        type="time"
                        id="export-start"
                        className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 whitespace-nowrap"
                        name="date-search"
                      />
                      End:
                      <input
                        onChange={(e) => {
                          updateExportend(e);
                        }}
                        type="time"
                        id="export-end"
                        className=" px-2 ml-2 mr-2 text-white focus:ring-4 rounded-md text-xs bg-gray-500 focus:outline-none focus:ring-blue-800 whitespace-nowrap"
                        name="date-search"
                      />
                      <button
                        onClick={() => {
                          if (!cameraName) {
                            window.alert("Please Select a Camera");
                            return;
                          }
                          ensureCameraPermission(cameraName, "export", () => {
                            startExport();
                          });
                        }}
                        className="ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-700 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                      >
                        Export
                      </button>
                    </span>
                  </div>
                </div>
              )}
            </div>
            <div className="flex">
              <button
                onClick={() => {
                  localStorage.setItem(
                    "darkMode",
                    darkMode == "false" ? "true" : "false"
                  );

                  setDarkMode((darkMode) => {
                    if (darkMode == "false") return "true";
                    else return "false";
                  });
                }}
                className="mt-1 mb-1 ml-2 mr-64 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
              >
                {darkMode != "false" ? (
                  <label
                    htmlFor="Event Pop-Up Off"
                    className=" inline-flex items-center cursor-pointer mt-0.5"
                  >
                    <FaSun />
                  </label>
                ) : (
                  <label
                    htmlFor="Event Pop-Up On"
                    className=" inline-flex items-center cursor-pointer mt-0.5"
                  >
                    <FaMoon />
                  </label>
                )}
              </button>
              {/* <button
                className="mt-1 mb-1 ml-2 mr-64 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                onClick={deleteVideos}
              >
                Videos <MdDeleteForever className="inline text-base" />
              </button> */}
            </div>
          </div>
        </div>
      </div>

      <div
        id="drawer-navigation"
        className="liveSideBar fixed left-0 z-60 w-64 p-4 overflow-y-auto transition-transform -translate-x-full bg-gray-800"
        tabindex="-1"
        aria-labelledby="drawer-navigation-label"
      >
        <h5
          id="drawer-navigation-label"
          className="text-base font-semibold uppercase text-gray-400"
        >
          Menu
        </h5>
        <button
          onClick={() => handleClick()}
          type="button"
          data-drawer-hide="drawer-navigation"
          aria-controls="drawer-navigation"
          className="text-gray-400 bg-transparent rounded-lg text-xs p-1.5 absolute top-2.5 right-2.5 inline-flex items-center hover:bg-gray-600 hover:text-white"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <span className="sr-only">Close menu</span>
        </button>
        <div className="py-4 overflow-y-auto">
          <ul className="space-y-2 font-medium mt-2">
            {cameraList.map((camera) => {
              const hasAccess = hasCameraPermission(camera, "view");
              return (
                <li draggable="true" onDragStart={(ev) => {
                  ensureCameraPermission(camera, "view", () => {
                    dragStartHandle(ev)
                  });
                }
                } style={{ opacity: hasAccess ? 1 : 0.5 }}>
                  <a
                    href="#"
                    className="flex items-center p-2 rounded-lg text-white hover:bg-gray-700"
                  >
                    <FaVideo />
                    <span
                      onClick={(e) => {
                        ensureCameraPermission(camera, "view", () => {
                          setCameraName(e.target.innerText);
                          getVideoList(e.target.innerText);
                        })
                      }}
                      className="w-full ml-3"
                    >
                      {camera}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <aside
        id="logo-sidebar"
        className="fixed right-0 z-90 w-60 liveSideBar transition-transform -translate-x-0 border-r sm:translate-x-0 bg-neutral-900 border-gray-900"
        aria-label="Sidebar"
      >
        <div className="h-full px-3 pb-4 overflow-y-auto text-white bg-neutral-900">
          <center className="mb-2">{cameraName}</center>
          <Calendar
            className="!bg-gray-700 mt-1"
            onChange={handleDateChange}
            value={selectedDate}
            tileContent={({ date }) => {
              const formattedDate = `${String(date.getDate()).padStart(
                2,
                "0"
              )}-${String(date.getMonth() + 1).padStart(
                2,
                "0"
              )}-${date.getFullYear()}`;

              if (
                recordingDates[currentCount] &&
                recordingDates[currentCount].includes(formattedDate)
              ) {
                return (
                  <div>
                    <span className="red-dot"></span>
                  </div>
                );
              }
              return null;
            }}
          />


          <div className="flex place-content-center mb-4">
            <div className="flex justify-center mb-4">
              <button
                className={`px-4 py-1 text-sm font-medium border rounded-l-lg focus:z-10 focus:ring-2 border-white focus:text-blue-500 focus:ring-blue-700 ${!bookmarkFlag ? 'bg-blue-700 text-white' : 'bg-gray-600 text-gray-400 hover:text-white hover:bg-gray-700'}`}
                onClick={() => setbookmarkFlag(false)}
                title="Show PTZ Controls"
              >
                Recordings
              </button>
              <button
                className={`px-4 py-1 text-sm font-medium border rounded-r-lg focus:z-10 focus:ring-2 border-white focus:text-blue-500 focus:ring-blue-700 ${bookmarkFlag ? 'bg-blue-700 text-white' : 'bg-gray-600 text-gray-400 hover:text-white hover:bg-gray-700'}`}
                onClick={() => { setbookmarkFlag(true); }} // Fetch image settings on switch
                title="Show Image Settings"
              >
                Archive
              </button>
            </div>
          </div>


          {/* <div className="mb-2 flex justify-between">

                        <button onClick={() => filterbyDate()} className="mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800">
                            Search
                        </button>
                        <button className="mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800" onClick={clearSearch}>
                            Clear
                        </button>
                    </div> */}
          <table className="w-full border-collapse rounded-md shadow-md bg-gray-800 border-gray-700">
            <thead>
              {cameraName && (
                <tr className={`!bg-gray-700 text-white border-b`}>
                  <th className="!w-1/6 p-0 text-left font-semibold border-r border-gray-400 dark:border-gray-600">
                    <input type="checkbox" name="" id="" />
                  </th>
                  <th className={(bookmarkFlag ? "!w-1/5 " : "!w-3/5 ") + "p-3 text-left font-semibold border-r border-gray-400 dark:border-gray-600"}>
                    {bookmarkFlag ? "Tag" : "Date"}
                  </th>
                  <th className={(bookmarkFlag ? "!w-4/5 " : "!w-2/5 ") + "p-3 text-left font-semibold"}>Time</th>
                </tr>
              )}
            </thead>
            <tbody>
              <RenderSideList />
            </tbody>
          </table>
        </div>
      </aside>
      <div
        id="vid-box"
        style={{
          backgroundColor: darkMode != "false" ? "#202124" : "#ffffff",
          position: "relative",
          zIndex: -1,
        }}
        className={
          "z-0 items-center mt-10 max-h-screen overflow-hidden sm:mr-60" +
          (isActive ? " sm:ml-64" : " ")
        }
      >
        <div className="rounded-lg border-gray-700">
          <div className={"flexing "}>
            <div
              id="box-1"
              onDoubleClick={() => maxmize(0)}
              className={
                "vid-div-r videoContainer z-0" +
                (grid == 0 ? " fbr-100 " : grid == 1 ? " fbr-50" : " fb-33")
              }
            >
              <div
                className={
                  "remover-record flex justify-between w-full text-xl text-white bg-neutral-900"
                }
              >
                <button
                  id="cen-1"
                  className="text-xs ml-2"
                  onClick={(e) => {
                    setCameraName(e.target.innerText);
                    setVideoCount(0);
                    setCurrentCount(0);
                  }}
                ></button>
                <button
                  onClick={() => {
                    setVideoCount(0);
                    setCurrentCount(0);
                    removeVideo(0);
                  }}
                >
                  <FontAwesomeIcon className="mr-2" icon={faRectangleXmark} />
                </button>
              </div>
              <div className="customControls">
                <button onClick={() => prevfunction(0)} className="control-btn">
                  <FaFastBackward />
                </button>
                <button onClick={() => prevfunction(0)} className="control-btn">
                  <FaStepBackward />
                </button>
                <button
                  onClick={() => pausefunction(0)}
                  className="control-btn"
                >
                  <FaPause />
                </button>
                <button onClick={() => playfunction(0)} className="control-btn">
                  <FaPlay />
                </button>
                <button onClick={() => prevfunction(0)} className="control-btn">
                  <FaStepForward />
                </button>
                <button onClick={() => endfunction(0)} className="control-btn">
                  <FaFastForward />
                </button>
                <button onClick={() => fullscrn(0)} className="control-btn">
                  <FaExpand />
                </button>
                <div id="custom-seekbar-0">
                  <span></span>
                </div>
                <div id="time-0" className="time">
                  {/* {dateState.toLocaleString('en-US', {
                  hour: 'numeric',
                  minute: 'numeric',
                  second: 'numeric',
                  hour12: true,
                })} */}
                </div>
              </div>
              <video
                onDragOver={(ev) => dragOverHandler(ev)}
                onDrop={(ev) => dropHandler(ev)}
                onTimeUpdate={() => setIST(0)}
                onEnded={() => endfunction(0)}
                autoPlay
                id="hls-1"
                poster={
                  process.env.PUBLIC_URL +
                  (darkMode != "false" ? "dark-load.jpeg" : "vid-load.png")
                }
                className="vid-r"
              ></video>
              <video
                onDragOver={(ev) => dragOverHandler(ev)}
                onDrop={(ev) => dropHandler(ev)}
                onTimeUpdate={() => setIST(0)}
                onEnded={() => endfunction(0)}
                autoPlay
                id="hls-1x"
                poster={
                  process.env.PUBLIC_URL +
                  (darkMode != "false" ? "dark-load.jpeg" : "vid-load.png")
                }
                className="vid-r hidden"
              ></video>
            </div>

            <div
              id="box-2"
              onDoubleClick={() => maxmize(1)}
              className={
                "vid-div videoContainer z-0" +
                (grid == 0
                  ? " hidden fb-100 ml-20 mr-20 "
                  : grid == 1
                    ? " fbr-50"
                    : " fb-33")
              }
            >
              <div
                className={
                  "remover-record flex justify-between w-full text-right text-xl text-white bg-neutral-900"
                }
              >
                <button
                  id="cen-2"
                  className="text-xs ml-2"
                  onClick={(e) => {
                    setCameraName(e.target.innerText);
                    setVideoCount(1);
                    setCurrentCount(1);
                  }}
                ></button>
                <button
                  onClick={() => {
                    setVideoCount(1);
                    setCurrentCount(1);

                    removeVideo(1);
                  }}
                >
                  <FontAwesomeIcon className="mr-2" icon={faRectangleXmark} />
                </button>
              </div>
              <div className="customControls">
                {/* <button onClick={fullscrn} className="control-btn">FS</button> */}
                <button onClick={() => prevfunction(1)} className="control-btn">
                  <FaFastBackward />
                </button>
                <button
                  onClick={() => pausefunction(1)}
                  className="control-btn"
                >
                  <FaPause />
                </button>
                <button onClick={() => playfunction(1)} className="control-btn">
                  <FaPlay />
                </button>
                <button onClick={() => endfunction(1)} className="control-btn">
                  <FaFastForward />
                </button>
                <button onClick={() => fullscrn(1)} className="control-btn">
                  <FaExpand />
                </button>

                <div id="custom-seekbar-1">
                  <span></span>
                </div>
                <div id="time-1" className="time">
                  {/* {dateState.toLocaleString('en-US', {
                  hour: 'numeric',
                  minute: 'numeric',
                  second: 'numeric',
                  hour12: true,
                })} */}
                </div>
              </div>
              <video
                onDragOver={(ev) => dragOverHandler(ev)}
                onDrop={(ev) => dropHandler(ev)}
                onTimeUpdate={() => setIST(1)}
                onEnded={() => endfunction(1)}
                autoPlay
                id="hls-2"
                poster={
                  process.env.PUBLIC_URL +
                  (darkMode != "false" ? "dark-load.jpeg" : "vid-load.png")
                }
                className="vid-r"
              ></video>
              <video
                onDragOver={(ev) => dragOverHandler(ev)}
                onDrop={(ev) => dropHandler(ev)}
                onTimeUpdate={() => setIST(1)}
                onEnded={() => endfunction(1)}
                autoPlay
                id="hls-2x"
                poster={
                  process.env.PUBLIC_URL +
                  (darkMode != "false" ? "dark-load.jpeg" : "vid-load.png")
                }
                className="vid-r hidden"
              ></video>
            </div>
            <div
              id="box-3"
              onDoubleClick={() => maxmize(2)}
              className={
                " vid-div videoContainer z-0" +
                (grid == 0
                  ? " hidden fb-100 ml-20 mr-20 "
                  : grid == 1
                    ? " fbr-50"
                    : " fb-33")
              }
            >
              <div
                className={
                  "remover-record flex justify-between w-full text-right text-xl text-white bg-neutral-900"
                }
              >
                <button
                  id="cen-3"
                  className="text-xs ml-2"
                  onClick={(e) => {
                    setCameraName(e.target.innerText);
                    setVideoCount(2);
                    setCurrentCount(2);
                  }}
                ></button>
                <button
                  onClick={() => {
                    setVideoCount(2);
                    setCurrentCount(2);

                    removeVideo(2);
                  }}
                >
                  <FontAwesomeIcon className="mr-2" icon={faRectangleXmark} />
                </button>
              </div>
              <div className="customControls">
                {/* <button onClick={fullscrn} className="control-btn">FS</button> */}
                <button onClick={() => prevfunction(2)} className="control-btn">
                  <FaFastBackward />
                </button>
                <button
                  onClick={() => pausefunction(2)}
                  className="control-btn"
                >
                  <FaPause />
                </button>
                <button onClick={() => playfunction(2)} className="control-btn">
                  <FaPlay />
                </button>
                <button onClick={() => endfunction(2)} className="control-btn">
                  <FaFastForward />
                </button>
                <button onClick={() => fullscrn(2)} className="control-btn">
                  <FaExpand />
                </button>

                <div id="custom-seekbar-2">
                  <span></span>
                </div>
                <div id="time-2" className="time">
                  {/* {dateState.toLocaleString('en-US', {
                  hour: 'numeric',
                  minute: 'numeric',
                  second: 'numeric',
                  hour12: true,
                })} */}
                </div>
              </div>
              <video
                onDragOver={(ev) => dragOverHandler(ev)}
                onDrop={(ev) => dropHandler(ev)}
                onTimeUpdate={() => setIST(2)}
                onEnded={() => endfunction(2)}
                autoPlay
                id="hls-3"
                poster={
                  process.env.PUBLIC_URL +
                  (darkMode != "false" ? "dark-load.jpeg" : "vid-load.png")
                }
                className="vid-r"
              ></video>
              <video
                onDragOver={(ev) => dragOverHandler(ev)}
                onDrop={(ev) => dropHandler(ev)}
                onTimeUpdate={() => setIST(2)}
                onEnded={() => endfunction(2)}
                autoPlay
                id="hls-3x"
                poster={
                  process.env.PUBLIC_URL +
                  (darkMode != "false" ? "dark-load.jpeg" : "vid-load.png")
                }
                className="vid-r hidden"
              ></video>
            </div>
            <div
              id="box-4"
              onDoubleClick={() => maxmize(3)}
              className={
                "vid-div videoContainer z-0" +
                (grid == 0
                  ? " hidden fb-100 ml-20 mr-20 "
                  : grid == 1
                    ? " fbr-50"
                    : " fb-33")
              }
            >
              <div
                className={
                  "remover-record flex justify-between w-full text-right text-xl text-white bg-neutral-900"
                }
              >
                <button
                  id="cen-4"
                  className="text-xs ml-2"
                  onClick={(e) => {
                    setCameraName(e.target.innerText);
                    setVideoCount(3);
                    setCurrentCount(3);
                  }}
                ></button>
                <button
                  onClick={() => {
                    setVideoCount(3);
                    setCurrentCount(3);

                    removeVideo(3);
                  }}
                >
                  <FontAwesomeIcon className="mr-2" icon={faRectangleXmark} />
                </button>
              </div>
              <div className="customControls">
                {/* <button onClick={fullscrn} className="control-btn">FS</button> */}
                <button onClick={() => prevfunction(3)} className="control-btn">
                  <FaFastBackward />
                </button>
                <button
                  onClick={() => pausefunction(3)}
                  className="control-btn"
                >
                  <FaPause />
                </button>
                <button onClick={() => playfunction(3)} className="control-btn">
                  <FaPlay />
                </button>
                <button onClick={() => endfunction(3)} className="control-btn">
                  <FaFastForward />
                </button>
                <button onClick={() => fullscrn(3)} className="control-btn">
                  <FaExpand />
                </button>

                <div id="custom-seekbar-3">
                  <span></span>
                </div>
                <div id="time-3" className="time">
                  {/* {dateState.toLocaleString('en-US', {
                  hour: 'numeric',
                  minute: 'numeric',
                  second: 'numeric',
                  hour12: true,
                })} */}
                </div>
              </div>
              <video
                onDragOver={(ev) => dragOverHandler(ev)}
                onDrop={(ev) => dropHandler(ev)}
                onTimeUpdate={() => setIST(3)}
                onEnded={() => endfunction(3)}
                autoPlay
                id="hls-4"
                poster={
                  process.env.PUBLIC_URL +
                  (darkMode != "false" ? "dark-load.jpeg" : "vid-load.png")
                }
                className="vid-r"
              ></video>
              <video
                onDragOver={(ev) => dragOverHandler(ev)}
                onDrop={(ev) => dropHandler(ev)}
                onTimeUpdate={() => setIST(3)}
                onEnded={() => endfunction(3)}
                autoPlay
                id="hls-4x"
                poster={
                  process.env.PUBLIC_URL +
                  (darkMode != "false" ? "dark-load.jpeg" : "vid-load.png")
                }
                className="vid-r hidden"
              ></video>
            </div>
            <div
              className={
                "vid-div videoContainer z-0" +
                (grid == 0
                  ? " hidden fb-100 ml-20 mr-20 "
                  : grid == 1
                    ? " hidden fb-50"
                    : " fb-33")
              }
            >
              <div
                className={
                  "flex justify-between w-full text-right text-xl text-white bg-neutral-900"
                }
              >
                <button
                  id="cen-5"
                  className="text-xs ml-2"
                  onClick={(e) => {
                    setCameraName(e.target.innerText);
                  }}
                ></button>
                <button onClick={() => removeVideo(4)}>
                  <FontAwesomeIcon className="mr-2" icon={faRectangleXmark} />
                </button>
              </div>
              <div className="customControls">
                {/* <button onClick={fullscrn} className="control-btn">FS</button> */}
                <button onClick={() => prevfunction(4)} className="control-btn">
                  <FaFastBackward />
                </button>
                <button
                  onClick={() => pausefunction(4)}
                  className="control-btn"
                >
                  <FaPause />
                </button>
                <button onClick={() => playfunction(4)} className="control-btn">
                  <FaPlay />
                </button>
                <button onClick={() => endfunction(4)} className="control-btn">
                  <FaFastForward />
                </button>
                <button onClick={() => fullscrn(4)} className="control-btn">
                  <FaExpand />
                </button>

                <div id="custom-seekbar-4">
                  <span></span>
                </div>
                <div id="time-4" className="time">
                  {/* {dateState.toLocaleString('en-US', {
                  hour: 'numeric',
                  minute: 'numeric',
                  second: 'numeric',
                  hour12: true,
                })} */}
                </div>
              </div>
              <video
                onTimeUpdate={() => setIST(4)}
                onEnded={() => endfunction(4)}
                autoPlay
                id="hls-5"
                poster={process.env.PUBLIC_URL + "vid-load.png"}
                className="vid"
              ></video>
            </div>
            <div
              className={
                "vid-div videoContainer z-0" +
                (grid == 0
                  ? " hidden fb-100 ml-20 mr-20 "
                  : grid == 1
                    ? " hidden fb-50"
                    : " fb-33")
              }
            >
              <div
                className={
                  "flex justify-between w-full text-right text-xl text-white bg-neutral-900"
                }
              >
                <button
                  id="cen-6"
                  className="text-xs ml-2"
                  onClick={(e) => {
                    setCameraName(e.target.innerText);
                  }}
                ></button>
                <button onClick={() => removeVideo(5)}>
                  <FontAwesomeIcon className="mr-2" icon={faRectangleXmark} />
                </button>
              </div>
              <div className="customControls">
                {/* <button onClick={fullscrn} className="control-btn">FS</button> */}
                <button onClick={() => prevfunction(5)} className="control-btn">
                  <FaFastBackward />
                </button>
                <button
                  onClick={() => pausefunction(5)}
                  className="control-btn"
                >
                  <FaPause />
                </button>
                <button onClick={() => playfunction(5)} className="control-btn">
                  <FaPlay />
                </button>
                <button onClick={() => endfunction(5)} className="control-btn">
                  <FaFastForward />
                </button>
                <button onClick={() => fullscrn(5)} className="control-btn">
                  <FaExpand />
                </button>

                <div id="custom-seekbar-5">
                  <span></span>
                </div>
                <div id="time-5" className="time">
                  {/* {dateState.toLocaleString('en-US', {
                  hour: 'numeric',
                  minute: 'numeric',
                  second: 'numeric',
                  hour12: true,
                })} */}
                </div>
              </div>
              <video
                onTimeUpdate={() => setIST(5)}
                onEnded={() => endfunction(5)}
                autoPlay
                id="hls-6"
                poster={process.env.PUBLIC_URL + "vid-load.png"}
                className="vid"
              ></video>
            </div>
          </div>
        </div>
      </div>
      <ArchiveModal showSnap={showArchive} dat={selectedDate} exportEnd={exportEnd} exportStart={exportStart} cameraName={cameraName} onClose={handleArchiveClose} />
      <PermissionRequestModal
        open={permModalOpen}
        onClose={() => setPermModalOpen(false)}
        moduleName={permModuleRef.current}
        activityName={permActivityRef.current}
        cameraName={permCameraRef.current}
        onResult={handlePermResult}
      />
    </>
  );
}