// ...existing code...
import { createContext, useContext, useEffect, useState, useRef, useCallback } from "react";
const PermissionContext = createContext();

export const PermissionProvider = ({ children }) => {
    const [permissions, setPermissions] = useState([]);
    const [key, setKey] = useState(0);
    const tempTimeouts = useRef({}); // for automatic revoke timers
    const wsRef = useRef(null);
    const listenersRef = useRef({}); // subscription callbacks for permission events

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
    }, [key]);

    // load and cleanup expired temporary permissions
    const readTempPermissions = () => {
        try {
            const raw = localStorage.getItem("temp_role_rights");
            if (!raw) return [];
            const arr = JSON.parse(raw);
            const now = Date.now();
            const active = arr.filter((t) => t.expiresAt > now);
            if (active.length !== arr.length) {
                localStorage.setItem("temp_role_rights", JSON.stringify(active));
            }
            return active;
        } catch (e) {
            console.error("Error reading temp_role_rights:", e);
            localStorage.removeItem("temp_role_rights");
            return [];
        }
    };

    // write helper that deduplicates by id and triggers a refresh
    const writeTempPermissions = (arr) => {
        try {
            const map = {};
            (arr || []).forEach((e) => {
                if (e && e.id) map[e.id] = e;
            });
            const unique = Object.values(map);
            localStorage.setItem("temp_role_rights", JSON.stringify(unique));
            setKey((k) => k + 1);
        } catch (e) {
            console.error("Error writing temp_role_rights:", e);
        }
    };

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
            setKey((k) => k + 1);
        }
    }, []);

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
    }, [key, revokeTempPermissionById]);

    // grant a temporary permission (frontend helper). Persist to localStorage.
    const grantTempPermission = (moduleName, activityName, durationMs, meta = {}) => {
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
    };


    // main permission checker (verifies permanent and temporary)
    const hasPermission = (moduleName, activityName) => {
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
    };

    // Request temporary permission: tries backend, falls back to local grant (frontend-only)
    // durationMinutes: integer minutes
    const requestTemporaryPermission = async (moduleName, activityName, durationMinutes = 5) => {
        const apiUrl = localStorage.getItem("api");
        const durationMs = durationMinutes * 60 * 1000;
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

        // Fallback: frontend-only grant (useful for PoC or environments without server support)
        const id = grantTempPermission(moduleName, activityName, durationMs, { fallback: true });
        return { granted: true, source: "local", id, expiresAt: Date.now() + durationMs };
    };

    // subscription helper so components can listen to permission websocket events
    const onPermissionEvent = (cb) => {
        const id = Date.now().toString() + Math.random().toString(36).slice(2);
        listenersRef.current[id] = cb;
        return () => delete listenersRef.current[id];
    };

    // cross-tab sync for temp_role_rights
    useEffect(() => {
        const onStorage = (e) => {
            if (e.key === "temp_role_rights") {
                // trigger reload of timers/state
                setKey((k) => k + 1);
            }
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    // websocket to receive permission grants/denies/revokes from server
    useEffect(() => {
        const wsUrl = localStorage.getItem("ws");
        if (!wsUrl) return;
        try {
            // attach token if available (backend expected to authenticate websocket)
            const token = localStorage.getItem("user-token");
            const url = token ? wsUrl + `?token=${encodeURIComponent(token)}` : wsUrl;
            wsRef.current = new WebSocket(url);
        } catch (e) {
            console.error("Failed to open permission websocket", e);
            return;
        }

        wsRef.current.onopen = () => {
            // console.log("Permission WS connected");
        };

        wsRef.current.onmessage = (ev) => {
            try {
                const msg = JSON.parse(ev.data);
                // notify subscribers first
                Object.values(listenersRef.current).forEach((cb) => {
                    try {
                        cb(msg);
                    } catch (e) {
                        console.error("permission listener error", e);
                    }
                });

                // handle server-sent grant/revoke messages
                if (msg?.type === "permission_grant") {
                    const expiresAt = msg.expiresAt ? new Date(msg.expiresAt).getTime() : Date.now() + ((msg.duration_minutes || 5) * 60 * 1000);
                    const id = msg.id || `${msg.module}:${msg.activity}:${Date.now()}`;
                    const entry = { id, moduleName: msg.module, activityName: msg.activity, expiresAt, meta: { grantedByServer: true, grantedBy: msg.grantedBy } };
                    const arr = readTempPermissions();
                    arr.push(entry);
                    writeTempPermissions(arr);
                } else if (msg?.type === "permission_revoke") {
                    if (msg.id) revokeTempPermissionById(msg.id);
                }
            } catch (e) {
                console.error("Invalid permission WS message", e);
            }
        };

        wsRef.current.onclose = () => {
            // attempt simple reconnect after delay
            setTimeout(() => setKey((k) => k + 1), 3000);
        };

        wsRef.current.onerror = (err) => {
            console.warn("Permission WS error", err);
            try {
                wsRef.current.close();
            } catch (e) { }
        };

        return () => {
            try {
                wsRef.current && wsRef.current.close();
            } catch (e) { }
            wsRef.current = null;
        };
    }, [key, revokeTempPermissionById]);

    // Update permanent permissions (called e.g. after login)
    const updatePermissions = (permissionsData) => {
        try {
            localStorage.setItem("role_rights", JSON.stringify(permissionsData));
            setKey((k) => k + 1);
        } catch (e) {
            console.error("Failed to update role_rights:", e);
        }
    };

    return (
        <PermissionContext.Provider
            value={{
                hasPermission,
                updatePermissions,
                requestTemporaryPermission,
                grantTempPermission,
                revokeTempPermissionById,
                readTempPermissions,
            }}
        >
            {children}
        </PermissionContext.Provider>
    );
};

export const usePermission = () => {
    return useContext(PermissionContext);
};