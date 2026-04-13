import "../App.css";
import React, { useRef } from "react";
import { useEffect } from "react";
import Navbar from "../Components/Navbar";
import { logActivity } from "../logActivity";
import {
  FaArrowDown,
  FaCamera,
  FaChevronDown,
  FaMoon,
  FaShieldAlt,
  FaSun,
  FaVideo,
} from "react-icons/fa";
import { useState, useMemo, useCallback } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faCamera,
  faRecordVinyl,
  faRefresh,
  faTimes,
  faVideo,
  faRectangleXmark,
  faRotateRight,
  faSearchPlus,
  faSearchMinus,
  faChevronDown,
  faArrowLeft,
  faArrows,
  faArrowUp,
  faArrowRight,
  faArrowDown,
  faDotCircle,
  faPlus,
  faMinus,
  faBell,
  faExpand,
  faCompress,
} from "@fortawesome/free-solid-svg-icons";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  FaAlignCenter,
  FaArrowLeft,
  FaArrowRight,
  FaArrowUp,
  FaDotCircle,
  FaMinus,
  FaPlus,
} from "react-icons/fa";
import Mpegts from "mpegts.js";
import { usePermission } from "../PermissionContext";

// import AddGroupModal from './AddGroupModal'
import RotateModal from "./RotateModal";
import SnapModal from "./SnapModal";
import MotionDetectionModal from "./MotionDetectionModal";
import { Link } from "react-router-dom";

import { faGears } from "@fortawesome/free-solid-svg-icons/faGears";
import { faTh } from "@fortawesome/free-solid-svg-icons/faTh";


import InstantModal from "./InstantModal";
import { faClockRotateLeft } from "@fortawesome/free-solid-svg-icons/faClockRotateLeft";
import VideoRotateModal from "./VideoRotateModal";
import AlarmModal from "./AlarmModal";
import { RiLayout2Fill } from "react-icons/ri";
import { RiLayout4Fill } from "react-icons/ri";
import { TfiLayoutAccordionSeparated } from "react-icons/tfi";
import { BiSolidLayout } from "react-icons/bi";
import { VscLayoutPanelLeft } from "react-icons/vsc";
import { useEvents } from "../EventsContext";
import PermissionRequestModal from "../Components/PermissionRequestModal";
import { isPtzAccessEnabled } from "../pageAccess";

const STREAM_POSTER_STATUS = {
  IDLE: "idle",
  LOADING: "loading",
  OFFLINE: "offline",
};

const TOTAL_GRID_SLOTS = 225;
const STREAM_RETRY_INTERVAL_MS = 2500;
const STREAM_OFFLINE_THRESHOLD_ATTEMPT = 3;
const STATUS_REFRESH_INTERVAL_MS = 60 * 1000;
const STREAM_STATUS_SHARDS = [0, 1, 2, 3, 4];
const EMPTY_CAMERA_STATUS = Object.freeze({ live: null, recording: null });
const PRIMARY_STREAM_STORAGE_KEY = "lllivestream-primary_stream_enabled";

export default function LLLive() {
  const [motioncamera, setmotioncamera] = useState("");
  const {
    hasCameraPermission,
    getCameraAccess,
    getPageAccess,
    onPermissionEvent,
    getPtzLock,
    isPtzLockedForUser,
    onPtzLockEvent,
  } = usePermission();

  // Track camera access list for re-renders when it changes
  const [cameraAccessList, setCameraAccessList] = useState(() => getCameraAccess());
  const [ptzLocks, setPtzLocks] = useState({});
  const [browserFullscreenElementId, setBrowserFullscreenElementId] = useState(null);
  const ptzGloballyEnabled = isPtzAccessEnabled(getPageAccess());
  const lastPtzToastRef = useRef({});
  const motionSocketRef = useRef(null);
  const ptzPendingRef = useRef({});
  const ptzHoldRef = useRef(false);
  const ptzDirectionRef = useRef(null);
  const ptzPointerTokenRef = useRef(0);
  const ptzPointerDownRef = useRef(false);
  const ptzPressStartedAtRef = useRef(0);
  const ptzMinStopTimerRef = useRef(null);
  const ptzReleaseHandledTokenRef = useRef(0);

  // Rotation pointer should persist across renders/interval ticks.
  const rotateIndexRef = useRef(0);
  const prevRotateRef = useRef(0);

  // Refs to avoid stale state inside setInterval callback.
  const gridRef = useRef(2);
  const layoutRef = useRef(false);
  const layout1Ref = useRef(false);
  const layout2Ref = useRef(false);
  const cameraAccessListRef = useRef([]);
  const currentPageRef = useRef(0);
  const initialLiveAutoPlayRef = useRef(false);

  const roleRank = (role) => {
    const r = (role || "").toString().trim().toLowerCase();
    if (r === "admin") return 3;
    if (r === "supervisor") return 2;
    if (r === "operator") return 1;
    return 0;
  };

  // Refresh camera access list periodically and on focus
  useEffect(() => {
    const refreshAccess = () => setCameraAccessList(getCameraAccess());
    refreshAccess();
    window.addEventListener('focus', refreshAccess);
    const interval = setInterval(refreshAccess, 5000); // refresh every 5s
    return () => {
      window.removeEventListener('focus', refreshAccess);
      clearInterval(interval);
    };
  }, [getCameraAccess]);

  useEffect(() => {
    if (typeof onPermissionEvent !== "function") return;

    const unsubscribe = onPermissionEvent((event) => {
      try {
        if (!event || event.type !== "PERMISSION_RESULT") return;
        if (!event.module || !event.module.startsWith("camera:")) return;
        if (event.activity && event.activity !== "view") return;
        const username = localStorage.getItem("username");
        if (event.targetUser && event.targetUser !== username) return;

        const cameraName = event.module.slice(7);
        setCameraAccessList((prev) => {
          const merged = new Set([...getCameraAccess(), ...prev]);
          if (event.action === "grant") {
            merged.add(cameraName);
          } else if (event.action === "revoke") {
            merged.delete(cameraName);
          }
          return Array.from(merged);
        });
      } catch (err) {
        console.error("permission event handling failed", err);
      }
    });

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, [onPermissionEvent, getCameraAccess]);

  useEffect(() => {
    if (typeof onPtzLockEvent !== "function") return;

    const unsubscribe = onPtzLockEvent((event) => {
      if (!event || !event.cameraName) return;
      setPtzLocks((prev) => {
        const next = { ...prev };
        if (event.type === "PTZ_LOCK") {
          next[event.cameraName] = { role: event.role, expiresAt: event.expiresAt };
        } else if (event.type === "PTZ_LOCK_CLEAR") {
          delete next[event.cameraName];
        }
        return next;
      });
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [onPtzLockEvent]);

  useEffect(() => {
    const syncBrowserFullscreenState = () => {
      setBrowserFullscreenElementId(document.fullscreenElement?.id || null);
    };

    syncBrowserFullscreenState();
    document.addEventListener("fullscreenchange", syncBrowserFullscreenState);

    return () => {
      document.removeEventListener("fullscreenchange", syncBrowserFullscreenState);
    };
  }, []);

  // When access list shrinks, drop any playing cameras that are no longer allowed.
  useEffect(() => {
    if (!cameraAccessList) return;

    const allowed = new Set(cameraAccessList);
    // Clean rotation pool so removed cameras are not reintroduced.
    rotateList.current = (rotateList.current || []).filter((name) => allowed.has(name) || hasCameraPermission(name));

    const centers = document.querySelectorAll('[id^="cen-"]');
    centers.forEach((centerEl) => {
      const idx = parseInt(centerEl.id.split('-')[1], 10);
      if (Number.isNaN(idx)) return;

      const currentName = (centerEl.innerText || "").trim();
      if (!currentName) return;
      if (!allowed.has(currentName) && !hasCameraPermission(currentName)) {
        removeVideo(idx);
      }
    });
  }, [cameraAccessList]);

  const [permModalOpen, setPermModalOpen] = useState(false);
  const [permModalData, setPermModalData] = useState(null); // camera or group request context
  const permActivityRef = useRef(null);
  const permActionRef = useRef(null);
  const permCameraRef = useRef(null); // For camera-based permissions
  const closePermModal = () => {
    setPermModalOpen(false);
    setPermModalData(null);
    permActionRef.current = null;
    permCameraRef.current = null;
    permActivityRef.current = null;
  };

  // Camera-based permission check function
  const ensureCameraPermission = (cameraName, activityType, action) => {
    try {
      if (hasCameraPermission(cameraName, activityType)) {
        console.log("Camera permission granted for", cameraName, activityType);
        action && action();
        return;
      }
    } catch (e) {
      console.error('hasCameraPermission check failed', e);
    }

    // Store camera info for the permission request modal
    permActionRef.current = action;
    permCameraRef.current = cameraName;
    permActivityRef.current = activityType;
    setPermModalData({ mode: 'camera', cameraName, activityName: activityType });

    const activityDisplay = activityType === 'view' ? 'View/Play' :
      activityType === 'ptz' ? 'PTZ Control' :
        activityType === 'export' ? 'Export' : activityType;

    const toastId = toast.error(
      <div className="flex flex-col gap-2">
        <span>You do not have permission for {activityDisplay} on camera "{cameraName}"</span>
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
  };

  const handlePermResult = (res) => {
    const context = permModalData;

    // Group request flow: server will approve later, just surface message and close.
    if (context?.mode === 'group') {
      if (res?.message) {
        toast.info(res.message, { position: "top-right", autoClose: 4000 });
      }
      setPermModalOpen(false);
      setPermModalData(null);
      return;
    }

    // Camera flow
    const pendingCamera = permCameraRef.current;

    // Surface request/grant feedback immediately (server may grant instantly, or accept a request for later approval)
    try {
      if (res?.granted) {
        toast.success(res?.message || "Permission granted", { position: "top-right", autoClose: 4000 });
      } else if (res?.message) {
        toast.info(res.message, { position: "top-right", autoClose: 4000 });
      } else if (res?.error) {
        toast.error("Permission request failed", { position: "top-right", autoClose: 4000 });
      }
    } catch (e) {
      // ignore toast errors
    }

    if (res && res.granted) {
      try {
        permActionRef.current && permActionRef.current();
      } catch (e) {
        console.error('permission action failed', e);
      }
    }

    permActionRef.current = null;
    permCameraRef.current = null;
    setPermModalOpen(false);
    setPermModalData(null);

    // Merge freshly granted camera access with persisted list so the drawer updates immediately.
    setCameraAccessList(() => {
      const baseList = [...getCameraAccess()];
      if (res && res.granted && pendingCamera && !baseList.includes(pendingCamera)) {
        baseList.push(pendingCamera);
      }
      return baseList;
    });
  };

  const getPtzBlockStatus = (cameraName) => {
    if (!cameraName) return { locked: false };

    if (typeof isPtzLockedForUser === "function") {
      const status = isPtzLockedForUser(cameraName);
      console.log("PTZ lock status from context for", cameraName, status);
      if (status) return status;
    }

    const entry = ptzLocks[cameraName];
    if (!entry) return { locked: false };

    const remainingMs = Math.max(0, entry.expiresAt - Date.now());
    return {
      locked: remainingMs > 0,
      lockRole: entry.role,
      expiresAt: entry.expiresAt,
      remainingMs,
    };
  };

  const blockPtzIfLocked = (cameraName) => {
    const status = getPtzBlockStatus(cameraName);
    if (status.locked) {
      const seconds = Math.ceil((status.remainingMs || 0) / 1000);
      const key = cameraName || "unknown";
      const lastShown = lastPtzToastRef.current[key] || 0;
      if (Date.now() - lastShown > 1500) {
        const roleLabel = status.lockRole ? `a ${status.lockRole}` : "a higher role";
        toast.warn(`PTZ locked by ${roleLabel}${seconds ? ` (${seconds}s)` : ""}`);
        lastPtzToastRef.current[key] = Date.now();
      }
      return true;
    }
    return false;
  };

  const withPtzAccess = (camName, action) => {
    if (!camName) return;
    if (blockPtzIfLocked(camName)) return;
    ensureCameraPermission(camName, "ptz", action);
  };

  const sendPtzCommand = (commandPathOrBuilder, { logLabel } = {}) => {
    const camName = currentCam.current;
    const camCfg = ptzCamerasList.current[camName];
    if (!camCfg) return;
    if (blockPtzIfLocked(camName)) return;

    const url =
      typeof commandPathOrBuilder === "function"
        ? commandPathOrBuilder(camCfg, camName)
        : `${api_node}${commandPathOrBuilder}/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}`;

    withPtzAccess(camName, () => {
      axios
        .get(url)
        .then(() => {
          if (logLabel !== false) {
            logActivity(logLabel || `PTZ command sent to camera ${camCfg[0]}`);
          }
        })
        .catch((e) => console.log(e));
    });
  };

  const sendPtzWsCommand = (command, params = {}, { logLabel, skipLockCheck = false, skipPermission = false } = {}) => {
    const camName = currentCam.current;
    const camCfg = ptzCamerasList.current[camName];
    if (!camCfg) return;
    if (!skipLockCheck && blockPtzIfLocked(camName)) return;

    const doSend = () => {
      const socket = motionSocketRef.current;
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        console.warn("PTZ websocket is not connected");
        return;
      }

      const requestId = `ptz_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const timeoutId = setTimeout(() => {
        const pending = ptzPendingRef.current[requestId];
        if (pending) {
          delete ptzPendingRef.current[requestId];
          console.warn("PTZ command timed out", requestId);
        }
      }, 12000);

      ptzPendingRef.current[requestId] = {
        timeoutId,
        logLabel,
        cameraLabel: camCfg[0],
      };

      try {
        socket.send(
          JSON.stringify({
            type: "PTZ_CONTROL",
            requestId,
            ts: Date.now(),
            role: localStorage.getItem("role") || "",
            cameraIp: camCfg[0].split(":")[0],
            username: camCfg[1],
            password: camCfg[2],
            command,
            params,
          })
        );
      } catch (e) {
        clearTimeout(timeoutId);
        delete ptzPendingRef.current[requestId];
        console.error("Failed to send PTZ command", e);
      }
    };

    if (skipPermission) {
      doSend();
      return;
    }

    withPtzAccess(camName, doSend);
  };
  const [smallRotate, setSmallRotate] = useState(false);
  const [smallGrid, setSmallGrid] = useState(false);
  const [desktopGridOpen, setDesktopGridOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [presets, setPresets] = useState([]);
  const [resolutions, setResolutions] = useState([]);
  const [maxFrame, setMaxFrame] = useState(0);
  const [minFrame, setMinFrame] = useState(0);



  const [selectedPreset, setSelectedPreset] = useState("");
  const [selectedRes, setSelectedRes] = useState("");



  const [layout, setLayout] = useState(false);
  const [layout1, setLayout1] = useState(false);
  const [layout2, setLayout2] = useState(false);
  const [removeGrid, setRemoveGrid] = useState(false)

  useEffect(() => {
    if (removeGrid) {
      setSmallGrid(false);
      setDesktopGridOpen(false);
    }
  }, [removeGrid]);

  const api_node = localStorage.getItem("api_node");
  const apiUrl = localStorage.getItem("api");
  const wsUrl = localStorage.getItem("ws");
  const mode = localStorage.getItem("darkMode");
  // Automatically attach current user role to GET requests that still use HTTP.
  useEffect(() => {
    const interceptor = axios.interceptors.request.use(
      (config) => {
        try {
          if ((config.method || "").toLowerCase() === "get") {
            const role = localStorage.getItem("role") || "";
            if (role) {
              // Merge into existing params so we don't break calls that already use params
              config.params = { ...(config.params || {}), role };
              // If you prefer a header instead, replace the line above with:
              // config.headers = { ...(config.headers || {}), 'X-User-Role': role };
            }
          }
        } catch (e) {
          console.warn("Failed to append role to request", e);
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    return () => {
      try {
        axios.interceptors.request.eject(interceptor);
      } catch (e) {
        // swallow eject errors
      }
    };
  }, []);
  // const alarm = localStorage.getItem("alarms");
  const interval = useRef();
  var metadata = useRef([]);
  const [expand, setExpand] = useState(-1);
  var checkWaitOrPlay = useRef([]);
  var waitOrPlay = useRef([]);
  var media = useRef([]);
  var ports = useRef({});
  var videoRotateRef = useRef([]);
  var videoRotated = useRef();
  var recordedChunks = useRef([]);
  var clickTimeout = useRef(null);
  var scrollTimeout = useRef(null);
  var lastReload = useRef();
  console.log("MODE IS " + mode);
  const [darkMode, setDarkMode] = useState(mode);
  const [eventPopUp, setEventPopUp] = useState(true);
  const [connect, setConnect] = useState(true);

  var ptzCamerasList = useRef({});
  var cameraList = useRef([]);
  var rotateList = useRef([]);
  var dataUrl = useRef([]);
  var idmap = useRef({});
  const cameraDevicesRef = useRef([]);
  const [ptzAndImage, setPtzAndImage] = useState(false);

  // const [customRotate, setCustomRotate] = useState(false)
  // const [ptzCamerasList, setPtzCamerasList] = useState({})
  var currentCam = useRef("NONE");
  // const [cameraList, setCameraList] = useState([])
  // const [rotateList, setRotateList] = useState([])
  // const [dataUrl, setDataUrl] = useState("")
  const [ptzActive, setPtzActive] = useState(false);
  useEffect(() => {
    if (!ptzGloballyEnabled && ptzActive) {
      setPtzActive(false);
    }
  }, [ptzActive, ptzGloballyEnabled]);
  //   var setGriduseRef(2)
  const [grid, setGrid] = useState(3);
  const [groups, setGroups] = useState([]);
  const [cameraBackendStatus, setCameraBackendStatus] = useState({});
  const [hasLoadedCameraStatuses, setHasLoadedCameraStatuses] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [videoCount, setVideoCount] = useState(0);
  const [rotate, setRotate] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [primaryStreamEnabled, setPrimaryStreamEnabled] = useState(() => {
    const storedValue = localStorage.getItem(PRIMARY_STREAM_STORAGE_KEY);
    return storedValue === null ? true : storedValue === "true";
  });
  const [showMotion, setShowMotion] = useState(false);
  const [showInstant, setShowInstant] = useState(false);
  const [motionVideo, setMotionVideo] = useState(false);
  const [showRotate, setShowRotateModal] = useState(false);
  const [showVideoRotate, setShowVideoRotateModal] = useState(false);
  const [showSnap, setShowSnap] = useState(false);
  // Alarm modal state and data
  const [showAlarmModal, setShowAlarmModal] = useState(false);
  const [alarmsState, setAlarmsState] = useState(() => {
    try {
      const raw = localStorage.getItem("alarms");
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  });
  const [logsState, setLogsState] = useState([]);

  // Derived camera list suitable for AlarmModal (id/name/groupId)
  const cameraListProp = React.useMemo(() => {
    try {
      return (cameraList.current || []).map((name) => {
        const ip = (ptzCamerasList.current?.[name]?.[0] || "").toString();
        return { id: idmap.current[name] || name, name, ip };
      });
    } catch (e) {
      return [];
    }
  }, [cameraList.current, idmap.current, groups]);

  const deviceGroupsProp = React.useMemo(() => {
    return (groups || []).map((g, i) => ({ id: g.group_name || g.id || i, name: g.group_name || g.all_cameras_group || `Group ${i}` }));
  }, [groups]);

  const ALARM_TYPES = useMemo(() => ([
    { id: 'MOTION', name: 'motion' },
    { id: 'ACCIDENT', name: 'accident' },
    { id: 'STOPPED_VEHICLE', name: 'stopped-vehicle' },
    { id: 'VIDEO_LOSS', name: 'video-loss' },
  ]), []);


  const requestGroupPermission = async ({ groupName, cameras, activityName = "view", durationMinutes = 5 }) => {
    if (!Array.isArray(cameras) || cameras.length === 0) {
      const message = "No cameras in this group to request";
      toast.warn(message);
      return { granted: false, message };
    }
    console.log("Requesting group permission for", groupName, cameras, activityName, durationMinutes);
    try {
      const resp = await axios.post(`${api_node}permission_group_request`, {
        groupName,
        cameras,
        activity: activityName,
        duration_minutes: durationMinutes,
        username: localStorage.getItem("username"),
      });
      if (resp?.data?.success) {
        const message = resp?.data?.message || "Group permission request sent";
        toast.success(message);
        return { granted: false, requestId: resp?.data?.requestId || resp?.data?.id || null, message };
      }
      const message = resp?.data?.message || "Request submitted";
      toast.warn(message);
      return { granted: false, message };
    } catch (err) {
      console.error("Group permission request failed", err);
      toast.error("Failed to send group request");
      return { granted: false, error: err };
    }
  };

  useEffect(() => {
    const byType = {};
    // If alarms is an array of objects which may have .id, .type or .name
    (alarmsState || []).forEach(a => {
      const key = (a.type || a.id || a.name || '').toString().toUpperCase();
      byType[key] = { ...a };
    });

    const initial = ALARM_TYPES.map(t => {
      const existing = byType[t.id];
      if (existing) {
        // normalize fields we expect
        return {
          id: t.id,
          name: t.name,
          enabled: !!existing.enabled,
          popup: !!existing.popup,
          sound: !!existing.sound,
          preRecordDefault: typeof existing.preRecordDefault === 'number' ? existing.preRecordDefault : (existing.preRecordDefault ? parseInt(existing.preRecordDefault) || 0 : 0),
          preRecordByCamera: existing.preRecordByCamera ? { ...existing.preRecordByCamera } : {},
        };
      }
      return {
        id: t.id,
        name: t.name,
        enabled: false,
        popup: false,
        sound: false,
        preRecordDefault: 0,
        preRecordByCamera: {},
      };
    });

    setAlarmsState(initial);
    localStorage.setItem("alarms", JSON.stringify(initial));
  }, []);

  const handleSaveAlarmSettings = (updated) => {
    setAlarmsState(updated);
    try { localStorage.setItem("alarms", JSON.stringify(updated)); } catch (e) { }
    console.log("Alarm settings saved:", updated);
  };

  const handleArchiveLogs = (ids) => {
    setLogsState(prev => prev.filter(l => !ids.includes(l.id)));
    console.log("Archived logs:", ids);
  };
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [sharpness, setSharpness] = useState(0);
  const [backLightComp, setBackLight] = useState(false);
  const [exposure, setExposure] = useState(false);
  const [focus, setFocus] = useState(false);
  const [irCutFilter, setIrCutFilter] = useState(false);
  const [gamepad, setGamepad] = useState(null);
  const [zoomSpeed, setZoomSpeed] = useState(0)
  const [panSpeed, setPanSpeed] = useState(0)
  const [tiltSpeed, setTiltSpeed] = useState(0)
  const [newPreset, setNewPreset] = useState("")
  const [selectedPresets, setSelectedPresets] = useState([])



  const [wideDynamicRange, setDynamicRange] = useState(false);
  const [whiteBalance, setWhiteBalance] = useState(false);
  var hlsArr = useRef([]);
  const streamPosterStatus = useRef(
    new Array(226).fill(STREAM_POSTER_STATUS.IDLE)
  );
  const streamLoadAttempts = useRef([]);
  const streamSlotUrl = useRef([]);
  // const [showModal, setShowModal] = useState(false)
  // const [hlsArr, setHlsArr] = useState([{}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}]);
  const [startStopRecording, setStartStopRecording] = useState(new Array(226).fill(true));

  var videoLoaded = useRef([]);
  const primaryStreamEnabledRef = useRef(false);
  // Persist drag kind across re-renders (drag may last while state updates happen)
  const dragKindRef = useRef(null); // 'camera' | 'group' | 'video'
  let motionVideoElement = document.createElement("video");
  const motionVideoRef = useRef(motionVideoElement);
  motionVideoElement.setAttribute("ref", motionVideoRef);

  // Keep refs in sync with latest state.
  useEffect(() => {
    gridRef.current = grid;
  }, [grid]);

  useEffect(() => {
    layoutRef.current = layout;
    layout1Ref.current = layout1;
    layout2Ref.current = layout2;
  }, [layout, layout1, layout2]);

  useEffect(() => {
    cameraAccessListRef.current = cameraAccessList || [];
  }, [cameraAccessList]);

  useEffect(() => {
    primaryStreamEnabledRef.current = primaryStreamEnabled;
    localStorage.setItem(
      PRIMARY_STREAM_STORAGE_KEY,
      primaryStreamEnabled ? "true" : "false"
    );
  }, [primaryStreamEnabled]);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  function getGridSlotCount(
    layoutValue = layout,
    layout1Value = layout1,
    layout2Value = layout2,
    gridValue = grid
  ) {
    return layoutValue
      ? 12
      : (layout1Value ? 21 : (layout2Value ? 14 : (gridValue + 1) * (gridValue + 1)));
  }

  function getGridColumnCount(
    layoutValue = layout,
    layout1Value = layout1,
    layout2Value = layout2,
    gridValue = grid
  ) {
    return layoutValue ? 4 : (layout1Value ? 7 : (layout2Value ? 4 : gridValue + 1));
  }

  function getCurrentPageStart(
    page = currentPage,
    slotCount = getGridSlotCount()
  ) {
    return page * slotCount;
  }

  function getCurrentPageEnd(
    page = currentPage,
    slotCount = getGridSlotCount()
  ) {
    return Math.min(getCurrentPageStart(page, slotCount) + slotCount, TOTAL_GRID_SLOTS);
  }

  const visibleGridSlotCount = getGridSlotCount();
  const totalGridPages = Math.max(1, Math.ceil(TOTAL_GRID_SLOTS / visibleGridSlotCount));
  const currentPageStart = getCurrentPageStart(currentPage, visibleGridSlotCount);
  const currentPageEnd = getCurrentPageEnd(currentPage, visibleGridSlotCount);
  const isToolbarFullscreenMode = removeGrid;

  useEffect(() => {
    if (currentPage >= totalGridPages) {
      setCurrentPage(totalGridPages - 1);
    }
  }, [currentPage, totalGridPages]);

  useEffect(() => {
    const pageStart = getCurrentPageStart(currentPage, visibleGridSlotCount);
    const pageEnd = getCurrentPageEnd(currentPage, visibleGridSlotCount);

    setSelectedIndex((prev) => {
      if (prev >= pageStart && prev < pageEnd) {
        return prev;
      }
      return pageStart;
    });

    setVideoCount((prev) => {
      if (prev >= pageStart && prev < pageEnd) {
        return prev;
      }
      return pageStart;
    });
  }, [currentPage, visibleGridSlotCount]);

  const idlePoster =
    process.env.PUBLIC_URL +
    (darkMode != "false"
      ? "/dark-load-modern.jpeg"
      : "/vid-load-modern.png");
  const loadingPoster = `${process.env.PUBLIC_URL}/stream-poster-loading.svg`;
  const offlinePoster = `${process.env.PUBLIC_URL}/stream-poster-offline.svg`;

  function resolvePosterForStatus(status) {
    if (status === STREAM_POSTER_STATUS.OFFLINE) {
      return offlinePoster;
    }
    if (status === STREAM_POSTER_STATUS.LOADING) {
      return loadingPoster;
    }
    return idlePoster;
  }

  function syncPosterToVideo(index, status) {
    const videoElement = document.getElementById("hls-" + parseInt(index));
    if (videoElement) {
      videoElement.setAttribute("poster", resolvePosterForStatus(status));
    }
  }

  function setStreamPoster(index, status) {
    if (streamPosterStatus.current[index] === status) {
      syncPosterToVideo(index, status);
      return;
    }
    streamPosterStatus.current[index] = status;
    syncPosterToVideo(index, status);
  }

  function markStreamLoading(index, streamUrl, { resetAttempts = false } = {}) {
    const isSameStream = streamSlotUrl.current[index] === streamUrl;
    if (resetAttempts || !isSameStream || !streamLoadAttempts.current[index]) {
      streamLoadAttempts.current[index] = 1;
    }
    streamSlotUrl.current[index] = streamUrl;
    setStreamPoster(index, STREAM_POSTER_STATUS.LOADING);
  }

  function resetStreamPosterState(index) {
    streamLoadAttempts.current[index] = 0;
    streamSlotUrl.current[index] = null;
    setStreamPoster(index, STREAM_POSTER_STATUS.IDLE);
  }

  function getPosterForSlot(index) {
    return resolvePosterForStatus(streamPosterStatus.current[index]);
  }

  function waitForPosterPaint() {
    return new Promise((resolve) => {
      if (
        typeof window !== "undefined" &&
        typeof window.requestAnimationFrame === "function"
      ) {
        window.requestAnimationFrame(() => resolve());
        return;
      }
      setTimeout(resolve, 0);
    });
  }

  useEffect(() => {
    for (let i = 0; i < 226; i++) {
      if (streamPosterStatus.current[i] === STREAM_POSTER_STATUS.IDLE) {
        syncPosterToVideo(i, STREAM_POSTER_STATUS.IDLE);
      }
    }
  }, [darkMode]);
  function handleRotateModal() {
    setShowRotateModal(true);
  }
  function handleVideoRotateModal() {
    setShowVideoRotateModal(true);
  }
  function handleSnapModal() {
    setShowSnap(true);
  }
  function handleSnapClose() {
    setShowSnap(false);
  }

  function handleInstantClose(hls) {
    setShowInstant(false);
    try {
      hls.detachMedia();
      hls.destroy();
    } catch (e) {
      console.log(e);
    }
  }
  function handleMotionClose(hls) {
    setShowMotion(false);
    try {
      if (hls?.current) {
        hls.current.unload?.();
        hls.current.detachMediaElement?.();
        hls.current.destroy?.();
      }
    } catch (e) {
      console.log(e);
    }
  }

  function handleInstant(i) {
    const center = document.getElementById("cen-" + parseInt(i));
    localStorage.setItem("instantCamera", center.innerText);
    setShowInstant(true);
  }
  function handleMotion() {
    setShowMotion(true);
  }
  function handleVideoRotateClose() {
    setShowVideoRotateModal(false);
  }
  function handleRotateClose() {
    setShowRotateModal(false);
  }
  // async function handleOnClose() {
  //   setShowModal(false)
  //   const groupData = await axios.get(apiUrl+'camera_group_list/').catch((res)=>{
  //     console.log(res)
  //   })
  //   try{
  //     setGroups(groupData.data)

  //   }catch(e){
  //     console.log(e)
  //   }

  // }
  // function handleAddGroup() {
  //   setShowModal(true)
  // }
  function handlePlayerError(error) {
    if (error.type === Mpegts.ErrorTypes.NETWORK_ERROR) {
      console.warn("Network error detected. Attempting to reconnect...");
      // reconnectToStream(url, vid, index);
    } else if (error.type === Mpegts.ErrorTypes.MEDIA_ERROR) {
      console.warn("Media error detected. Attempting to recover...");
      // reconnectToStream(url, vid, index);
    } else {
      console.error("Unhandled error:", error);
      alert("An error occurred while streaming. Please refresh or try again later.");
    }
  }

  async function createHLS(url, vid, i, options = {}) {
    try {
      markStreamLoading(i, url, options);
      metadata.current[i] = false;
      waitOrPlay.current[i] = "l";
      checkWaitOrPlay.current[i] = Date.now();
      vid.controls = false;
      var player = Mpegts.createPlayer(
        {
          type: "mse", // could also be mpegts, m2ts, flv, mse
          isLive: true,
          // url: 'http://192.168.10.88:3001/cam9'
          url: url,
          hasAudio: false,
        },
        config

      );
      player.attachMediaElement(vid);
      player.on("error", (err) => {
        console.log("error", err);
      });
      player.load();
      // player.play();

      // player.on(Mpegts.Events.LOADING_COMPLETE, () => {
      //   console.log("LOADING COMPLETED");
      //   const urll = player._statisticsInfo?.url || "";
      //   const cameraName = urll.split("/").pop(); // Get the last part of the URL
      //   console.log("Camera Name:", urll);
      // });
      player.on(Mpegts.Events.METADATA_ARRIVED, () => {
        metadata.current[i] = true;
      });
      player.on(Mpegts.Events.ERROR, (e) => {
        console.log(e);
      });
      player.on(Mpegts.ErrorTypes.MEDIA_ERROR, (e) => {
        console.log(e);
      });
      player.on(Mpegts.ErrorTypes.NETWORK_ERROR, (e) => {
        console.log(e);
      });
      player.on(Mpegts.ErrorTypes.OTHER_ERROR, (e) => {
        console.log(e);
        handlePlayerError(e);
      });

      hlsArr.current[i] = {
        hls: player,
        url: url,
        video: vid,
      };


    } catch (e) {
      console.log(e);
    }

  }

  function stripPrimarySuffix(value = "") {
    return typeof value === "string" ? value.replace(/\*$/, "") : value;
  }

  function getStoredStreamPath(cameraName) {
    if (!cameraName || !ports.current[cameraName]) {
      return null;
    }
    return ports.current[cameraName] + cameraName;
  }

  function getCameraNameFromStoredPath(streamPath = "") {
    const normalizedPath = stripPrimarySuffix(streamPath);
    if (!normalizedPath) {
      return "";
    }
    const segments = normalizedPath.split("/");
    return segments[segments.length - 1] || "";
  }

  function shouldUsePrimaryStream(index) {
    return parseInt(index, 10) === 225 || primaryStreamEnabledRef.current;
  }

  function getStreamUrlFromPath(streamPath, index) {
    const normalizedPath = stripPrimarySuffix(streamPath);
    if (!normalizedPath) {
      return null;
    }
    return wsUrl + normalizedPath + (shouldUsePrimaryStream(index) ? "*" : "");
  }

  function getStreamUrlForCamera(cameraName, index) {
    const streamPath = getStoredStreamPath(cameraName);
    return getStreamUrlFromPath(streamPath, index);
  }

  function withTrailingSlash(value = "") {
    if (!value) {
      return "";
    }
    return value.endsWith("/") ? value : `${value}/`;
  }

  function getStreamStatusUrl(shardIndex) {
    const baseUrl = withTrailingSlash(wsUrl);
    if (!baseUrl) {
      return null;
    }
    return `${baseUrl}stream${shardIndex}/camera-status`;
  }

  function getTileCameraName(index) {
    const cameraNameFromDom =
      typeof document !== "undefined"
        ? document.getElementById("cen-" + parseInt(index))?.innerText || ""
        : "";

    if (cameraNameFromDom) {
      return cameraNameFromDom.trim();
    }

    return getCameraNameFromStoredPath(
      sessionStorage.getItem("hls-" + parseInt(index))
    ).trim();
  }

  function setTileCameraMeta(index, cameraName = "", cameraId = "") {
    if (typeof document === "undefined") {
      return;
    }

    const normalizedIndex = parseInt(index);
    const center = document.getElementById("cen-" + normalizedIndex);
    const idElement = document.getElementById("id-" + normalizedIndex);
    const tileContainer = document.getElementById(
      normalizedIndex === 225 ? "vid-div-full" : "vid-div-" + normalizedIndex
    );
    const safeCameraName = (cameraName || "").trim();
    const safeCameraId = (cameraId || "").trim();
    const combinedTitle = [safeCameraName, safeCameraId].filter(Boolean).join(" ");

    if (tileContainer) {
      tileContainer.classList.toggle("tile-has-camera", Boolean(safeCameraName));
    }

    if (center) {
      center.innerText = safeCameraName;
      center.title = safeCameraName;
    }

    if (idElement) {
      idElement.innerText = safeCameraId;
      idElement.title = combinedTitle || safeCameraId;
    }
  }

  function clearTileCameraMeta(index) {
    setTileCameraMeta(index, "", "");
  }

  function getCameraStatus(cameraName) {
    if (!cameraName) {
      return EMPTY_CAMERA_STATUS;
    }
    return cameraBackendStatus[cameraName] || EMPTY_CAMERA_STATUS;
  }

  function hasStoredSessionCameras() {
    for (let i = 0; i < TOTAL_GRID_SLOTS; i++) {
      if (sessionStorage.getItem("hls-" + parseInt(i))) {
        return true;
      }
    }
    return false;
  }

  function expandGridToFitMaxIndex(maxIndex) {
    let nextGrid = grid;

    if (maxIndex > 80) nextGrid = Math.max(grid, 9);
    else if (maxIndex > 63) nextGrid = Math.max(grid, 8);
    else if (maxIndex > 48) nextGrid = Math.max(grid, 7);
    else if (maxIndex > 35) nextGrid = Math.max(grid, 6);
    else if (maxIndex > 24) nextGrid = Math.max(grid, 5);
    else if (maxIndex > 15) nextGrid = Math.max(grid, 4);
    else if (maxIndex > 8) nextGrid = Math.max(grid, 3);
    else if (maxIndex > 3) nextGrid = Math.max(grid, 2);
    else if (maxIndex > 0) nextGrid = Math.max(grid, 1);

    if (nextGrid !== grid) {
      setGrid(nextGrid);
      sessionStorage.setItem("grid", nextGrid);
    }
  }

  async function playDevicesInGrid(
    devices,
    { startIndex = videoCount, replaceRotateList = false } = {}
  ) {
    let maxElement = 0;
    let count = startIndex;
    const playedCameraNames = [];

    for (let device of devices) {
      const cameraName = device?.device_name;
      if (!cameraName || !ports.current[cameraName]) {
        continue;
      }

      const videoElement = document.getElementById("hls-" + parseInt(count));
      if (!videoElement) {
        continue;
      }

      playedCameraNames.push(cameraName);
      sessionStorage.setItem(
        "hls-" + parseInt(count),
        ports.current[cameraName] + cameraName
      );
      sessionStorage.setItem(
        "id-" + parseInt(count),
        "(" + idmap.current[cameraName] + ")"
      );

      videoElement.controls = false;
      if (videoRotateRef.current[count]) {
        videoRotateRef.current[count].style.transform = `rotate(${0}deg) scale(${1})`;
      }
      sessionStorage.setItem(count + "-angle", 0);
      sessionStorage.setItem(count + "-scale", 1);

      try {
        destroyPlayerInstance(count);
      } catch (e) {
        console.log(e);
      }

      videoLoaded.current[count] = true;
      const url = getStreamUrlForCamera(cameraName, count);
      await createHLS(url, videoElement, count, { resetAttempts: true });
      setTileCameraMeta(
        count,
        cameraName,
        "(" + idmap.current[cameraName] + ")"
      );

      maxElement = Math.max(maxElement, count);
      count = (count + 1) % TOTAL_GRID_SLOTS;
    }

    if (playedCameraNames.length) {
      rotateList.current = replaceRotateList
        ? Array.from(new Set(playedCameraNames))
        : Array.from(new Set([...(rotateList.current || []), ...playedCameraNames]));
      expandGridToFitMaxIndex(maxElement);
      setVideoCount(count);
    }
  }

  function getStatusDotClass(type, value) {
    if (value !== true) {
      return "camera-status-dot-off";
    }

    return type === "live"
      ? "camera-status-dot-live"
      : "camera-status-dot-recording";
  }

  function getStatusTooltip(type, value) {
    const label = type === "live" ? "Live stream" : "Recording";

    if (value === null) {
      return `${label} status unavailable`;
    }

    if (value) {
      return type === "live"
        ? "Live stream is active"
        : "Recording is active";
    }

    return type === "live"
      ? "Live stream is inactive"
      : "Recording is inactive";
  }

  function renderCameraStatusDots(cameraName, extraClassName = "") {
    if (!cameraName) {
      return null;
    }

    const status = getCameraStatus(cameraName);

    return (
      <div className={`camera-status-dots ${extraClassName}`.trim()}>
        <span
          className="camera-status-dot-shell"
          title={getStatusTooltip("live", status.live)}
          aria-label={getStatusTooltip("live", status.live)}
        >
          <span
            className={`camera-status-dot ${getStatusDotClass("live", status.live)}`}
            aria-hidden="true"
          />
          <span className="sr-only">Live status</span>
        </span>
        <span
          className="camera-status-dot-shell"
          title={getStatusTooltip("recording", status.recording)}
          aria-label={getStatusTooltip("recording", status.recording)}
        >
          <span
            className={`camera-status-dot ${getStatusDotClass("recording", status.recording)}`}
            aria-hidden="true"
          />
          <span className="sr-only">Recording status</span>
        </span>
      </div>
    );
  }

  function extractUniqueDevices(groupData = []) {
    const devicesByName = new Map();

    (groupData || []).forEach((group) => {
      const devices = group.all_cameras_group ? group.all_cameras : group.camera_groups;
      (devices || []).forEach((device) => {
        if (!device?.device_name || devicesByName.has(device.device_name)) {
          return;
        }
        devicesByName.set(device.device_name, device);
      });
    });

    return Array.from(devicesByName.values());
  }

  const cameraStatusSummary = useMemo(() => {
    const uniqueDevices = extractUniqueDevices(groups);

    return uniqueDevices.reduce(
      (summary, device) => {
        const status = getCameraStatus(device?.device_name);

        summary.total += 1;
        if (status.live === true) {
          summary.live += 1;
        }
        if (status.recording === true) {
          summary.recording += 1;
        }

        return summary;
      },
      { total: 0, live: 0, recording: 0 }
    );
  }, [groups, cameraBackendStatus]);

  const refreshCameraStatuses = useCallback(async (devicesInput) => {
    const devices = Array.isArray(devicesInput) && devicesInput.length
      ? devicesInput
      : cameraDevicesRef.current;

    if (!devices.length) {
      setCameraBackendStatus({});
      setHasLoadedCameraStatuses(false);
      return;
    }

    const nextStatus = {};
    devices.forEach((device) => {
      if (device?.device_name) {
        nextStatus[device.device_name] = { ...EMPTY_CAMERA_STATUS };
      }
    });

    const shardIndexes = STREAM_STATUS_SHARDS.filter((shardIndex) =>
      devices.some((device) => Number(device?.device_id) % 5 === shardIndex)
    );

    const requests = [
      apiUrl ? axios.get(apiUrl + "recording_status/") : Promise.reject(new Error("Missing Django API URL")),
      ...shardIndexes
        .map((shardIndex) => getStreamStatusUrl(shardIndex))
        .filter(Boolean)
        .map((statusUrl) => axios.get(statusUrl)),
    ];

    const [recordingResult, ...liveResults] = await Promise.allSettled(requests);

    if (recordingResult.status === "fulfilled") {
      const recordings = Array.isArray(recordingResult.value?.data)
        ? recordingResult.value.data
        : [];

      recordings.forEach((item) => {
        if (!item?.device_name) {
          return;
        }
        const current = nextStatus[item.device_name] || { ...EMPTY_CAMERA_STATUS };
        nextStatus[item.device_name] = {
          ...current,
          recording: Boolean(item.is_recording),
        };
      });
    }

    liveResults.forEach((result) => {
      if (result.status !== "fulfilled") {
        return;
      }

      const liveStatuses = Array.isArray(result.value?.data) ? result.value.data : [];
      liveStatuses.forEach((item) => {
        if (!item?.device_name) {
          return;
        }
        const current = nextStatus[item.device_name] || { ...EMPTY_CAMERA_STATUS };
        nextStatus[item.device_name] = {
          ...current,
          live: Boolean(item.is_live),
        };
      });
    });

    setCameraBackendStatus(nextStatus);
    setHasLoadedCameraStatuses(true);
  }, [apiUrl, wsUrl]);

  function getReloadContext(index) {
    const existingUrl = hlsArr.current[index]?.url;
    const existingVideo = hlsArr.current[index]?.video;
    const savedPath = stripPrimarySuffix(sessionStorage.getItem("hls-" + parseInt(index)));
    const cameraName = (
      document.getElementById("cen-" + parseInt(index))?.innerText || ""
    ).trim();
    const nextUrl = cameraName
      ? getStreamUrlForCamera(cameraName, index)
      : getStreamUrlFromPath(savedPath, index);

    return {
      url: nextUrl || existingUrl || getStreamUrlFromPath(savedPath, index),
      video:
        existingVideo || document.getElementById("hls-" + parseInt(index)),
    };
  }

  function destroyPlayerInstance(index) {
    try {
      const player = hlsArr.current[index]?.hls;
      if (player) {
        player.detachMediaElement?.();
        player.unload?.();
        player.destroy?.();
      }
    } catch (e) {
      console.log(e);
    }
  }

  async function restartStreamAtIndex(index, { resetAttempts = true } = {}) {
    const { url, video } = getReloadContext(index);
    if (!url || !video) {
      return;
    }

    markStreamLoading(index, url, { resetAttempts });
    waitOrPlay.current[index] = "l";
    checkWaitOrPlay.current[index] = Date.now();
    videoLoaded.current[index] = true;
    video.load();
    await waitForPosterPaint();

    destroyPlayerInstance(index);

    if (hlsArr.current[index]) {
      hlsArr.current[index] = {
        ...hlsArr.current[index],
        hls: null,
        url,
        video,
      };
    }

    await createHLS(url, video, index, { resetAttempts });
  }

  async function retryStreamAtIndex(index) {
    const currentAttempts = streamLoadAttempts.current[index] || 1;
    const shouldShowOffline = currentAttempts >= STREAM_OFFLINE_THRESHOLD_ATTEMPT;

    streamLoadAttempts.current[index] = currentAttempts + 1;
    waitOrPlay.current[index] = shouldShowOffline ? "o" : "l";

    if (shouldShowOffline) {
      setStreamPoster(index, STREAM_POSTER_STATUS.OFFLINE);
    }

    try {
      await restartStreamAtIndex(index, { resetAttempts: false });

      if (shouldShowOffline && waitOrPlay.current[index] !== "p") {
        setStreamPoster(index, STREAM_POSTER_STATUS.OFFLINE);
      }
    } catch (e) {
      console.log(e);
    }
  }

  function togglePrimaryStreamMode() {
    const nextPrimaryMode = !primaryStreamEnabledRef.current;
    primaryStreamEnabledRef.current = nextPrimaryMode;
    setPrimaryStreamEnabled(nextPrimaryMode);

    for (let i = 0; i < 225; i++) {
      if (!videoLoaded.current[i]) {
        continue;
      }
      restartStreamAtIndex(i, { resetAttempts: true }).catch((e) => {
        console.log(e);
      });
    }
  }

  const container = useRef(null);
  const bigVideo = useRef(null)

  const isDragging = useRef(false);
  const startX = useRef(0)
  const startY = useRef(0)

  const [zoomState, setZoomState] = useState(false)

  // let startX, startY;
  const zoomEnabled = useRef(false); // Zoom starts disabled
  const selectionBox = useRef(null);


  function toggleZoom() {
    // const toggleButton = document.getElementById('toggle-zoom');
    // selectionBox.style.display = 'block';
    let value = zoomEnabled.current
    setZoomState(!zoomState)
    // toggleButton.innerText = !value ? 'Disable Zoom' : 'Enable Zoom';
    zoomEnabled.current = !value
    bigVideo.current.style.transform = 'none';
    if (!zoomEnabled.current && isDragging.current) {
      // Cancel any active dragging
      isDragging.current = false
      selectionBox.current.style.display = 'none';
    }
  }

  function startDragging(e) {
    if (!zoomEnabled.current) return;

    // if (bigVideo.current.style.transform.length < 25 && bigVideo.current.style.transform.length > 5) {
    //   // resetZoom()
    //   bigVideo.current.style.transform = 'none';

    // }

    console.log(bigVideo.current.style.transform)
    console.log("DRAGGGGGGINGGNG STARTED")


    const rect = container.current.getBoundingClientRect();
    startX.current = e.clientX - rect.left;
    startY.current = e.clientY - rect.top;
    isDragging.current = true

    selectionBox.current.style.left = startX.current + 'px';
    selectionBox.current.style.top = startY.current + 'px';
    selectionBox.current.style.width = '0px';
    selectionBox.current.style.height = '0px';
    selectionBox.current.style.display = 'block';
  }

  function drag(e) {
    if (!isDragging.current || !zoomEnabled.current) return;
    console.log("DRAGGGGGGINGGNG STARTED")
    const rect = container.current.getBoundingClientRect();
    let currentX = e.clientX - rect.left;
    let currentY = e.clientY - rect.top;

    let width = Math.abs(currentX - startX.current);
    let height = Math.abs(currentY - startY.current);
    let left = Math.min(startX.current, currentX);
    let top = Math.min(startY.current, currentY);

    selectionBox.current.style.width = width + 'px';
    selectionBox.current.style.height = height + 'px';
    selectionBox.current.style.left = left + 'px';
    selectionBox.current.style.top = top + 'px';
  }

  function stopDragging(e) {
    if (!isDragging.current || !zoomEnabled.current) return;
    console.log("DRAGGGGGGINGGNG STOPPED")
    isDragging.current = false

    selectionBox.current.style.display = 'none';

    const rect = container.current.getBoundingClientRect();
    const endX = e.clientX - rect.left;
    const endY = e.clientY - rect.top;

    const selectionWidth = Math.abs(endX - startX.current);
    const selectionHeight = Math.abs(endY - startY.current);
    const selectionLeft = Math.min(startX.current, endX);
    const selectionTop = Math.min(startY.current, endY);

    if (selectionWidth < 10 || selectionHeight < 10) return;

    const containerWidth = container.current.offsetWidth;
    const containerHeight = container.current.offsetHeight;
    const scaleX = containerWidth / selectionWidth;
    const scaleY = containerHeight / selectionHeight;
    const scale = Math.min(scaleX, scaleY);

    const centerX = (selectionLeft + selectionWidth / 2);
    const centerY = (selectionTop + selectionHeight / 2);
    const translateX = (containerWidth / 2 - centerX) * scale;
    const translateY = (containerHeight / 2 - centerY) * scale;

    bigVideo.current.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
  }

  function resetZoom() {
    bigVideo.current.style.transform = 'none';
    if (isDragging.current) {
      isDragging.current = false
      selectionBox.current.style.display = 'none';
    }
    setZoomState(!zoomState)
  }

  // useEffect(() => {
  //     const handleRuntimeException = (event) => {
  //         event.preventDefault(); // Prevents the error from propagating
  //       if (event.error && event.error.name === 'RuntimeException') {
  //         console.log(event)
  //         // console.error('Caught RuntimeException:', event.error.message || 'undefined');
  //         // console.trace()
  //         // Add your custom handling logic here
  //       }
  //     };

  //     window.addEventListener('error', handleRuntimeException);

  //     return () => {
  //       window.removeEventListener('error', handleRuntimeException);
  //     };
  //   }, []);
  // inside the component that controls the drawer
  // useEffect(() => {
  //   if (!ptzActive) return; // run only when drawer is open

  //   const stopEscape = (e) => {
  //     if (e.key === 'Escape' || e.code === 'Escape') {
  //       // stop other listeners (Flowbite or any global handler)
  //       e.stopImmediatePropagation();
  //       e.preventDefault();
  //       const fullElement = document.getElementById("vid-div-full")

  //       if (!fullElement.classList.contains('hidden')) {
  //         resetZoom();
  //         if (zoomEnabled.current) toggleZoom();
  //         setRemoveGrid(false)
  //         exitfull()
  //         // resetZoom();
  //         // if (zoomEnabled.current) toggleZoom();
  //         // setRemoveGrid(false);
  //         // fullscreen({ target: document.getElementById("hls-225") });
  //       }
  //     }
  //   };

  //   // use capture to run before other handlers
  //   document.addEventListener('keydown', stopEscape, true);
  //   return () => document.removeEventListener('keydown', stopEscape, true);
  // }, [ptzActive]);

  useEffect(() => {
    const retryIntervalId = setInterval(() => {
      for (let i = 0; i <= TOTAL_GRID_SLOTS; i++) {
        if (!videoLoaded.current[i]) {
          continue;
        }

        if (
          waitOrPlay.current[i] === "p" ||
          Date.now() - (checkWaitOrPlay.current[i] || 0) < STREAM_RETRY_INTERVAL_MS
        ) {
          continue;
        }

        retryStreamAtIndex(i);
      }
    }, STREAM_RETRY_INTERVAL_MS);

    return () => {
      clearInterval(retryIntervalId);
    };
  }, []);

  let previousKey = useRef("");
  useEffect(() => {
    // Function to handle keydown events
    const handleKeyDown = (event) => {
      // If focus is on an editable element (input/textarea/select/contenteditable),
      // allow the browser to handle the key so typing works normally.
      const activeEl = (document.activeElement && document.activeElement !== document.body) ? document.activeElement : null;
      const tag = (activeEl && activeEl.tagName) ? activeEl.tagName.toLowerCase() : '';
      const isEditable = activeEl && (
        activeEl.isContentEditable ||
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        (activeEl.getAttribute && activeEl.getAttribute('role') === 'textbox') ||
        (activeEl.closest && !!activeEl.closest('[contenteditable="true"]'))
      );
      const isDisabledOrReadOnly = activeEl && (activeEl.disabled === true || activeEl.readOnly === true);
      if (isEditable && !isDisabledOrReadOnly) {
        // Let native input handling proceed (do not preventDefault or stop propagation)
        return;
      }
      event.stopImmediatePropagation();
      event.preventDefault();
      console.log("Key pressed:", {
        key: event.key,
        keyCode: event.keyCode,
        which: event.which,
        altKey: event.altKey,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
      });
      const fullElement = document.getElementById("vid-div-full")
      const gridValue = getGridSlotCount(layout, layout1, layout2, grid);
      const columnCount = getGridColumnCount(layout, layout1, layout2, grid);
      const pageStart = currentPage * gridValue;
      const pageCount = Math.max(1, Math.min(gridValue, TOTAL_GRID_SLOTS - pageStart));
      const getSelectedOffset = (prev) => (
        prev >= pageStart && prev < pageStart + pageCount ? prev - pageStart : 0
      );
      if (fullElement.classList.contains('hidden') && ["ArrowRight", "d", "D"].includes(event.key)) {
        setSelectedIndex((prev) => pageStart + ((getSelectedOffset(prev) + 1) % pageCount));
      } else if (fullElement.classList.contains('hidden') && ["ArrowLeft", "a", "A"].includes(event.key)) {
        setSelectedIndex((prev) => pageStart + ((getSelectedOffset(prev) - 1 + pageCount) % pageCount));
      } else if (fullElement.classList.contains('hidden') && ["ArrowUp", "w", "W"].includes(event.key)) {
        setSelectedIndex((prev) => pageStart + ((getSelectedOffset(prev) - columnCount + pageCount) % pageCount));
      } else if (fullElement.classList.contains('hidden') && ["ArrowDown", "s", "S"].includes(event.key)) {
        setSelectedIndex((prev) => pageStart + ((getSelectedOffset(prev) + columnCount) % pageCount));
      } else if (fullElement.classList.contains('hidden') && event.key === "Enter") {
        // Call your fullscreen function for selectedIndex
        const videoElem = document.getElementById("hls-" + selectedIndex);
        console.log(selectedIndex)
        if (videoElem) {
          fullscreen({ target: videoElem });
        }
      }
      else if (!fullElement.classList.contains('hidden') && event.key == "Backspace") {
        // event.stopImmediatePropagation();
        // event.preventDefault();
        // resetZoom();
        // if (zoomEnabled.current) toggleZoom();
        // setRemoveGrid(false)
        // exitfull()


        resetZoom();
        if (zoomEnabled.current) toggleZoom();
        setRemoveGrid(false);
        fullscreen({ target: document.getElementById("hls-225") });
      }
      else if (event.key == "0" || event.key == "1") {
        previousKey.current = "";
        ptzStop();
      } else if (event.key == "w" && previousKey.current != "w") {
        previousKey.current = "w";
        continuePtzUp();
      } else if (event.key == "q" && previousKey.current != "q") {
        previousKey.current = "q";
        continuePtzUpLeft();
      } else if (event.key == "e" && previousKey.current != "e") {
        previousKey.current = "e";
        continuePtzUpRight();
      } else if (event.key == "a" && previousKey.current != "a") {
        previousKey.current = "a";
        continuePtzLeft();
      } else if (event.key == "d" && previousKey.current != "d") {
        previousKey.current = "d";
        continuePtzRight();
      } else if (event.key == "z" && previousKey.current != "z") {
        previousKey.current = "z";
        continuePtzDownLeft();
      } else if (event.key == "s" && previousKey.current != "s") {
        previousKey.current = "s";
        continuePtzDown();
      } else if (event.key == "f" && previousKey.current != "f") {
        previousKey.current = "f";
        continuePtzDownRight();
      } else if (event.key == "Insert") {
        decreaseIris();
      } else if (event.key == "Delete") {
        increaseIris();
      } else if (event.key == "Home") {
        decreaseFocus();
      } else if (event.key == "End") {
        increaseFocus();
      } else if (event.key == "PageUp" && previousKey.current != "PageUp") {
        previousKey.current = "PageUp";
        continuePtzZoomIn();
      } else if (event.key == "PageDown" && previousKey.current != "PageDown") {
        previousKey.current = "PageDown";
        continuePtzZoomOut();
      }
    };

    // Function to handle keyup events
    const handleKeyUp = (event) => {
      console.log("Key released:", {
        key: event.key,
        keyCode: event.keyCode,
        which: event.which,
      });
      if (["w", "a", "s", "d", "q", "e", "z", "f", "W", "A", "S", "D", "Q", "E", "Z", "F", "PageUp", "PageDown", "0", "1"].includes(event.key)) {
        previousKey.current = "";
        ptzStop();
      }
    };

    // Add event listeners
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    // Cleanup function to remove event listeners
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [grid, layout, layout1, layout2, currentPage, selectedIndex, ptzActive]); // Em

  useEffect(() => {
    const handleGlobalRelease = () => {
      handlePtzPointerRelease();
    };
    const handleWindowBlur = () => {
      ptzPointerDownRef.current = false;
      ptzStop({ force: true });
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        ptzPointerDownRef.current = false;
        ptzStop({ force: true });
      }
    };

    window.addEventListener("mouseup", handleGlobalRelease);
    window.addEventListener("pointerup", handleGlobalRelease);
    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (ptzMinStopTimerRef.current) {
        clearTimeout(ptzMinStopTimerRef.current);
        ptzMinStopTimerRef.current = null;
      }
      window.removeEventListener("mouseup", handleGlobalRelease);
      window.removeEventListener("pointerup", handleGlobalRelease);
      window.removeEventListener("blur", handleWindowBlur);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // navigator.usb.getDevices().then((devices) => {
  //     console.log(`Total devices: ${devices.length}`);
  //     devices.forEach((device) => {
  //       console.log(
  //         `Product name: ${device.productName}, serial number ${device.serialNumber}`,
  //       );
  //     });
  //   });

  function checkwait(ev) {
    let numid;
    let id = ev.target.id;
    if (id.length === 5) numid = parseInt(id[4]);
    else if (id.length === 6) numid = id[4] + id[5];
    else if (id.length === 7) numid = id[4] + id[5] + id[6];

    // if (waitOrPlay.current[numid] == 'r')
    //   return

    waitOrPlay.current[numid] = "w";
    checkWaitOrPlay.current[numid] = Date.now();
  }

  function checkplay(ev) {
    let numid;
    let id = ev.currentTarget.id;
    if (id.length === 5) numid = parseInt(id[4]);
    else if (id.length === 6) numid = id[4] + id[5];
    else if (id.length === 7) numid = id[4] + id[5] + id[6];

    waitOrPlay.current[numid] = "p";
    checkWaitOrPlay.current[numid] = Date.now();
    streamLoadAttempts.current[numid] = 0;
    setStreamPoster(numid, STREAM_POSTER_STATUS.IDLE);
    // console.log(hlsArr.current[numid].hls.buffered.end)
  }

  // const gridHandler = event => {
  //   if(event.target.id == "1-grid"){
  //     setGrid(0)
  //   }
  //   else if(event.target.id == "2-grid")
  //   setGrid(1)
  //   else
  //   setGrid(2)
  // }
  const handleClick = (event) => {
    // 👇️ toggle isActive state on click
    setIsActive((current) => !current);
  };


  async function getCamerasList() {
    // const data = await axios.get('http://127.0.0.1:8080/Recordings')
    try {
      const groupData = await axios
        .get(apiUrl + "camera_group_list/")
        .catch((res) => {
          console.log(res);
        });
      const groupsData = Array.isArray(groupData?.data) ? groupData.data : [];
      const uniqueDevices = extractUniqueDevices(groupsData);

      cameraList.current = [];
      ptzCamerasList.current = {};
      ports.current = {};
      idmap.current = {};
      cameraDevicesRef.current = uniqueDevices;

      uniqueDevices.forEach((device) => {
        console.log(" ports are : " + device.device_id);
        idmap.current[device.device_name] = device.device_id;
        ports.current[device.device_name] = "stream" + (parseInt(device.device_id) % 5) + "/";
        ptzCamerasList.current[device.device_name] = [
          device.ip_address,
          device.username,
          device.password,
        ];
        cameraList.current.push(device.device_name);
      });

      setCameraBackendStatus(
        uniqueDevices.reduce((accumulator, device) => {
          accumulator[device.device_name] = { ...EMPTY_CAMERA_STATUS };
          return accumulator;
        }, {})
      );
      // console.log("List is" + cameraList)
      // const data = await axios.get('http://192.168.0.15:8000/Recordings')

      // console.log(data)
      setGroups(groupsData);
      console.log(groupsData);
    } catch (e) {
      console.log(e);
    }
    // setCameraList(cameraList => {
    //   return [...data.data]
    // })
    // console.log('hi')
    // console.log(cameraList)
  }

  async function firstLoad() {
    if (sessionStorage.getItem("grid")) {
      //   setGridparseInt(sessionStorage.getItem('grid'))
      setGrid(parseInt(sessionStorage.getItem("grid")));
    }
    for (let i = 0; i < TOTAL_GRID_SLOTS; i++) {
      let vid = document.getElementById("hls-" + parseInt(i));
      if (!vid) return;
      vid.controls = false;
      if (sessionStorage.getItem("hls-" + i)) {
        if (sessionStorage.getItem(parseInt(i) + "-angle")) {
          console.log("inside first rotate");
        }
        videoLoaded.current[i] = true;
        // videoLoaded.current[videoCount]=true;
        // const hls = new Hls(config)
        const video = document.getElementById("hls-" + parseInt(i));
        setTileCameraMeta(
          i,
          getCameraNameFromStoredPath(sessionStorage.getItem("hls-" + i)),
          sessionStorage.getItem("id-" + i)
        );
        const url = getStreamUrlFromPath(sessionStorage.getItem("hls-" + i), i);
        console.log("url is " + url);
        createHLS(url, video, i, { resetAttempts: true });
        const angle = sessionStorage.getItem(parseInt(i) + "-angle");
        const scale = sessionStorage.getItem(parseInt(i) + "-scale");
        console.log(angle + " " + scale);
        videoRotateRef.current[
          parseInt(i)
        ].style.transform = `rotate(${angle}deg) scale(${scale})`;
        setVideoCount((i + 1) % ((grid + 1) * (grid + 1)));
      }
    }
  }

  // function handleTimer() {
  //   setToUse = new Set(cameraSet)
  //   i = 0
  //   interval.current = setInterval(() => {
  //     rotateCameras();
  //   }, 30000);
  // }

  // if (!rotate && interval.current) {
  //   clearInterval(interval.current);
  // }
  // if (rotate) {
  //   handleTimer();
  // }

  // window.addEventListener("unhandledrejection", (event) => {
  //   event.preventDefault();
  //   console.log({ message: event.reason.message });
  // });

  useEffect(() => {
    if (interval.current) {
      clearInterval(interval.current);
      interval.current = undefined;
    }

    // Reset rotation pointer only when rotation is turned on from off.
    if (prevRotateRef.current === 0 && rotate > 0) {
      rotateIndexRef.current = 0;
    }
    prevRotateRef.current = rotate;

    if (rotate > 0) {
      interval.current = setInterval(() => {
        rotateCameras();
      }, rotate * 1000);
    }

    return () => {
      if (interval.current) {
        clearInterval(interval.current);
        interval.current = undefined;
      }
    };
  }, [rotate]);

  useEffect(() => {
    getCamerasList();
    firstLoad();
    return () => {
      if (interval.current) {
        clearInterval(interval.current);
      }
      for (var i in hlsArr.current) {
        if (hlsArr.current[i].hls)
          try {
            hlsArr.current[i].hls.destroy();
          } catch (e) {
            console.log(e);
          }
      }
    };
  }, []);

  useEffect(() => {
    if (!groups.length || !cameraDevicesRef.current.length) {
      return undefined;
    }

    refreshCameraStatuses(cameraDevicesRef.current);
    const statusIntervalId = setInterval(() => {
      refreshCameraStatuses(cameraDevicesRef.current);
    }, STATUS_REFRESH_INTERVAL_MS);

    return () => {
      clearInterval(statusIntervalId);
    };
  }, [groups, refreshCameraStatuses]);

  useEffect(() => {
    if (initialLiveAutoPlayRef.current) {
      return;
    }

    if (!groups.length || !cameraDevicesRef.current.length || !hasLoadedCameraStatuses) {
      return;
    }

    if (hasStoredSessionCameras()) {
      initialLiveAutoPlayRef.current = true;
      return;
    }

    const allowedCameras = new Set(cameraAccessListRef.current || []);
    const liveDevices = extractUniqueDevices(groups).filter((device) => {
      const cameraName = device?.device_name;
      if (!cameraName) {
        return false;
      }

      const hasAccess =
        allowedCameras.has(cameraName) || hasCameraPermission(cameraName);

      return hasAccess && getCameraStatus(cameraName).live === true;
    });

    initialLiveAutoPlayRef.current = true;

    if (!liveDevices.length) {
      return;
    }

    playDevicesInGrid(liveDevices, {
      startIndex: 0,
      replaceRotateList: true,
    }).catch((e) => {
      console.log(e);
    });
  }, [groups, cameraBackendStatus, hasLoadedCameraStatuses, hasCameraPermission]);

  function alertAudio(x) {
    const message = new SpeechSynthesisUtterance();
    message.rate = 1
    const speechSynthesis = window.speechSynthesis;
    const voiceList = speechSynthesis.getVoices();
    console.log("GETTING AUDIO")
    message.voice = voiceList[2];
    if (x == 'motion')
      message.text = "Motion Detected";
    else if (x == 'accident')
      message.text = "Accident Detected";
    else if (x == 'stopped-vehicle' || x == 'vehicle-stopped')
      message.text = "Stopped Vehicle Detected";
    else if (x == 'video-loss')
      message.text = "Video Loss Detected";
    speechSynthesis.speak(message);
  }

  const [videoURL, setVideoURL] = useState("");
  // events context (websocket messages will be pushed here)
  // events context (websocket messages will be pushed here)
  const { addEvent } = useEvents();

  useEffect(() => {
    let motionURL = localStorage.getItem("motion");
    const socket = new WebSocket(motionURL, "echo-protocol");
    motionSocketRef.current = socket;
    socket.onconnect = function () {
      console.log("connected");
    };
    socket.onmessage = function (event) {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch (e) {
        return;
      }

      if (data.type === "PTZ_CONTROL_ACK") {
        return;
      }

      if (data.type === "PTZ_CONTROL_RESULT") {
        const pending = ptzPendingRef.current[data.requestId];
        if (!pending) return;

        clearTimeout(pending.timeoutId);
        delete ptzPendingRef.current[data.requestId];

        if (data.ok) {
          if (pending.logLabel !== false) {
            logActivity(pending.logLabel || `PTZ command sent to camera ${pending.cameraLabel}`);
          }
        } else {
          const message = data.error || data.message || "PTZ command failed";
          console.error("PTZ command failed:", data);
          console.warn(message);
        }
        return;
      }

      if (data.type) {
        return;
      }

      // handleMotionClose();
      let alarmValue = JSON.parse(localStorage.getItem("alarms"));
      console.log("alarm value is " + JSON.stringify(alarmValue));
      if (!data.event) {
        data.event = "motion"
      }
      const normalize = (val) => {
        const raw = String(val || "").trim().toLowerCase();
        let normalized = raw
          .replace(/[_\s]+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^[-]+|[-]+$/g, "");
        // Normalize variants of stopped-vehicle
        if (normalized === "vehicle-stopped" || normalized === "vehiclestopped" || normalized === "vehicle_stopped") {
          normalized = "stopped-vehicle";
        }
        return normalized;
      };
      const eventType = data.event ? normalize(data.event) : "motion";

      const isVideoLossEvent = (() => {
        const raw = String(eventType || "").trim().toLowerCase();
        const normalized = raw
          .replace(/[_\s]+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^[-]+|[-]+$/g, "");
        return normalized === "video-loss" || normalized === "videoloss" || (normalized.includes("video") && normalized.includes("loss"));
      })();
      const alarmForEvent = Array.isArray(alarmValue)
        ? alarmValue.find((a) => a && a.name == eventType)
        : null;
      // Temporarily disable popups for video-loss events.
      const popupEnabledForEvent = !!(alarmForEvent && alarmForEvent.enabled && alarmForEvent.popup) && !isVideoLossEvent;
      console.log("websocket data is " + event.data);
      console.log('devce is ' + ports.current[data.device_name] + data.device_name)
      // localStorage.setItem("videoURL", data.device_name);
      setmotioncamera(data.device_name);
      const streamPath = ports.current[data.device_name] + data.device_name;
      setVideoURL(streamPath)

      // push the incoming websocket message into the global events store
      try {
        addEvent({
          type: eventType,
          device: data.device_name,
          camName: data.device_name,
          streamPath,
          source: "motion_ws",
          popupEnabled: popupEnabledForEvent,
          payload: data,
        });
      } catch (e) {
        console.warn("Failed to add event to EventsContext", e);
      }

      alarmValue.map(alarm => {
        console.log("checking alarm " + alarm.name + " with event " + data.event)
        if (alarm.name == data.event) {
          if (alarm.enabled) {
            if (alarm.sound) {
              alertAudio(alarm.name)
            }
            if (alarm.popup && !isVideoLossEvent) {
              localStorage.setItem("videoURL", data.device_name);

              handleMotion();
            }
            else {
              var x = document.getElementById("snackbar");
              if (data.event) {
                if (data.event == "motion") {
                  localStorage.setItem("event", "Motion");
                  x.innerText = "Motion Detected on " + data.device_name
                }
                else if (data.event == "video-loss") {
                  localStorage.setItem("event", "Video Loss");
                  x.innerText = "Video Loss Detected on " + data.device_name
                } else {
                  localStorage.setItem("event", "VIDS event " + data.event.toUpperCase());
                  x.innerText = "VIDS event " + data.event.toUpperCase() + " detected on " + data.device_name
                }
              }
              x.className = "show";
              // if (data.event) {
              //   alertAudio(data.event)
              // }
              //   // After 3 seconds, remove the show class from DIV
              setTimeout(function () {
                x.className = x.className.replace("show", "");
              }, 3000);
            }
          }
        }
      })

      // if (!eventPopUp) {
      //   if (!showMotion) {
      //     // handleMotionClose();
      //     handleMotion();
      //     if (data.event) {
      //       if (data.event == "accident") {
      //         alertAudio(1)
      //       }
      //       else if (data.event == "stopped-vehicle") {
      //         alertAudio(2)
      //       }
      //       else if (data.event == "video-loss") {
      //         alertAudio(3)
      //       }
      //       else
      //         alertAudio(0);
      //     }
      //   }
      // } else {
      //   var x = document.getElementById("snackbar");
      //   if (data.event) {
      //     if (data.event == "video-loss") {
      //       localStorage.setItem("event", "Video Loss");
      //       x.innerText = "Video Loss Detected on " + data.device_name
      //     } else {
      //       localStorage.setItem("event", "VIDS event " + data.event.toUpperCase());
      //       x.innerText = "VIDS event " + data.event.toUpperCase() + " detected on " + data.device_name
      //     }
      //   }
      //   else {
      //     localStorage.setItem("event", "Motion");
      //     x.innerText = "Motion Detected on " + data.device_name
      //   }
      //   // var y = document.createElement('video');

      //   //   // y.className = "vid fb-100"
      //   // const hls = new Hls(config)
      //   // createHLS(hls,'http://192.168.0.15:8000/LiveStreams/Main-Gate/index.m3u8',motionVideoElement)
      //   //   x.appendChild(y)
      //   // motionVideoElement.play()
      //   //   // Add the "show" class to DIV
      //   x.className = "show";
      //   if (data.event) {
      //     if (data.event.length <= 10) {
      //       alertAudio(1)
      //     }
      //     else {
      //       alertAudio(2)
      //     }
      //   }
      //   else
      //     alertAudio(0);

      //   //   // After 3 seconds, remove the show class from DIV
      //   setTimeout(function () {
      //     x.className = x.className.replace("show", "");
      //     //     hls.detachMedia()
      //     //     hls.destroy()
      //     //     x.removeChild(y)
      //   }, 3000);
      //   // const dataJSON = JSON.stringify(data.data, null, 2);
      // }
    };

    socket.onclose = function (event) {
      console.error("WebSocket closed unexpectedly");
      motionSocketRef.current = null;
      setConnect(!connect)

    };
    return () => {
      motionSocketRef.current = null;
      Object.keys(ptzPendingRef.current).forEach((requestId) => {
        const pending = ptzPendingRef.current[requestId];
        if (pending && pending.timeoutId) {
          clearTimeout(pending.timeoutId);
        }
      });
      ptzPendingRef.current = {};
      socket.close();
    };
  }, [eventPopUp, connect]);

  const config = {
    enableWorker: true,
    enableWorkerForMSE: true,

    // 1. Buffer Floor (Crucial for stutter fix)
    // VLC likely buffers 1s+. We need to match that to survive network jitter.
    // 0.3s is too low if your keyframe interval (GOP) is large.
    liveBufferLatencyMinRemain: 1.5, // Increase to 1.5s (or 2.0s if still stuttering)

    // 2. Latency Ceiling
    // Give the player room to drift before forcing a jump.
    // If this is too close to MinRemain, the player constantly fights to catch up.
    liveBufferLatencyMaxLatency: 3.5,

    // 3. Smooth Catch-up
    liveSync: true,
    liveSyncTargetLatency: 2.0, // Aim for ~2s stable latency
    liveSyncMaxLatency: 4.0,    // Start speeding up if we drift past 4s
    liveSyncPlaybackRate: 1.1,  // Gentle speedup (10%) to avoid robotic audio/video glitches

    // 4. Startup Stability
    enableStashBuffer: true,
    stashInitialSize: 384 * 1024, // 384KB (Standard default) - helps initial stream analysis

    // 5. Memory & Loading
    isLive: true,
    lazyLoad: false,              // Disable lazy load to prevent pausing requests
    autoCleanupSourceBuffer: true,
    autoCleanupMaxBackwardDuration: 30, // Keep more history to avoid GC trashing
    autoCleanupMinBackwardDuration: 15,
  };

  async function addVideo(event) {
    console.log("event.target.value = " + event.target.innerText);
    const selectedCamera = event.target.innerText;
    const url = getStreamUrlForCamera(selectedCamera, videoCount);

    // cameraSet.add(event.target.innerText)
    rotateList.current.push(selectedCamera);
    sessionStorage.setItem(
      "hls-" + parseInt(videoCount),
      ports.current[selectedCamera] + selectedCamera
    );
    sessionStorage.setItem(
      "id-" + parseInt(videoCount),
      "(" + idmap.current[selectedCamera] + ")"
    );

    if (videoLoaded.current[videoCount]) {
      // if (waitOrPlay.current[videoCount] == 'l' && (Date.now() - checkWaitOrPlay.current[videoCount]) <= 5000) {
      //     console.log("returning from addVideo right now ")
      //     return
      // }
      // removeVideo(videoCount)
      document.getElementById("hls-" + parseInt(videoCount)).controls = false;
      try {
        hlsArr.current[videoCount].hls.unload();
        hlsArr.current[videoCount].hls.detachMediaElement();
        hlsArr.current[videoCount].hls.destroy();
      } catch (e) {
        console.log(e);
      }
      videoRotateRef.current[
        videoCount
      ].style.transform = `rotate(${0}deg) scale(${1})`;
      sessionStorage.setItem(videoCount + "-angle", 0);
      sessionStorage.setItem(videoCount + "-scale", 1);

      //   hlsArr.current[videoCount].hls = new Hls(config)
      //   hlsArr.current[videoCount].hls.loadSource(url)
      //   hlsArr.current[videoCount].hls.attachMedia(document.getElementById('hls-' + parseInt(videoCount)))
      markStreamLoading(videoCount, url, { resetAttempts: true });
      document.getElementById("hls-" + parseInt(videoCount)).load();
      await waitForPosterPaint();
      createHLS(
        url,
        document.getElementById("hls-" + parseInt(videoCount)),
        videoCount
      );
      // cameraSet.delete(document.getElementById('cen-' + parseInt(videoCount)).innerText)

      document.getElementById("cen-" + parseInt(videoCount)).innerText =
        selectedCamera;
      document.getElementById("id-" + parseInt(videoCount)).innerText =
        "(" + idmap.current[selectedCamera] + ")";
      setVideoCount((videoCount + 1) % ((grid + 1) * (grid + 1)));
      return;
    }
    videoLoaded.current[videoCount] = true;
    // videoLoaded.current[videoCount]=true;
    // var hls = new Hls(config)
    var video = document.getElementById("hls-" + parseInt(videoCount));
    setTileCameraMeta(
      videoCount,
      selectedCamera,
      "(" + idmap.current[selectedCamera] + ")"
    );
    console.log(
      "text = " +
      document.getElementById("cen-" + parseInt(videoCount)).innerText
    );

    console.log("video id = " + "hls-" + parseInt(videoCount));
    markStreamLoading(videoCount, url, { resetAttempts: true });
    video.load();
    await waitForPosterPaint();
    await createHLS(url, video, videoCount);
    setVideoCount((videoCount + 1) % ((grid + 1) * (grid + 1)));
  }
  function sessionremove(videoC) {
    // videoRotateRef.current[videoC].style.transform = `rotate(${0}deg) scale(${1})`
    //     sessionStorage.setItem(videoC+'-angle',0)
    //     sessionStorage.setItem(videoC+'-scale',1)
    sessionStorage.removeItem("hls-" + parseInt(videoC));
    return;
  }

  function stopRecording(i) {
    media.current[i].stop();
    // const blob = new Blob(recordedChunks.current[i], { type:'video/webm'})
    // const formData = new FormData();
    //     formData.append('video', blob, 'recording.webm');
    // recordedChunks.current[i] = []
    //   // const url = URL.createObjectURL(blob)
    //   axios.post(api_node+'uploadClip',formData,{
    //     headers: {
    //       'Content-Type':'multipart/form-data'
    //     }
    //   }).then(res=>{
    //     console.log(res)
    //   }).catch(err=>{console.log(err)})
    setStartStopRecording((prev) => {
      let temp = [...prev];
      temp[i] = !temp[i];
      return temp;
    });
  }

  function startRecording(i) {
    let time = new Date();
    time = time
      .toISOString()
      .replaceAll("/", "")
      .replaceAll("T", "")
      .replaceAll(",", "")
      .replaceAll(" ", "")
      .replaceAll(":", "");
    time = time.substring(0, 16).replaceAll("-", "");
    if (!videoLoaded.current[i]) return;
    const video = document.getElementById("hls-" + parseInt(i));
    const stream = video.captureStream();
    recordedChunks.current[i] = [];
    const options = { mimeType: "video/webm;codecs=h264" };
    const mediaRecorder = new MediaRecorder(stream, options);
    media.current[i] = mediaRecorder;
    mediaRecorder.ondataavailable = handleDataAvailable;
    mediaRecorder.start();
    setStartStopRecording((prev) => {
      let temp = [...prev];
      temp[i] = !temp[i];
      return temp;
    });

    function handleDataAvailable(e) {
      if (e.data.size > 0) {
        recordedChunks.current[i].push(e.data);
        download();
      }
    }

    function download() {
      const blob = new Blob(recordedChunks.current[i], { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const formData = new FormData();
      formData.append("name", document.getElementById("cen-" + i).innerText);
      formData.append("time", time);
      formData.append("video", blob, "recording.webm");

      // formData.append('name', document.getElementById('cen'+i).innerText)
      axios
        .post(api_node + "uploadClip", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        })
        .then((res) => {
          console.log(res);
        })
        .catch((err) => {
          console.log(err);
        });
      const a = document.createElement("a");
      a.href = url;
      a.download = "video.webm";
      a.click();
      window.URL.revokeObjectURL(url);
    }
  }

  async function reloadVideo(i) {
    if (videoLoaded.current[i]) {
      try {
        await restartStreamAtIndex(i, { resetAttempts: true });
      } catch (e) {
        console.log(e);
      }
    }
  }

  function removeVideo(videoC) {
    const videoElement = document.getElementById("hls-" + parseInt(videoC));
    const center = document.getElementById("cen-" + parseInt(videoC));
    const idElement = document.getElementById("id-" + parseInt(videoC));

    if (videoLoaded.current[videoC]) {
      try {
        // if (waitOrPlay.current[videoC] == 'l' && (Date.now() - checkWaitOrPlay.current[videoC]) <= 5000) {
        //     console.log("returning from interval right now ")
        //     return
        // }
        if (videoElement) {
          videoElement.controls = false;
        }

        if (center || idElement) {
          clearTileCameraMeta(videoC);
        }
        if (videoRotateRef.current[videoC]) {
          videoRotateRef.current[
            videoC
          ].style.transform = `rotate(${0}deg) scale(${1})`;
        }
        sessionStorage.setItem(videoC + "-angle", 0);
        sessionStorage.setItem(videoC + "-scale", 1);

        destroyPlayerInstance(videoC);
        if (videoElement) {
          videoElement.removeAttribute("src");
          videoElement.load();
        }

        console.log("url = " + hlsArr.current[videoC].url);
        console.log("index = " + videoC);
      } catch (e) {
        console.log(e);
      } finally {
        videoLoaded.current[videoC] = false;
        setVideoCount(videoC % 6);
        hlsArr.current[videoC] = {};
        resetStreamPosterState(videoC);
        sessionremove(videoC);
      }
    }
  }

  function dragStartHandle(ev) {
    // ev.preventDefault()
    dragKindRef.current = "camera";
    try {
      ev.dataTransfer.setData("vms/dragKind", "camera");
    } catch (e) {
      // ignore dataTransfer set failures
    }

    const spans = ev.currentTarget?.getElementsByTagName?.("span");
    const cameraName = (spans && spans[0] && spans[0].innerText) ? spans[0].innerText : (ev.target?.innerText || "");
    ev.dataTransfer.setData("text", cameraName);
  }

  function dragOverHandler(ev) {
    ev.preventDefault();
  }

  function dragStartHandleGroup(ev) {
    ev.stopPropagation();
    dragKindRef.current = "group";
    try {
      ev.dataTransfer.setData("vms/dragKind", "group");
    } catch (e) {
      // ignore dataTransfer set failures
    }
    const dd = (ev.currentTarget?.innerText || ev.target?.innerText || "").trim();
    ev.dataTransfer.setData("text", dd);
  }

  function dragStartHandleVideo(ev) {
    ev.stopPropagation();
    dragKindRef.current = "video";
    try {
      ev.dataTransfer.setData("vms/dragKind", "video");
    } catch (e) {
      // ignore dataTransfer set failures
    }
    const dd = ev.currentTarget?.id || ev.target?.id || "";
    ev.dataTransfer.setData("text", dd);
  }

  async function dropHandler(ev) {
    const dragKind = (() => {
      try {
        return ev.dataTransfer.getData("vms/dragKind") || dragKindRef.current;
      } catch (e) {
        return dragKindRef.current;
      }
    })();

    const performDrop = async () => {
      if (dragKind === "camera" || !dragKind) {
        const cameraName = ev.dataTransfer.getData("text");
        console.log("text = " + cameraName);
        logActivity("Livestream played for camera " + cameraName);
        const id = ev.target.id;
        rotateList.current.push(cameraName);
        setVideoCount(parseInt(id[4]));
        // videoCount = parseInt(id[4])
        let vidc;
        if (id.length === 5) vidc = parseInt(id[4]);
        else if (id.length === 6) vidc = id[4] + id[5];
        else if (id.length === 7) vidc = id[4] + id[5] + id[6];
        else return;
        sessionStorage.setItem(
          "hls-" + parseInt(vidc),
          ports.current[cameraName] + cameraName
        );
        sessionStorage.setItem(
          "id-" + parseInt(vidc),
          "(" + idmap.current[cameraName] + ")"
        );
        if (videoLoaded.current[vidc]) {
          // if (waitOrPlay.current[vidc] == 'l' && (Date.now() - checkWaitOrPlay.current[vidc]) <= 5000) {
          //     console.log("returning from interval right now ")
          //     return
          // }
          document.getElementById("hls-" + parseInt(vidc)).control = false;
          // removeVideo(videoCount)
          var url = getStreamUrlForCamera(cameraName, vidc);
          try {
            videoRotateRef.current[
              vidc
            ].style.transform = `rotate(${0}deg) scale(${1})`;
            sessionStorage.setItem(vidc + "-angle", 0);
            sessionStorage.setItem(vidc + "-scale", 1);
            hlsArr.current[vidc].hls.detachMediaElement();
            hlsArr.current[vidc].hls.destroy();
            // hlsArr.current[vidc].hls = new Hls(config)
            // hlsArr.current[vidc].hls.loadSource(url)
            createHLS(
              url,
              document.getElementById("hls-" + parseInt(vidc)),
              vidc
            );
          } catch (e) {
            console.log(e);
          }
          // hlsArr.current[vidc].hls.attachMedia(document.getElementById('hls-' + parseInt(vidc)))
          setTileCameraMeta(
            vidc,
            cameraName,
            "(" + idmap.current[cameraName] + ")"
          );
          setVideoCount((vidc + 1) % ((grid + 1) * (grid + 1)));
          return;
        }
        videoLoaded.current[vidc] = true;
        // videoLoaded.current[videoCount]=true;
        //   var hls = new Hls(config)
        var video = document.getElementById("hls-" + parseInt(vidc));
        setTileCameraMeta(
          vidc,
          cameraName,
          "(" + idmap.current[cameraName] + ")"
        );
        console.log(
          "text = " + document.getElementById("cen-" + parseInt(vidc)).innerText
        );

        console.log("video id = " + "hls-" + parseInt(vidc));
        var url = getStreamUrlForCamera(cameraName, vidc);
        createHLS(url, video, vidc);
        setVideoCount((vidc + 1) % ((grid + 1) * (grid + 1)));
      } else if (dragKind === "video") {
        const video1Id = ev.dataTransfer.getData("text");
        const video2Id = ev.target.id;
        let vidcount1, vidcount2;

        if (video1Id.length === 5) vidcount1 = video1Id[4];
        else if (video1Id.length === 6) vidcount1 = video1Id[4] + video1Id[5];
        else if (video1Id.length === 7)
          vidcount1 = video1Id[4] + video1Id[5] + video1Id[6];

        if (video2Id.length === 5) vidcount2 = video2Id[4];
        else if (video2Id.length === 6) vidcount2 = video2Id[4] + video2Id[5];
        else if (video2Id.length === 7)
          vidcount2 = video2Id[4] + video2Id[5] + video2Id[6];

        console.log("vid 1  = " + vidcount1);
        console.log("vid 2  = " + vidcount2);

        const cameraName1 = document.getElementById("cen-" + vidcount1).innerText;
        const cameraName2 = document.getElementById("cen-" + vidcount2).innerText;
        console.log("camera1 " + cameraName1);
        console.log("camera2 " + cameraName2);
        const angle1 = sessionStorage.getItem(parseInt(vidcount1) + "-angle")
          ? sessionStorage.getItem(parseInt(vidcount1) + "-angle")
          : 0;
        const scale1 = sessionStorage.getItem(parseInt(vidcount1) + "-scale")
          ? sessionStorage.getItem(parseInt(vidcount1) + "-scale")
          : 1;
        const angle2 = sessionStorage.getItem(parseInt(vidcount2) + "-angle")
          ? sessionStorage.getItem(parseInt(vidcount2) + "-angle")
          : 0;
        const scale2 = sessionStorage.getItem(parseInt(vidcount2) + "-scale")
          ? sessionStorage.getItem(parseInt(vidcount2) + "-scale")
          : 1;

        sessionStorage.setItem(
          "hls-" + parseInt(vidcount2),
          ports.current[cameraName1] + cameraName1
        );
        sessionStorage.setItem(
          "id-" + parseInt(vidcount2),
          "(" + idmap.current[cameraName1] + ")"
        );
        sessionStorage.setItem(
          "hls-" + parseInt(vidcount1),
          ports.current[cameraName2] + cameraName2
        );
        sessionStorage.setItem(
          "id-" + parseInt(vidcount1),
          "(" + idmap.current[cameraName2] + ")"
        );
        sessionStorage.setItem(vidcount1 + "-angle", angle2);
        sessionStorage.setItem(vidcount1 + "-scale", scale2);
        sessionStorage.setItem(vidcount2 + "-angle", angle1);
        sessionStorage.setItem(vidcount2 + "-scale", scale1);
        console.log(angle1 + " " + scale1 + " " + angle2 + " " + scale2);

        videoRotateRef.current[
          parseInt(vidcount1)
        ].style.transform = `rotate(${angle2}deg) scale(${scale2})`;
        videoRotateRef.current[
          parseInt(vidcount2)
        ].style.transform = `rotate(${angle1}deg) scale(${scale1})`;

        if (videoLoaded.current[vidcount1] && videoLoaded.current[vidcount2]) {
          // if (waitOrPlay.current[vidcount1] == 'l' && (Date.now() - checkWaitOrPlay.current[vidcount1]) <= 5000) {
          //     console.log("returning from interval right now ")
          //     return
          // }
          // if (waitOrPlay.current[vidcount2] == 'l' && (Date.now() - checkWaitOrPlay.current[vidcount2]) <= 5000) {
          //     console.log("returning from interval right now ")
          //     return
          // }
          document.getElementById("hls-" + parseInt(vidcount1)).controls = false;
          let url = getStreamUrlForCamera(cameraName2, vidcount1);
          try {
            hlsArr.current[vidcount1].hls.detachMediaElement();
            hlsArr.current[vidcount1].hls.destroy();
          } catch (e) {
            console.log(e);
          }
          // hlsArr.current[vidcount1].hls = new Hls(config)
          // hlsArr.current[vidcount1].hls.loadSource(url)
          createHLS(
            url,
            document.getElementById("hls-" + parseInt(vidcount1)),
            vidcount1
          );
          // hlsArr.current[vidcount1].hls.attachMedia(document.getElementById('hls-' + parseInt(vidcount1)))
          document.getElementById("cen-" + parseInt(vidcount1)).innerText =
            cameraName2;
          document.getElementById("id-" + parseInt(vidcount1)).innerText =
            "(" + idmap.current[cameraName2] + ")";

          document.getElementById("hls-" + parseInt(vidcount2)).controls = false;
          url = getStreamUrlForCamera(cameraName1, vidcount2);
          try {
            hlsArr.current[vidcount2].hls.detachMediaElement();
            hlsArr.current[vidcount2].hls.destroy();
          } catch (e) {
            console.log(e);
          }
          // hlsArr.current[vidcount2].hls = new Hls(config).
          // hlsArr.current[vidcount2].hls.loadSource(url)
          createHLS(
            url,
            document.getElementById("hls-" + parseInt(vidcount2)),
            vidcount2
          );
          // hlsArr.current[vidcount2].hls.attachMedia(document.getElementById('hls-' + parseInt(vidcount2)))
          document.getElementById("cen-" + parseInt(vidcount2)).innerText =
            cameraName1;
          document.getElementById("id-" + parseInt(vidcount2)).innerText =
            "(" + idmap.current[cameraName1] + ")";
          setVideoCount(vidcount2 % ((grid + 1) * (grid + 1)));
        } else if (
          videoLoaded.current[vidcount1] &&
          !videoLoaded.current[vidcount2]
        ) {
          document.getElementById("hls-" + parseInt(vidcount1)).controls = false;
          document.getElementById("hls-" + parseInt(vidcount2)).controls = false;
          try {
            hlsArr.current[vidcount1].hls.detachMediaElement();
            hlsArr.current[vidcount1].hls.destroy();
          } catch (e) {
            console.log(e);
          }
          videoLoaded.current[vidcount1] = false;
          videoLoaded.current[vidcount2] = true;
          // var hls = new Hls(config)
          var video = document.getElementById("hls-" + parseInt(vidcount2));
          setTileCameraMeta(
            vidcount2,
            cameraName1,
            "(" + idmap.current[cameraName1] + ")"
          );
          clearTileCameraMeta(vidcount1);
          // console.log("text = " + document.getElementById('cen-' + parseInt(vidc)).innerText)
          // console.log("video id = " + 'hls-' + parseInt(vidc))
          var url = getStreamUrlForCamera(cameraName1, vidcount2);
          await createHLS(url, video, vidcount2);
          setVideoCount(vidcount1 % ((grid + 1) * (grid + 1)));
        } else {
          return;
        }
      } else if (dragKind === "group") {
        let maxElement = 0;
        const id = ev.target.id;
        // setVideoCount(parseInt(id[4]))
        // videoCount = parseInt(id[4])
        let count;
        let temprotateList = [];
        if (id.length === 5) count = parseInt(id[4]);
        else if (id.length === 6) count = parseInt(id[4] + id[5]);
        else if (id.length === 7) count = parseInt(id[4] + id[5] + id[6]);
        const groupName = ev.dataTransfer.getData("text");
        logActivity("Livestream played for group " + groupName);
        for (let group of groups) {
          let arr;
          if (
            group.group_name == groupName ||
            group.all_cameras_group == groupName
          ) {
            if (group.group_name == groupName) arr = group.camera_groups;
            else if (group.all_cameras_group == groupName)
              arr = group.all_cameras;

            const accessibleDevices = (arr || []).filter((device) => {
              const name = device?.device_name;
              return name && (cameraAccessList.includes(name) || hasCameraPermission(name));
            });

            if (accessibleDevices.length === 0) {
              toast.warn("No accessible cameras in this group. Request access to view.");
              return;
            }

            for (let device of accessibleDevices) {
              try {

                console.log(device.device_name);
                temprotateList.push(device.device_name);
                sessionStorage.setItem(
                  "hls-" + parseInt(count),
                  ports.current[device.device_name] + device.device_name
                );
                sessionStorage.setItem(
                  "id-" + parseInt(count),
                  "(" + idmap.current[device.device_name] + ")"
                );
                // cameraSet.add(event.target.innerText)

                if (videoLoaded.current[count]) {
                  // if (waitOrPlay.current[count] == 'l' && (Date.now() - checkWaitOrPlay.current[count]) <= 5000) {
                  //     console.log("returning from interval right now ")
                  //     return
                  // }
                  console.log("inside" + parseInt(count));
                  if (videoRotateRef.current[
                    count
                  ])
                    videoRotateRef.current[
                      count
                    ].style.transform = `rotate(${0}deg) scale(${1})`;
                  sessionStorage.setItem(count + "-angle", 0);
                  sessionStorage.setItem(count + "-scale", 1);

                  // removeVideo(videoCount)
                  if (document.getElementById(
                    "hls-" + parseInt(count)
                  ))
                    document.getElementById(
                      "hls-" + parseInt(count)
                    ).controls = false;
                  const url = getStreamUrlForCamera(device.device_name, count);
                  try {
                    hlsArr.current[count].hls.detachMediaElement();
                    hlsArr.current[count].hls.destroy();
                  } catch (e) {
                    console.log(e);
                  }
                  //   hlsArr.current[count].hls = new Hls(config)
                  //   hlsArr.current[count].hls.loadSource(url)
                  await createHLS(
                    url,
                    document.getElementById("hls-" + parseInt(count)),
                    count
                  );
                  //   hlsArr.current[count].hls.attachMedia(document.getElementById('hls-' + parseInt(count)))
                  // cameraSet.delete(document.getElementById('cen-' + parseInt(videoCount)).innerText)

                  document.getElementById("cen-" + parseInt(count)).innerText =
                    device.device_name;
                  document.getElementById("id-" + parseInt(count)).innerText =
                    "(" + idmap.current[device.device_name] + ")";
                  // setVideoCount((videoCount + 1) % ((grid + 1) * (grid + 1)))
                  // count = ((count + 1) % ((grid + 1) * (grid + 1)))

                  // if (grid == 5) {
                  //   count = ((count + 1) % ((grid + 1) * (grid + 1)))
                  // }
                  // else
                  // count = count + 1
                  // if (count == (grid + 1) * (grid + 1)) setGrid(grid => grid + 1)

                  count = (count + 1) % 225;
                  // if (count >= (grid + 1) * (grid + 1)) setGrid(grid => grid + 1)

                  console.log(hlsArr);

                  continue;
                }
                videoLoaded.current[count] = true;
                // videoLoaded.current[videoCount]=true;
                // const hls = new Hls(config)
                console.log("count is=" + count);
                const video = document.getElementById("hls-" + parseInt(count));
                setTileCameraMeta(
                  count,
                  device.device_name,
                  "(" + idmap.current[device.device_name] + ")"
                );
                console.log(
                  "text = " +
                  document.getElementById("cen-" + parseInt(count)).innerText
                );

                console.log("video id = " + "hls-" + parseInt(count));
                const url = getStreamUrlForCamera(device.device_name, count);
                await createHLS(url, video, count);
                // setVideoCount((videoCount + 1) % ((grid + 1) * (grid + 1)))

                // if (grid == 5) {
                //   count = ((count + 1) % ((grid + 1) * (grid + 1)))
                // }
                // else if (count == (grid + 1) * (grid + 1)) setGrid(grid => grid + 1)
                // count = count + 1
                maxElement = Math.max(maxElement, count);
                count = (count + 1) % 225;
                // if (count >= (grid + 1) * (grid + 1)) setGrid(grid => grid + 1)

                console.log(hlsArr);
              } catch (e) {
                console.log(e)
              }
              // count = ((count + 1) % ((grid + 1) * (grid + 1)))
            }
            break;
          }
        }

        for (let item of temprotateList) rotateList.current.push(item);

        // if (maxElement > 99) setGrid(Math.max(grid, 14))

        if (maxElement > 80) {
          setGrid(Math.max(grid, 9));
          sessionStorage.setItem("grid", Math.max(grid, 9));
        }
        else if (maxElement > 63) {
          setGrid(Math.max(grid, 8));
          sessionStorage.setItem("grid", Math.max(grid, 8));
        }
        else if (maxElement > 48) {
          setGrid(Math.max(grid, 7));
          sessionStorage.setItem("grid", Math.max(grid, 7));
        }
        else if (maxElement > 35) {
          setGrid(Math.max(grid, 6));
          sessionStorage.setItem("grid", Math.max(grid, 6));
        }
        else if (maxElement > 24) {
          setGrid(Math.max(grid, 5));
          sessionStorage.setItem("grid", Math.max(grid, 5));
        }
        else if (maxElement > 15) {
          setGrid(Math.max(grid, 4));
          sessionStorage.setItem("grid", Math.max(grid, 4));
        }
        else if (maxElement > 8) {
          setGrid(Math.max(grid, 3));
          sessionStorage.setItem("grid", Math.max(grid, 3));
        }
        else if (maxElement > 3) {
          setGrid(Math.max(grid, 2));
          sessionStorage.setItem("grid", Math.max(grid, 2));
        }
        else if (maxElement > 0) {
          setGrid(Math.max(grid, 1));
          sessionStorage.setItem("grid", Math.max(grid, 1));
        }
        // if ((grid + 1) * (grid + 1) <= count) setGrid(grid => grid + 1)

        setVideoCount(count);
      }
    };

    // For camera drag, get the camera name and check permission for that specific camera
    if (dragKind === "camera" || !dragKind) {
      const cameraName = ev.dataTransfer.getData("text");
      ensureCameraPermission(cameraName, 'view', performDrop);
    } else {
      // For video swapping or group drag, just perform the action
      // (individual cameras in group will be checked as needed)
      performDrop();
    }

    // Clear drag kind after handling drop so it can't leak to a future drop.
    dragKindRef.current = null;
  }

  async function rotateCameras() {
    const gridValue = getGridSlotCount(
      layoutRef.current,
      layout1Ref.current,
      layout2Ref.current,
      gridRef.current
    );
    const pageStart = currentPageRef.current * gridValue;
    const pageEnd = Math.min(pageStart + gridValue, TOTAL_GRID_SLOTS);

    const allowed = new Set(cameraAccessListRef.current || []);

    const basePool = (rotateList.current && rotateList.current.length)
      ? rotateList.current
      : (cameraList.current || []);

    const pool = Array.from(new Set(basePool))
      .filter((cam) => cam && (allowed.has(cam) || hasCameraPermission(cam)));

    if (pool.length === 0) {
      console.warn("No allowed cameras available for rotation");
      return;
    }

    const start = (rotateIndexRef.current || 0) % pool.length;
    let used = 0;

    for (let count = pageStart; count < pageEnd; count++) {
      const el = document.getElementById("hls-" + parseInt(count));
      if (!el) continue;

      // If a tile is fullscreen, leave it unchanged.
      if (document.fullscreenElement === el) {
        continue;
      }

      const camName = pool[(start + used) % pool.length];
      used++;

      sessionStorage.setItem(
        "hls-" + parseInt(count),
        ports.current[camName] + camName
      );
      sessionStorage.setItem(
        "id-" + parseInt(count),
        "(" + idmap.current[camName] + ")"
      );

      el.controls = false;

      if (videoRotateRef.current[count]) {
        videoRotateRef.current[count].style.transform = `rotate(${0}deg) scale(${1})`;
      }
      sessionStorage.setItem(count + "-angle", 0);
      sessionStorage.setItem(count + "-scale", 1);

      const url = getStreamUrlForCamera(camName, count);

      try {
        if (videoLoaded.current[count] && hlsArr.current[count]?.hls) {
          hlsArr.current[count].hls.unload();
          hlsArr.current[count].hls.detachMediaElement();
          hlsArr.current[count].hls.destroy();
        }
      } catch (e) {
        console.log(e);
      }

      videoLoaded.current[count] = true;
      createHLS(url, el, count);

      setTileCameraMeta(
        count,
        camName,
        "(" + idmap.current[camName] + ")"
      );
    }

    // Advance by the number of tiles we actually updated so the next tick shows a new batch.
    rotateIndexRef.current = (start + Math.max(1, used)) % pool.length;
  }

  function reloadAll() {
    // if (lastReload && Date.now() - lastReload.current <= 5000) {
    //     return
    // }
    // lastReload.current = Date.now()
    for (let i = currentPageStart; i < currentPageEnd; i++) {
      reloadVideo(i);
    }
  }

  function removeAll() {
    rotateList.current = [];
    for (let i = 0; i <= 225; i++) {
      removeVideo(i);
      videoLoaded.current[i] = false;
      hlsArr.current[i] = {};
      resetStreamPosterState(i);
      clearTileCameraMeta(i);
      sessionStorage.removeItem("hls-" + parseInt(i));
      sessionStorage.removeItem("id-" + parseInt(i));
      sessionStorage.removeItem(i + "-angle");
      sessionStorage.removeItem(i + "-scale");
    }
  }

  async function playGroup(group) {
    const arr = group.all_cameras || group.camera_groups || [];
    const accessibleDevices = arr.filter((device) => {
      const name = device?.device_name;
      return name && (cameraAccessList.includes(name) || hasCameraPermission(name));
    });

    if (accessibleDevices.length === 0) {
      toast.warn("No accessible cameras in this group. Request access to view.");
      return;
    }
    await playDevicesInGrid(accessibleDevices);
  }

  let canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  let ctx = canvas.getContext("2d");

  function snapshot(e) {
    let id = e;
    let video = document.getElementById("hls-" + id);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    let camera = document.getElementById("cen-" + id).innerText;
    let time = new Date();
    time = time
      .toISOString()
      .replaceAll("/", "")
      .replaceAll("T", "")
      .replaceAll(",", "")
      .replaceAll(" ", "")
      .replaceAll(":", "");
    time = time.substring(0, 16).replaceAll("-", "");
    // time = time.toLocaleString().replaceAll("/", '').replaceAll('T', '').replaceAll(',', '').replaceAll(' ', '').replaceAll(':', '')
    //convert to desired file format

    let dataURI;
    canvas.toBlob((blob) => {
      dataURI = blob;
      dataUrl.current = [dataURI, camera, time, canvas.toDataURL()];
      handleSnapModal();
    });

    // setDataUrl([dataURI, camera, time])
  }

  function startContinuousPtz(direction, { skipPermission = false, pressToken = null } = {}) {
    if (!direction) return;
    if (pressToken !== null) {
      if (!ptzPointerDownRef.current) return;
      if (pressToken !== ptzPointerTokenRef.current) return;
    }
    if (ptzHoldRef.current && ptzDirectionRef.current === direction) return;
    ptzHoldRef.current = true;
    ptzDirectionRef.current = direction;
    sendPtzWsCommand("MOVE_CONTINUOUS", { direction }, { logLabel: false, skipPermission });
  }

  function continuePtzUpLeft(opts = {}) {
    startContinuousPtz("ul", opts);
  }


  function continuePtzUp(opts = {}) {
    startContinuousPtz("up", opts);
  }

  function continuePtzUpRight(opts = {}) {
    startContinuousPtz("ur", opts);
  }
  function continuePtzLeft(opts = {}) {
    startContinuousPtz("lt", opts);
  }
  function continuePtzRight(opts = {}) {
    startContinuousPtz("rt", opts);
  }
  function continuePtzDownLeft(opts = {}) {
    startContinuousPtz("dl", opts);
  }
  function continuePtzDownRight(opts = {}) {
    startContinuousPtz("dr", opts);
  }
  function continuePtzDown(opts = {}) {
    startContinuousPtz("dn", opts);
  }

  function continuePtzZoomIn(opts = {}) {
    startContinuousPtz("zi", opts);
  }

  function continuePtzZoomOut(opts = {}) {
    startContinuousPtz("zo", opts);
  }
  function increaseFocus() {
    sendPtzWsCommand("FOCUS", { mode: "increase" }, { logLabel: false });
  }
  function decreaseFocus() {
    sendPtzWsCommand("FOCUS", { mode: "decrease" }, { logLabel: false });
  }
  function increaseIris() {
    sendPtzWsCommand("IRIS", { mode: "increase" }, { logLabel: false });
  }
  function decreaseIris() {
    sendPtzWsCommand("IRIS", { mode: "decrease" }, { logLabel: false });
  }
  function setHomePosition() {
    sendPtzWsCommand("HOME", { mode: "set" }, { logLabel: false });
  }
  function gotoHomePosition() {
    sendPtzWsCommand("HOME", { mode: "goto" }, { logLabel: false });
  }
  function ptzStop({ force = false } = {}) {
    if (!force && !ptzHoldRef.current) return;
    ptzHoldRef.current = false;
    ptzDirectionRef.current = null;
    sendPtzWsCommand("STOP", {}, { logLabel: false, skipLockCheck: true, skipPermission: true });
  }

  function handlePtzMouseDown(direction) {
    const camName = currentCam.current;
    if (!camName) return;
    if (blockPtzIfLocked(camName)) return;

    if (ptzMinStopTimerRef.current) {
      clearTimeout(ptzMinStopTimerRef.current);
      ptzMinStopTimerRef.current = null;
    }

    ptzPointerTokenRef.current += 1;
    const pressToken = ptzPointerTokenRef.current;
    ptzPointerDownRef.current = true;
    ptzPressStartedAtRef.current = Date.now();
    ptzReleaseHandledTokenRef.current = 0;

    ensureCameraPermission(camName, "ptz", () => {
      startContinuousPtz(direction, { skipPermission: true, pressToken });
    });
  }

  function handlePtzPointerRelease() {
    const MIN_PTZ_MOVE_MS = 250;
    const token = ptzPointerTokenRef.current;
    if (!token || ptzReleaseHandledTokenRef.current === token) return;
    ptzReleaseHandledTokenRef.current = token;
    ptzPointerDownRef.current = false;

    if (!ptzHoldRef.current) return;

    const elapsed = ptzPressStartedAtRef.current ? Date.now() - ptzPressStartedAtRef.current : MIN_PTZ_MOVE_MS;
    const remaining = Math.max(0, MIN_PTZ_MOVE_MS - elapsed);

    if (ptzMinStopTimerRef.current) {
      clearTimeout(ptzMinStopTimerRef.current);
      ptzMinStopTimerRef.current = null;
    }

    if (remaining > 0) {
      ptzMinStopTimerRef.current = setTimeout(() => {
        ptzMinStopTimerRef.current = null;
        if (token !== ptzPointerTokenRef.current) return;
        ptzStop({ force: true });
      }, remaining);
      return;
    }

    ptzStop({ force: true });
  }
  function handleGoToPreset() {
    if (!selectedPreset) return;
    sendPtzWsCommand("PRESET_GOTO", { token: selectedPreset }, { logLabel: false });
  }


  function videoSource() {
    const camName = currentCam.current;
    const camCfg = ptzCamerasList.current[camName];
    if (!camCfg) return;
    if (blockPtzIfLocked(camName)) return;

    const url = `${api_node}vidSource/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}`;

    withPtzAccess(camName, () => {
      axios
        .get(url)
        .then((res) => {
          const data = res.data || {};
          setBrightness(data.brt * 100);
          setContrast(data.con * 100);
          setSaturation(data.sat * 100);
          setSharpness(data.shp * 100);
          setBackLight(data.backLightComp ? data.backLightComp : false);
          setExposure(data.exposure ? data.exposure : false);
          setFocus(data.focus ? data.focus : false);
          setIrCutFilter(data.irCutFilter ? data.irCutFilter : false);
          setDynamicRange(
            data.wideDynamicRange ? data.wideDynamicRange : false
          );
          setWhiteBalance(data.whiteBalance ? data.whiteBalance : false);
          setPresets(pres => {
            return data.presets ? data.presets : []
          });
          setResolutions(res => {
            return data.resolutions ? data.resolutions : []
          })
          setMaxFrame(frame => {
            return data.frameRateRange ? Math.max(...data.frameRateRange.split(" ")) : 0;
          })
          setMinFrame(frame => {
            return data.frameRateRange ? Math.min(...data.frameRateRange.split(" ")) : 0;
          })
        })
        .catch((e) => console.log(e));

      axios.get(api_node + 'getSpeeds/').then(res => {
        const data = res.data || {};
        setZoomSpeed((data.zoomSpeed));
        setPanSpeed((data.panSpeed));
        setTiltSpeed((data.tiltSpeed));
      }).catch(e => {
        console.log(e)
      })
    });
  }

  function changePanSpeed(value) {
    sendPtzWsCommand("SPEED_SET", { panSpeed: Number(value) }, { logLabel: false });
  }

  function changeTiltSpeed(value) {
    sendPtzWsCommand("SPEED_SET", { tiltSpeed: Number(value) }, { logLabel: false });
  }

  function changeZoomSpeed(value) {
    sendPtzWsCommand("SPEED_SET", { zoomSpeed: Number(value) }, { logLabel: false });
  }

  function changeBrightness(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setBrt/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeContrast(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setCon/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeSaturation(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setSat/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeSharpness(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setShp/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeBacklight(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setBackLight/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeExposure(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setExposure/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeFocus(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setFocus/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeIRFilter(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setIRFilter/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeDynamicRange(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setDynamicRange/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeWhitBalance(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}setWhiteBalance/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  const [previousGrid, setPreviousGrid] = useState([]);

  async function closeCustomFullscreen() {
    const fullElement = document.getElementById("vid-div-full");
    const fullVideoElement = document.getElementById("hls-225");
    if (!fullElement || !fullVideoElement || !removeGrid) {
      return;
    }

    fullVideoElement.style.transform = `rotate(${0}deg) scale(${1})`;

    destroyPlayerInstance(225);
    hlsArr.current[225] = {};
    videoLoaded.current[225] = false;
    clearTileCameraMeta(225);
    resetStreamPosterState(225);
    setRemoveGrid(false);

    if (ptzActive) {
      document.getElementById("ptz-close")?.click();
    }
  }

  async function exitfull() {
    await closeCustomFullscreen();
  }

  async function handleExitCustomFullscreen() {
    resetZoom();
    if (zoomEnabled.current) toggleZoom();
    await closeCustomFullscreen();
  }

  function resolveTileElementFromFullscreenTrigger(source) {
    const candidate = source?.currentTarget || source?.target || source;
    if (!candidate) {
      return null;
    }

    if (candidate.id === "vid-div-full" || /^vid-div-\d+$/.test(candidate.id || "")) {
      return candidate;
    }

    if (typeof candidate.closest === "function") {
      return candidate.closest('[id="vid-div-full"], [id^="vid-div-"]');
    }

    return null;
  }

  function getTileIndexFromElement(element) {
    const match = element?.id?.match(/^vid-div-(\d+)$/);
    return match ? parseInt(match[1], 10) : null;
  }

  async function fullscreen(e) {
    if (e.preventDefault) e.preventDefault();
    const element = resolveTileElementFromFullscreenTrigger(e);
    const fullElement = document.getElementById("vid-div-full");
    const fullVideoElement = document.getElementById("hls-225");
    if (!element || !fullElement || !fullVideoElement) {
      return;
    }

    const isAlreadyFullscreen = element.id === "vid-div-full";
    if (isAlreadyFullscreen || removeGrid) {
      await closeCustomFullscreen();
      return;
    }

    const id = getTileIndexFromElement(element);
    if (id === null) {
      return;
    }

    const camName = (
      document.getElementById("cen-" + parseInt(id))?.innerText ||
      getTileCameraName(id)
    ).trim();
    const cameraId = (
      document.getElementById("id-" + parseInt(id))?.innerText ||
      ""
    ).trim();
    const streamPath = stripPrimarySuffix(sessionStorage.getItem("hls-" + parseInt(id)));
    const url = getStreamUrlFromPath(streamPath, 225);
    const angle = sessionStorage.getItem(id + "-angle") || 0;
    const scale = sessionStorage.getItem(id + "-scale") || 1;

    if (!camName || !streamPath || !url) {
      setRemoveGrid(false);
      return;
    }

    setPreviousGrid(grid);
    setRemoveGrid(true);

    if (ptzGloballyEnabled && !ptzActive) {
      document.getElementById("ptz-open")?.click();
    }

    currentCam.current = camName;
    setTileCameraMeta(225, camName, cameraId);
    fullVideoElement.style.transform = `rotate(${angle}deg) scale(${scale})`;
    destroyPlayerInstance(225);
    hlsArr.current[225] = {};
    videoLoaded.current[225] = true;
    await createHLS(url, fullVideoElement, 225, { resetAttempts: true });
    videoSource();
  }

  async function videoRotate(i) {
    videoRotated.current = i;
    handleVideoRotateModal();
  }

  async function toggleBrowserFullscreen(targetId) {
    const target = document.getElementById(targetId);
    if (!target) return;

    try {
      if (document.fullscreenElement === target) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
        return;
      }

      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }

      const requestFullscreen =
        target.requestFullscreen ||
        target.webkitRequestFullscreen ||
        target.msRequestFullscreen;

      if (requestFullscreen) {
        await requestFullscreen.call(target);
      }
    } catch (error) {
      console.error("browser fullscreen failed", error);
    }
  }

  function clickToMove(event) {
    if (clickTimeout.current != null) {
      return;
    }
    // Get the bounding box of the element
    const myElement = document.getElementById("hls-225");
    const rect = myElement.getBoundingClientRect();

    // Calculate the center coordinates
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Calculate click coordinates relative to the element
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;


    // Transform to have (0,0) at the center
    const relativeX = ((clickX - centerX) * 2) / rect.width;
    const relativeY = ((centerY - clickY) * 2) / rect.height; // Invert Y-axis to match typical Cartesian system
    console.log("coordinates are " + relativeX + " and " + relativeY)
    const camName = currentCam.current;
    const camCfg = ptzCamerasList.current[camName];
    if (camCfg) {
      withPtzAccess(camName, () => {
        sendPtzWsCommand(
          "CLICK_TO_MOVE",
          { x: relativeX, y: relativeY },
          { logLabel: false }
        );
      });
    }
    clickTimeout.current = setTimeout(() => {
      console.log("timeout ended");
      clearTimeout(clickTimeout.current);
      clickTimeout.current = null;
    }, 100);

    //Normalize from -1 to 1
    // relativeX = relativeX/rect.width
    // relativeY = relativeY/rect.height

    console.log(`Relative Coordinates: (${relativeX}, ${relativeY})`);
  }
  //**********************************************CLICK TO ZOOOOOOOOOOOOOOMMMMMMMMMMMM************************** */
  //     function clickToZoom(event){
  //         clearTimeout(clickTimeout.current)
  //         clickTimeout.current = null
  //         // Get the bounding box of the element
  //         const myElement=document.getElementById('hls-225')
  //         const rect = myElement.getBoundingClientRect();

  //         // Calculate the center coordinates
  //         const centerX = rect.width / 2;
  //         const centerY = rect.height / 2;

  //         // Calculate click coordinates relative to the element
  //         const clickX = event.clientX - rect.left;
  //         const clickY = event.clientY - rect.top;

  //         // Transform to have (0,0) at the center
  //         const relativeX = (clickX - centerX)*2/rect.width;
  //         const relativeY = (centerY - clickY)*2/rect.height; // Invert Y-axis to match typical Cartesian system

  //         if (ptzCamerasList.current[currentCam.current])
  //             axios.get(api_node + 'clickToZoom/' + ptzCamerasList.current[currentCam.current][0].split(':')[0] + '/' + ptzCamerasList.current[currentCam.current][1] + '/' + ptzCamerasList.current[currentCam.current][2] + '/' + relativeX + '/' + relativeY)
  //                 .then(res => { console.log(res) }).catch(e => console.log(e))
  //         //Normalize from -1 to 1
  //         // relativeX = relativeX/rect.width
  //         // relativeY = relativeY/rect.height

  //         console.log(`Relative Coordinates: (${relativeX}, ${relativeY})`);
  // }

  function scrollZoom(e) {
    if (scrollTimeout.current != null) return;

    const deltaY = e.deltaY;
    const myElement = document.getElementById("hls-225");
    const rect = myElement.getBoundingClientRect();

    // Calculate the center coordinates
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Calculate click coordinates relative to the element
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Transform to have (0,0) at the center
    const relativeX = ((clickX - centerX) * 2) / rect.width;
    const relativeY = ((centerY - clickY) * 2) / rect.height;
    const camName = currentCam.current;
    const camCfg = ptzCamerasList.current[camName];
    if (camCfg) {
      withPtzAccess(camName, () => {
        sendPtzWsCommand(
          "SCROLL_ZOOM",
          { x: relativeX, y: relativeY, deltaY },
          { logLabel: false }
        );
      });
    }
    scrollTimeout.current = setTimeout(() => {
      clearTimeout(scrollTimeout.current);
      scrollTimeout.current = null;
    }, 200);
  }




  function changeRes(value) {
    console.log('RESOLUTION ' + value)
    sendPtzCommand(
      (camCfg) => `${api_node}changeRes/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }

  function changeFrame(value) {
    sendPtzCommand(
      (camCfg) => `${api_node}changeFrame/${camCfg[0].split(":")[0]}/${camCfg[1]}/${camCfg[2]}/${value}`,
      { logLabel: false }
    );
  }



  function handleSetNewPreset() {
    if (!newPreset) return;
    sendPtzWsCommand("PRESET_SET", { name: newPreset }, { logLabel: false });
    videoSource();
  }

  function startTour() {
    const payload = {
      presets: selectedPresets,
      waitIntervalSeconds: document.getElementById('tour-dwell-time').value
    };

    console.log('Sending request to start preset cycle...');


    const camName = currentCam.current;
    const camCfg = ptzCamerasList.current[camName];
    if (!camCfg) return;
    if (blockPtzIfLocked(camName)) return;

    sendPtzWsCommand(
      "TOUR_START",
      {
        presets: payload.presets,
        waitIntervalSeconds: Number(payload.waitIntervalSeconds),
      },
      { logLabel: false }
    );
  }

  function goToPreviousPage() {
    setCurrentPage((prev) => Math.max(0, prev - 1));
  }

  function goToNextPage() {
    setCurrentPage((prev) => Math.min(totalGridPages - 1, prev + 1));
  }

  // function recordClip(){
  //   if(startVideo==false){
  //     setStartVideo(true)
  //     const video =  document.getElementById('hls-0')
  //   }
  // }

  return (
    <div id="lllivestream-page">
      <Navbar />
      <AlarmModal
        show={showAlarmModal}
        onClose={() => setShowAlarmModal(false)}
        alarms={alarmsState}
        cameraList={cameraList.current}
        deviceGroups={groups}
        logs={logsState}
        onSaveSettings={handleSaveAlarmSettings}
        onArchive={handleArchiveLogs}
      />
      <div id="snackbar">Motion Detected</div>
      <div className="w-full text-left bg-gray-800 flex flex-wrap items-start">
        {isToolbarFullscreenMode && (
          <button
            onClick={handleExitCustomFullscreen}
            className="mt-1 mb-1.5 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            type="button"
          >
            Go Back
          </button>
        )}
        {!isToolbarFullscreenMode && (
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
        )}
        {/* <button
          id="ptz-open"
          onClick={() =>
            setPtzActive((current) => {
              if (current) return current;
              else return !current;
            })
          }
          className="mt-1 mb-1.5 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          type="button"
          data-drawer-target="drawer-right"
          data-drawer-hide="drawer-right"
          data-drawer-show="drawer-right"
          data-drawer-placement="right"
          aria-controls="drawer-right"
        >
          PTZ <FontAwesomeIcon className="ml-1" icon={faArrows} />
        </button> */}

        {!isToolbarFullscreenMode && (
          <button
            className="hidden max-md:inline-flex text-white focus:ring-4 font-medium rounded-md text-xs px-3 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            onClick={() => setShowDropdown((prev) => !prev)}
          >
            Show All
          </button>
        )}
        {!isToolbarFullscreenMode && showDropdown && (<div className="absolute left-2 mt-1 bg-gray-700 rounded-md shadow-lg z-10">
          <div className="z-10 font-normal divide-y rounded-lg shadow w-min bg-gray-700 divide-gray-600">
            <button
              id="dropdownNavbarLinkx"
              data-dropdown-toggle="dropdownNavbargrid"
              onClick={() => setSmallGrid(!smallGrid)}
              className="mt-1 mb-1.5 inline-flex items-center ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            >
              Grid
              <FontAwesomeIcon className="ml-2" icon={faTh} /></button>
            {smallGrid && (<div
              id="dropdownNavbargrid"
              className="z-10  font-normal divide-y rounded-lg shadow w-16 bg-gray-700 divide-gray-600"
            >
              <ul
                className="z-10 left-5 text-xs fixed text-gray-700 text-black  bg-gray-700"
                aria-labelledby="dropdownLargeButton"
              >
                <li className="relative group">
                  <button
                    // onClick={() => setGrid(-1)}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${layout | layout1 | layout2 ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    Views
                  </button>

                  <ul className="absolute top-0 left-[66px] w-20 bg-gray-700 text-white rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity duration-300">
                    <li>  <button onClick={() => {
                      setGrid(null);
                      setLayout(true)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                      className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${layout ? "bg-blue-700" : "bg-gray-600"
                        } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                    >
                      < VscLayoutPanelLeft className="rotate-90" />
                    </button></li>
                    <li>
                      <button onClick={() => {
                        setGrid(null);
                        setLayout(false)
                        setLayout1(true)
                        setLayout2(false)
                      }}
                        className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${layout1 ? "bg-blue-700" : "bg-gray-600"
                          } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                      >
                        < TfiLayoutAccordionSeparated />
                      </button>
                    </li>
                    <li>
                      <button onClick={() => {
                        setGrid(null);
                        setLayout1(false)
                        setLayout2(true)
                        setLayout(false)
                      }}
                        className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${layout2 ? "bg-blue-700" : "bg-gray-600"
                          } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                      >
                        < RiLayout4Fill className="rotate-90" />
                      </button>
                    </li>
                  </ul>
                </li>
                <li>
                  <button
                    id="1-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 0);
                      setGrid(0);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 0 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    1x1
                  </button>
                </li>
                <li>
                  <button
                    id="2-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 1);
                      setGrid(1);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 1 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    2x2
                  </button>
                </li>
                <li>
                  <button
                    id="3-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 2);
                      setGrid(2);
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 2 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    3x3
                  </button>
                </li>
                <li>
                  <button
                    id="4-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 3);
                      setGrid(3);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 3 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    4x4
                  </button>
                </li>
                <li>
                  <button
                    id="5-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 4);
                      setGrid(4);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 4 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    5x5
                  </button>
                </li>
                <li>
                  <button
                    id="6-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 5);
                      setGrid(5);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 5 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    6x6
                  </button>
                </li>
                <li>
                  <button
                    id="7-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 6);
                      setGrid(6);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 6 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    7x7
                  </button>
                </li>
                <li>
                  <button
                    id="8-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 7);
                      setGrid(7);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 7 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    8x8
                  </button>
                </li>
                <li>
                  <button
                    id="9-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 8);
                      setGrid(8);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 8 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    9x9
                  </button>
                </li>
                <li>
                  <button
                    id="10-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 9);

                      setGrid(9);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 9 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    10x10
                  </button>
                </li>
                <li>
                  <button
                    id="10-grid"
                    onClick={() => {
                      sessionStorage.setItem("grid", 14);
                      setGrid(14);
                      setLayout(false)
                      setLayout1(false)
                      setLayout2(false)
                    }}
                    className={`mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 ${grid === 14 ? "bg-blue-700" : "bg-gray-600"
                      } hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                  >
                    15x15
                  </button>
                </li>
              </ul>
            </div>)}

            <button
              id="dropdownNavbarLinkR"
              data-dropdown-toggle="dropdownNavbarrotate"
              className="mt-1 mb-1.5 inline-flex items-center ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
              onClick={(() => setSmallRotate(!smallRotate))}
            >
              Rotate
              <FontAwesomeIcon
                className="ml-2 fa-flip-horizontal"
                icon={faClockRotateLeft}
              />  </button>
            {smallRotate && <div
              id="dropdownNavbarrotate"
              className="absolute right-5 z-10 font-normal divide-y rounded-lg shadow w-16 bg-white divide-gray-600"
            >
              <ul
                onClick={(e) => {
                  e.preventDefault();
                }}
                className="text-xs text-gray-700 text-black"
                aria-labelledby="dropdownLargeButton"
              >
                <li>
                  <button
                    onClick={() => {
                      logActivity("Camera Carosel Played ");
                      setRotate(15)
                    }
                    }
                    className="mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    15s
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      logActivity("Camera Carosel Played ");
                      setRotate(30)
                    }
                    }
                    className="mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    30s
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      logActivity("Camera Carosel Played ");
                      setRotate(45)
                    }
                    }
                    className="mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    45s
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      logActivity("Camera Carosel Played ");
                      setRotate(60)
                    }
                    }
                    className="mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-md px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    60s
                  </button>
                </li>
                <li>
                  <button
                    onClick={handleRotateModal}
                    className="mt-1 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-xs px-1 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    Custom
                  </button>
                </li>

                <li>
                  <button
                    onClick={() => setRotate(0)}
                    className="mt-1.5 mb-1 ml-1 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
                  >
                    No Rotate
                  </button>
                </li>
              </ul>
            </div>}

            <button
              onClick={() => {
                removeAll();
                logActivity("All Cameras Removed ");
              }}
              className="mt-1.5 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
              type="button"
            >
              Remove All <FontAwesomeIcon className="ml-1" icon={faTimes} />
            </button>
            <button
              onClick={() => {
                reloadAll();
                logActivity("All Cameras Reloaded ");
              }}
              className="mt-1.5 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
              type="button"
            >
              Reload All <FontAwesomeIcon className="ml-1" icon={faRefresh} />
            </button>
            <button
              onClick={togglePrimaryStreamMode}
              className={`mt-1.5 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 focus:outline-none ${primaryStreamEnabled ? "bg-blue-700 focus:ring-blue-800" : "bg-gray-600 focus:ring-blue-800"} hover:bg-blue-700`}
              type="button"
            >
              <span className="inline-flex items-center whitespace-nowrap">
                <span className="mr-2">{primaryStreamEnabled ? "Primary Stream" : "Secondary Stream"}</span>
                <span className={`relative inline-block h-4 w-8 rounded-full ${primaryStreamEnabled ? "bg-blue-300" : "bg-gray-400"}`}>
                  <span className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white transition-transform duration-200 ${primaryStreamEnabled ? "translate-x-4" : "translate-x-0"}`}></span>
                </span>
              </span>
            </button>
            {/* <button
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
                    <span className="block w-10 h-4 bg-gray-400 rounded-full shadow-inner whitespace-nowrap"></span>
                    <span className="absolute block w-4 h-2 mt-1 ml-1 bg-white rounded-full shadow inset-y-0 left-0 focus-within:shadow-outline transition-transform duration-300 ease-in-out whitespace-nowrap">
                      <input
                        id="unchecked"
                        type="checkbox"
                        className="absolute opacity-0 w-0 h-0 whitespace-nowrap"
                      />
                    </span>
                  </span>
                  <span className="ml-3 text-xs whitespace-nowrap">Event Pop-Up Off</span>
                </label>
              ) : (
                <label
                  htmlFor="Event Pop-Up On"
                  className=" inline-flex items-center cursor-pointer"
                >
                  <span className="relative">
                    <span className="block w-10 whitespace-nowrap h-4 bg-gray-400 rounded-full shadow-inner"></span>
                    <span className="absolute block w-4 h-2 mt-1 ml-1 rounded-full shadow inset-y-0 left-0 focus-within:shadow-outline transition-transform duration-300 ease-in-out bg-blue-500 transform translate-x-full">
                      <input
                        id="checked"
                        type="checkbox"
                        class="absolute opacity-0 w-0 h-0 whitespace-nowrap"
                      />
                    </span>
                  </span>
                  <span className="ml-3 text-xs whitespace-nowrap">Event Pop-Up On</span>
                </label>
              )}
            </button> */}
            <button
              onClick={() => setShowAlarmModal(true)}
              className="mt-1.5 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-indigo-800"
              type="button"
            >
              Alarms <FontAwesomeIcon className="ml-1" icon={faBell} />
            </button>
          </div></div>)}
        {!isToolbarFullscreenMode && <div className="relative hidden md:inline-flex">
          <button
            id="desktop-grid-button"
            onClick={() => setDesktopGridOpen((prev) => !prev)}
            aria-expanded={desktopGridOpen}
            aria-controls="desktop-grid-menu"
            className="mt-1 mb-1.5 inline-flex items-center ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            type="button"
          >
            Grid
            <FontAwesomeIcon className="ml-2" icon={faTh} />
          </button>
          {desktopGridOpen && (
            <div
              id="desktop-grid-menu"
              className="absolute left-2 top-full z-[99] font-normal divide-y rounded-lg shadow w-40 bg-gray-700 divide-gray-600"
            >
              <ul
                className="text-xs text-gray-700 text-black p-1"
                aria-labelledby="desktop-grid-button"
              >
                <li className="relative group">
                  <button className={`w-full text-left px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${layout || layout1 || layout2 ? "bg-blue-600" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}>
                    Views
                  </button>
                  <ul className="absolute top-0 left-full w-24 ml-1 bg-gray-700 text-white rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity duration-300 p-1 z-30">
                    <li><button onClick={() => { setGrid(null); setLayout(true); setLayout1(false); setLayout2(false); setDesktopGridOpen(false); }} className={`w-full flex justify-center items-center text-center my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${layout ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}><VscLayoutPanelLeft className="rotate-90 text-sm" /></button></li>
                    <li><button onClick={() => { setGrid(null); setLayout(false); setLayout1(true); setLayout2(false); setDesktopGridOpen(false); }} className={`w-full flex justify-center items-center text-center my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${layout1 ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}><TfiLayoutAccordionSeparated className="text-sm" /></button></li>
                    <li><button onClick={() => { setGrid(null); setLayout(false); setLayout1(false); setLayout2(true); setDesktopGridOpen(false); }} className={`w-full flex justify-center items-center text-center my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${layout2 ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}><RiLayout4Fill className="rotate-90 text-sm" /></button></li>
                  </ul>
                </li>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 14].map(gVal => {
                  const label = gVal === 14 ? '15x15' : `${gVal + 1}x${gVal + 1}`;
                  return (
                    <li key={`grid-${gVal}`}>
                      <button
                        onClick={() => { setGrid(gVal); sessionStorage.setItem("grid", gVal); setLayout(false); setLayout1(false); setLayout2(false); setDesktopGridOpen(false); }}
                        className={`w-full text-left my-0.5 px-2 py-1 rounded text-white focus:ring-4 font-medium text-xs ${grid === gVal && !layout && !layout1 && !layout2 ? "bg-blue-700" : "bg-gray-600"} hover:bg-blue-700 focus:outline-none focus:ring-blue-800`}
                      >
                        {label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <button
            id="dropdownNavbarLinkR"
            data-dropdown-toggle="dropdownNavbarrotate"
            className="mt-1 mb-1.5 inline-flex items-center ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          >
            Rotate
            <FontAwesomeIcon className="ml-2 fa-flip-horizontal" icon={faClockRotateLeft} />
            <div
              id="dropdownNavbarrotate"
              className="z-[99] hidden font-normal divide-y rounded-lg shadow w-24 bg-gray-700 divide-gray-600"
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
          <button
            onClick={() => {
              removeAll();
            }}
            className="mt-1.5 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            type="button"
          >
            Remove All <FontAwesomeIcon className="ml-1" icon={faTimes} />
          </button>
          <button
            onClick={() => {
              reloadAll();
            }}
            className="mt-1.5 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            type="button"
          >
            Reload All <FontAwesomeIcon className="ml-1" icon={faRefresh} />
          </button>
          <button
            onClick={togglePrimaryStreamMode}
            className={`mt-1.5 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 focus:outline-none ${primaryStreamEnabled ? "bg-blue-700 focus:ring-blue-800" : "bg-gray-600 focus:ring-blue-800"} hover:bg-blue-700`}
            type="button"
          >
            <span className="inline-flex items-center whitespace-nowrap">
              <span className="mr-2">{primaryStreamEnabled ? "Primary Stream" : "Secondary Stream"}</span>
              <span className={`relative inline-block h-4 w-8 rounded-full ${primaryStreamEnabled ? "bg-blue-300" : "bg-gray-400"}`}>
                <span className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white transition-transform duration-200 ${primaryStreamEnabled ? "translate-x-4" : "translate-x-0"}`}></span>
              </span>
            </span>
          </button>
          <button
            onClick={() => setShowAlarmModal(true)}
            className="mt-1.5 mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 mr-2 bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-indigo-800"
            type="button"
          >
            Alarms <FontAwesomeIcon className="ml-1" icon={faBell} />
          </button>
          {/* <button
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
          </button> */}
        </div>}
        <div className={`${isToolbarFullscreenMode ? "inline-flex" : "hidden md:inline-flex"} ml-auto mt-2 mr-2 items-center`}>
          {!isToolbarFullscreenMode && (
            <>
              <button
                onClick={goToPreviousPage}
                disabled={currentPage === 0}
                title={`Previous page (${currentPage + 1}/${totalGridPages})`}
                className={`mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 focus:outline-none focus:ring-blue-800 ${currentPage === 0 ? "bg-gray-700 opacity-50 cursor-not-allowed" : "bg-gray-600 hover:bg-blue-700"}`}
                type="button"
              >
                <FontAwesomeIcon icon={faArrowLeft} />
              </button>
              <button
                onClick={goToNextPage}
                disabled={currentPage >= totalGridPages - 1}
                title={`Next page (${currentPage + 1}/${totalGridPages})`}
                className={`mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 focus:outline-none focus:ring-blue-800 ${currentPage >= totalGridPages - 1 ? "bg-gray-700 opacity-50 cursor-not-allowed" : "bg-gray-600 hover:bg-blue-700"}`}
                type="button"
              >
                <FontAwesomeIcon icon={faArrowRight} />
              </button>
            </>
          )}
          <button
            onClick={() => toggleBrowserFullscreen("lllivestream-page")}
            title={
              browserFullscreenElementId === "lllivestream-page"
                ? "Exit page fullscreen"
                : "Fullscreen page"
            }
            aria-label={
              browserFullscreenElementId === "lllivestream-page"
                ? "Exit page fullscreen"
                : "Fullscreen page"
            }
            className="mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            type="button"
          >
            <FontAwesomeIcon
              icon={
                browserFullscreenElementId === "lllivestream-page"
                  ? faCompress
                  : faExpand
              }
            />
          </button>
          {ptzGloballyEnabled && (
            <button
              id="ptz-open"
              onClick={() =>
                setPtzActive((current) => {
                  if (current) return current;
                  else return !current;
                })}
              className="mb-1.5 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
              type="button"
              data-drawer-target="drawer-right"
              data-drawer-hide="drawer-right"
              data-drawer-show="drawer-right"
              data-drawer-placement="right"
              aria-controls="drawer-right"
            >
              PTZ <FontAwesomeIcon className="ml-1" icon={faArrows} />
            </button>
          )}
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
            style={{ paddingBottom: "0.3rem" }}
            className="mb-1.5 ml-2 text-white focus:ring-4 rounded-md text-xs px-2.5 pt-1.5 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
            type="button"
          >
            {darkMode != "false" ? (
              <label
                htmlFor="Event Pop-Up Off"
                className=" inline-flex items-center cursor-pointer"
              >
                <FaSun />
              </label>
            ) : (
              <label
                htmlFor="Event Pop-Up On"
                className=" inline-flex items-center cursor-pointer"
              >
                <FaMoon />
              </label>
            )}
          </button>
        </div>
        {/* <button onClick={() => setRotate(rotate => !rotate)} className={"mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-xs px-2.5 py-1.5 mr-2 hover:bg-blue-700 focus:outline-none focus:ring-blue-800 " + (rotate ? " bg-blue-700" : " bg-gray-600")} type="button">
          Rotate<FontAwesomeIcon className='ml-1' icon={faRetweet} />
        </button> */}
      </div >
      {/* Left Sidebar (Camera/Group Selection Drawer) */}
      <div
        id="drawer-navigation"
        className={`liveSideBar fixed left-0 z-40 w-64 h-screen p-4 overflow-hidden transition-transform ${isActive ? 'translate-x-0' : '-translate-x-full'} bg-gray-800`} // Control visibility with isActive state and translate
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

        <div className="flex flex-col" style={{ height: "calc(100% - 48px)" }}>
          <div className="py-4 overflow-y-auto flex-1">
          <ul className="space-y-2 font-medium">
            {groups.map((group, index) => (
              <li key={group.group_name || group.all_cameras_group || index}>
                <div className="flex items-center p-2 rounded-lg text-white hover:bg-gray-700 cursor-pointer">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const cams = (group.camera_groups || group.all_cameras || []).map(d => d.device_name).filter(Boolean);
                      if (!cams.length) {
                        toast.warn("No cameras in this group to request");
                        return;
                      }
                      setPermModalData({
                        mode: 'group',
                        groupName: group.group_name || group.all_cameras_group,
                        cameras: cams,
                        activityName: 'view'
                      });
                      setPermModalOpen(true);
                    }}
                    className="mr-8 text-xs text-white hover:text-yellow-300"
                    title="Request permission for this group"
                  >
                    <FaShieldAlt />
                  </button>
                  <span
                    draggable="true"
                    onDragStart={(e) => {
                      dragStartHandleGroup(e);
                    }}
                    onClick={() => {
                      playGroup(group);
                      logActivity("Played Group ", group.group_name || group.all_cameras_group || "Unnamed Group");
                    }}
                    className="flex-grow" // Allow group name to take space
                    title={group.group_name || group.all_cameras_group}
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
                        const hasAccess = cameraAccessList.includes(device.device_name) || hasCameraPermission(device.device_name, 'view');
                        return (
                          <li
                            key={device.device_name || deviceIndex}
                            draggable="true"
                            onDragStart={(e) => {
                              dragStartHandle(e);
                            }}
                            className={`flex items-center p-2 rounded-lg text-sm cursor-pointer transition-all ${hasAccess
                              ? 'text-white hover:bg-gray-600 bg-gray-700/50 border-l-2 border-green-500'
                              : 'text-gray-400 hover:bg-gray-700/50 opacity-60 border-l-2 border-gray-500'
                              }`}
                            onClick={(event) => {
                              if (hasAccess) {
                                addVideo(event);
                                logActivity(`Added Camera ${device.device_name} Livestream to grid`);
                              } else {
                                ensureCameraPermission(device.device_name, 'view', () => {
                                  addVideo(event);
                                  logActivity(`Added Camera ${device.device_name} Livestream to grid`);
                                });
                              }
                            }}
                            title={hasAccess ? `Add ${device.device_name} to grid` : `Request access to ${device.device_name}`}
                          >
                            <FaVideo className={`mr-2 shrink-0 ${hasAccess ? 'text-green-400' : 'text-gray-500'}`} />
                            <span className="min-w-0 flex-1 truncate" title={device.device_name}>{device.device_name}</span>
                            {renderCameraStatusDots(device.device_name, "ml-2 shrink-0")}
                            {!hasAccess && <span className="text-xs text-yellow-500 ml-1">🔒</span>}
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
          <div className="mt-4 rounded-lg border border-gray-700 bg-gray-900/70 px-3 py-3 text-xs text-gray-200">
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-400">Total Cameras</span>
              <span className="font-semibold text-white">{cameraStatusSummary.total}</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-gray-400">
                <span className="camera-status-dot camera-status-dot-live" aria-hidden="true" />
                Currently Live
              </span>
              <span className="font-semibold text-white">{cameraStatusSummary.live}</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-gray-400">
                <span className="camera-status-dot camera-status-dot-recording" aria-hidden="true" />
                Currently Recorded
              </span>
              <span className="font-semibold text-white">{cameraStatusSummary.recording}</span>
            </div>
          </div>
        </div>
      </div>
      <div
        id="drawer-right"
        className="shadow-lg liveSideBar fixed right-0 z-40 w-64 p-4 overflow-hidden transition-transform translate-x-full bg-gray-800"
        tabindex="-1"
        aria-labelledby="drawer-right-label"
      >
        <div className="flex justify-between items-center mb-4">
          <h2 id="drawer-right-label" className="text-sm font-semibold text-gray-400 truncate" title={currentCam.current}>
            Camera: {currentCam.current}
          </h2>
          <button
            id="ptz-close"
            onClick={() => setPtzActive(current => !current)} // Close drawer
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
        <div className="flex place-content-center mb-4">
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
        </div>
        {ptzAndImage ? (
          <div className="space-y-4 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 150px)' }}> {/* Allow scrolling for image settings */}
            <h3 className="text-center text-base font-semibold text-gray-400 mb-3">Image Settings</h3>
            {/* Brightness */}
            {typeof brightness === 'number' && (
              <div>
                <label htmlFor="brightness-range" className="block mb-1 text-xs font-medium text-white">Brightness ({brightness.toFixed(0)}%)</label>
                <input id="brightness-range" type="range" min="0" max="100" value={brightness} onChange={(e) => {
                  ensureCameraPermission(currentCam.current, "ptz", () => {
                    changeBrightness(Number(e.target.value)); setBrightness(Number(e.target.value)); logActivity(`Changed Brightness to ${e.target.value}% for ${currentCam.current}`)
                  });
                }} className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
              </div>
            )}
            {/* Contrast */}
            {typeof contrast === 'number' && (
              <div>
                <label htmlFor="contrast-range" className="block mb-1 text-xs font-medium text-white">Contrast ({contrast.toFixed(0)}%)</label>
                <input id="contrast-range" type="range" min="0" max="100" value={contrast} onChange={(e) => {
                  ensureCameraPermission(currentCam.current, "ptz", () => {
                    changeContrast(Number(e.target.value));
                    setContrast(Number(e.target.value));
                    logActivity(`Changed Contrast to ${e.target.value}% for ${currentCam.current}`)
                  });
                }} className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
              </div>
            )}
            {/* Saturation */}
            {typeof saturation === 'number' && (
              <div>
                <label htmlFor="saturation-range" className="block mb-1 text-xs font-medium text-white">Saturation ({saturation.toFixed(0)}%)</label>
                <input id="saturation-range" type="range" min="0" max="100" value={saturation} onChange={(e) => {
                  ensureCameraPermission(currentCam.current, "ptz", () => {
                    changeSaturation(Number(e.target.value));
                    setSaturation(Number(e.target.value));
                    logActivity(`Changed Saturation to ${e.target.value}% for ${currentCam.current}`)
                  });
                }} className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
              </div>
            )}
            {/* Sharpness */}
            {typeof sharpness === 'number' && (
              <div>
                <label htmlFor="sharpness-range" className="block mb-1 text-xs font-medium text-white">Sharpness ({sharpness.toFixed(0)}%)</label>
                <input id="sharpness-range" type="range" min="0" max="100" value={sharpness} onChange={(e) => {
                  ensureCameraPermission(currentCam.current, "ptz", () => {
                    changeSharpness(Number(e.target.value));
                    setSharpness(Number(e.target.value));
                    logActivity(`Changed Sharpness to ${e.target.value}% for ${currentCam.current}`)
                  });
                }} className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
              </div>
            )}

            {/* Resolution Dropdown */}
            {brightness !== false && ( // Only show when other settings are loaded
              <div>
                <label htmlFor="resolution-select" className="block mb-1 text-xs font-medium text-white">Resolution</label>
                <select
                  id="resolution-select"
                  defaultValue=""
                  onChange={(e) => {
                    ensureCameraPermission(currentCam.current, "ptz", () => {
                      changeRes(e.target.value);
                      logActivity(`Changed Resolution to ${e.target.value} for ${currentCam.current}`)
                    });
                  }}
                  className="bg-gray-700 border border-gray-600 text-white text-xs rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2"
                >
                  <option value="" disabled >Select Resolution</option>
                  {resolutions.length &&
                    resolutions.map(res => {
                      return (<option key={res.width + 'X' + res.height} value={res.width + 'X' + res.height}>{res.width + ' X ' + res.height}</option>)
                    })}
                </select>
              </div>
            )}

            {/* START: Framerate Dropdown ADDED */}
            {minFrame >= 0 && maxFrame >= 0 && ( // Check if min/max frames are available
              <div>
                <label htmlFor="framerate-select" className="block mb-1 text-xs font-medium text-white">Framerate</label>
                <select
                  id="framerate-select"
                  defaultValue=""
                  onChange={(e) => {
                    ensureCameraPermission(currentCam.current, "ptz", () => {
                      changeFrame(e.target.value)
                      logActivity(`Changed Framerate to ${e.target.value} fps for ${currentCam.current}`)
                    });
                  }
                  }

                  // Add your onChange handler and value prop here
                  className="bg-gray-700 border border-gray-600 text-white text-xs rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2"
                >
                  <option value="" disabled>Select Framerate</option>
                  {(() => {
                    const options = [];
                    for (let i = minFrame; i <= maxFrame; i++) {
                      if (i % 5 == 0)
                        options.push(<option key={i} value={i}>{`${i} fps`}</option>);
                    }
                    return options;
                  })()}
                </select>
              </div>
            )}
            {/* END: Framerate Dropdown ADDED */}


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
                      <input type="radio" id={`${setting.label}-${option}`} name={setting.label} value={option} className="hidden peer" checked={setting.state === option}
                        onChange={() => {
                          ensureCameraPermission(currentCam.current, "ptz", () => {
                            setting.setState(option); setting.changeFn(option); logActivity(` Changed ${setting.label} for camera ${currentCam.current}`)
                          })
                        }} />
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
          <div className="h-full space-y-4 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
            <h3 className="text-center text-base font-semibold text-gray-400 mb-3">PTZ Controls</h3>
            {/* Directional Pad */}
            <div className="grid grid-cols-3 gap-1 justify-items-center w-4/5 mx-auto">
              {/* Row 1 */}
              <button title="Up-Left (Q)"
                onMouseDown={() => handlePtzMouseDown("ul")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowUp className="transform -rotate-45" /></button>
              <button title="Up (W)" onMouseDown={() => handlePtzMouseDown("up")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowUp /></button>
              <button title="Up-Right (E)" onMouseDown={() => handlePtzMouseDown("ur")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowUp className="transform rotate-45" /></button>
              {/* Row 2 */}
              <button title="Left (A)" onMouseDown={() => handlePtzMouseDown("lt")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowLeft /></button>
              <button title="Go Home" onClick={() => ensureCameraPermission(currentCam.current, "ptz", gotoHomePosition)} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaDotCircle /></button>
              <button title="Right (D)" onMouseDown={() => handlePtzMouseDown("rt")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowRight /></button>
              {/* Row 3 */}
              <button title="Down-Left (Z)" onMouseDown={() => handlePtzMouseDown("dl")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowDown className="transform rotate-45" /></button>
              <button title="Down (S)" onMouseDown={() => handlePtzMouseDown("dn")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowDown /></button>
              <button title="Down-Right (C)" onMouseDown={() => handlePtzMouseDown("dr")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-3 text-xl bg-gray-600 border border-gray-500 rounded text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaArrowDown className="transform -rotate-45" /></button>
            </div>

            {/* Zoom Controls */}
            <div className="flex justify-between items-center text-sm text-white px-2">
              <button title="Zoom In (PageUp)" onMouseDown={() => handlePtzMouseDown("zi")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaPlus /></button>
              <span>Zoom</span>
              <button title="Zoom Out (PageDown)" onMouseDown={() => handlePtzMouseDown("zo")} onMouseUp={handlePtzPointerRelease} onMouseLeave={handlePtzPointerRelease} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaMinus /></button>
            </div>

            {/* Focus Controls */}
            <div className="flex justify-between items-center text-sm text-white px-2">
              <button title="Focus Near (Home)" onClick={() => ensureCameraPermission(currentCam.current, "ptz", decreaseFocus)} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaMinus /></button>
              <span>Focus</span>
              <button title="Focus Far (End)" onClick={() => ensureCameraPermission(currentCam.current, "ptz", increaseFocus)} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaPlus /></button>
            </div>

            {/* Iris Controls */}
            <div className="flex justify-between items-center text-sm text-white px-2">
              <button title="Iris Open (Delete)" onClick={() => ensureCameraPermission(currentCam.current, "ptz", increaseIris)} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaPlus /></button>
              <span>Iris</span>
              <button title="Iris Close (Insert)" onClick={() => ensureCameraPermission(currentCam.current, "ptz", decreaseIris)} className="p-2 bg-gray-600 border border-gray-500 rounded-full text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><FaMinus /></button>
            </div>

            {/* Set Home Position */}
            <div className="px-2">
              <button onClick={() => ensureCameraPermission(currentCam.current, "ptz", setHomePosition)} title="Set Current Position as Home" className="w-full text-center text-sm py-1 text-white rounded border border-gray-500 bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                Set Home Position
              </button>
            </div>

            {/* Go to Preset */}
            <div className="px-2">
              <label htmlFor="preset-select" className="block mb-1 text-sm font-medium text-white">
                Go to Preset
              </label>
              <div className="flex items-center space-x-2">
                <select
                  id="preset-select"
                  onChange={(e) => ensureCameraPermission(currentCam.current, "ptz", () => setSelectedPreset(e.target.value))}
                  className="block w-full text-sm py-1 pl-2 pr-8 border border-gray-500 rounded bg-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select preset...</option>
                  {presets.length &&
                    // The list of presets would be dynamically rendered here after fetching, e.g.:
                    presets.map(p => <option key={p.token} value={p.token}>{p.name}</option>)
                  }
                  {/* <option value="preset1_token">Preset 1 (Lobby)</option>
                  <option value="preset2_token">Preset 2 (Stage)</option>
                  <option value="preset3_token">Preset 3 (Audience)</option> */}
                </select>
                <button
                  onClick={() => ensureCameraPermission(currentCam.current, "ptz", handleGoToPreset)}
                  title="Go to selected preset"
                  className="flex-shrink-0 text-center text-sm py-1 px-4 text-white rounded border border-gray-500 bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Go
                </button>
              </div>
            </div>



            {/* Set New Preset */}
            <div className="px-2">
              <label htmlFor="new-preset-name" className="block mb-1 text-sm font-medium text-white">
                Set New Preset
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  id="new-preset-name"
                  placeholder="Enter preset name..."
                  value={newPreset} onChange={(e) => ensureCameraPermission(currentCam.current, "ptz", () => setNewPreset(e.target.value))}
                  className="block w-full text-sm py-1 pl-2 border border-gray-500 rounded bg-gray-600 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => ensureCameraPermission(currentCam.current, "ptz", handleSetNewPreset)}
                  title="Set current position as a new preset"
                  className="flex-shrink-0 text-center text-sm py-1 px-4 text-white rounded border border-gray-500 bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Set
                </button>
              </div>
            </div>

            {/* Tours */}
            <div className="px-2">
              <label className="block mb-1 text-sm font-medium text-white">
                Select Tour Presets
              </label>
              {/* Checklist container replacing the select element */}
              <div
                id="tour-preset-checklist"
                className="block w-full h-24 p-2 border border-gray-500 rounded bg-gray-600 text-white overflow-y-auto"
              >
                {presets.length ? (
                  presets.map((p) => (
                    <div key={p.token}>
                      <label className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="checkbox"
                          value={p.token}
                          // checked={selectedPresets.includes(p.token)}
                          onChange={(e) => {
                            const { value, checked } = e.target;
                            setSelectedPresets((prev) =>
                              checked ? [...prev, value] : prev.filter((token) => token !== value)
                            );
                          }}
                          className="h-4 w-4 rounded border-gray-400 bg-gray-700 text-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm">{p.name}</span>
                      </label>
                    </div>
                  ))
                ) : (
                  <span className="text-sm text-gray-400">No presets defined</span>
                )}
              </div>

              <div className="mt-2">
                <label htmlFor="tour-dwell-time" className="block mb-1 text-sm font-medium text-white">
                  Time Between Presets (s)
                </label>
                <input
                  type="number"
                  id="tour-dwell-time"
                  min="1"
                  placeholder="e.g., 5"
                  className="block w-full text-sm py-1 pl-2 border border-gray-500 rounded bg-gray-600 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* <div className="mt-2">
                <label htmlFor="tour-speed" className="block mb-1 text-sm font-medium text-white">
                  Tour Speed (0.1 to 1.0)
                </label>
                <input
                  type="number"
                  id="tour-speed"
                  min="0.1"
                  max="1.0"
                  step="0.1"
                  placeholder="e.g., 0.5"
                  className="block w-full text-sm py-1 pl-2 border border-gray-500 rounded bg-gray-600 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div> */}

              <button
                onClick={() => ensureCameraPermission(currentCam.current, "ptz", startTour)}
                title="Start tour with selected presets"
                className="w-full mt-2 text-center text-sm py-1 text-white rounded border border-gray-500 bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Start Tour
              </button>
            </div>

            <div>
              <label htmlFor="zoom-speed-range" className="block mb-1 text-xs font-medium text-white">Zoom Speed ({(zoomSpeed * 100).toFixed(2)}%)</label>
              <input id="zoom-speed-range" type="range" min="0" max="1" step={0.05} value={zoomSpeed} onChange={(e) => {
                ensureCameraPermission(currentCam.current, "ptz", () => {
                  changeZoomSpeed(Number(e.target.value)); setZoomSpeed(Number(e.target.value))
                })
              }} className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
            </div>
            <div>
              <label htmlFor="pan-speed-range" className="block mb-1 text-xs font-medium text-white">Pan Speed ({(panSpeed * 100).toFixed(2)}%)</label>
              <input id="pan-speed-range" type="range" min="0" max="1" step={0.05} value={panSpeed} onChange={(e) => {
                ensureCameraPermission(currentCam.current, "ptz", () => {
                  changePanSpeed(Number(e.target.value)); setPanSpeed(Number(e.target.value))
                })
              }} className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
            </div>
            <div>
              <label htmlFor="tilt-speed-range" className="block mb-1 text-xs font-medium text-white">Tilt Speed ({(tiltSpeed * 100).toFixed(2)}%)</label>
              <input id="tilt-speed-range" type="range" min="0" max="1" step={0.05} value={tiltSpeed} onChange={(e) => {
                ensureCameraPermission(currentCam.current, "ptz", () => {
                  changeTiltSpeed(Number(e.target.value)); setTiltSpeed(Number(e.target.value))
                })
              }} className="w-full h-2 rounded-lg cursor-pointer bg-gray-700 range-thumb:bg-blue-500" />
            </div>
            {/* Message if no camera selected */}
            {currentCam.current === "NONE" && <p className="text-center text-xs text-gray-500 mt-4">Select a camera in fullscreen to use PTZ controls.</p>}
          </div>
        )}
        {/* <button
          //  onClick={() => { setPtzActive(current => !current) }}
          type="button"
          id="ptz-close"
          onClick={() => {
            setPtzActive((current) => !current);
          }}
          data-drawer-hide="drawer-right"
          aria-controls="drawer-right"
          className=" text-gray-400 bg-transparent rounded-lg text-xs w-8 h-8 absolute top-2.5 end-2.5 inline-flex items-center justify-center hover:bg-gray-600 hover:text-blue-500"
        >
          <svg
            className="w-3 h-3"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 14 14"
          >
            <path
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"
            />
          </svg>
          <span className="sr-only">Close menu</span>
        </button> */}
      </div>
      {/* <aside id="logo-sidebar" className="fixed left-0 z-0 w-60 h-screen transition-transform -translate-x-full border-r sm:translate-x-0 bg-gray-900 border-gray-900" aria-label="Sidebar">
        <div className="h-full px-3 pb-4 overflow-y-auto bg-gray-900">
          <ul className="space-y-2 font-medium mt-2">
            {
              cameraList.map(camera => {
                return (
                  <li>
                    <a href="#" className="flex items-center p-2 rounded-lg text-white hover:bg-gray-800">
                      <FaVideo />
                      <span onClick={(event) => addVideo(event)} className="w-full ml-3">{camera}</span>
                    </a>
                  </li>
                )
              })
            }
          </ul>
        </div>
      </aside> */}
      <div
        id="vid-box"
        // style={{
        //   backgroundColor: darkMode != "false" ? "#202124" : "#ffffff",
        // }}
        className={
          "max-h-screen overflow-hidden" +
          (darkMode != "false" ? " bg-gray-800" : " bg-gray-300") +
          (isActive ? " sm:ml-64" : " ") +
          (ptzActive ? " sm:mr-64" : " ")
        }
      >
        <div className="rounded-lg border-gray-700">
          <div className={`${layout | layout1 | layout2 ? (removeGrid ? "flexing" : "layout-wrapper") : "flexing"}`}>
            {/* <VideoMatrix grid = {grid} setGrid = {setGrid}/> */}
            {(() => {
              let list = [];
              for (let i = 0; i < 225; i++) {
                const pageIndex = i - currentPageStart;
                const isVisibleOnPage =
                  pageIndex >= 0 && pageIndex < visibleGridSlotCount;
                const standardGridClass =
                  grid == 0
                    ? " fb-100 "
                    : grid == 1
                      ? " fb-50"
                      : grid == 2
                        ? " fb-33"
                        : grid == 3
                          ? " fb-25"
                          : grid == 4
                            ? " fb-20"
                            : grid == 5
                              ? " fb-16"
                              : grid == 6
                                ? " fb-14"
                                : grid == 7
                                  ? " fb-12"
                                  : grid == 8
                                    ? " fb-11"
                                    : grid == 9
                                      ? " fb-10"
                                    : grid == 14
                                        ? " fb-5"
                                        : " hidden";
                const tileCameraName = getTileCameraName(i);
                const tileHasCamera = Boolean(tileCameraName);
                const tileLayoutClass =
                  layout && isVisibleOnPage
                    ? `item-${pageIndex + 1} vid-div vms-live-tile`
                    : layout1 && isVisibleOnPage
                      ? `_2item-${pageIndex + 1} vid-div vms-live-tile`
                      : layout2 && isVisibleOnPage
                        ? `_3item-${pageIndex + 1} vid-div vms-live-tile`
                        : "vid-div vms-live-tile" + (isVisibleOnPage ? standardGridClass : " hidden");
                // if (layout && i > 20) break;
                list.push(
                  <div
                    id={"vid-div-" + i}
                    onDoubleClick={(e) => {
                      fullscreen(e);
                    }}
                    className={`${tileLayoutClass}${tileHasCamera ? " tile-has-camera" : ""}${removeGrid ? " hidden" : ""}${selectedIndex === i ? " selected" : ""}`}
                  >
                    <div className="live-tile-header">
                      <span className="live-tile-title-group">
                        <div
                          onClick={(e) => {
                            currentCam.current = e.target.innerText;
                            videoSource();
                          }}
                          className="live-tile-camera-name"
                          id={"cen-" + i}
                          title={tileCameraName}
                        ></div>
                        <div
                          className="live-tile-camera-id"
                          id={"id-" + i}
                          title={tileCameraName}
                        ></div>
                      </span>
                      <button
                        onClick={() => removeVideo(i)}
                        title="Remove camera"
                        aria-label="Remove camera"
                        className="live-tile-icon-btn"
                      >
                        <FontAwesomeIcon
                          className="cursor-pointer hover:text-red-400"
                          icon={faRectangleXmark}
                        />
                      </button>
                    </div>
                    <div className="live-tile-footer remover">
                      <div className="flex items-center gap-2 min-w-0">
                        {renderCameraStatusDots(tileCameraName)}
                      </div>
                      <div className="live-tile-toolbar">
                        <button
                          className="live-tile-icon-btn"
                          onClick={() => snapshot(i)}
                          title="Snapshot"
                          aria-label="Snapshot"
                        >
                          <FontAwesomeIcon icon={faCamera} />
                        </button>
                        <button
                          onClick={() => reloadVideo(i)}
                          title="Reload stream"
                          aria-label="Reload stream"
                          className="live-tile-icon-btn"
                        >
                          <FontAwesomeIcon icon={faRefresh} />
                        </button>
                        {startStopRecording[i] ? (
                          <button
                            onClick={() => startRecording(i)}
                            title="Start recording"
                            aria-label="Start recording"
                            className="live-tile-icon-btn"
                          >
                            <FontAwesomeIcon icon={faRecordVinyl} />
                          </button>
                        ) : (
                          <button
                            onClick={() => stopRecording(i)}
                            title="Stop recording"
                            aria-label="Stop recording"
                            className="live-tile-icon-btn text-red-400"
                          >
                            <FontAwesomeIcon
                              icon={faRecordVinyl}
                              beatFade
                            />
                          </button>
                        )}
                        <button
                          onClick={() => handleInstant(i)}
                          title="Instant replay"
                          aria-label="Instant replay"
                          className="live-tile-icon-btn"
                        >
                          <FontAwesomeIcon icon={faBolt} />
                        </button>
                        <button
                          onClick={() => videoRotate(i)}
                          title="Rotate video"
                          aria-label="Rotate video"
                          className="live-tile-icon-btn"
                        >
                          <FontAwesomeIcon icon={faRotateRight} />
                        </button>
                        <button
                          onClick={() => toggleBrowserFullscreen("vid-div-" + i)}
                          title={
                            browserFullscreenElementId === "vid-div-" + i
                              ? "Exit browser fullscreen"
                              : "Browser fullscreen"
                          }
                          aria-label={
                            browserFullscreenElementId === "vid-div-" + i
                              ? "Exit browser fullscreen"
                              : "Browser fullscreen"
                          }
                          className="live-tile-icon-btn"
                        >
                          <FontAwesomeIcon
                            icon={
                              browserFullscreenElementId === "vid-div-" + i
                                ? faCompress
                                : faExpand
                            }
                          />
                        </button>
                      </div>
                    </div>
                    <video playsInline
                      onEnded={(e) => {
                        checkwait(e);
                      }}
                      onWaiting={(e) => {
                        checkwait(e);
                      }}
                      onPlaying={(e) => {
                        checkplay(e);
                      }}
                      onStalled={(e) => {
                        checkwait(e);
                      }}
                      onSuspend={(e) => {
                        checkwait(e);
                      }}
                      muted
                      onError={(e) => {
                        e.preventDefault();
                      }}
                      draggable="true"
                      onDragStart={(ev) => dragStartHandleVideo(ev)}
                      onDragOver={(ev) => dragOverHandler(ev)}
                      onDrop={(ev) => {
                        dropHandler(ev);
                      }}
                      autoPlay
                      id={"hls-" + i}
                      poster={getPosterForSlot(i)}
                      style={{ transformOrigin: "center center" }}
                      ref={(el) => (videoRotateRef.current[i] = el)}
                      className="vid z-10"
                    ></video>
                  </div>
                );
              }
              return list;
            })()}
            <div
              id={"vid-div-full"}
              onDoubleClick={(e) => {
                resetZoom();
                if (zoomEnabled.current) toggleZoom();
                fullscreen(e);
              }}
              onMouseDown={(e) => startDragging(e)}
              onMouseMove={(e) => drag(e)}
              onMouseUp={(e) => stopDragging(e)}
              className={`vid-div vms-live-tile${removeGrid ? " fb-100-full" : " hidden"}${getTileCameraName(225) ? " tile-has-camera" : ""}`}
              ref={container}
              style={{ position: "relative" }}
            >
              <div ref={selectionBox} id='selection-box' className="z-[81]"></div>
              <div className="live-tile-header">
                <span className="live-tile-title-group">
                  <div
                    onClick={(e) => {
                      currentCam.current = e.target.innerText;
                      videoSource();
                    }}
                    className="live-tile-camera-name"
                    id={"cen-225"}
                    title={getTileCameraName(225)}
                  ></div>
                  <div
                    className="live-tile-camera-id"
                    id={"id-225"}
                    title={getTileCameraName(225)}
                  ></div>
                </span>
                <button
                  onClick={handleExitCustomFullscreen}
                  title="Exit fullscreen"
                  aria-label="Exit fullscreen"
                  className="live-tile-icon-btn"
                >
                  <FontAwesomeIcon icon={faRectangleXmark} />
                </button>
              </div>
              <div className="live-tile-footer remover">
                <div className="flex items-center gap-2 min-w-0">
                  {renderCameraStatusDots(getTileCameraName(225))}
                </div>
                <div className="live-tile-toolbar">
                  <button
                    className="live-tile-icon-btn"
                    onClick={() => snapshot(225)}
                    title="Snapshot"
                    aria-label="Snapshot"
                  >
                    <FontAwesomeIcon icon={faCamera} />
                  </button>
                  <button
                    onClick={() => reloadVideo(225)}
                    title="Reload stream"
                    aria-label="Reload stream"
                    className="live-tile-icon-btn"
                  >
                    <FontAwesomeIcon icon={faRefresh} />
                  </button>
                  {startStopRecording[225] ? (
                    <button
                      onClick={() => startRecording(225)}
                      title="Start recording"
                      aria-label="Start recording"
                      className="live-tile-icon-btn"
                    >
                      <FontAwesomeIcon icon={faRecordVinyl} />
                    </button>
                  ) : (
                    <button
                      onClick={() => stopRecording(225)}
                      title="Stop recording"
                      aria-label="Stop recording"
                      className="live-tile-icon-btn text-red-400"
                    >
                      <FontAwesomeIcon
                        icon={faRecordVinyl}
                      />
                    </button>
                  )}
                  <button
                    onClick={() => handleInstant(225)}
                    title="Instant replay"
                    aria-label="Instant replay"
                    className="live-tile-icon-btn"
                  >
                    <FontAwesomeIcon
                      icon={faBolt}
                    />
                  </button>
                  {zoomState ? (
                    <button
                      className="live-tile-icon-btn text-red-400"
                      onClick={() => resetZoom()}
                      title="Reset zoom"
                      aria-label="Reset zoom"
                    >
                      <FontAwesomeIcon icon={faSearchMinus} />
                    </button>
                  ) : (
                    <button
                      id="toggle-zoom"
                      className="live-tile-icon-btn"
                      onClick={() => toggleZoom()}
                      title="Enable zoom"
                      aria-label="Enable zoom"
                    >
                      <FontAwesomeIcon icon={faSearchPlus} />
                    </button>
                  )}
                  <button
                    onClick={() => toggleBrowserFullscreen("vid-div-full")}
                    title={
                      browserFullscreenElementId === "vid-div-full"
                        ? "Exit browser fullscreen"
                        : "Browser fullscreen"
                    }
                    aria-label={
                      browserFullscreenElementId === "vid-div-full"
                        ? "Exit browser fullscreen"
                        : "Browser fullscreen"
                    }
                    className="live-tile-icon-btn"
                  >
                    <FontAwesomeIcon
                      icon={
                        browserFullscreenElementId === "vid-div-full"
                          ? faCompress
                          : faExpand
                      }
                    />
                  </button>
                </div>
              </div>
              <video playsInline
                onWheel={(e) => {
                  scrollZoom(e);
                }}
                onClick={(e) => {
                  if (!zoomEnabled.current)
                    clickToMove(e);
                }}
                onEnded={(e) => {
                  checkwait(e);
                }}
                onWaiting={(e) => {
                  checkwait(e);
                }}
                onPlaying={(e) => {
                  checkplay(e);
                }}
                onStalled={(e) => {
                  checkwait(e);
                }}
                onSuspend={(e) => {
                  checkwait(e);
                }}
                muted
                onError={(e) => {
                  e.preventDefault();
                }}
                autoPlay
                id={"hls-225"}
                poster={getPosterForSlot(225)}
                className="vid-full ml-auto mr-auto z-[80]"
                ref={bigVideo}
                style={{ position: "relative" }}
              ></video>
            </div>
            <PermissionRequestModal
              open={permModalOpen}
              onClose={closePermModal}
              moduleName="camera"
              activityName={permModalData?.activityName || permActivityRef.current}
              cameraName={permModalData?.cameraName ?? permCameraRef.current}
              groupName={permModalData?.groupName}
              cameras={permModalData?.cameras || []}
              onGroupRequest={({ groupName, cameras, activityName, durationMinutes }) =>
                requestGroupPermission({ groupName, cameras, activityName, durationMinutes })
              }
              onResult={handlePermResult}
            />
            <VideoRotateModal
              showRotate={showVideoRotate}
              refer={[...videoRotateRef.current]}
              video={videoRotated.current}
              onClose={handleVideoRotateClose}
            />
            <RotateModal
              showRotate={showRotate}
              setRotate={setRotate}
              onClose={handleRotateClose}
            />
            <SnapModal
              dataUrl={dataUrl.current}
              showSnap={showSnap}
              onClose={handleSnapClose}
            />
            <MotionDetectionModal
              motionVideo={motionVideoRef}
              video={videoURL}
              showMotion={showMotion}
              onClose={handleMotionClose}
            />
            <InstantModal
              snap={showSnap}
              showSnap={setShowSnap}
              showInstant={showInstant}
              onClose={handleInstantClose}
            />
          </div>
        </div>
      </div >
      {/* <ToastContainer /> */}
    </div>
  );
}
