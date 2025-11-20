import "../App.css";
import React, { useRef, useEffect, useState } from "react";
import Navbar from "../Components/Navbar";
import {
  FaArrowDown,
  FaCamera,
  FaChevronDown,
  FaMoon,
  FaSun,
  FaVideo,
  FaAlignCenter,
  FaArrowLeft,
  FaArrowRight,
  FaArrowUp,
  FaDotCircle,
  FaMinus,
  FaPlus,
} from "react-icons/fa";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCamera,
  faRecordVinyl,
  faRectangleXmark,
  faSpinner,
  faSquareFull,
  faTimes,
  faRefresh,
  faArrows,
  faGears,
  faTh,
  faRotateRight,
  faBolt,
  faClockRotateLeft,
} from "@fortawesome/free-solid-svg-icons";
import Mpegts from "mpegts.js";
// import AddGroupModal from './AddGroupModal' // Assuming AddGroupModal is external
import RotateModal from "./RotateModal"; // Assuming RotateModal is external
import SnapModal from "./SnapModal"; // Assuming SnapModal is external
import MotionDetectionModal from "./MotionDetectionModal"; // Assuming MotionDetectionModal is external
import { Link } from "react-router-dom";
import InstantModal from "./InstantModal"; // Assuming InstantModal is external
import VideoRotateModal from "./VideoRotateModal"; // Assuming VideoRotateModal is external
import { RiLayout2Fill, RiLayout4Fill } from "react-icons/ri";
import { TfiLayoutAccordionSeparated } from "react-icons/tfi";
import { BiSolidLayout } from "react-icons/bi";
import { VscLayoutPanelLeft } from "react-icons/vsc";

// Constants for PTZ commands
const PTZ_COMMANDS = {
  UP: "up",
  UP_LEFT: "ul",
  UP_RIGHT: "ur",
  LEFT: "lt",
  RIGHT: "rt",
  DOWN_LEFT: "dl",
  DOWN_RIGHT: "dr",
  DOWN: "dn",
  ZOOM_IN: "zi",
  ZOOM_OUT: "zo",
  CONTINUE_UP_LEFT: "contUl",
  CONTINUE_UP: "contUp",
  CONTINUE_UP_RIGHT: "contUr",
  CONTINUE_LEFT: "contLt",
  CONTINUE_RIGHT: "contRt",
  CONTINUE_DOWN_LEFT: "contDl",
  CONTINUE_DOWN_RIGHT: "contDr",
  CONTINUE_DOWN: "contDn",
  CONTINUE_ZOOM_IN: "contZi",
  CONTINUE_ZOOM_OUT: "contZo",
  INCREASE_FOCUS: "If",
  DECREASE_FOCUS: "Df",
  INCREASE_IRIS: "Ii",
  DECREASE_IRIS: "Di",
  SET_HOME: "Sh",
  GOTO_HOME: "Gh",
  STOP: "stop",
  CLICK_TO_MOVE: "clickToMove",
  SCROLL_ZOOM: "scrollZoom"
};

// Constants for Image settings commands
const IMAGE_SETTINGS = {
  SOURCE: "vidSource",
  BRIGHTNESS: "setBrt",
  CONTRAST: "setCon",
  SATURATION: "setSat",
  SHARPNESS: "setShp",
  BACKLIGHT: "setBackLight",
  EXPOSURE: "setExposure",
  FOCUS: "setFocus",
  IR_FILTER: "setIRFilter",
  DYNAMIC_RANGE: "setDynamicRange",
  WHITE_BALANCE: "setWhiteBalance",
};

export default function LLLive() {
  // State Hooks
  const [motioncamera, setmotioncamera] = useState("");
  const [smallRotate, setSmallRotate] = useState(false);
  const [smallGrid, setSmallGrid] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [layout, setLayout] = useState(false);
  const [layout1, setLayout1] = useState(false);
  const [layout2, setLayout2] = useState(false);
  const [removeGrid, setRemoveGrid] = useState(false);
  const [darkMode, setDarkMode] = useState(localStorage.getItem("darkMode"));
  const [eventPopUp, setEventPopUp] = useState(true);
  const [expand, setExpand] = useState(-1);
  const [ptzAndImage, setPtzAndImage] = useState(false);
  const [ptzActive, setPtzActive] = useState(false);
  const [grid, setGrid] = useState(() => {
    const savedGrid = sessionStorage.getItem("grid");
    return savedGrid ? parseInt(savedGrid, 10) : 2; // Default to 3x3 grid (index 2)
  });
  const [groups, setGroups] = useState([]);
  const [isActive, setIsActive] = useState(false); // Sidebar visibility
  const [videoCount, setVideoCount] = useState(0); // Index for next video placement
  const [rotate, setRotate] = useState(0); // Camera rotation interval in seconds
  const [showMotion, setShowMotion] = useState(false);
  const [showInstant, setShowInstant] = useState(false);
  // const [motionVideo, setMotionVideo] = useState(false); // This state seems unused
  const [showRotate, setShowRotateModal] = useState(false); // Custom rotate modal
  const [showVideoRotate, setShowVideoRotateModal] = useState(false); // Video rotate modal
  const [showSnap, setShowSnap] = useState(false); // Snapshot modal
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [sharpness, setSharpness] = useState(0);
  const [backLightComp, setBackLight] = useState(false); // Can be 'ON', 'OFF', false
  const [exposure, setExposure] = useState(false);       // Can be 'AUTO', 'MANUAL', false
  const [focus, setFocus] = useState(false);             // Can be 'AUTO', 'MANUAL', false
  const [irCutFilter, setIrCutFilter] = useState(false); // Can be 'AUTO', 'MANUAL', false
  // const [gamepad, setGamepad] = useState(null); // This state seems unused
  const [wideDynamicRange, setDynamicRange] = useState(false); // Can be 'ON', 'OFF', false
  const [whiteBalance, setWhiteBalance] = useState(false); // Can be 'AUTO', 'MANUAL', false
  const [startStopRecording, setStartStopRecording] = useState(Array(225).fill(true)); // Recording state for each grid slot
  const [previousGrid, setPreviousGrid] = useState([]); // Store grid state before fullscreen

  // Refs for non-reactive data or imperative access
  const api_node = localStorage.getItem("api_node");
  const apiUrl = localStorage.getItem("api");
  const wsUrl = localStorage.getItem("ws");
  const checkingInterval = useRef([]); // Interval IDs for stream health checks
  const interval = useRef(null); // Interval ID for camera rotation
  var metadata = useRef([]); // Track if metadata has arrived for streams
  var checkWaitOrPlay = useRef([]); // Timestamp of last stream activity check
  var waitOrPlay = useRef([]); // State of stream ('w'aiting, 'p'laying, 'l'oading)
  var media = useRef([]); // MediaRecorder instances
  var ports = useRef({}); // Map camera name to its stream port/path segment
  var videoRotateRef = useRef([]); // Refs to video elements for rotation
  var videoRotated = useRef(null); // Index of video currently being rotated
  var recordedChunks = useRef([]); // Chunks for video recording
  var clickTimeout = useRef(null); // Timeout for click vs double-click detection (PTZ)
  var scrollTimeout = useRef(null); // Timeout for scroll zoom throttling
  var lastReload = useRef(null); // Timestamp of last reloadAll action
  var ptzCamerasList = useRef({}); // Map camera name to [ip, user, pass]
  var cameraList = useRef([]); // List of all available camera names
  var rotateList = useRef([]); // List of cameras specifically in rotation sequence
  var dataUrl = useRef([]); // Data for snapshot modal [blob, name, time, dataURL]
  var idmap = useRef({}); // Map camera name to device ID
  var currentCam = useRef("NONE"); // Camera selected for PTZ/Image control
  var hlsArr = useRef([]); // Array storing {hls: mpegts_player, url: string, video: element}
  var videoLoaded = useRef([]); // Boolean array indicating if a video slot is loaded

  // Flags for drag and drop context
  let flagForVideoDrag = false;
  let flagForGroupDrag = false;
  let i; // Looping variable, often used for rotation index

  // Motion detection video element (seems unused in current rendering)
  let motionVideoElement = document.createElement("video");
  const motionVideoRef = useRef(motionVideoElement);
  motionVideoElement.setAttribute("ref", motionVideoRef); // This assignment doesn't directly link the ref in React way

  // Mpegts.js Configuration
  const config = {
    enableWorker: true,
    enableWorkerForMSE: true,
    isLive: true,
    liveBufferLatencyChasing: true,
    liveBufferLatencyChasingOnPaused: true,
    liveBufferLatencyMaxLatency: 2.5,
    liveBufferLatencyMinRemain: 0.1,
    liveSync: true,
    liveSyncMaxLatency: 0.2,
    liveSyncTargetLatency: 0.1,
    liveSyncPlaybackRate: 1.5,
    autoCleanupSourceBuffer: true,
    autoCleanupMaxBackwardDuration: 3,
    autoCleanupMinBackwardDuration: 2,
  };

  // --- Helper Functions ---

  // Logs errors and potentially alerts user
  function handlePlayerError(error) {
    console.error("MPEGTS Player Error:", error);
    if (error.type === Mpegts.ErrorTypes.NETWORK_ERROR) {
      console.warn("Network error detected. Stream might try to reconnect.");
      // Potentially add UI feedback or specific recovery logic here
    } else if (error.type === Mpegts.ErrorTypes.MEDIA_ERROR) {
      console.warn("Media error detected. Stream might try to reconnect.");
      // Potentially add UI feedback or specific recovery logic here
    } else {
      console.error("Unhandled mpegts.js error:", error);
      // Consider alerting the user for critical unhandled errors
      // alert("An error occurred while streaming. Please check console or refresh.");
    }
  }

  // Creates and manages an mpegts.js player instance
  async function createHLS(url, vidElement, index) {
    if (!vidElement) {
      console.error(`Video element for index ${index} not found.`);
      return;
    }
    try {
      metadata.current[index] = false;
      waitOrPlay.current[index] = "l"; // Set state to loading
      checkWaitOrPlay.current[index] = Date.now();
      vidElement.controls = false; // Ensure default controls are off

      const player = Mpegts.createPlayer(
        {
          type: "mpegts",
          isLive: true,
          url: url,
          hasAudio: false, // Explicitly disable audio if not needed
        },
        config
      );

      player.attachMediaElement(vidElement);

      // Event Listeners
      player.on(Mpegts.Events.ERROR, (err) => {
        console.error(`Mpegts Error on stream ${index} (${url}):`, err);
        handlePlayerError(err); // Use centralized error handler
        // Attempt recovery or cleanup
        // destroyHLS(index); // Consider destroying on fatal errors
      });
      player.on(Mpegts.Events.LOADING_COMPLETE, () => {
        // console.log(`Loading complete for stream ${index} (${url})`);
      });
      player.on(Mpegts.Events.METADATA_ARRIVED, () => {
        metadata.current[index] = true;
        // console.log(`Metadata arrived for stream ${index}`);
      });
      // Redundant error listeners? Mpegts.Events.ERROR should cover these.
      // player.on(Mpegts.ErrorTypes.MEDIA_ERROR, (e) => console.error(`Media Error ${index}:`, e));
      // player.on(Mpegts.ErrorTypes.NETWORK_ERROR, (e) => console.error(`Network Error ${index}:`, e));
      // player.on(Mpegts.ErrorTypes.OTHER_ERROR, (e) => console.error(`Other Error ${index}:`, e));

      await player.load(); // Ensure loading starts
      // Don't call play here if autoplay is on the video tag, might cause issues.
      // player.play().catch(e => console.error("Error auto-playing stream:", e));

      hlsArr.current[index] = {
        hls: player,
        url: url,
        video: vidElement,
      };
      videoLoaded.current[index] = true; // Mark as loaded *after* setup

    } catch (e) {
      console.error(`Failed to create HLS player for index ${index} (${url}):`, e);
      videoLoaded.current[index] = false; // Ensure it's marked as not loaded on failure
    }
  }

  // Destroys an mpegts.js player instance safely
  function destroyHLS(index) {
    if (hlsArr.current[index] && hlsArr.current[index].hls) {
      try {
        hlsArr.current[index].hls.pause();
        hlsArr.current[index].hls.unload();
        hlsArr.current[index].hls.detachMediaElement();
        hlsArr.current[index].hls.destroy();
        // console.log(`Destroyed HLS for index ${index}`);
      } catch (e) {
        console.error(`Error destroying HLS for index ${index}:`, e);
      } finally {
        hlsArr.current[index] = {}; // Clear the entry
        videoLoaded.current[index] = false;
        waitOrPlay.current[index] = undefined;
        checkWaitOrPlay.current[index] = undefined;
        metadata.current[index] = false;
        // Clear associated interval if necessary
        if (checkingInterval.current[index]) {
          clearInterval(checkingInterval.current[index]);
          checkingInterval.current[index] = null;
        }
        // Reset visual state
        const center = document.getElementById("cen-" + parseInt(index));
        const idEl = document.getElementById("id-" + parseInt(index));
        if (center) center.innerText = "";
        if (idEl) idEl.innerText = "";
        // Reset rotation/scale
        if (videoRotateRef.current[index]) {
          videoRotateRef.current[index].style.transform = `rotate(0deg) scale(1)`;
        }
        sessionStorage.removeItem(`hls-${index}`);
        sessionStorage.removeItem(`id-${index}`);
        sessionStorage.removeItem(`${index}-angle`);
        sessionStorage.removeItem(`${index}-scale`);
      }
    } else {
      videoLoaded.current[index] = false; // Ensure marked as not loaded if already gone
    }
  }


  // Get index from event target ID (e.g., "hls-5", "cen-12")
  function getIndexFromEvent(event) {
    const id = event.target?.id || event.currentTarget?.id;
    if (!id) return null;
    // Extract number part assuming format "prefix-number"
    const match = id.match(/-(\d+)$/);
    return match ? parseInt(match[1], 10) : null;
  }

  // Video event handlers
  function checkwait(ev) {
    const numid = getIndexFromEvent(ev);
    if (numid === null) return;
    // console.log(`Waiting detected on index ${numid}`);
    waitOrPlay.current[numid] = "w";
    checkWaitOrPlay.current[numid] = Date.now();
  }

  function checkplay(ev) {
    const numid = getIndexFromEvent(ev);
    if (numid === null) return;
    // console.log(`Playing detected on index ${numid}`);
    waitOrPlay.current[numid] = "p";
    checkWaitOrPlay.current[numid] = Date.now();
  }

  // Modal Handlers
  function handleRotateModal() { setShowRotateModal(true); }
  function handleVideoRotateModal() { setShowVideoRotateModal(true); }
  function handleSnapModal() { setShowSnap(true); }
  function handleSnapClose() { setShowSnap(false); }
  function handleMotion() { setShowMotion(true); }
  function handleVideoRotateClose() { setShowVideoRotateModal(false); }
  function handleRotateClose() { setShowRotateModal(false); }
  function handleInstantClose() { setShowInstant(false); /* Add HLS cleanup if needed */ }
  function handleMotionClose() { setShowMotion(false); /* Add HLS cleanup if needed */ }

  function handleInstant(i) {
    const center = document.getElementById("cen-" + parseInt(i));
    if (center && center.innerText) {
      localStorage.setItem("instantCamera", center.innerText);
      setShowInstant(true);
    } else {
      console.warn(`Cannot open instant playback: No camera name found for index ${i}`);
    }
  }

  // Fetch initial camera and group data
  async function getCamerasList() {
    try {
      const response = await axios.get(apiUrl + "camera_group_list/");
      const groupData = response.data;
      let cameras = [];
      let ptzList = {};
      let portMap = {};
      let deviceIdMap = {};

      groupData.forEach((group) => {
        const cameraSource = group.all_cameras_group ? group.all_cameras : group.camera_groups;
        if (cameraSource) {
          cameraSource.forEach((device) => {
            if (device.device_name && device.device_id) { // Ensure essential data exists
              cameras.push(device.device_name);
              deviceIdMap[device.device_name] = device.device_id;
              // Use modulo 5 for stream port/path as in original code
              portMap[device.device_name] = "stream" + (parseInt(device.device_id) % 5) + "/";
              if (device.ip_address && device.username && device.password) {
                ptzList[device.device_name] = [
                  device.ip_address, // Assuming IP includes port if needed, else split later
                  device.username,
                  device.password,
                ];
              }
            } else {
              console.warn("Skipping device due to missing name or ID:", device);
            }
          });
        }
      });

      // Update refs (use .current)
      cameraList.current = [...new Set(cameras)]; // Ensure unique names
      ptzCamerasList.current = ptzList;
      ports.current = portMap;
      idmap.current = deviceIdMap;

      setGroups(groupData); // Update state for UI
      // console.log("Camera List Updated:", cameraList.current);
      // console.log("PTZ List Updated:", ptzCamerasList.current);
      // console.log("Ports Updated:", ports.current);
      // console.log("ID Map Updated:", idmap.current);

    } catch (error) {
      console.error("Error fetching camera group list:", error);
      // Optionally: Set an error state to inform the user
    }
  }

  // Load videos based on sessionStorage on initial mount
  async function firstLoad() {
    const defaultGridSize = (grid + 1) * (grid + 1);
    for (let i = 0; i < defaultGridSize; i++) {
      const savedStreamPath = sessionStorage.getItem("hls-" + i);
      const savedDeviceId = sessionStorage.getItem("id-" + i); // Assuming format "(id)"
      const savedAngle = sessionStorage.getItem(i + "-angle");
      const savedScale = sessionStorage.getItem(i + "-scale");
      const vidElement = document.getElementById("hls-" + i);
      const centerElement = document.getElementById("cen-" + i);
      const idElement = document.getElementById("id-" + i);

      if (savedStreamPath && vidElement && centerElement && idElement) {
        // Extract camera name from stream path (assuming format: "streamX/CameraName")
        const parts = savedStreamPath.split('/');
        const cameraName = parts.length > 1 ? parts[1] : null;

        if (cameraName) {
          const url = wsUrl + savedStreamPath;
          centerElement.innerText = cameraName;
          idElement.innerText = savedDeviceId || ""; // Show saved ID if available
          await createHLS(url, vidElement, i); // createHLS now sets videoLoaded.current[i]

          // Apply saved rotation and scale
          if (savedAngle !== null && savedScale !== null && videoRotateRef.current[i]) {
            videoRotateRef.current[i].style.transform = `rotate(${savedAngle}deg) scale(${savedScale})`;
            // console.log(`Applied saved transform to video ${i}: rotate(${savedAngle}deg) scale(${savedScale})`);
          }
          // console.log(`Loaded video ${i} from session: ${cameraName}`);
        } else {
          console.warn(`Could not extract camera name from saved path for index ${i}: ${savedStreamPath}`);
          sessionStorage.removeItem("hls-" + i); // Clean up invalid entry
          sessionStorage.removeItem("id-" + i);
          sessionStorage.removeItem(i + "-angle");
          sessionStorage.removeItem(i + "-scale");
        }
      } else if (savedStreamPath) {
        console.warn(`Session data found for index ${i}, but element(s) missing.`);
        // Clean up potentially orphaned session data
        sessionStorage.removeItem("hls-" + i);
        sessionStorage.removeItem("id-" + i);
        sessionStorage.removeItem(i + "-angle");
        sessionStorage.removeItem(i + "-scale");
      }
    }
    // console.log("First load sequence completed.");
    // Set initial video count based on loaded videos (optional, depends on desired behavior)
    // Find the next empty slot or wrap around
    const firstEmpty = videoLoaded.current.findIndex((loaded, idx) => !loaded && idx < defaultGridSize);
    setVideoCount(firstEmpty !== -1 ? firstEmpty : 0);
  }

  // General API call helper for PTZ/Image settings
  async function sendCameraCommand(commandType, command, ...args) {
    const camName = currentCam.current;
    if (!camName || camName === "NONE") {
      console.warn("No camera selected for command:", command);
      return;
    }
    if (!ptzCamerasList.current[camName]) {
      console.warn(`PTZ/Image info not found for camera: ${camName}`);
      return;
    }

    const [ipWithPort, username, password] = ptzCamerasList.current[camName];
    const ip = ipWithPort.split(":")[0]; // Extract IP without port

    if (!ip || !username || !password) {
      console.warn(`Incomplete credentials for camera ${camName}`);
      return;
    }

    // Construct URL: base + command + ip + user + pass + other args
    const url = `${api_node}${command}/${ip}/${username}/${password}${args.length > 0 ? '/' + args.join('/') : ''}`;

    // console.log(`Sending command: ${command} to ${camName} at ${url}`);
    try {
      const res = await axios.get(url);
      // console.log(`Response for ${command} on ${camName}:`, res.data);
      // Handle specific responses if needed (e.g., updating state after vidSource)
      if (command === IMAGE_SETTINGS.SOURCE) {
        const data = res.data;
        // Multiply by 100 assuming API returns 0-1 range
        setBrightness(data.brt !== undefined ? data.brt * 100 : 0);
        setContrast(data.con !== undefined ? data.con * 100 : 0);
        setSaturation(data.sat !== undefined ? data.sat * 100 : 0);
        setSharpness(data.shp !== undefined ? data.shp * 100 : 0);
        // Use values directly if they exist, otherwise default to false/OFF/AUTO
        setBackLight(data.backLightComp || false); // Assuming 'ON'/'OFF' or boolean
        setExposure(data.exposure || false); // Assuming 'AUTO'/'MANUAL' or boolean
        setFocus(data.focus || false); // Assuming 'AUTO'/'MANUAL' or boolean
        setIrCutFilter(data.irCutFilter || false); // Assuming 'AUTO'/'MANUAL' or boolean
        setDynamicRange(data.wideDynamicRange || false); // Assuming 'ON'/'OFF' or boolean
        setWhiteBalance(data.whiteBalance || false); // Assuming 'AUTO'/'MANUAL' or boolean
      }
    } catch (e) {
      console.error(`Error sending command ${command} to ${camName}:`, e);
    }
  }

  // PTZ Action Functions (using helper)
  function ptzUp() { sendCameraCommand("ptz", PTZ_COMMANDS.UP); }
  function ptzUpLeft() { sendCameraCommand("ptz", PTZ_COMMANDS.UP_LEFT); }
  function ptzUpRight() { sendCameraCommand("ptz", PTZ_COMMANDS.UP_RIGHT); }
  function ptzLeft() { sendCameraCommand("ptz", PTZ_COMMANDS.LEFT); }
  function ptzRight() { sendCameraCommand("ptz", PTZ_COMMANDS.RIGHT); }
  function ptzDownLeft() { sendCameraCommand("ptz", PTZ_COMMANDS.DOWN_LEFT); }
  function ptzDownRight() { sendCameraCommand("ptz", PTZ_COMMANDS.DOWN_RIGHT); }
  function ptzDown() { sendCameraCommand("ptz", PTZ_COMMANDS.DOWN); }
  function ptzZoomIn() { sendCameraCommand("ptz", PTZ_COMMANDS.ZOOM_IN); }
  function ptzZoomOut() { sendCameraCommand("ptz", PTZ_COMMANDS.ZOOM_OUT); }
  function continuePtzUpLeft() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_UP_LEFT); }
  function continuePtzUp() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_UP); }
  function continuePtzUpRight() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_UP_RIGHT); }
  function continuePtzLeft() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_LEFT); }
  function continuePtzRight() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_RIGHT); }
  function continuePtzDownLeft() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_DOWN_LEFT); }
  function continuePtzDownRight() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_DOWN_RIGHT); }
  function continuePtzDown() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_DOWN); }
  function continuePtzZoomIn() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_ZOOM_IN); }
  function continuePtzZoomOut() { sendCameraCommand("ptz", PTZ_COMMANDS.CONTINUE_ZOOM_OUT); }
  function increaseFocus() { sendCameraCommand("ptz", PTZ_COMMANDS.INCREASE_FOCUS); }
  function decreaseFocus() { sendCameraCommand("ptz", PTZ_COMMANDS.DECREASE_FOCUS); }
  function increaseIris() { sendCameraCommand("ptz", PTZ_COMMANDS.INCREASE_IRIS); }
  function decreaseIris() { sendCameraCommand("ptz", PTZ_COMMANDS.DECREASE_IRIS); }
  function setHomePosition() { sendCameraCommand("ptz", PTZ_COMMANDS.SET_HOME); }
  function gotoHomePosition() { sendCameraCommand("ptz", PTZ_COMMANDS.GOTO_HOME); }
  function ptzStop() { sendCameraCommand("ptz", PTZ_COMMANDS.STOP); }

  // Image Setting Action Functions (using helper)
  function videoSource() { sendCameraCommand("image", IMAGE_SETTINGS.SOURCE); }
  function changeBrightness(value) { setBrightness(value); sendCameraCommand("image", IMAGE_SETTINGS.BRIGHTNESS, value / 100); } // Send as 0-1
  function changeContrast(value) { setContrast(value); sendCameraCommand("image", IMAGE_SETTINGS.CONTRAST, value / 100); } // Send as 0-1
  function changeSaturation(value) { setSaturation(value); sendCameraCommand("image", IMAGE_SETTINGS.SATURATION, value / 100); } // Send as 0-1
  function changeSharpness(value) { setSharpness(value); sendCameraCommand("image", IMAGE_SETTINGS.SHARPNESS, value / 100); } // Send as 0-1
  function changeBacklight(value) { setBackLight(value); sendCameraCommand("image", IMAGE_SETTINGS.BACKLIGHT, value); } // Send 'ON'/'OFF'
  function changeExposure(value) { setExposure(value); sendCameraCommand("image", IMAGE_SETTINGS.EXPOSURE, value); } // Send 'AUTO'/'MANUAL'
  function changeFocus(value) { setFocus(value); sendCameraCommand("image", IMAGE_SETTINGS.FOCUS, value); } // Send 'AUTO'/'MANUAL'
  function changeIRFilter(value) { setIrCutFilter(value); sendCameraCommand("image", IMAGE_SETTINGS.IR_FILTER, value); } // Send 'AUTO'/'MANUAL'
  function changeDynamicRange(value) { setDynamicRange(value); sendCameraCommand("image", IMAGE_SETTINGS.DYNAMIC_RANGE, value); } // Send 'ON'/'OFF'
  function changeWhitBalance(value) { setWhiteBalance(value); sendCameraCommand("image", IMAGE_SETTINGS.WHITE_BALANCE, value); } // Send 'AUTO'/'MANUAL'

  // --- Video Grid Management ---

  // Adds or replaces a video in the grid
  async function addVideo(event) {
    const cameraName = event.target.innerText;
    if (!cameraName || !ports.current[cameraName] || !idmap.current[cameraName]) {
      console.warn("Cannot add video: Invalid camera name or missing data for", cameraName);
      return;
    }

    const targetIndex = videoCount; // Use the current videoCount as the target index
    const streamPathSegment = ports.current[cameraName];
    const deviceId = idmap.current[cameraName];
    const url = wsUrl + streamPathSegment + cameraName;
    const vidElement = document.getElementById("hls-" + targetIndex);
    const centerElement = document.getElementById("cen-" + targetIndex);
    const idElement = document.getElementById("id-" + targetIndex);

    if (!vidElement || !centerElement || !idElement) {
      console.error(`Cannot add video: Target elements not found for index ${targetIndex}`);
      return;
    }

    // If video slot is already loaded, destroy the old one first
    if (videoLoaded.current[targetIndex]) {
      // console.log(`Replacing video at index ${targetIndex} with ${cameraName}`);
      destroyHLS(targetIndex); // Safely remove the existing stream
    } else {
      // console.log(`Adding video ${cameraName} to index ${targetIndex}`);
    }

    // Update UI and Session Storage
    centerElement.innerText = cameraName;
    idElement.innerText = `(${deviceId})`;
    sessionStorage.setItem("hls-" + targetIndex, streamPathSegment + cameraName);
    sessionStorage.setItem("id-" + targetIndex, `(${deviceId})`);
    // Reset rotation/scale for the new video
    if (videoRotateRef.current[targetIndex]) {
      videoRotateRef.current[targetIndex].style.transform = `rotate(0deg) scale(1)`;
    }
    sessionStorage.setItem(targetIndex + "-angle", "0");
    sessionStorage.setItem(targetIndex + "-scale", "1");

    // Add to rotation list if not already there (optional, based on desired behavior)
    if (!rotateList.current.includes(cameraName)) {
      rotateList.current.push(cameraName);
    }

    // Create the new HLS stream
    await createHLS(url, vidElement, targetIndex);

    // Update videoCount to point to the *next* available slot
    const maxGridSize = (grid + 1) * (grid + 1); // Consider layout modes later if needed
    let nextIndex = (targetIndex + 1) % maxGridSize;
    // Optional: Find the *actual* next empty slot if desired, otherwise just wrap around
    // while (videoLoaded.current[nextIndex] && nextIndex !== targetIndex) {
    //     nextIndex = (nextIndex + 1) % maxGridSize;
    // }
    setVideoCount(nextIndex); // Update state for the next add operation
  }

  // Reloads a specific video stream
  async function reloadVideo(index) {
    if (videoLoaded.current[index] && hlsArr.current[index] && hlsArr.current[index].url) {
      // console.log(`Reloading video at index ${index}: ${hlsArr.current[index].url}`);
      const url = hlsArr.current[index].url;
      const video = hlsArr.current[index].video;
      const currentTransform = videoRotateRef.current[index]?.style.transform || 'rotate(0deg) scale(1)'; // Preserve transform

      // Check if the video element still exists
      if (!video || !document.body.contains(video)) {
        console.warn(`Video element for index ${index} no longer exists. Cannot reload.`);
        destroyHLS(index); // Clean up refs and session storage
        return;
      }

      destroyHLS(index); // Destroy the current player cleanly
      await createHLS(url, video, index); // Recreate the player

      // Reapply transform after recreation might be needed if createHLS resets it
      if (videoRotateRef.current[index]) {
        videoRotateRef.current[index].style.transform = currentTransform;
      }
    } else {
      // console.log(`Skipping reload for unloaded video at index ${index}`);
    }
  }

  // Removes a video from a specific grid slot
  function removeVideo(index) {
    if (videoLoaded.current[index]) {
      // console.log(`Removing video from index ${index}`);
      destroyHLS(index); // Use centralized cleanup
      // Optionally update videoCount to this now empty slot
      // setVideoCount(index);
    }
  }

  // Reloads all currently loaded video streams
  function reloadAll() {
    // console.log("Reloading all active videos...");
    // Optional: Add throttling like in original code if needed
    // if (lastReload.current && Date.now() - lastReload.current <= 5000) {
    //     console.log("Reload all throttled.");
    //     return;
    // }
    // lastReload.current = Date.now();

    const currentGridSize = (grid + 1) * (grid + 1); // Adjust based on layout later
    for (let i = 0; i < currentGridSize; i++) {
      if (videoLoaded.current[i]) {
        reloadVideo(i);
      }
    }
  }

  // Removes all videos from the grid
  function removeAll() {
    // console.log("Removing all videos...");
    rotateList.current = []; // Clear specific rotation list
    // cameraSet.clear(); // Clear set if it were used
    const maxPossibleSlots = 225; // Iterate up to the maximum possible grid size
    for (let i = 0; i < maxPossibleSlots; i++) {
      if (videoLoaded.current[i]) {
        removeVideo(i); // Use the removeVideo function for proper cleanup
      }
      // Also clear any leftover session storage just in case
      sessionStorage.removeItem(`hls-${i}`);
      sessionStorage.removeItem(`id-${i}`);
      sessionStorage.removeItem(`${i}-angle`);
      sessionStorage.removeItem(`${i}-scale`);
    }
    setVideoCount(0); // Reset the counter to the beginning
    setGrid(2); // Optionally reset grid to default (e.g., 3x3)
    sessionStorage.removeItem("grid"); // Clear saved grid setting
    setLayout(false); // Reset layout modes
    setLayout1(false);
    setLayout2(false);
  }

  // Plays a group of cameras starting from the current videoCount
  async function playGroup(group) {
    if (!group) return;

    const camerasToPlay = group.all_cameras ? group.all_cameras : group.camera_groups;
    if (!camerasToPlay || camerasToPlay.length === 0) {
      console.warn("Group has no cameras to play:", group.group_name || group.all_cameras_group);
      return;
    }

    // console.log(`Playing group: ${group.group_name || group.all_cameras_group}`);
    let currentPlacementIndex = videoCount;
    let maxReachedIndex = -1;
    const maxPossibleSlots = 225; // Define max possible slots

    for (const device of camerasToPlay) {
      if (!device.device_name || !ports.current[device.device_name] || !idmap.current[device.device_name]) {
        console.warn("Skipping device in group due to missing data:", device);
        continue;
      }

      const cameraName = device.device_name;
      const streamPathSegment = ports.current[cameraName];
      const deviceId = idmap.current[cameraName];
      const url = wsUrl + streamPathSegment + cameraName;
      const targetIndex = currentPlacementIndex % maxPossibleSlots; // Wrap around if exceeds max slots

      const vidElement = document.getElementById("hls-" + targetIndex);
      const centerElement = document.getElementById("cen-" + targetIndex);
      const idElement = document.getElementById("id-" + targetIndex);

      if (!vidElement || !centerElement || !idElement) {
        console.error(`Cannot play group camera: Target elements not found for index ${targetIndex}`);
        // Decide whether to stop or continue to next camera/slot
        currentPlacementIndex++; // Move to next slot even if current failed
        continue;
      }

      // If video slot is already loaded, destroy the old one first
      if (videoLoaded.current[targetIndex]) {
        // console.log(`Replacing video at index ${targetIndex} with ${cameraName} (from group)`);
        destroyHLS(targetIndex);
      }

      // Update UI and Session Storage
      centerElement.innerText = cameraName;
      idElement.innerText = `(${deviceId})`;
      sessionStorage.setItem("hls-" + targetIndex, streamPathSegment + cameraName);
      sessionStorage.setItem("id-" + targetIndex, `(${deviceId})`);
      if (videoRotateRef.current[targetIndex]) {
        videoRotateRef.current[targetIndex].style.transform = `rotate(0deg) scale(1)`;
      }
      sessionStorage.setItem(targetIndex + "-angle", "0");
      sessionStorage.setItem(targetIndex + "-scale", "1");

      // Add to rotation list (optional)
      if (!rotateList.current.includes(cameraName)) {
        rotateList.current.push(cameraName);
      }

      // Create the new HLS stream
      await createHLS(url, vidElement, targetIndex);

      maxReachedIndex = Math.max(maxReachedIndex, targetIndex);
      currentPlacementIndex++; // Move to the next slot for the next camera
    }

    // Auto-adjust grid size based on the highest index filled
    if (maxReachedIndex >= 0) {
      const requiredGrid = Math.ceil(Math.sqrt(maxReachedIndex + 1)) - 1;
      // Find the smallest grid size that fits maxReachedIndex
      let newGrid = 0;
      while ((newGrid + 1) * (newGrid + 1) <= maxReachedIndex) {
        newGrid++;
      }
      if (newGrid > grid) {
        // console.log(`Auto-adjusting grid from ${grid} to ${newGrid} to fit group.`);
        // setGrid(newGrid); // Consider if this should override user's grid choice
      }
      // Update videoCount to the next available slot after the group finished
      setVideoCount(currentPlacementIndex % maxPossibleSlots);
    } else {
      // If no cameras were actually placed, don't change videoCount
      console.warn("No cameras were successfully placed from the group.");
    }

    // console.log("Finished playing group.");
  }

  // Rotates cameras in the grid based on the `rotate` interval
  async function rotateCameras() {
    const gridValue = layout ? 12 : (layout1 ? 21 : (layout2 ? 14 : (grid + 1) * (grid + 1)));
    if (gridValue <= 0) return; // No grid slots to rotate

    const camerasToRotate = rotateList.current.length > 0 ? rotateList.current : cameraList.current;
    if (camerasToRotate.length === 0) {
      // console.log("No cameras available to rotate.");
      return; // No cameras to rotate
    }

    // 'i' is the index within camerasToRotate, make it persistent across calls if needed
    // For simplicity here, let's assume 'i' resets or is managed externally if needed.
    // Using videoCount as the *starting slot* to replace.
    let currentRotationIndex = 0; // Index within camerasToRotate list
    let startSlotIndex = videoCount; // Where to start placing in the grid

    // console.log(`Rotating cameras. Grid size: ${gridValue}, Source list size: ${camerasToRotate.length}, Start slot: ${startSlotIndex}`);

    for (let slotOffset = 0; slotOffset < gridValue; slotOffset++) {
      const targetSlotIndex = (startSlotIndex + slotOffset) % gridValue;
      const cameraName = camerasToRotate[currentRotationIndex % camerasToRotate.length];

      // Skip if the target slot is currently in fullscreen (handled by fullscreen logic)
      // This check might be complex depending on how fullscreen state is tracked.
      // Assuming fullscreen uses a dedicated slot (e.g., 225) or CSS classes.
      const vidDiv = document.getElementById(`vid-div-${targetSlotIndex}`);
      if (vidDiv && vidDiv.classList.contains('hidden')) { // Basic check if hidden by fullscreen
        // console.log(`Skipping rotation for hidden/fullscreen slot ${targetSlotIndex}`);
        // Need to decide if we skip the camera or the slot. Skipping slot for now.
        continue;
      }

      if (!cameraName || !ports.current[cameraName] || !idmap.current[cameraName]) {
        console.warn("Skipping rotation: Invalid camera name or missing data for", cameraName);
        currentRotationIndex++; // Move to next camera even if current is invalid
        continue;
      }

      const streamPathSegment = ports.current[cameraName];
      const deviceId = idmap.current[cameraName];
      const url = wsUrl + streamPathSegment + cameraName;
      const vidElement = document.getElementById("hls-" + targetSlotIndex);
      const centerElement = document.getElementById("cen-" + targetSlotIndex);
      const idElement = document.getElementById("id-" + targetSlotIndex);

      if (!vidElement || !centerElement || !idElement) {
        console.error(`Cannot rotate camera: Target elements not found for index ${targetSlotIndex}`);
        currentRotationIndex++; // Move to next camera
        continue; // Skip this slot
      }

      // console.log(`Rotating slot ${targetSlotIndex} with camera ${cameraName}`);

      // If video slot is already loaded, destroy the old one first
      if (videoLoaded.current[targetSlotIndex]) {
        destroyHLS(targetSlotIndex);
      }

      // Update UI and Session Storage
      centerElement.innerText = cameraName;
      idElement.innerText = `(${deviceId})`;
      sessionStorage.setItem("hls-" + targetSlotIndex, streamPathSegment + cameraName);
      sessionStorage.setItem("id-" + targetSlotIndex, `(${deviceId})`);
      if (videoRotateRef.current[targetSlotIndex]) {
        videoRotateRef.current[targetSlotIndex].style.transform = `rotate(0deg) scale(1)`;
      }
      sessionStorage.setItem(targetSlotIndex + "-angle", "0");
      sessionStorage.setItem(targetSlotIndex + "-scale", "1");

      // Create the new HLS stream
      await createHLS(url, vidElement, targetSlotIndex);

      currentRotationIndex++; // Move to the next camera in the list
    }

    // Update videoCount to the next slot after the rotation cycle finished
    setVideoCount((startSlotIndex + gridValue) % gridValue); // Should be the same as startSlotIndex if it wrapped
    // Update the persistent rotation index 'i' if it's managed outside this function scope
  }

  // --- Drag and Drop Handlers ---

  // Drag start for sidebar camera/group items
  function dragStartHandle(ev) {
    flagForVideoDrag = false;
    flagForGroupDrag = false; // Reset flags
    const spanElement = ev.target.querySelector("span"); // Assume camera name is in a span
    if (spanElement) {
      ev.dataTransfer.setData("text/plain", spanElement.innerText);
      ev.dataTransfer.effectAllowed = "copy";
      // console.log("Dragging camera:", spanElement.innerText);
    } else {
      console.warn("Could not find camera name span in dragged item:", ev.target);
      ev.preventDefault(); // Prevent drag if data is wrong
    }
  }

  function dragStartHandleGroup(ev) {
    flagForVideoDrag = false;
    flagForGroupDrag = true; // Set group drag flag
    const groupName = ev.target.innerText.split('\n')[0]; // Get first line as group name
    ev.dataTransfer.setData("text/plain", groupName);
    ev.dataTransfer.effectAllowed = "copy";
    // console.log("Dragging group:", groupName);
  }

  // Drag start for video elements within the grid
  function dragStartHandleVideo(ev) {
    flagForGroupDrag = false;
    flagForVideoDrag = true; // Set video drag flag
    // Get the video container div's ID (e.g., "vid-div-5")
    const containerDiv = ev.target.closest('.vid-div');
    if (containerDiv) {
      const videoId = containerDiv.id; // e.g., "vid-div-5"
      ev.dataTransfer.setData("text/plain", videoId);
      ev.dataTransfer.effectAllowed = "move";
      // console.log("Dragging video from container:", videoId);
    } else {
      console.warn("Could not find video container for dragged video element:", ev.target);
      ev.preventDefault();
    }
  }

  // Prevent default behavior to allow dropping
  function dragOverHandler(ev) {
    ev.preventDefault();
    ev.dataTransfer.dropEffect = flagForVideoDrag ? "move" : "copy"; // Indicate move or copy
  }

  // Handle the drop event on a video container
  async function dropHandler(ev) {
    ev.preventDefault();
    const droppedData = ev.dataTransfer.getData("text/plain");
    const targetElement = ev.currentTarget; // The element where the drop occurred (should be vid-div-*)

    if (!targetElement || !targetElement.id || !targetElement.id.startsWith('vid-div-')) {
      console.warn("Drop target is not a valid video container:", targetElement);
      return;
    }

    const targetIndex = parseInt(targetElement.id.split('-')[2], 10);
    if (isNaN(targetIndex)) {
      console.warn("Could not parse index from target container ID:", targetElement.id);
      return;
    }

    // console.log(`Drop event on index ${targetIndex}. Data: ${droppedData}. VideoDrag: ${flagForVideoDrag}, GroupDrag: ${flagForGroupDrag}`);

    // Case 1: Dropping a camera from the sidebar
    if (!flagForVideoDrag && !flagForGroupDrag) {
      const cameraName = droppedData;
      await handleCameraDrop(cameraName, targetIndex);
    }
    // Case 2: Dropping (moving) a video from another grid slot
    else if (flagForVideoDrag) {
      const sourceContainerId = droppedData; // e.g., "vid-div-5"
      const sourceIndex = parseInt(sourceContainerId.split('-')[2], 10);
      if (!isNaN(sourceIndex) && sourceIndex !== targetIndex) {
        await handleVideoSwap(sourceIndex, targetIndex);
      } else if (isNaN(sourceIndex)) {
        console.warn("Could not parse source index from dragged video ID:", sourceContainerId);
      }
    }
    // Case 3: Dropping a group from the sidebar
    else if (flagForGroupDrag) {
      const groupName = droppedData;
      await handleGroupDrop(groupName, targetIndex);
    }

    // Reset flags after drop
    flagForVideoDrag = false;
    flagForGroupDrag = false;
  }

  // Helper function to handle dropping a single camera onto a slot
  async function handleCameraDrop(cameraName, targetIndex) {
    // console.log(`Handling camera drop: ${cameraName} onto index ${targetIndex}`);
    if (!cameraName || !ports.current[cameraName] || !idmap.current[cameraName]) {
      console.warn("Cannot drop camera: Invalid camera name or missing data for", cameraName);
      return;
    }

    const streamPathSegment = ports.current[cameraName];
    const deviceId = idmap.current[cameraName];
    const url = wsUrl + streamPathSegment + cameraName;
    const vidElement = document.getElementById("hls-" + targetIndex);
    const centerElement = document.getElementById("cen-" + targetIndex);
    const idElement = document.getElementById("id-" + targetIndex);

    if (!vidElement || !centerElement || !idElement) {
      console.error(`Cannot drop camera: Target elements not found for index ${targetIndex}`);
      return;
    }

    if (videoLoaded.current[targetIndex]) {
      destroyHLS(targetIndex);
    }

    centerElement.innerText = cameraName;
    idElement.innerText = `(${deviceId})`;
    sessionStorage.setItem("hls-" + targetIndex, streamPathSegment + cameraName);
    sessionStorage.setItem("id-" + targetIndex, `(${deviceId})`);
    if (videoRotateRef.current[targetIndex]) {
      videoRotateRef.current[targetIndex].style.transform = `rotate(0deg) scale(1)`;
    }
    sessionStorage.setItem(targetIndex + "-angle", "0");
    sessionStorage.setItem(targetIndex + "-scale", "1");

    if (!rotateList.current.includes(cameraName)) {
      rotateList.current.push(cameraName);
    }

    await createHLS(url, vidElement, targetIndex);
    // Optional: Update videoCount intelligently
    // setVideoCount((targetIndex + 1) % ((grid + 1) * (grid + 1)));
  }

  // Helper function to handle swapping two videos within the grid
  async function handleVideoSwap(sourceIndex, targetIndex) {
    // console.log(`Handling video swap: index ${sourceIndex} <-> ${targetIndex}`);

    const sourceLoaded = videoLoaded.current[sourceIndex];
    const targetLoaded = videoLoaded.current[targetIndex];

    // Get data for both slots (from elements/session storage)
    const sourceCamName = document.getElementById(`cen-${sourceIndex}`)?.innerText;
    const targetCamName = document.getElementById(`cen-${targetIndex}`)?.innerText;
    const sourceIdText = document.getElementById(`id-${sourceIndex}`)?.innerText;
    const targetIdText = document.getElementById(`id-${targetIndex}`)?.innerText;
    const sourceStreamPath = sessionStorage.getItem(`hls-${sourceIndex}`);
    const targetStreamPath = sessionStorage.getItem(`hls-${targetIndex}`);
    const sourceAngle = sessionStorage.getItem(`${sourceIndex}-angle`) || "0";
    const sourceScale = sessionStorage.getItem(`${sourceIndex}-scale`) || "1";
    const targetAngle = sessionStorage.getItem(`${targetIndex}-angle`) || "0";
    const targetScale = sessionStorage.getItem(`${targetIndex}-scale`) || "1";

    const sourceVidElement = document.getElementById(`hls-${sourceIndex}`);
    const targetVidElement = document.getElementById(`hls-${targetIndex}`);
    const sourceCenterElement = document.getElementById(`cen-${sourceIndex}`);
    const targetCenterElement = document.getElementById(`cen-${targetIndex}`);
    const sourceIdElement = document.getElementById(`id-${sourceIndex}`);
    const targetIdElement = document.getElementById(`id-${targetIndex}`);

    // Check if elements exist
    if (!sourceVidElement || !targetVidElement || !sourceCenterElement || !targetCenterElement || !sourceIdElement || !targetIdElement) {
      console.error("Cannot swap videos: One or both video slots' elements are missing.");
      return;
    }

    // --- Swap Logic ---
    // 1. Destroy existing players in both slots to prevent conflicts
    if (sourceLoaded) destroyHLS(sourceIndex);
    if (targetLoaded) destroyHLS(targetIndex);

    // 2. Update Session Storage
    if (targetStreamPath && targetCamName) {
      sessionStorage.setItem(`hls-${sourceIndex}`, targetStreamPath);
      sessionStorage.setItem(`id-${sourceIndex}`, targetIdText);
      sessionStorage.setItem(`${sourceIndex}-angle`, targetAngle);
      sessionStorage.setItem(`${sourceIndex}-scale`, targetScale);
    } else {
      sessionStorage.removeItem(`hls-${sourceIndex}`);
      sessionStorage.removeItem(`id-${sourceIndex}`);
      sessionStorage.removeItem(`${sourceIndex}-angle`);
      sessionStorage.removeItem(`${sourceIndex}-scale`);
    }
    if (sourceStreamPath && sourceCamName) {
      sessionStorage.setItem(`hls-${targetIndex}`, sourceStreamPath);
      sessionStorage.setItem(`id-${targetIndex}`, sourceIdText);
      sessionStorage.setItem(`${targetIndex}-angle`, sourceAngle);
      sessionStorage.setItem(`${targetIndex}-scale`, sourceScale);
    } else {
      sessionStorage.removeItem(`hls-${targetIndex}`);
      sessionStorage.removeItem(`id-${targetIndex}`);
      sessionStorage.removeItem(`${targetIndex}-angle`);
      sessionStorage.removeItem(`${targetIndex}-scale`);
    }

    // 3. Update DOM Elements (Text and Transforms)
    sourceCenterElement.innerText = targetCamName || "";
    targetCenterElement.innerText = sourceCamName || "";
    sourceIdElement.innerText = targetIdText || "";
    targetIdElement.innerText = sourceIdText || "";
    if (videoRotateRef.current[sourceIndex]) {
      videoRotateRef.current[sourceIndex].style.transform = `rotate(${targetAngle}deg) scale(${targetScale})`;
    }
    if (videoRotateRef.current[targetIndex]) {
      videoRotateRef.current[targetIndex].style.transform = `rotate(${sourceAngle}deg) scale(${sourceScale})`;
    }

    // 4. Recreate HLS players if the source/target had a video
    if (targetLoaded && targetStreamPath && targetCamName) {
      const targetUrl = wsUrl + targetStreamPath;
      await createHLS(targetUrl, sourceVidElement, sourceIndex);
    }
    if (sourceLoaded && sourceStreamPath && sourceCamName) {
      const sourceUrl = wsUrl + sourceStreamPath;
      await createHLS(sourceUrl, targetVidElement, targetIndex);
    }
  }

  // Helper function to handle dropping a group onto a slot
  async function handleGroupDrop(groupName, targetIndex) {
    // console.log(`Handling group drop: ${groupName} onto index ${targetIndex}`);
    const groupData = groups.find(g => g.group_name === groupName || g.all_cameras_group === groupName);

    if (!groupData) {
      console.warn(`Group data not found for name: ${groupName}`);
      return;
    }

    const camerasInGroup = groupData.all_cameras ? groupData.all_cameras : groupData.camera_groups;
    if (!camerasInGroup || camerasInGroup.length === 0) {
      console.warn(`Group ${groupName} has no cameras.`);
      return;
    }

    let currentPlacementIndex = targetIndex;
    let maxReachedIndex = -1;
    const maxPossibleSlots = 225; // Max possible slots

    for (const device of camerasInGroup) {
      if (!device.device_name || !ports.current[device.device_name] || !idmap.current[device.device_name]) {
        console.warn("Skipping device in group drop due to missing data:", device);
        continue;
      }

      const cameraName = device.device_name;
      const effectiveIndex = currentPlacementIndex % maxPossibleSlots; // Wrap around

      const streamPathSegment = ports.current[cameraName];
      const deviceId = idmap.current[cameraName];
      const url = wsUrl + streamPathSegment + cameraName;
      const vidElement = document.getElementById("hls-" + effectiveIndex);
      const centerElement = document.getElementById("cen-" + effectiveIndex);
      const idElement = document.getElementById("id-" + effectiveIndex);

      if (!vidElement || !centerElement || !idElement) {
        console.error(`Cannot place group camera: Target elements not found for index ${effectiveIndex}`);
        currentPlacementIndex++; // Try next slot
        continue;
      }

      if (videoLoaded.current[effectiveIndex]) {
        destroyHLS(effectiveIndex);
      }

      centerElement.innerText = cameraName;
      idElement.innerText = `(${deviceId})`;
      sessionStorage.setItem("hls-" + effectiveIndex, streamPathSegment + cameraName);
      sessionStorage.setItem("id-" + effectiveIndex, `(${deviceId})`);
      if (videoRotateRef.current[effectiveIndex]) {
        videoRotateRef.current[effectiveIndex].style.transform = `rotate(0deg) scale(1)`;
      }
      sessionStorage.setItem(effectiveIndex + "-angle", "0");
      sessionStorage.setItem(effectiveIndex + "-scale", "1");

      if (!rotateList.current.includes(cameraName)) {
        rotateList.current.push(cameraName);
      }

      await createHLS(url, vidElement, effectiveIndex);

      maxReachedIndex = Math.max(maxReachedIndex, effectiveIndex);
      currentPlacementIndex++;
    }

    // Auto-adjust grid (optional)
    if (maxReachedIndex >= 0) {
      let newGrid = 0;
      while ((newGrid + 1) * (newGrid + 1) <= maxReachedIndex) {
        newGrid++;
      }
      if (newGrid > grid && !layout && !layout1 && !layout2) { // Only adjust if using standard grid and needed
        // console.log(`Auto-adjusting grid from ${grid} to ${newGrid} to fit group.`);
        // setGrid(newGrid); // This might be disruptive, consider carefully
        // sessionStorage.setItem("grid", newGrid);
      }
    }
    // Update videoCount to the next available slot
    setVideoCount(currentPlacementIndex % maxPossibleSlots);
  }

  // --- Other Actions ---

  // Takes a snapshot of a video stream
  function snapshot(index) {
    const video = document.getElementById("hls-" + index);
    const center = document.getElementById("cen-" + index);

    if (!video || !center || !videoLoaded.current[index]) {
      console.warn(`Cannot snapshot index ${index}: Video not loaded or elements missing.`);
      return;
    }

    const cameraName = center.innerText;
    // Use a temporary canvas for snapshot
    const canvas = document.createElement("canvas");
    // Match canvas resolution to video intrinsic resolution if possible, else default
    canvas.width = video.videoWidth || 1920;
    canvas.height = video.videoHeight || 1080;
    const ctx = canvas.getContext("2d");

    try {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const time = new Date().toISOString().replace(/[-:T.]/g, "").substring(0, 14); // YYYYMMDDHHMMSS format
      const dataURL = canvas.toDataURL("image/jpeg"); // Get data URL for display

      // Get blob for potential upload/saving
      canvas.toBlob((blob) => {
        if (blob) {
          dataUrl.current = [blob, cameraName, time, dataURL]; // Store blob, name, time, display URL
          handleSnapModal(); // Show the modal
        } else {
          console.error("Failed to create blob from canvas for snapshot.");
        }
      }, "image/jpeg");

    } catch (e) {
      console.error(`Error taking snapshot for index ${index}:`, e);
      alert("Failed to take snapshot. The video stream might not be ready or accessible.");
    }
  }

  // Starts recording a video stream
  function startRecording(index) {
    if (!videoLoaded.current[index] || !startStopRecording[index]) {
      console.warn(`Cannot start recording on index ${index}: Not loaded or already recording.`);
      return;
    }

    const video = document.getElementById("hls-" + index);
    const center = document.getElementById("cen-" + index);
    if (!video || !center) {
      console.error(`Cannot start recording on index ${index}: Elements missing.`);
      return;
    }
    const cameraName = center.innerText;

    try {
      if (!video.captureStream) {
        alert("Video stream capture is not supported by your browser.");
        console.error("video.captureStream not supported.");
        return;
      }
      const stream = video.captureStream();
      if (!stream) {
        console.error("Failed to capture stream from video element.");
        return;
      }

      const options = { mimeType: "video/webm;codecs=h264" }; // Check browser support for this codec
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        console.warn(`${options.mimeType} not supported, trying default.`);
        options.mimeType = "video/webm"; // Fallback
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
          alert("Video recording (WebM) is not supported by your browser.");
          console.error("MediaRecorder (WebM) not supported.");
          return;
        }
      }

      recordedChunks.current[index] = []; // Reset chunks for this index
      const mediaRecorder = new MediaRecorder(stream, options);
      media.current[index] = mediaRecorder; // Store the instance

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunks.current[index].push(e.data);
          // console.log(`Recorded chunk received for index ${index}, size: ${e.data.size}`);
        }
      };

      mediaRecorder.onstop = () => {
        // console.log(`Recording stopped for index ${index}.`);
        const blob = new Blob(recordedChunks.current[index], { type: options.mimeType });
        recordedChunks.current[index] = []; // Clear chunks after creating blob

        if (blob.size > 0) {
          const timestamp = new Date().toISOString().replace(/[-:T.]/g, "").substring(0, 14);
          const fileName = `${cameraName}_${timestamp}.webm`;

          // **Option 1: Automatic Download**
          // const url = URL.createObjectURL(blob);
          // const a = document.createElement("a");
          // a.style.display = "none";
          // a.href = url;
          // a.download = fileName;
          // document.body.appendChild(a);
          // a.click();
          // window.URL.revokeObjectURL(url);
          // document.body.removeChild(a);

          // **Option 2: Upload to Server**
          const formData = new FormData();
          formData.append("name", cameraName);
          formData.append("time", timestamp); // Use consistent timestamp
          formData.append("video", blob, fileName);

          axios.post(api_node + "uploadClip", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          })
            .then(res => console.log("Upload successful:", res.data))
            .catch(err => console.error("Upload failed:", err));

        } else {
          console.warn(`Recording stopped for ${index}, but no data was captured.`);
        }

        // Clean up MediaRecorder reference
        media.current[index] = null;
      };

      mediaRecorder.onerror = (e) => {
        console.error(`MediaRecorder error on index ${index}:`, e);
        alert(`Recording error on ${cameraName}. Check console.`);
        // Stop recording and update state on error
        setStartStopRecording(prev => {
          const temp = [...prev];
          temp[index] = true; // Set back to 'can start' state
          return temp;
        });
        media.current[index] = null; // Clean up ref
      };

      mediaRecorder.start();
      // console.log(`Started recording index ${index}: ${cameraName}`);

      // Update state to reflect recording started
      setStartStopRecording(prev => {
        const temp = [...prev];
        temp[index] = false; // false means 'recording in progress'
        return temp;
      });

    } catch (e) {
      console.error(`Failed to start recording on index ${index}:`, e);
      alert(`Could not start recording for ${cameraName}. Check console.`);
    }
  }

  // Stops recording a video stream
  function stopRecording(index) {
    if (media.current[index] && media.current[index].state === "recording") {
      // console.log(`Stopping recording manually for index ${index}`);
      media.current[index].stop(); // This triggers the 'onstop' handler

      // Update state immediately to show recording stopped
      setStartStopRecording(prev => {
        const temp = [...prev];
        temp[index] = true; // true means 'can start recording'
        return temp;
      });
    } else {
      console.warn(`Cannot stop recording on index ${index}: No active recorder found.`);
      // Ensure state is correct if recorder is missing but state says recording
      if (!startStopRecording[index]) {
        setStartStopRecording(prev => {
          const temp = [...prev];
          temp[index] = true;
          return temp;
        });
      }
    }
  }

  // Toggles fullscreen for a video element
  async function fullscreen(e) {
    e.preventDefault(); // Prevent default double-click behavior

    const clickedElement = e.target;
    const videoContainer = clickedElement.closest('.vid-div');

    if (!videoContainer || !videoContainer.id.startsWith('vid-div-')) {
      console.warn("Fullscreen toggle failed: Could not find valid video container.");
      return;
    }

    const containerId = videoContainer.id;
    const isAlreadyFullscreen = containerId === 'vid-div-full'; // Check if the click is on the dedicated fullscreen div

    const fullElement = document.getElementById("vid-div-full"); // The dedicated fullscreen container
    const fullVideoElement = document.getElementById("hls-225"); // The video element inside fullElement

    if (!fullElement || !fullVideoElement) {
      console.error("Fullscreen failed: Fullscreen container or video element not found.");
      return;
    }

    // --- Exiting Fullscreen ---
    if (isAlreadyFullscreen || fullElement.classList.contains("fb-100-full")) {
      // console.log("Exiting fullscreen.");
      setRemoveGrid(false); // Allow grid buttons again

      // Hide fullscreen div and show grid divs
      fullElement.classList.remove("fb-100-full");
      fullElement.classList.add("hidden");

      const currentGridSize = layout ? 12 : (layout1 ? 21 : (layout2 ? 14 : (grid + 1) * (grid + 1)));
      for (let i = 0; i < currentGridSize; i++) {
        const el = document.getElementById("vid-div-" + i);
        if (el) el.classList.remove("hidden");
      }

      // Destroy the fullscreen video player
      destroyHLS(225); // Clean up the dedicated fullscreen slot

      // Deactivate PTZ if it was active
      if (ptzActive) {
        // Simulate click on the close button if it exists, or directly set state
        const ptzCloseButton = document.getElementById('ptz-close');
        if (ptzCloseButton) {
          ptzCloseButton.click();
        } else {
          setPtzActive(false);
        }
      }
      // Reset currentCam ref? Maybe not necessary if PTZ controls are hidden.
      // currentCam.current = "NONE";

      // Restore previous grid state if needed (though grid state wasn't changed)
      // setGrid(previousGrid);
    }
    // --- Entering Fullscreen ---
    else {
      const sourceIndex = parseInt(containerId.split('-')[2], 10);
      if (isNaN(sourceIndex)) {
        console.warn("Fullscreen failed: Could not parse index from source container ID:", containerId);
        return;
      }

      if (!videoLoaded.current[sourceIndex]) {
        console.warn(`Cannot enter fullscreen: Video at index ${sourceIndex} is not loaded.`);
        // Optionally show a message to the user
        return;
      }
      // console.log(`Entering fullscreen for index ${sourceIndex}.`);
      setRemoveGrid(true); // Disable grid buttons

      // Get data from the source video
      const sourceCamName = document.getElementById(`cen-${sourceIndex}`)?.innerText;
      const sourceIdText = document.getElementById(`id-${sourceIndex}`)?.innerText;
      const sourceAngle = sessionStorage.getItem(`${sourceIndex}-angle`) || "0";
      const sourceScale = sessionStorage.getItem(`${sourceIndex}-scale`) || "1";
      const sourceStreamPath = sessionStorage.getItem(`hls-${sourceIndex}`);

      if (!sourceCamName || !sourceStreamPath) {
        console.error(`Fullscreen failed: Missing camera name or stream path for source index ${sourceIndex}.`);
        return;
      }

      // Hide grid divs and show fullscreen div
      const currentGridSize = layout ? 12 : (layout1 ? 21 : (layout2 ? 14 : (grid + 1) * (grid + 1)));
      for (let i = 0; i < currentGridSize; i++) {
        const el = document.getElementById("vid-div-" + i);
        if (el) el.classList.add("hidden");
      }
      fullElement.classList.add("fb-100-full");
      fullElement.classList.remove("hidden");

      // Set fullscreen div content
      document.getElementById("cen-225").innerText = sourceCamName;
      document.getElementById("id-225").innerText = sourceIdText || "";
      // Apply rotation/scale to the fullscreen video element
      fullVideoElement.style.transform = `rotate(${sourceAngle}deg) scale(${sourceScale})`;

      // Set current camera for PTZ
      currentCam.current = sourceCamName;
      videoSource(); // Fetch image settings for the fullscreen camera

      // Activate PTZ controls if not already active
      if (!ptzActive) {
        const ptzOpenButton = document.getElementById('ptz-open');
        if (ptzOpenButton) {
          ptzOpenButton.click(); // Simulate click if button exists
        } else {
          setPtzActive(true); // Directly set state otherwise
        }
      }

      // Create the HLS player for the fullscreen video (use * variant?)
      const url = wsUrl + sourceStreamPath + "*"; // Append * as in original code
      await createHLS(url, fullVideoElement, 225); // Use index 225 for fullscreen

      // Store previous grid state (not strictly necessary if grid state isn't changed)
      // setPreviousGrid(grid);
    }
  }

  // Simplified exit fullscreen (e.g., for close button on fullscreen div)
  async function exitfull() {
    const fullElement = document.getElementById("vid-div-full");
    if (fullElement && fullElement.classList.contains("fb-100-full")) {
      // Simulate double-clicking the fullscreen div to trigger the exit logic in fullscreen()
      const event = new MouseEvent('dblclick', {
        view: window,
        bubbles: true,
        cancelable: true
      });
      fullElement.dispatchEvent(event);
    }
  }

  // Sets the target video index for rotation modal
  async function videoRotate(i) {
    if (videoLoaded.current[i]) {
      videoRotated.current = i;
      handleVideoRotateModal();
    } else {
      console.warn(`Cannot rotate video at index ${i}: Not loaded.`);
    }
  }

  // PTZ Click-to-Move Handler
  function clickToMove(event) {
    if (clickTimeout.current != null) {
      // console.log("ClickToMove ignored (double click suspected)");
      return; // Ignore if double-click timeout is active
    }

    const myElement = document.getElementById("hls-225"); // Target the fullscreen video
    if (!myElement) return;

    const rect = myElement.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    // Normalize coordinates to range [-1, 1] with center as (0,0)
    // Y is inverted: positive Y is up
    const relativeX = ((clickX - centerX) * 2) / rect.width;
    const relativeY = ((centerY - clickY) * 2) / rect.height;

    // console.log(`ClickToMove Coordinates: (${relativeX.toFixed(3)}, ${relativeY.toFixed(3)})`);
    sendCameraCommand("ptz", PTZ_COMMANDS.CLICK_TO_MOVE, relativeX, relativeY);

    // Set a short timeout to prevent this firing on double-click
    clickTimeout.current = setTimeout(() => {
      // console.log("Click timeout ended");
      clearTimeout(clickTimeout.current);
      clickTimeout.current = null;
    }, 250); // Adjust timeout duration as needed (e.g., 200-300ms)
  }

  // PTZ Scroll-to-Zoom Handler
  function scrollZoom(e) {
    if (scrollTimeout.current != null) return; // Throttle scroll events

    const deltaY = e.deltaY; // Wheel scroll amount
    const myElement = document.getElementById("hls-225"); // Target the fullscreen video
    if (!myElement) return;

    const rect = myElement.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const clickX = e.clientX - rect.left; // Mouse position X relative to element
    const clickY = e.clientY - rect.top; // Mouse position Y relative to element

    // Normalize coordinates same as clickToMove
    const relativeX = ((clickX - centerX) * 2) / rect.width;
    const relativeY = ((centerY - clickY) * 2) / rect.height;

    // console.log(`ScrollZoom Coordinates: (${relativeX.toFixed(3)}, ${relativeY.toFixed(3)}), Delta: ${deltaY}`);
    sendCameraCommand("ptz", PTZ_COMMANDS.SCROLL_ZOOM, relativeX, relativeY, deltaY);

    // Throttle subsequent scroll events
    scrollTimeout.current = setTimeout(() => {
      clearTimeout(scrollTimeout.current);
      scrollTimeout.current = null;
    }, 150); // Adjust throttling duration (e.g., 100-200ms)
  }

  // Speak alert message
  function alertAudio(messageText = "Motion Detected") {
    try {
      if ('speechSynthesis' in window) {
        const message = new SpeechSynthesisUtterance();
        const speechSynthesis = window.speechSynthesis;
        // Optional: Try to select a preferred voice if available
        const voices = speechSynthesis.getVoices();
        // Example: Find an English voice (customize as needed)
        message.voice = voices.find(voice => voice.lang.startsWith('en')) || voices[0];
        message.text = messageText;
        message.volume = 1; // Max volume
        message.rate = 1;   // Normal rate
        message.pitch = 1;  // Normal pitch
        speechSynthesis.speak(message);
      } else {
        console.warn("Speech synthesis not supported by this browser.");
      }
    } catch (error) {
      console.error("Error during speech synthesis:", error);
    }
  }


  // --- useEffect Hooks ---

  // Effect for Stream Health Checking Interval
  useEffect(() => {
    const activeIntervals = []; // Keep track of intervals created in this effect run

    const gridLimit = layout ? 12 : (layout1 ? 21 : (layout2 ? 14 : (grid + 1) * (grid + 1)));

    for (let i = 0; i < gridLimit; i++) {
      if (videoLoaded.current[i] && hlsArr.current[i]?.url && !checkingInterval.current[i]) {
        // Only set interval if video is loaded, has a URL, and no interval exists yet
        const url = hlsArr.current[i].url;
        const video = hlsArr.current[i].video;

        checkingInterval.current[i] = setInterval(() => {
          const playerExists = hlsArr.current[i]?.hls;
          const isWaitingTooLong = waitOrPlay.current[i] !== "p" && (Date.now() - (checkWaitOrPlay.current[i] || 0)) >= 2500;

          if (playerExists && isWaitingTooLong) {
            // console.warn(`Stream ${i} (${url}) appears stalled. Attempting reconnect.`);
            // Ensure video element still exists before attempting reload
            if (video && document.body.contains(video)) {
              reloadVideo(i); // Use reloadVideo for proper cleanup and recreate
            } else {
              console.warn(`Cannot reconnect stream ${i}: Video element removed.`);
              destroyHLS(i); // Clean up if element is gone
            }
          } else if (!playerExists && videoLoaded.current[i]) {
            // If state says loaded but player is gone, try to recreate
            console.warn(`Player for loaded stream ${i} missing. Attempting recreate.`);
            if (video && document.body.contains(video)) {
              createHLS(url, video, i);
            } else {
              console.warn(`Cannot recreate stream ${i}: Video element removed.`);
              destroyHLS(i); // Clean up if element is gone
            }
          }
        }, 2500); // Check every 2.5 seconds

        activeIntervals.push(checkingInterval.current[i]); // Add to list for cleanup
        // console.log(`Started checking interval for index ${i}`);
      } else if (!videoLoaded.current[i] && checkingInterval.current[i]) {
        // If video is no longer loaded but interval exists, clear it
        // console.log(`Clearing obsolete checking interval for index ${i}`);
        clearInterval(checkingInterval.current[i]);
        checkingInterval.current[i] = null;
      }
    }

    // Cleanup function: Clear intervals created in *this* effect run or all existing ones
    return () => {
      // console.log("Cleaning up stream check intervals...");
      // Clear all potentially running intervals managed by the ref array
      checkingInterval.current.forEach((intervalId, index) => {
        if (intervalId) {
          clearInterval(intervalId);
          checkingInterval.current[index] = null; // Clear ref array entry
          // console.log(`Cleared interval for index ${index}`);
        }
      });
      // Or clear only the ones created in this run:
      // activeIntervals.forEach(clearInterval);
    };
    // Dependencies: grid, layout states affect the loop limit. videoLoaded state changes trigger re-evaluation.
  }, [grid, layout, layout1, layout2, videoLoaded.current]); // Depends on grid size and loaded status


  // Effect for Keyboard PTZ Control
  useEffect(() => {
    let previousKey = ""; // Track pressed key to prevent rapid repeats for continuous PTZ

    const keyActionDownMap = {
      'w': continuePtzUp, 'q': continuePtzUpLeft, 'e': continuePtzUpRight,
      'a': continuePtzLeft, 'd': continuePtzRight, 's': continuePtzDown,
      'z': continuePtzDownLeft, 'c': continuePtzDownRight, // Using 'c' instead of 'f'
      'PageUp': continuePtzZoomIn, 'PageDown': continuePtzZoomOut,
      'Insert': decreaseIris, // Action happens on key down
      'Delete': increaseIris, // Action happens on key down
      'Home': decreaseFocus,   // Action happens on key down
      'End': increaseFocus,    // Action happens on key down
    };

    const keyActionUpMap = {
      'w': ptzUp, 'q': ptzUpLeft, 'e': ptzUpRight,
      'a': ptzLeft, 'd': ptzRight, 's': ptzDown,
      'z': ptzDownLeft, 'c': ptzDownRight, // Using 'c' instead of 'f'
      'PageUp': ptzZoomIn, 'PageDown': ptzZoomOut,
      // Stop actions for keys that trigger continuous movement
      '0': ptzStop, '1': ptzStop, // Add stop keys if needed
      // Keys like Insert, Delete, Home, End don't need an Up action if command is brief
    };


    const handleKeyDown = (event) => {
      // Ignore if modifier keys are pressed (unless needed for specific shortcuts)
      if (event.altKey || event.ctrlKey || event.shiftKey) return;
      // Ignore if typing in an input field, etc.
      const activeElement = document.activeElement;
      if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA' || activeElement.isContentEditable)) {
        return;
      }

      const action = keyActionDownMap[event.key];
      if (action && previousKey !== event.key) { // Check if action exists and key wasn't already down
        // console.log(`Key Down: ${event.key}, Action: ${action.name}`);
        previousKey = event.key; // Mark key as down
        action(); // Execute the mapped function
        event.preventDefault(); // Prevent default browser action (scrolling, etc.)
      } else if (event.key === '0' || event.key === '1') { // Special handling for stop keys
        // console.log(`Key Down: ${event.key}, Action: ptzStop`);
        ptzStop();
        previousKey = ""; // Reset previous key on stop
        event.preventDefault();
      }
    };

    const handleKeyUp = (event) => {
      const action = keyActionUpMap[event.key];
      if (previousKey === event.key) { // Only act if this key was the one held down
        // console.log(`Key Up: ${event.key}, Action: ${action ? action.name : 'None'}`);
        previousKey = ""; // Mark key as up
        if (action) {
          action(); // Execute the mapped function (e.g., send stop command)
        }
        event.preventDefault();
      }
      // Also reset on stop keys if they were pressed
      if ((event.key === '0' || event.key === '1') && previousKey === event.key) {
        previousKey = "";
        event.preventDefault();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      // console.log("Keyboard listeners removed.");
    };
  }, []); // Empty dependency array: Run only once on mount

  // Effect for Initial Data Fetch and Cleanup
  useEffect(() => {
    // console.log("Initial mount effect: Fetching data and loading from session.");
    getCamerasList(); // Fetch camera/group info
    firstLoad(); // Load streams based on session storage

    // Cleanup function: Runs on unmount
    return () => {
      // console.log("Unmounting LLLive component. Cleaning up resources...");
      // Clear camera rotation interval
      if (interval.current) {
        clearInterval(interval.current);
        interval.current = null;
        // console.log("Cleared camera rotation interval.");
      }
      // Destroy all active HLS players
      hlsArr.current.forEach((hlsData, index) => {
        if (hlsData && hlsData.hls) {
          destroyHLS(index); // Use centralized cleanup
        }
      });
      // console.log("Destroyed all HLS players.");
      // Clear other refs if necessary (e.g., timeouts)
      if (clickTimeout.current) clearTimeout(clickTimeout.current);
      if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    };
  }, []); // Empty dependency array: Run only once on mount

  // Effect for Camera Rotation Interval
  useEffect(() => {
    // Clear existing interval before setting a new one
    if (interval.current) {
      clearInterval(interval.current);
      interval.current = null;
      // console.log("Cleared previous rotation interval.");
    }

    // Set new interval only if rotate time is positive
    if (rotate > 0) {
      console.log(`Setting camera rotation interval to ${rotate} seconds.`);
      interval.current = setInterval(() => {
        rotateCameras(); // Call the rotation function
      }, rotate * 1000); // Convert seconds to milliseconds
    } else {
      // console.log("Camera rotation interval stopped (rotate is 0).");
    }

    // Cleanup: Clear the interval when rotate time changes or component unmounts
    return () => {
      if (interval.current) {
        clearInterval(interval.current);
        interval.current = null;
        // console.log("Cleaned up rotation interval due to change or unmount.");
      }
    };
    // Dependencies: Rotate state, grid size (affects rotateCameras logic), layout modes, and potentially the lists of cameras.
    // Adding rotateList/cameraList refs directly might cause too many restarts if they mutate often.
    // Relying on rotateCameras to read the current ref value might be sufficient.
  }, [rotate, grid, layout, layout1, layout2]);

  // Effect for WebSocket Motion Detection
  useEffect(() => {
    const motionURL = localStorage.getItem("motion");
    if (!motionURL) {
      console.warn("Motion detection WebSocket URL not found in localStorage.");
      return;
    }

    // console.log("Setting up WebSocket for motion detection:", motionURL);
    let socket;
    let reconnectTimeout;

    function connectWebSocket() {
      // console.log("Attempting to connect WebSocket...");
      socket = new WebSocket(motionURL); // Removed "echo-protocol" unless server requires it

      socket.onopen = function () {
        console.log("WebSocket connected successfully.");
        // Clear any reconnect timeout if connection succeeds
        if (reconnectTimeout) clearTimeout(reconnectTimeout);
      };

      socket.onmessage = function (event) {
        try {
          const data = JSON.parse(event.data);
          // console.log("WebSocket message received:", data);

          if (data.device_name && ports.current[data.device_name]) {
            const cameraName = data.device_name;
            const streamPath = ports.current[cameraName];
            localStorage.setItem("videoURL", cameraName); // Store name for potential use
            setmotioncamera(cameraName); // Update state for snackbar display
            // setVideoURL(streamPath + cameraName); // State for motion modal source (seems unused)

            // Trigger alert/popup
            alertAudio(`Motion Detected on ${cameraName}`); // Speak alert

            if (!eventPopUp) { // Show dedicated modal
              if (!showMotion) {
                handleMotion();
              }
            } else { // Show snackbar
              const snackbar = document.getElementById("snackbar");
              if (snackbar) {
                snackbar.className = "show";
                setTimeout(() => {
                  snackbar.className = snackbar.className.replace("show", "");
                }, 3000);
              }
            }
          } else {
            console.warn("Received motion event with unknown device name or missing port:", data);
          }
        } catch (e) {
          console.error("Error processing WebSocket message:", e, "Raw data:", event.data);
        }
      };

      socket.onclose = function (event) {
        console.warn("WebSocket closed.", event.code, event.reason);
        // Attempt to reconnect after a delay
        clearTimeout(reconnectTimeout); // Clear existing timer if any
        reconnectTimeout = setTimeout(connectWebSocket, 5000); // Try reconnecting after 5 seconds
      };

      socket.onerror = function (error) {
        console.error("WebSocket error:", error);
        // Don't necessarily trigger reconnect here, onclose will handle it.
        // socket.close(); // Ensure closed state if error occurs before open
      };
    }

    connectWebSocket(); // Initial connection attempt

    // Cleanup function: Close socket and clear timeout on unmount
    return () => {
      // console.log("Cleaning up WebSocket connection.");
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (socket) {
        socket.onclose = null; // Prevent reconnect attempt on manual close
        socket.close();
      }
    };
    // Dependencies: eventPopUp (changes UI behavior), showMotion (prevents duplicate modals)
  }, [eventPopUp, showMotion]);

  // --- Render ---

  // Calculate video container class based on grid/layout state
  const getVideoContainerClass = (i, currentGrid, isLayout, isLayout1, isLayout2) => {
    // Layout mode overrides grid
    if (isLayout) {
      return i <= 11 ? `item-${i + 1} vid-div` : 'hidden'; // Custom layout 1 (12 elements)
    }
    if (isLayout1) {
      return i <= 20 ? `_2item-${i + 1} vid-div` : 'hidden'; // Custom layout 2 (21 elements)
    }
    if (isLayout2) {
      return i <= 13 ? `_3item-${i + 1} vid-div` : 'hidden'; // Custom layout 3 (14 elements)
    }

    // Standard grid mode
    if (currentGrid === null || currentGrid < 0) return 'hidden'; // Hide if grid is not set

    const gridSize = (currentGrid + 1) * (currentGrid + 1);
    if (i >= gridSize) return 'hidden'; // Hide if index exceeds grid size

    // Determine flex-basis class based on grid size
    const basisClasses = {
      0: 'fb-100',  // 1x1
      1: 'fb-50',   // 2x2
      2: 'fb-33',   // 3x3
      3: 'fb-25',   // 4x4
      4: 'fb-20',   // 5x5
      5: 'fb-16',   // 6x6
      6: 'fb-14',   // 7x7
      7: 'fb-12',   // 8x8
      8: 'fb-11',   // 9x9
      9: 'fb-10',   // 10x10
      14: 'fb-5',   // 15x15 (Index 14 means 15x15 grid)
    };
    const basisClass = basisClasses[currentGrid] || 'fb-33'; // Default to 3x3 basis if grid value is unexpected

    return `vid-div ${basisClass}`;
  };


  return (
    <>
      <Navbar />
      {/* Snackbar for motion alerts */}
      <div id="snackbar">Motion Detected on {motioncamera}</div>

      {/* Top Control Bar */}
      <div className="w-full text-left bg-gray-800">
        {/* Camera Selection Drawer Toggle */}
        <button
          onClick={() => setIsActive((current) => !current)}
          className="mt-1 mb-1.5 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          type="button"
          data-drawer-target="drawer-navigation"
          data-drawer-show="drawer-navigation"
          aria-controls="drawer-navigation"
        >
          Select Cameras <FontAwesomeIcon className="ml-1" icon={faCamera} />
        </button>

        {/* Small Screen Dropdown Toggle */}
        <button
          className="hidden max-md:inline-flex text-white focus:ring-4 font-medium rounded-md text-xs px-3 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          onClick={() => setShowDropdown((prev) => !prev)}
        >
          Show All <FaChevronDown className="ml-1" />
        </button>

        {/* Dropdown Menu for Small Screens */}
        {showDropdown && (
          <div className="absolute left-2 mt-1 bg-gray-700 rounded-md shadow-lg z-20 p-2 flex flex-col space-y-1">
            {/* Small Grid Dropdown */}
            <div className="relative">
              <button
                id="smallGridButton"
                onClick={() => setSmallGrid(!smallGrid)}
                className="w-full text-left inline-flex items-center text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
              >
                Grid <FontAwesomeIcon className="ml-auto" icon={smallGrid ? faArrowUp : faArrowDown} />
              </button>
              {smallGrid && (
                <div className="mt-1 bg-gray-600 rounded shadow-lg p-1 w-full">
                  {/* Grid options - simplified for dropdown */}
                  <button onClick={() => { setGrid(0); sessionStorage.setItem("grid", 0); setLayout(false); setLayout1(false); setLayout2(false); }} className={`block w-full text-left px-2 py-1 text-xs rounded ${grid === 0 && !layout && !layout1 && !layout2 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>1x1</button>
                  <button onClick={() => { setGrid(1); sessionStorage.setItem("grid", 1); setLayout(false); setLayout1(false); setLayout2(false); }} className={`block w-full text-left px-2 py-1 text-xs rounded ${grid === 1 && !layout && !layout1 && !layout2 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>2x2</button>
                  <button onClick={() => { setGrid(2); sessionStorage.setItem("grid", 2); setLayout(false); setLayout1(false); setLayout2(false); }} className={`block w-full text-left px-2 py-1 text-xs rounded ${grid === 2 && !layout && !layout1 && !layout2 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>3x3</button>
                  {/* Add other grid sizes as needed */}
                  <button onClick={() => { setGrid(null); setLayout(true); setLayout1(false); setLayout2(false); }} className={`block w-full text-left px-2 py-1 text-xs rounded ${layout ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>View 1</button>
                  <button onClick={() => { setGrid(null); setLayout(false); setLayout1(true); setLayout2(false); }} className={`block w-full text-left px-2 py-1 text-xs rounded ${layout1 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>View 2</button>
                  <button onClick={() => { setGrid(null); setLayout(false); setLayout1(false); setLayout2(true); }} className={`block w-full text-left px-2 py-1 text-xs rounded ${layout2 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>View 3</button>
                </div>
              )}
            </div>

            {/* Small Rotate Dropdown */}
            <div className="relative">
              <button
                id="smallRotateButton"
                onClick={() => setSmallRotate(!smallRotate)}
                className="w-full text-left inline-flex items-center text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
              >
                Rotate <FontAwesomeIcon className="ml-auto" icon={smallRotate ? faArrowUp : faArrowDown} />
              </button>
              {smallRotate && (
                <div className="mt-1 bg-gray-600 rounded shadow-lg p-1 w-full">
                  <button onClick={() => setRotate(15)} className={`block w-full text-left px-2 py-1 text-xs rounded ${rotate === 15 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>15s</button>
                  <button onClick={() => setRotate(30)} className={`block w-full text-left px-2 py-1 text-xs rounded ${rotate === 30 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>30s</button>
                  <button onClick={() => setRotate(45)} className={`block w-full text-left px-2 py-1 text-xs rounded ${rotate === 45 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>45s</button>
                  <button onClick={() => setRotate(60)} className={`block w-full text-left px-2 py-1 text-xs rounded ${rotate === 60 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>60s</button>
                  <button onClick={handleRotateModal} className={`block w-full text-left px-2 py-1 text-xs rounded hover:bg-blue-700 text-white`}>Custom</button>
                  <button onClick={() => setRotate(0)} className={`block w-full text-left px-2 py-1 text-xs rounded ${rotate === 0 ? 'bg-blue-700' : 'hover:bg-blue-700'} text-white`}>No Rotate</button>
                </div>
              )}
            </div>

            {/* Other Buttons */}
            <button onClick={removeAll} className="w-full text-left text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800">
              Remove All <FontAwesomeIcon className="ml-1" icon={faTimes} />
            </button>
            <button onClick={reloadAll} className="w-full text-left text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800">
              Reload All <FontAwesomeIcon className="ml-1" icon={faRefresh} />
            </button>
            {/* Event Pop-Up Toggle */}
            <button
              onClick={() => setEventPopUp(prev => !prev)}
              className="w-full text-left text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            >
              <label htmlFor="event-toggle-small" className="inline-flex items-center cursor-pointer w-full">
                <span className="relative">
                  <span className={`block w-10 h-4 rounded-full shadow-inner ${eventPopUp ? 'bg-blue-500' : 'bg-gray-400'}`}></span>
                  <span className={`absolute block w-4 h-4 mt-0 ml-0 rounded-full shadow inset-y-0 left-0 focus-within:shadow-outline transition-transform duration-300 ease-in-out bg-white transform ${eventPopUp ? 'translate-x-full' : ''}`}>
                    <input id="event-toggle-small" type="checkbox" className="absolute opacity-0 w-0 h-0" readOnly checked={eventPopUp} />
                  </span>
                </span>
                <span className="ml-3 text-xs whitespace-nowrap">{eventPopUp ? 'Event Pop-Up On' : 'Event Pop-Up Off'}</span>
              </label>
            </button>

          </div>
        )}


        {/* Standard Control Bar for Larger Screens */}
        <div className="hidden md:inline-flex">
          {/* Grid Selection Dropdown */}
          <button
            id="dropdownNavbarLinkx"
            disabled={removeGrid}
            data-dropdown-toggle="dropdownNavbargrid"
            className={`mt-1 mb-1.5 inline-flex items-center ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 ${removeGrid ? 'bg-gray-500 cursor-not-allowed' : 'bg-gray-600 hover:bg-blue-700'} focus:outline-none focus:ring-blue-800`}
          >
            Grid
            <FontAwesomeIcon className="ml-2" icon={faTh} />
            <div
              id="dropdownNavbargrid"
              className="z-20 hidden font-normal divide-y rounded-lg shadow w-40 bg-gray-700 divide-gray-600" // Increased width
            >
              <ul
                className="text-xs text-gray-700 text-black p-1"
                aria-labelledby="dropdownNavbarLinkx"
              >
                {/* Layout Options */}
                <li className="relative group">
                  <button className={`w-full text-left px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${layout || layout1 || layout2 ? "bg-blue-600" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}>
                    Views
                  </button>
                  <ul className="absolute top-0 left-full w-24 ml-1 bg-gray-700 text-white rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity duration-300 p-1 z-30">
                    <li><button onClick={() => { setGrid(null); setLayout(true); setLayout1(false); setLayout2(false); }} className={`w-full flex justify-center items-center text-center my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${layout ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}><VscLayoutPanelLeft className="rotate-90 text-sm" /></button></li>
                    <li><button onClick={() => { setGrid(null); setLayout(false); setLayout1(true); setLayout2(false); }} className={`w-full flex justify-center items-center text-center my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${layout1 ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}><TfiLayoutAccordionSeparated className="text-sm" /></button></li>
                    <li><button onClick={() => { setGrid(null); setLayout(false); setLayout1(false); setLayout2(true); }} className={`w-full flex justify-center items-center text-center my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${layout2 ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}><RiLayout4Fill className="rotate-90 text-sm" /></button></li>
                  </ul>
                </li>
                {/* Grid Size Options */}
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 14].map(gVal => {
                  const label = gVal === 14 ? '15x15' : `${gVal + 1}x${gVal + 1}`;
                  return (
                    <li key={`grid-${gVal}`}>
                      <button
                        onClick={() => { setGrid(gVal); sessionStorage.setItem("grid", gVal); setLayout(false); setLayout1(false); setLayout2(false); }}
                        className={`w-full text-left my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${grid === gVal && !layout && !layout1 && !layout2 ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                      >
                        {label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </button>

          {/* Rotate Selection Dropdown */}
          <button
            id="dropdownNavbarLinkR"
            data-dropdown-toggle="dropdownNavbarrotate"
            className="mt-1 mb-1.5 inline-flex items-center ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          >
            Rotate
            <FontAwesomeIcon className="ml-2 fa-flip-horizontal" icon={faClockRotateLeft} />
            <div
              id="dropdownNavbarrotate"
              className="z-20 hidden font-normal divide-y rounded-lg shadow w-24 bg-gray-700 divide-gray-600"
            >
              <ul className="text-xs text-gray-700 text-black p-1" aria-labelledby="dropdownNavbarLinkR">
                {[15, 30, 45, 60].map(rVal => (
                  <li key={`rotate-${rVal}`}>
                    <button
                      onClick={() => setRotate(rVal)}
                      className={`w-full text-left my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${rotate === rVal ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                    >
                      {rVal}s
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    onClick={handleRotateModal}
                    className="w-full text-left my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    Custom
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setRotate(0)}
                    className={`w-full text-left my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${rotate === 0 ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    No Rotate
                  </button>
                </li>
              </ul>
            </div>
          </button>

          {/* Remove All Button */}
          <button
            onClick={removeAll}
            className="mt-1 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            type="button"
          >
            Remove All <FontAwesomeIcon className="ml-1" icon={faTimes} />
          </button>

          {/* Reload All Button */}
          <button
            onClick={reloadAll}
            className="mt-1 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            type="button"
          >
            Reload All <FontAwesomeIcon className="ml-1" icon={faRefresh} />
          </button>

          {/* Event Pop-Up Toggle Button */}
          <button
            onClick={() => {
              setEventPopUp((popUp) => {
                return !popUp;
              });
            }}
            className="mt-1.5 ml-2 mb-1.5 text-white focus:ring-4 rounded-md text-xs px-2.5 pt-[0.4rem]  pb-1 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          >
            {eventPopUp ? (
              <label
                htmlFor="Event Pop-Up Off"
                className=" inline-flex items-center cursor-pointer"
              >
                <span className="relative">
                  <span className="block w-10 h-4 bg-gray-400 rounded-full shadow-inner"></span>
                  <span className="absolute block w-4 h-2 mt-1 ml-1 bg-white rounded-full shadow inset-y-0 left-0 focus-within:shadow-outline transition-transform duration-300 ease-in-out">
                    <input
                      id="unchecked"
                      type="checkbox"
                      className="absolute opacity-0 w-0 h-0"
                    />
                  </span>
                </span>
                <span className="ml-3 text-xs">Event Pop-Up Off</span>
              </label>
            ) : (
              <label
                htmlFor="Event Pop-Up On"
                className=" inline-flex items-center cursor-pointer"
              >
                <span className="relative">
                  <span className="block w-10 h-4 bg-gray-400 rounded-full shadow-inner"></span>
                  <span className="absolute block w-4 h-2 mt-1 ml-1 rounded-full shadow inset-y-0 left-0 focus-within:shadow-outline transition-transform duration-300 ease-in-out bg-blue-500 transform translate-x-full">
                    <input
                      id="checked"
                      type="checkbox"
                      class="absolute opacity-0 w-0 h-0"
                    />
                  </span>
                </span>
                <span className="ml-3 text-xs">Event Pop-Up On</span>
              </label>
            )}
          </button>
        </div>

        {/* Dark Mode Toggle (Absolute Positioned) */}
        <button
          onClick={() => {
            const newMode = darkMode === "false" ? "true" : "false";
            localStorage.setItem("darkMode", newMode);
            setDarkMode(newMode);
          }}
          style={{ paddingBottom: "0.3rem" }}
          className="mt-1 absolute right-2 text-white focus:ring-4 rounded-md text-xs px-2.5 pt-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          title={darkMode !== "false" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {darkMode !== "false" ? <FaSun /> : <FaMoon />}
        </button>

        {/* PTZ Drawer Toggle (Absolute Positioned) */}
        <button
          id="ptz-open"
          onClick={() => setPtzActive(true)} // Directly set state, drawer library handles visibility
          className="mt-1 absolute right-12 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          type="button"
          data-drawer-target="drawer-right"
          data-drawer-show="drawer-right"
          aria-controls="drawer-right"
          title="Open PTZ Controls"
        >
          PTZ <FontAwesomeIcon className="ml-1" icon={faArrows} />
        </button>

      </div>

      {/* Left Sidebar (Camera/Group Selection Drawer) */}
      <div
        id="drawer-navigation"
        className={`liveSideBar fixed left-0 z-40 w-64 h-screen p-4 overflow-y-auto transition-transform ${isActive ? 'translate-x-0' : '-translate-x-full'} bg-gray-800`} // Control visibility with isActive state and translate
        tabIndex="-1"
        aria-labelledby="drawer-navigation-label"
      >
        <div className="flex justify-between items-center mb-4">
          <Link
            to="/AddGroup"
            id="drawer-navigation-label"
            className="text-base font-semibold uppercase text-gray-400 hover:text-white"
          >
            Add Group +
          </Link>
          <button
            onClick={() => setIsActive(false)} // Close drawer
            type="button"
            data-drawer-hide="drawer-navigation"
            aria-controls="drawer-navigation"
            className="text-gray-400 bg-transparent rounded-lg text-xs p-1.5 inline-flex items-center hover:bg-gray-600 hover:text-white"
            title="Close Menu"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            <span className="sr-only">Close menu</span>
          </button>
        </div>

        <div className="py-4 overflow-y-auto">
          <ul className="space-y-2 font-medium">
            {groups.map((group, index) => (
              <li key={group.group_name || group.all_cameras_group || index}>
                <div className="flex items-center p-2 rounded-lg text-white hover:bg-gray-700 cursor-pointer">
                  <span
                    draggable="true"
                    onDragStart={dragStartHandleGroup}
                    onClick={() => playGroup(group)}
                    className="flex-grow" // Allow group name to take space
                  >
                    {group.group_name || group.all_cameras_group}
                  </span>
                  <FaChevronDown
                    onClick={(e) => { e.stopPropagation(); setExpand(prev => (prev === index ? -1 : index)); }} // Toggle expand state
                    className={`ml-2 transition-transform duration-200 ${expand === index ? 'rotate-180' : ''}`} // Rotate arrow
                    title={expand === index ? "Collapse" : "Expand"}
                  />
                </div>
                {/* Collapsible Camera List */}
                {expand === index && (
                  <ul className="pl-4 mt-1 space-y-1">
                    {(group.camera_groups || group.all_cameras)?.map((device, deviceIndex) => {
                      if (device.device_name) {
                        return (
                          <li
                            key={device.device_name || deviceIndex}
                            draggable="true"
                            onDragStart={dragStartHandle} // Use standard camera drag handler
                            className="flex items-center p-2 rounded-lg text-white hover:bg-gray-600 text-sm"
                            onClick={(event) => addVideo(event)} // Add video on click
                            title={`Add ${device.device_name} to grid`}
                          >
                            <FaVideo className="mr-2" />
                            <span className="w-full">{device.device_name}</span> {/* Ensure span text is targeted by addVideo */}
                          </li>
                        );
                      }
                      return null; // Skip if device name is missing
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right Sidebar (PTZ/Image Controls Drawer) */}
      <div
        id="drawer-right"
        className={`shadow-lg liveSideBar fixed right-0 z-40 w-64 h-screen p-4 overflow-y-auto transition-transform ${ptzActive ? 'translate-x-0' : 'translate-x-full'} bg-gray-800`} // Control visibility with ptzActive state
        tabIndex="-1"
        aria-labelledby="drawer-right-label"
      >
        <div className="flex justify-between items-center mb-4">
          <h2 id="drawer-right-label" className="text-sm font-semibold text-gray-400 truncate" title={currentCam.current}>
            Camera: {currentCam.current}
          </h2>
          <button
            id="ptz-close"
            onClick={() => setPtzActive(false)} // Close drawer
            type="button"
            data-drawer-hide="drawer-right"
            aria-controls="drawer-right"
            className="text-gray-400 bg-transparent rounded-lg text-xs p-1.5 inline-flex items-center justify-center hover:bg-gray-600 hover:text-white"
            title="Close Controls"
          >
            <svg className="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6" /></svg>
            <span className="sr-only">Close menu</span>
          </button>
        </div>

        {/* PTZ / Image Toggle */}
        <div className="flex justify-center mb-4">
          <button
            className={`px-4 py-1 text-sm font-medium border rounded-l-lg focus:z-10 focus:ring-2 border-white focus:text-blue-500 focus:ring-blue-700 ${!ptzAndImage ? 'bg-blue-700 text-white' : 'bg-gray-600 text-gray-400 hover:text-white hover:bg-gray-700'}`}
            onClick={() => setPtzAndImage(false)}
            title="Show PTZ Controls"
          >
            PTZ
          </button>
          <button
            className={`px-4 py-1 text-sm font-medium border rounded-r-lg focus:z-10 focus:ring-2 border-white focus:text-blue-500 focus:ring-blue-700 ${ptzAndImage ? 'bg-blue-700 text-white' : 'bg-gray-600 text-gray-400 hover:text-white hover:bg-gray-700'}`}
            onClick={() => { setPtzAndImage(true); if (currentCam.current !== "NONE") videoSource(); }} // Fetch image settings on switch
            title="Show Image Settings"
          >
            Image
          </button>
        </div>

        {/* Conditional Rendering: Image Settings */}
        {ptzAndImage ? (
          <div className="space-y-4 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 150px)' }}> {/* Allow scrolling for image settings */}
            <h3 className="text-center text-base font-semibold text-gray-400 mb-3">Image Settings</h3>
            {/* Brightness */}
            {typeof brightness === 'number' && (
              <div>
                <label htmlFor="brightness-range" className="block mb-1 text-xs font-medium text-white">Brightness ({brightness.toFixed(0)}%)</label>
                <input id="brightness-range" type="range" min="0" max="100" value={brightness} onChange={(e) => {
                  changeBrightness(Number(e.target.value)); setBrightness(Number(e.target.value))
                }} className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
              </div>
            )}
            {/* Contrast */}
            {typeof contrast === 'number' && (
              <div>
                <label htmlFor="contrast-range" className="block mb-1 text-xs font-medium text-white">Contrast ({contrast.toFixed(0)}%)</label>
                <input id="contrast-range" type="range" min="0" max="100" value={contrast} onChange={(e) => {
                  changeContrast(Number(e.target.value));
                  setContrast(Number(e.target.value))
                }
                } className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
              </div>
            )}
            {/* Saturation */}
            {typeof saturation === 'number' && (
              <div>
                <label htmlFor="saturation-range" className="block mb-1 text-xs font-medium text-white">Saturation ({saturation.toFixed(0)}%)</label>
                <input id="saturation-range" type="range" min="0" max="100" value={saturation} onChange={(e) => {
                  changeSaturation(Number(e.target.value));
                  setSaturation(Number(e.target.value))
                }
                } className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
              </div>
            )}
            {/* Sharpness */}
            {typeof sharpness === 'number' && (
              <div>
                <label htmlFor="sharpness-range" className="block mb-1 text-xs font-medium text-white">Sharpness ({sharpness.toFixed(0)}%)</label>
                <input id="sharpness-range" type="range" min="0" max="100" value={sharpness} onChange={(e) => {
                  changeSharpness(Number(e.target.value));
                  setSharpness(Number(e.target.value))
                }
                } className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
              </div>
            )}

            {/* Toggle Settings (Backlight, Exposure, etc.) */}
            {[
              { state: backLightComp, setState: setBackLight, changeFn: changeBacklight, label: 'Backlight', options: ['OFF', 'ON'] },
              { state: exposure, setState: setExposure, changeFn: changeExposure, label: 'Exposure', options: ['AUTO', 'MANUAL'] },
              { state: focus, setState: setFocus, changeFn: changeFocus, label: 'Focus', options: ['AUTO', 'MANUAL'] },
              { state: irCutFilter, setState: setIrCutFilter, changeFn: changeIRFilter, label: 'IR Filter', options: ['AUTO', 'MANUAL'] },
              { state: wideDynamicRange, setState: setDynamicRange, changeFn: changeDynamicRange, label: 'Dynamic Range', options: ['OFF', 'ON'] },
              { state: whiteBalance, setState: setWhiteBalance, changeFn: changeWhitBalance, label: 'White Balance', options: ['AUTO', 'MANUAL'] },
            ].map(setting => setting.state !== false && ( // Render only if state is not initial 'false'
              <div key={setting.label}>
                <label className="block mb-1 text-xs font-medium text-white">{setting.label}</label>
                <ul className="grid w-full grid-cols-2 gap-2"> {/* Simple 2-column layout */}
                  {setting.options.map(option => (
                    <li key={option}>
                      <input type="radio" id={`${setting.label}-${option}`} name={setting.label} value={option} className="hidden peer" checked={setting.state === option} onChange={() => setting.changeFn(option)} />
                      <label htmlFor={`${setting.label}-${option}`} className="inline-flex items-center justify-center w-full p-1 text-gray-400 bg-gray-700 border border-gray-600 rounded-lg cursor-pointer peer-checked:border-blue-600 peer-checked:text-blue-500 hover:text-gray-300 hover:bg-gray-600 text-xs">
                        {option}
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Message if no camera selected or settings not loaded */}
            {currentCam.current === "NONE" && <p className="text-center text-xs text-gray-500 mt-4">Select a camera in fullscreen to view/edit Image Settings.</p>}
            {currentCam.current !== "NONE" && brightness === false && <p className="text-center text-xs text-gray-500 mt-4">Loading image settings...</p> /* Basic loading indicator */}

          </div>
        ) : (
          /* Conditional Rendering: PTZ Controls */
          <div className="space-y-4">
            <h3 className="text-center text-base font-semibold text-gray-400 mb-3">PTZ Controls</h3>
            {/* Directional Pad */}
            <div className="grid grid-cols-3 gap-1 justify-items-center w-4/5 mx-auto">
              {/* Row 1 */}
              <button title="Up-Left (Q)" onMouseDown={continuePtzUpLeft} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowUp className="transform -rotate-45" /></button>
              <button title="Up (W)" onMouseDown={continuePtzUp} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowUp /></button>
              <button title="Up-Right (E)" onMouseDown={continuePtzUpRight} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowUp className="transform rotate-45" /></button>
              {/* Row 2 */}
              <button title="Left (A)" onMouseDown={continuePtzLeft} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowLeft /></button>
              <button title="Go Home" onClick={gotoHomePosition} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaDotCircle /></button>
              <button title="Right (D)" onMouseDown={continuePtzRight} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowRight /></button>
              {/* Row 3 */}
              <button title="Down-Left (Z)" onMouseDown={continuePtzDownLeft} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowDown className="transform rotate-45" /></button>
              <button title="Down (S)" onMouseDown={continuePtzDown} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowDown /></button>
              <button title="Down-Right (C)" onMouseDown={continuePtzDownRight} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowDown className="transform -rotate-45" /></button>
            </div>

            {/* Zoom Controls */}
            <div className="flex justify-between items-center text-sm text-white px-2">
              <button title="Zoom In (PageUp)" onMouseDown={continuePtzZoomIn} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaPlus /></button>
              <span>Zoom</span>
              <button title="Zoom Out (PageDown)" onMouseDown={continuePtzZoomOut} onMouseUp={ptzStop} onMouseLeave={ptzStop} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaMinus /></button>
            </div>

            {/* Focus Controls */}
            <div className="flex justify-between items-center text-sm text-white px-2">
              <button title="Focus Near (Home)" onClick={decreaseFocus} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaMinus /></button>
              <span>Focus</span>
              <button title="Focus Far (End)" onClick={increaseFocus} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaPlus /></button>
            </div>

            {/* Iris Controls */}
            <div className="flex justify-between items-center text-sm text-white px-2">
              <button title="Iris Open (Delete)" onClick={increaseIris} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaPlus /></button>
              <span>Iris</span>
              <button title="Iris Close (Insert)" onClick={decreaseIris} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaMinus /></button>
            </div>

            {/* Set Home Position */}
            <div className="px-2">
              <button onClick={setHomePosition} title="Set Current Position as Home" className="w-full text-center text-sm py-1 text-white rounded border border-gray-500 bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                Set Home Position
              </button>
            </div>
            {/* Message if no camera selected */}
            {currentCam.current === "NONE" && <p className="text-center text-xs text-gray-500 mt-4">Select a camera in fullscreen to use PTZ controls.</p>}
          </div>
        )}

      </div>

      {/* Main Video Grid Area */}
      <div
        id="vid-box"
        className={
          "video-grid-container max-h-screen overflow-hidden" + // Custom class for clarity
          (darkMode !== "false" ? " bg-gray-800" : " bg-gray-300") +
          (isActive ? " sm:ml-64" : "") + // Adjust margin based on left sidebar
          (ptzActive ? " sm:mr-64" : "")  // Adjust margin based on right sidebar
        }
      >
        <div className="rounded-lg border-gray-700 h-full"> {/* Ensure container takes height */}
          {/* Apply layout class conditionally */}
          <div className={`flexing ${layout ? 'layout-wrapper-1' : ''} ${layout1 ? 'layout-wrapper-2' : ''} ${layout2 ? 'layout-wrapper-3' : ''} h-full`}>
            {/* Video Grid Cells */}
            {Array.from({ length: 225 }).map((_, i) => (
              <div
                key={i}
                id={"vid-div-" + i}
                onDoubleClick={(e) => {
                  // setRemoveGrid(true) // Moved inside fullscreen logic
                  fullscreen(e);
                  // videoSource(); // Moved inside fullscreen logic
                }}
                onDragOver={dragOverHandler}
                onDrop={dropHandler} // Drop handler added here
                className={getVideoContainerClass(i, grid, layout, layout1, layout2)} // Use helper function for classes
              >
                {/* Video Overlay Controls */}
                <div className={"remover flex justify-between items-center h-min w-full text-xs text-white z-10 bg-gray-900 bg-opacity-75 px-1 py-0.5"}>
                  {/* Left Controls */}
                  <div className="flex items-center space-x-2">
                    <button className="cursor-pointer hover:text-blue-400" onClick={() => snapshot(i)} title="Snapshot">
                      <FontAwesomeIcon icon={faCamera} />
                    </button>
                    <button className="cursor-pointer hover:text-blue-400" onClick={() => reloadVideo(i)} title="Reload Video">
                      <FontAwesomeIcon icon={faRefresh} />
                    </button>
                    {startStopRecording[i] ? (
                      <button className="cursor-pointer hover:text-red-500" onClick={() => startRecording(i)} title="Start Recording">
                        <FontAwesomeIcon icon={faRecordVinyl} />
                      </button>
                    ) : (
                      <button className="cursor-pointer text-red-500 animate-pulse" onClick={() => stopRecording(i)} title="Stop Recording">
                        <FontAwesomeIcon icon={faRecordVinyl} beatFade />
                      </button>
                    )}
                    <button className="cursor-pointer hover:text-blue-400" onClick={() => handleInstant(i)} title="Instant Playback">
                      <FontAwesomeIcon icon={faBolt} />
                    </button>
                    <button className="cursor-pointer hover:text-blue-400" onClick={() => videoRotate(i)} title="Rotate/Scale Video">
                      <FontAwesomeIcon icon={faRotateRight} />
                    </button>
                  </div>
                  {/* Center Info */}
                  <span className="flex items-center truncate mx-1" title={document.getElementById("cen-" + i)?.innerText}>
                    <div
                      // Click handler removed, PTZ selection happens on fullscreen
                      className="cursor-default truncate text-xs"
                      id={"cen-" + i}
                    ></div>
                    <div
                      className="ml-1 text-xs text-gray-400"
                      id={"id-" + i}
                    ></div>
                  </span>
                  {/* Right Controls */}
                  <button onClick={() => removeVideo(i)} className="cursor-pointer hover:text-red-500" title="Remove Video">
                    <FontAwesomeIcon icon={faRectangleXmark} />
                  </button>
                </div>
                {/* Video Element */}
                <video
                  muted
                  autoPlay
                  playsInline // Important for mobile playback
                  onEnded={checkwait}
                  onWaiting={checkwait}
                  onPlaying={checkplay}
                  onStalled={checkwait}
                  onSuspend={checkwait}
                  onError={(e) => { e.preventDefault(); console.error(`Video error on index ${i}`, e); /* Consider adding visual error state */ }}
                  draggable="true"
                  onDragStart={dragStartHandleVideo}
                  // dragOver and drop handlers are on the container div
                  id={"hls-" + i}
                  poster={process.env.PUBLIC_URL + (darkMode !== "false" ? "/dark-load.jpeg" : "/vid-load.png")} // Use absolute path from public
                  style={{ transformOrigin: "center center", width: '100%', height: '100%' }} // Ensure video fills container
                  ref={(el) => (videoRotateRef.current[i] = el)}
                  className="vid z-0" // Lower z-index than controls
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            ))}

            {/* Dedicated Fullscreen Video Container */}
            <div
              id={"vid-div-full"}
              onDoubleClick={fullscreen} // Use same fullscreen function
              className="vid-div hidden" // Initially hidden
            >
              {/* Fullscreen Overlay Controls */}
              <div className={"remover flex justify-between items-center h-min w-full text-xs text-white z-10 bg-gray-900 bg-opacity-75 px-1 py-0.5"}>
                {/* Left Controls */}
                <div className="flex items-center space-x-2">
                  <button className="cursor-pointer hover:text-blue-400" onClick={() => snapshot(225)} title="Snapshot">
                    <FontAwesomeIcon icon={faCamera} />
                  </button>
                  <button className="cursor-pointer hover:text-blue-400" onClick={() => reloadVideo(225)} title="Reload Video">
                    <FontAwesomeIcon icon={faRefresh} />
                  </button>
                  {startStopRecording[225] ? (
                    <button className="cursor-pointer hover:text-red-500" onClick={() => startRecording(225)} title="Start Recording">
                      <FontAwesomeIcon icon={faRecordVinyl} />
                    </button>
                  ) : (
                    <button className="cursor-pointer text-red-500 animate-pulse" onClick={() => stopRecording(225)} title="Stop Recording">
                      <FontAwesomeIcon icon={faRecordVinyl} beatFade />
                    </button>
                  )}
                  <button className="cursor-pointer hover:text-blue-400" onClick={() => handleInstant(225)} title="Instant Playback">
                    <FontAwesomeIcon icon={faBolt} />
                  </button>
                  {/* Rotate button could be added here if needed for fullscreen */}
                </div>
                {/* Center Info */}
                <span className="flex items-center truncate mx-1" title={document.getElementById("cen-225")?.innerText}>
                  <div
                    onClick={(e) => { currentCam.current = e.target.innerText; videoSource(); }} // Allow re-fetching settings
                    className="cursor-pointer truncate text-xs hover:text-blue-400"
                    id={"cen-225"}
                  ></div>
                  <div
                    className="ml-1 text-xs text-gray-400"
                    id={"id-225"}
                  ></div>
                </span>
                {/* Right Controls */}
                <button onClick={exitfull} className="cursor-pointer hover:text-red-500" title="Exit Fullscreen">
                  <FontAwesomeIcon icon={faRectangleXmark} />
                </button>
              </div>
              {/* Fullscreen Video Element */}
              <video
                muted
                autoPlay
                playsInline
                onWheel={scrollZoom} // Enable scroll zoom
                onClick={clickToMove} // Enable click to move
                onEnded={checkwait}
                onWaiting={checkwait}
                onPlaying={checkplay}
                onStalled={checkwait}
                onSuspend={checkwait}
                onError={(e) => { e.preventDefault(); console.error("Fullscreen video error:", e); }}
                id={"hls-225"}
                poster={process.env.PUBLIC_URL + (darkMode !== "false" ? "/dark-load.jpeg" : "/vid-load.png")}
                style={{ transformOrigin: "center center", width: '100%', height: '100%' }}
                className="vid-full z-0" // Lower z-index
              >
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <VideoRotateModal
        showRotate={showVideoRotate}
        refer={[...videoRotateRef.current]} // Pass copy of refs array
        video={videoRotated.current}
        onClose={handleVideoRotateClose}
      />
      <RotateModal
        showRotate={showRotate}
        setRotate={setRotate} // Pass setter function
        onClose={handleRotateClose}
      />
      <SnapModal
        dataUrl={dataUrl.current} // Pass ref value
        showSnap={showSnap}
        onClose={handleSnapClose}
      />
      <MotionDetectionModal
        motionVideo={motionVideoRef} // Pass ref (though element creation might be issue)
        // video={videoURL} // Pass video source URL if needed by modal
        showMotion={showMotion}
        onClose={handleMotionClose}
      />
      <InstantModal
        // snap={showSnap} // Prop seems unused in original call
        // showSnap={setShowSnap} // Prop seems unused in original call
        showInstant={showInstant}
        onClose={handleInstantClose}
      />
    </>
  );
}
