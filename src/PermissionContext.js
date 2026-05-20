// ...existing code...
import { createContext, useContext, useEffect, useState, useRef, useCallback, useMemo } from "react";
import { toast } from "react-toastify";
import { isPtzAccessEnabled, normalizePageAccess } from "./pageAccess";
const PermissionContext = createContext();

export const PermissionProvider = ({ children }) => {
    const [permissions, setPermissions] = useState([]);
    const [stateKey, setStateKey] = useState(0); // Used to trigger re-renders for permission updates
    const [wsKey, setWsKey] = useState(0); // Used to trigger WebSocket reconnection
    const [motionWsUrl, setMotionWsUrl] = useState(() => localStorage.getItem("motion") || "");
    const tempTimeouts = useRef({}); // for automatic revoke timers
    const wsRef = useRef(null);
    const listenersRef = useRef({}); // subscription callbacks for permission events
    const ptzLocksRef = useRef({}); // cameraName -> { role, expiresAt }
    const ptzLockTimersRef = useRef({});
    const ptzLockListenersRef = useRef({});

    const ROLE_PRIORITY = {
        admin: 3,
        supervisor: 2,
        operator: 1,
    };

    const normalizeRole = useCallback((role) => {
        return (role || "").toString().trim().toLowerCase();
    }, []);

    // parse permanent role_rights
    useEffect(() => {
        const storedPermissions = localStorage.getItem("role_rights");
        try {
            if (storedPermissions) {
                setPermissions(JSON.parse(storedPermissions));
            } else {
                setPermissions([]);
            }
        } catch (error) {
            console.error("Error parsing role_rights:", error);
            setPermissions([]);
        }
    }, [stateKey]);

    // load and cleanup expired temporary permissions
    // Only camera-scoped temporary permissions are supported now (moduleName must start with "camera:")
    const readTempPermissions = useCallback(() => {
        try {
            const raw = localStorage.getItem("temp_role_rights");
            if (!raw) return [];
            const arr = JSON.parse(raw);
            const now = Date.now();
            const active = arr.filter((t) => t.expiresAt > now && t?.moduleName?.startsWith("camera:"));
            if (active.length !== arr.length) {
                localStorage.setItem("temp_role_rights", JSON.stringify(active));
            }
            return active;
        } catch (e) {
            console.error("Error reading temp_role_rights:", e);
            localStorage.removeItem("temp_role_rights");
            return [];
        }
    }, []);

    // Get the list of cameras the user has permanent access to
    const getCameraAccess = useCallback(() => {
        try {
            const raw = localStorage.getItem("camera_access");
            const parsed = raw ? JSON.parse(raw) : [];
            const cleanedBase = Array.isArray(parsed)
                ? parsed.map((c) => (c || "").toString().trim()).filter((c) => c.length > 0)
                : [];

            const activeTemp = readTempPermissions()
                .filter((t) => t && t.moduleName && t.moduleName.startsWith("camera:") && t.activityName === "view" && t.expiresAt > Date.now())
                .map((t) => t.moduleName.slice(7).trim())
                .filter((name) => name.length > 0);

            return Array.from(new Set([...cleanedBase, ...activeTemp]));
        } catch (e) {
            console.error("Error reading camera_access:", e);
            return [];
        }
    }, [readTempPermissions]);

    const getPageAccess = useCallback(() => {
        try {
            const raw = localStorage.getItem("page_access");
            return normalizePageAccess(raw ? JSON.parse(raw) : []);
        } catch (e) {
            try {
                return normalizePageAccess(localStorage.getItem("page_access"));
            } catch (err) {
                console.error("Error reading page_access:", err);
                return [];
            }
        }
    }, []);

    const hasPageAccess = useCallback((pageKey) => {
        if (!pageKey) return true;
        return getPageAccess().includes(pageKey);
    }, [getPageAccess]);

    const hasAnyPageAccess = useCallback((pageKeys = []) => {
        const allowedPages = getPageAccess();
        return (pageKeys || []).some((pageKey) => allowedPages.includes(pageKey));
    }, [getPageAccess]);

    // Check if user has permission for a specific camera and activity
    // activityType: 'view', 'ptz', 'export' etc.
    const hasCameraPermission = useCallback((cameraName, activityType = "view") => {
        const role = normalizeRole(localStorage.getItem("role"));
        if (role === "admin") return true;

        if (!cameraName) return false;
        const camName = cameraName.toString().trim();

        const pageAccessList = getPageAccess();

        if (activityType === "ptz" && !isPtzAccessEnabled(pageAccessList)) {
            return false;
        }

        // Check permanent camera access list first
        const cameraAccessList = getCameraAccess();
        if (cameraAccessList.includes(camName)) {
            return true;
        }

        // Check temporary camera-specific permissions
        // Format: moduleName = "camera:<cameraName>", activityName = activityType
        const active = readTempPermissions();
        return active.some(
            (t) => t.moduleName === `camera:${camName}` &&
                t.activityName === activityType &&
                t.expiresAt > Date.now()
        );
    }, [getCameraAccess, getPageAccess, normalizeRole, readTempPermissions]);

    // write helper that deduplicates by id and triggers a refresh
    const writeTempPermissions = useCallback((arr) => {
        try {
            const map = {};
            (arr || []).forEach((e) => {
                if (e && e.id) map[e.id] = e;
            });
            const unique = Object.values(map);
            localStorage.setItem("temp_role_rights", JSON.stringify(unique));
            setStateKey((k) => k + 1);
        } catch (e) {
            console.error("Error writing temp_role_rights:", e);
        }
    }, []);

    const revokeTempPermissionById = useCallback((id) => {
        try {
            const arr = readTempPermissions().filter((t) => t.id !== id);
            writeTempPermissions(arr);
            if (tempTimeouts.current && tempTimeouts.current[id]) {
                clearTimeout(tempTimeouts.current[id]);
                delete tempTimeouts.current[id];
            }
        } catch (e) {
            console.error(e);
            localStorage.removeItem("temp_role_rights");
        } finally {
            setStateKey((k) => k + 1);
        }
    }, [readTempPermissions, writeTempPermissions]);

    // ensure timeouts exist for active temp perms
    useEffect(() => {
        const active = readTempPermissions();
        // clear previous timers
        Object.values(tempTimeouts.current).forEach((to) => clearTimeout(to));
        tempTimeouts.current = {};
        active.forEach((t, idx) => {
            const ms = t.expiresAt - Date.now();
            if (ms > 0) {
                tempTimeouts.current[t.id || idx] = setTimeout(() => {
                    revokeTempPermissionById(t.id);
                }, ms + 1000);
            }
        });
    }, [stateKey, readTempPermissions, revokeTempPermissionById]);

    // grant a temporary permission (frontend helper). Persist to localStorage.
    // Only camera-based permissions are supported (moduleName = "camera:<cameraName>").
    const grantTempPermission = useCallback((moduleName, activityName, durationMs, meta = {}) => {
        if (!moduleName?.startsWith("camera:")) {
            console.warn("Temporary permissions are camera-scoped only; ignoring", moduleName, activityName);
            return null;
        }

        const now = Date.now();
        const expiresAt = now + durationMs;
        const id = `${moduleName}:${activityName}:${now}`;
        const entry = { id, moduleName, activityName, expiresAt, meta };
        const arr = readTempPermissions();
        arr.push(entry);
        writeTempPermissions(arr);
        // set timeout to auto-revoke
        tempTimeouts.current[id] = setTimeout(() => revokeTempPermissionById(id), durationMs + 1000);
        return id;
    }, [readTempPermissions, writeTempPermissions, revokeTempPermissionById]);

    // Helper function to grant temporary camera permission
    // cameraName: the camera name, activityType: 'view'|'ptz'|'export'
    const grantTempCameraPermission = useCallback((cameraName, activityType, durationMs, meta = {}) => {
        return grantTempPermission(`camera:${cameraName}`, activityType, durationMs, meta);
    }, [grantTempPermission]);


    // main permission checker (verifies permanent and temporary)
    const hasPermission = useCallback((moduleName, activityName) => {
        // check permanent permissions
        const permFound = permissions.some(
            (perm) =>
                perm &&
                perm.module_activity_details &&
                perm.module_activity_details.module_name === moduleName &&
                perm.module_activity_details.activity_name === activityName
        );
        if (permFound) return true;

        // check temporary permissions
        const active = readTempPermissions();
        return active.some(
            (t) => t.moduleName === moduleName && t.activityName === activityName && t.expiresAt > Date.now()
        );
    }, [permissions, readTempPermissions]);

    // Request temporary permission: camera-based only
    // durationMinutes: integer minutes
    // moduleName must be "camera:<cameraName>" and activityName = "view"|"ptz"|"export"
    const requestTemporaryPermission = useCallback(async (moduleName, activityName, durationMinutes = 5) => {
        if (!moduleName?.startsWith("camera:")) {
            return { granted: false, message: "Temporary permissions are limited to specific cameras" };
        }

        const apiUrl = localStorage.getItem("api_node");
        if (!apiUrl) {
            return { granted: false, message: "Configuration not loaded yet. Please try again in a moment." };
        }
        const durationMs = durationMinutes * 60 * 1000;
        console.log("requesting temporary camera permission for", moduleName, activityName, durationMinutes);
        // Try server-side request endpoint (implement on server to record + approve automatically or via admin)
        try {
            if (apiUrl) {
                const resp = await fetch(apiUrl + "permission_request/", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        module: moduleName,
                        activity: activityName,
                        duration_minutes: durationMinutes,
                        username: localStorage.getItem("username"),
                    }),
                });
                if (resp.ok) {
                    // server accepted and can return a token or immediate grant
                    const body = await resp.json();
                    // if backend grants immediately it can return { grant: true, expiresAt: ... }
                    if (body.grant) {
                        const expiresAt = body.expiresAt ? new Date(body.expiresAt).getTime() : Date.now() + durationMs;
                        const id = body.id || `${moduleName}:${activityName}:${Date.now()}`;
                        const entry = { id, moduleName, activityName, expiresAt, meta: { grantedByServer: true } };
                        const arr = readTempPermissions();
                        arr.push(entry);
                        writeTempPermissions(arr);
                        return { granted: true, source: "server", id, expiresAt };
                    }
                    // server accepted the request for admin approval; return request id if provided
                    return { granted: false, requestId: body.requestId || body.id || null, message: body.message || "Request submitted" };
                }
            }
        } catch (err) {
            console.warn("Permission request server call failed, falling back to local grant", err);
        }

        // Fallback intentionally disabled for non-server flow to avoid uncontrolled module grants
        return { granted: false, message: "Temporary permission request failed" };
    }, [readTempPermissions, writeTempPermissions]);

    // Request temporary camera permission helper
    // cameraName: the camera name, activityType: 'view'|'ptz'|'export'
    const requestTempCameraPermission = useCallback(async (cameraName, activityType, durationMinutes = 5) => {
        return requestTemporaryPermission(`camera:${cameraName}`, activityType, durationMinutes);
    }, [requestTemporaryPermission]);

    // Send Admin response to the server
    const respondToPermissionRequest = useCallback(async (requestId, action, requestDetails) => {
        const apiUrl = localStorage.getItem("api_node");
        const username = localStorage.getItem("username");
        const isGroup = requestDetails?.type === "PERMISSION_GROUP_REQUEST" || Array.isArray(requestDetails?.cameras);
        const endpoint = isGroup ? "permission_group_result" : "permission_response";
        console.log("Responding to permission request", requestId, action, requestDetails);

        try {
            if (apiUrl) {
                await fetch(apiUrl + endpoint, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        requestId,
                        action,
                        adminUsername: username,
                        // Pass back details so server can broadcast them easily
                        ...requestDetails
                    }),
                });
            }
        } catch (err) {
            console.error("Failed to send permission response", err);
        }
    }, []);

    // subscription helper so components can listen to permission websocket events
    const onPermissionEvent = useCallback((cb) => {
        const id = Date.now().toString() + Math.random().toString(36).slice(2);
        listenersRef.current[id] = cb;
        return () => delete listenersRef.current[id];
    }, []);

    const notifyPtzLockListeners = useCallback((event) => {
        Object.values(ptzLockListenersRef.current).forEach((cb) => {
            try {
                cb(event);
            } catch (e) {
                console.error("ptz lock listener error", e);
            }
        });
    }, []);

    const onPtzLockEvent = useCallback((cb) => {
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
        ptzLockListenersRef.current[id] = cb;
        return () => delete ptzLockListenersRef.current[id];
    }, []);

    const clearPtzLock = useCallback((cameraName) => {
        const cam = (cameraName || "").toString().trim();
        if (!cam) return;
        if (ptzLockTimersRef.current[cam]) {
            clearTimeout(ptzLockTimersRef.current[cam]);
            delete ptzLockTimersRef.current[cam];
        }
        if (ptzLocksRef.current[cam]) {
            delete ptzLocksRef.current[cam];
            notifyPtzLockListeners({ type: "PTZ_LOCK_CLEAR", cameraName: cam });
        }
    }, [notifyPtzLockListeners]);

    const getPtzLock = useCallback((cameraName) => {
        const cam = (cameraName || "").toString().trim();
        if (!cam) return null;
        const entry = ptzLocksRef.current[cam];
        if (!entry) return null;
        if (entry.expiresAt <= Date.now()) {
            clearPtzLock(cam);
            return null;
        }
        return {
            ...entry,
            remainingMs: entry.expiresAt - Date.now(),
        };
    }, [clearPtzLock]);

    const isPtzLockedForUser = useCallback((cameraName) => {
        const lock = getPtzLock(cameraName);
        if (!lock) return { locked: false };

        const userRole = normalizeRole(localStorage.getItem("role"));
        const lockRank = ROLE_PRIORITY[normalizeRole(lock.role)] || 0;
        const userRank = ROLE_PRIORITY[userRole] || 0;

        console.log("PTZ lock check", cameraName, lock, userRole, lockRank, userRank);

        if (lockRank > userRank) {
            return {
                locked: true,
                lockRole: lock.role,
                expiresAt: lock.expiresAt,
                remainingMs: Math.max(0, lock.expiresAt - Date.now()),
            };
        }

        return { locked: false };
    }, [getPtzLock, normalizeRole]);

    const handlePtzCommand = useCallback((msg) => {
        const cameraName = (msg?.cameraName || msg?.camera || msg?.cameraIp || msg?.camName || "").toString().trim();
        const senderRole = normalizeRole(msg?.clientRole || msg?.role || msg?.userRole);
        if (!cameraName || !senderRole) return;

        const now = Date.now();
        const durationMs = 30_000;
        const incomingRank = ROLE_PRIORITY[senderRole] || 0;
        const existing = getPtzLock(cameraName);
        if (existing && existing.expiresAt > now) {
            const existingRank = ROLE_PRIORITY[normalizeRole(existing.role)] || 0;
            // Do not downgrade a higher-rank lock
            if (incomingRank < existingRank) return;
        }

        const expiresAt = now + durationMs;
        ptzLocksRef.current[cameraName] = { role: senderRole, expiresAt };

        if (ptzLockTimersRef.current[cameraName]) {
            clearTimeout(ptzLockTimersRef.current[cameraName]);
        }
        ptzLockTimersRef.current[cameraName] = setTimeout(() => clearPtzLock(cameraName), durationMs + 250);

        notifyPtzLockListeners({ type: "PTZ_LOCK", cameraName, role: senderRole, expiresAt });
    }, [clearPtzLock, getPtzLock, normalizeRole, notifyPtzLockListeners]);

    // cross-tab sync for temp_role_rights
    useEffect(() => {
        const onStorage = (e) => {
            if (e.key === "temp_role_rights") {
                // trigger reload of timers/state
                setStateKey((k) => k + 1);
            }
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    // Same-tab runtime config updates (ProtectedRoute dispatches this after loading all_configurations.json)
    useEffect(() => {
        const syncMotionUrl = () => {
            const next = localStorage.getItem("motion") || "";
            setMotionWsUrl(next);
        };

        const onConfigUpdated = () => {
            syncMotionUrl();
            // force websocket effect to re-run after config arrives
            setWsKey((k) => k + 1);
        };

        window.addEventListener("app:config-updated", onConfigUpdated);

        // Also do an initial sync in case config was already written.
        syncMotionUrl();

        return () => window.removeEventListener("app:config-updated", onConfigUpdated);
    }, []);

    // websocket to receive permission grants/denies/revokes from server
    useEffect(() => {
        const url = (motionWsUrl || "").toString().trim();
        if (!url) {
            // Config may not be loaded yet on first SPA navigation; retry shortly.
            const retry = setTimeout(() => setWsKey((k) => k + 1), 500);
            return () => clearTimeout(retry);
        }

        const reconnectAttemptsRef = { current: 0 };
        const reconnectTimerRef = { current: null };
        const intentionalCloseRef = { current: false };
        const pingIntervalRef = { current: null };

        const clearPing = () => {
            if (pingIntervalRef.current) {
                clearInterval(pingIntervalRef.current);
                pingIntervalRef.current = null;
            }
        };

        const startPing = () => {
            clearPing();
            // send lightweight ping payload every 25s to keep connection alive / detect stale sockets
            pingIntervalRef.current = setInterval(() => {
                try {
                    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                        wsRef.current.send(JSON.stringify({ type: "PING", ts: Date.now() }));
                    }
                } catch (e) { /* ignore */ }
            }, 25000);
        };

        const scheduleReconnect = () => {
            if (intentionalCloseRef.current) return;
            reconnectAttemptsRef.current += 1;
            const base = 1000; // 1s
            const max = 30000; // 30s
            // exponential backoff with jitter
            const backoff = Math.min(max, base * (2 ** (reconnectAttemptsRef.current - 1)));
            const jitter = Math.floor(Math.random() * Math.min(1000, backoff / 2));
            const delay = backoff + jitter;
            if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
            reconnectTimerRef.current = setTimeout(() => {
                // trigger effect to re-run and create new socket by bumping wsKey
                setWsKey((k) => k + 1);
            }, delay);
        };

        const connect = () => {
            try {
                wsRef.current = new WebSocket(url);
            } catch (e) {
                console.error("Failed to open permission websocket", e);
                scheduleReconnect();
                return;
            }

            wsRef.current.onopen = () => {
                reconnectAttemptsRef.current = 0; // reset backoff
                if (reconnectTimerRef.current) {
                    clearTimeout(reconnectTimerRef.current);
                    reconnectTimerRef.current = null;
                }
                startPing();
            };

            wsRef.current.onmessage = (ev) => {
                try {
                    const msg = JSON.parse(ev.data);
                    if (msg?.type !== "CAMERA_HEALTH_UPDATE") {
                        // console.log("Permission WS message received", msg);
                    }
                    if (msg?.type === "PTZ_COMMAND") {
                        handlePtzCommand(msg);
                    }
                    // notify subscribers first
                    Object.values(listenersRef.current).forEach((cb) => {
                        try {
                            cb(msg);
                        } catch (e) {
                            console.error("permission listener error", e);
                        }
                    });

                    // handle server-sent grant/revoke messages
                    if (msg?.type === "PERMISSION_REQUEST") {
                        const role = localStorage.getItem("role");
                        if (role === "admin") {
                            // Format display for camera-based permissions
                            let displayModule = msg.module;
                            let displayActivity = msg.activity;
                            if (msg.module && msg.module.startsWith('camera:')) {
                                const cameraName = msg.module.substring(7);
                                displayModule = `Camera: ${cameraName}`;
                                displayActivity = msg.activity === 'view' ? 'View/Play' :
                                    msg.activity === 'ptz' ? 'PTZ Control' :
                                        msg.activity === 'export' ? 'Export' : msg.activity;
                            }
                            toast(
                                ({ closeToast }) => (
                                    <div>
                                        <p className="font-bold text-sm">Permission Request</p>
                                        <p className="text-xs mt-1">
                                            <b>{msg.username}</b>: {displayModule} - {displayActivity} ({msg.duration_minutes}m)
                                        </p>
                                        <div className="flex gap-2 mt-2">
                                            <button
                                                className="bg-green-600 text-white px-2 py-1 rounded text-xs hover:bg-green-700"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    respondToPermissionRequest(msg.requestId, 'grant', msg);
                                                    closeToast();
                                                }}
                                            >
                                                Grant
                                            </button>
                                            <button
                                                className="bg-red-600 text-white px-2 py-1 rounded text-xs hover:bg-red-700"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    respondToPermissionRequest(msg.requestId, 'reject', msg);
                                                    closeToast();
                                                }}
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    </div>
                                ),
                                {
                                    position: "top-right",
                                    autoClose: 1000 * 10,
                                    closeOnClick: false,
                                    draggable: false,
                                    hideProgressBar: false
                                }
                            );
                        }
                    } else if (msg?.type === "PERMISSION_GROUP_REQUEST") {
                        const role = localStorage.getItem("role");
                        if (role === "admin") {
                            const groupLabel = msg.groupName || msg.group || "Camera Group";
                            const cameraList = Array.isArray(msg.cameras) ? msg.cameras : [];
                            const previewList = cameraList.slice(0, 3).join(", ");
                            const moreSuffix = cameraList.length > 3 ? ` +${cameraList.length - 3} more` : "";
                            const displayActivity = msg.activity === 'view' ? 'View/Play' :
                                msg.activity === 'ptz' ? 'PTZ Control' :
                                    msg.activity === 'export' ? 'Export' : msg.activity;

                            toast(
                                ({ closeToast }) => (
                                    <div>
                                        <p className="font-bold text-sm">Group Permission Request</p>
                                        <p className="text-xs mt-1">
                                            <b>{msg.username}</b>: {groupLabel} - {displayActivity} ({msg.duration_minutes}m)
                                        </p>
                                        {cameraList.length > 0 && (
                                            <p className="text-[11px] mt-1 text-gray-200/80">
                                                Cameras: {previewList}{moreSuffix}
                                            </p>
                                        )}
                                        <div className="flex gap-2 mt-2">
                                            <button
                                                className="bg-green-600 text-white px-2 py-1 rounded text-xs hover:bg-green-700"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    respondToPermissionRequest(msg.requestId, 'grant', msg);
                                                    closeToast();
                                                }}
                                            >
                                                Grant
                                            </button>
                                            <button
                                                className="bg-red-600 text-white px-2 py-1 rounded text-xs hover:bg-red-700"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    respondToPermissionRequest(msg.requestId, 'reject', msg);
                                                    closeToast();
                                                }}
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    </div>
                                ),
                                {
                                    position: "top-right",
                                    autoClose: 1000 * 10,
                                    closeOnClick: false,
                                    draggable: false,
                                    hideProgressBar: false
                                }
                            );
                        }
                    } else if (msg?.type === "PERMISSION_RESULT") {
                        const currentUser = localStorage.getItem("username");
                        if (msg.targetUser === currentUser) {
                            if (msg.action === 'grant') {
                                const durationMs = (msg.duration_minutes || 5) * 60 * 1000;
                                grantTempPermission(msg.module, msg.activity, durationMs, { grantedByServer: true, grantedBy: msg.adminUsername });

                                // Format display for camera-based permissions
                                let displayMsg = `${msg.module} - ${msg.activity}`;
                                if (msg.module && msg.module.startsWith('camera:')) {
                                    const cameraName = msg.module.substring(7);
                                    const activityDisplay = msg.activity === 'view' ? 'View/Play' :
                                        msg.activity === 'ptz' ? 'PTZ Control' :
                                            msg.activity === 'export' ? 'Export' : msg.activity;
                                    displayMsg = `Camera "${cameraName}" - ${activityDisplay}`;
                                }

                                toast.success(`Permission Granted: ${displayMsg}`, {
                                    position: "top-right",
                                    autoClose: 5000
                                });
                            } else if (msg.action === 'reject') {
                                // Format display for camera-based permissions
                                let displayMsg = `${msg.module} - ${msg.activity}`;
                                if (msg.module && msg.module.startsWith('camera:')) {
                                    const cameraName = msg.module.substring(7);
                                    const activityDisplay = msg.activity === 'view' ? 'View/Play' :
                                        msg.activity === 'ptz' ? 'PTZ Control' :
                                            msg.activity === 'export' ? 'Export' : msg.activity;
                                    displayMsg = `Camera "${cameraName}" - ${activityDisplay}`;
                                }

                                toast.error(`Permission Rejected: ${displayMsg}`, {
                                    position: "top-right",
                                    autoClose: 5000
                                });
                            }
                        }
                    } else if (msg?.type === "ADMIN_CAMERA_ACCESS") {
                        // Admin can directly add a camera to permanent access list when instructed by server
                        const role = localStorage.getItem("role");
                        if (role === "admin") {
                            const camName = (msg.camera || msg.cameraName || "").toString().trim();
                            if (camName.length > 0) {
                                try {
                                    const raw = localStorage.getItem("camera_access");
                                    const parsed = raw ? JSON.parse(raw) : [];
                                    const next = Array.isArray(parsed) ? Array.from(new Set([...parsed, camName])) : [camName];
                                    localStorage.setItem("camera_access", JSON.stringify(next));
                                    setStateKey((k) => k + 1);
                                    toast.success(`Camera access added: ${camName}`, {
                                        position: "top-right",
                                        autoClose: 3000
                                    });
                                } catch (err) {
                                    console.error("Failed to add camera_access entry", err);
                                }
                            }
                        }
                    } else if (msg?.type === "USER_CAMERA_ACCESS") {
                        // Server instructs to replace the camera_access list for a specific user (based on username)
                        try {
                            const targetUser = msg.username || msg.targetUser;
                            const currentUser = localStorage.getItem("username");
                            if (!targetUser || targetUser !== currentUser) return;

                            const cameraList = Array.isArray(msg.cameras) ? msg.cameras : [];
                            const cleaned = cameraList
                                .map((c) => (c || "").toString().trim())
                                .filter((c) => c.length > 0);
                            const unique = Array.from(new Set(cleaned));

                            localStorage.setItem("camera_access", JSON.stringify(unique));
                            setStateKey((k) => k + 1);
                            toast.success(`Camera access list updated (${unique.length} cameras)`, {
                                position: "top-right",
                                autoClose: 3000
                            });
                        } catch (err) {
                            console.error("Failed to replace camera_access list", err);
                        }
                    } else if (msg?.type === "PERMISSION_GROUP_RESULT") {
                        // Grant temporary permissions for a list of cameras (group-based broadcast)
                        const currentUser = localStorage.getItem("username");
                        if (msg.targetUser && msg.targetUser !== currentUser) return;

                        const cameraList = Array.isArray(msg.cameras) ? msg.cameras : [];
                        const activity = msg.activity || "view";
                        const durationMs = (msg.duration_minutes || 5) * 60 * 1000;
                        const grantedCams = [];

                        cameraList.forEach((cam) => {
                            const camName = (cam || "").toString().trim();
                            if (!camName) return;
                            const id = grantTempPermission(`camera:${camName}`, activity, durationMs, {
                                grantedByServer: true,
                                grantedBy: msg.adminUsername,
                                group: msg.groupName || msg.group
                            });
                            if (id) grantedCams.push(camName);
                        });

                        if (grantedCams.length) {
                            const label = msg.groupName || msg.group || "group";
                            const activityDisplay = activity === 'view' ? 'View/Play' : activity === 'ptz' ? 'PTZ Control' : activity === 'export' ? 'Export' : activity;
                            toast.success(`Group permission granted (${activityDisplay}) for ${label}`, {
                                position: "top-right",
                                autoClose: 5000
                            });
                        }
                    }
                } catch (e) {
                    console.error("Invalid permission WS message", e);
                }
            };

            wsRef.current.onclose = (ev) => {
                clearPing();
                wsRef.current = null;
                if (!intentionalCloseRef.current) {
                    // schedule reconnect with backoff
                    scheduleReconnect();
                }
            };

            wsRef.current.onerror = (err) => {
                console.warn("Permission WS error", err);
                try {
                    wsRef.current && wsRef.current.close();
                } catch (e) { }
            };
        };

        // start connection
        intentionalCloseRef.current = false;
        connect();

        const handleVisibility = () => {
            // when tab becomes visible, try to reconnect immediately if closed
            if (!document.hidden && (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED)) {
                setWsKey((k) => k + 1);
            }
        };
        document.addEventListener("visibilitychange", handleVisibility);

        return () => {
            intentionalCloseRef.current = true;
            document.removeEventListener("visibilitychange", handleVisibility);
            clearPing();
            if (reconnectTimerRef.current) {
                clearTimeout(reconnectTimerRef.current);
                reconnectTimerRef.current = null;
            }
            try {
                wsRef.current && wsRef.current.close();
            } catch (e) { }
            wsRef.current = null;
        };
    }, [wsKey, motionWsUrl, grantTempPermission, respondToPermissionRequest, handlePtzCommand]);

    // Update permanent permissions (called e.g. after login)
    const updatePermissions = useCallback((permissionsData) => {
        try {
            localStorage.setItem("role_rights", JSON.stringify(permissionsData));
            setStateKey((k) => k + 1);
        } catch (e) {
            console.error("Failed to update role_rights:", e);
        }
    }, []);

    const contextValue = useMemo(() => ({
        hasPermission,
        updatePermissions,
        requestTemporaryPermission,
        grantTempPermission,
        revokeTempPermissionById,
        readTempPermissions,
        // Camera-based permission functions
        getCameraAccess,
        getPageAccess,
        hasPageAccess,
        hasAnyPageAccess,
        hasCameraPermission,
        grantTempCameraPermission,
        requestTempCameraPermission,
        onPermissionEvent,
        // PTZ lock coordination
        getPtzLock,
        isPtzLockedForUser,
        onPtzLockEvent,
    }), [hasPermission, updatePermissions, requestTemporaryPermission, grantTempPermission, revokeTempPermissionById, readTempPermissions, getCameraAccess, getPageAccess, hasPageAccess, hasAnyPageAccess, hasCameraPermission, grantTempCameraPermission, requestTempCameraPermission, onPermissionEvent, getPtzLock, isPtzLockedForUser, onPtzLockEvent, stateKey]);

    return (
        <PermissionContext.Provider value={contextValue}>
            {children}
        </PermissionContext.Provider>
    );
};

export const usePermission = () => {
    return useContext(PermissionContext);
};
