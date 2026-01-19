import React, { useEffect, useRef, useState, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import axios from "axios";
import "mapbox-gl/dist/mapbox-gl.css";
import "./India.css";
import Mpegts from "mpegts.js";
import LiveStreamPopup from "./LiveStreamPopup";
import { usePermission } from "../PermissionContext";

function India2() {
    const [apiUrl, setApiUrl] = useState(() => localStorage.getItem("api") || "");
    const [wsUrl, setWsUrl] = useState(() => localStorage.getItem("ws") || "");
    const [apiNodeUrl, setApiNodeUrl] = useState(() => localStorage.getItem("api_node") || "");
    const mapRef = useRef(null);
    const markersRef = useRef(new Map()); // deviceId -> { marker, element, video, hls, expanded }
    const geojsonRef = useRef([]);
    const equipmentsAllRef = useRef([]); // full equipments list from API (unfiltered)
    const equipmentsKeyRef = useRef(""); // stable key for last applied filtered equipments
    const [activeLive, setActiveLive] = useState(null); // { url, title, deviceId }

    const [mode, setMode] = useState("live"); // live | heatmap

    const [equipments, setEquipments] = useState([]); // cameras (equipments/) used for markers + IP filter list
    const [equipmentsLoading, setEquipmentsLoading] = useState(false);

    const { hasCameraPermission, getCameraAccess, onPermissionEvent } = usePermission() || {};
    const [cameraAccessList, setCameraAccessList] = useState(() => (typeof getCameraAccess === "function" ? getCameraAccess() : []));

    const sameStringSet = useCallback((a, b) => {
        const aa = Array.isArray(a) ? a : [];
        const bb = Array.isArray(b) ? b : [];

        const sa = new Set(aa.map((x) => (x || "").toString().trim()).filter(Boolean));
        const sb = new Set(bb.map((x) => (x || "").toString().trim()).filter(Boolean));
        if (sa.size !== sb.size) return false;
        for (const v of sa) {
            if (!sb.has(v)) return false;
        }
        return true;
    }, []);

    // Refresh camera access list periodically and on focus (matches LLLlivestream behavior)
    useEffect(() => {
        if (typeof getCameraAccess !== "function") return;
        const refreshAccess = () => {
            const next = getCameraAccess();
            setCameraAccessList((prev) => (sameStringSet(prev, next) ? prev : next));
        };
        refreshAccess();
        window.addEventListener("focus", refreshAccess);
        const interval = setInterval(refreshAccess, 5000);
        return () => {
            window.removeEventListener("focus", refreshAccess);
            clearInterval(interval);
        };
    }, [getCameraAccess, sameStringSet]);

    // Listen for permission grant/revoke events and refresh access list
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
                    const merged = new Set([...(typeof getCameraAccess === "function" ? getCameraAccess() : []), ...(prev || [])]);
                    if (event.action === "grant") {
                        merged.add(cameraName);
                    } else if (event.action === "revoke") {
                        merged.delete(cameraName);
                    }
                    const next = Array.from(merged);
                    return sameStringSet(prev, next) ? prev : next;
                });
            } catch (err) {
                console.error("permission event handling failed", err);
            }
        });

        return () => {
            if (typeof unsubscribe === "function") unsubscribe();
        };
    }, [onPermissionEvent, getCameraAccess, sameStringSet]);

    const eventTypeOptions = [
        { value: "All", label: "All" },
        { value: "VIDS", label: "VIDS" },
        { value: "Motion", label: "Motion" },
        { value: "Video Loss", label: "Video Loss" },
        // Speed Violation intentionally ignored per requirement
    ];

    const [selectedEventTypes, setSelectedEventTypes] = useState(["All"]);
    const [fromLocal, setFromLocal] = useState("");
    const [toLocal, setToLocal] = useState("");
    const [timeRangePreset, setTimeRangePreset] = useState("1_month"); // preset key or 'custom'
    const [eventTypeDropdownOpen, setEventTypeDropdownOpen] = useState(false);
    const eventTypeDropdownRef = useRef(null);

    const [heatmapLoading, setHeatmapLoading] = useState(false);
    const [heatmapError, setHeatmapError] = useState("");
    const [heatmapStats, setHeatmapStats] = useState({ events: 0, matchedCameras: 0 });
    const heatmapGeojsonRef = useRef({ type: "FeatureCollection", features: [] });
    const didAutoHeatmapFetchRef = useRef(false);

    const [heatmapEvents, setHeatmapEvents] = useState([]); // cleaned events with IP
    const [selectedHeatmapCamera, setSelectedHeatmapCamera] = useState(null); // { device_id, device_name, ip_address }

    const modeRef = useRef(mode);
    useEffect(() => {
        modeRef.current = mode;
        if (mode === "heatmap") {
            // Heatmap click uses side panel; ensure we don't show the live popup.
            setActiveLive(null);
        }
    }, [mode]);

    const hoverPopupRef = useRef(null);
    const camerasGeojsonRef = useRef({ type: "FeatureCollection", features: [] });

    // Login typically populates localStorage asynchronously; keep these reactive.
    // Note: the 'storage' event won't fire in the same tab that wrote the value,
    // so we also sync on window focus and do a short polling retry.
    useEffect(() => {
        const read = () => ({
            api: localStorage.getItem("api") || "",
            ws: localStorage.getItem("ws") || "",
            api_node: localStorage.getItem("api_node") || "",
        });

        const apply = () => {
            const { api, ws } = read();
            setApiUrl(api);
            setWsUrl(ws);
            const api_node = localStorage.getItem("api_node") || "";
            setApiNodeUrl(api_node);
            return { api, ws, api_node };
        };

        // Initial sync (may still be empty right after login navigation)
        let { api, ws } = apply();

        // Same-tab localStorage writes don't trigger the 'storage' event.
        // Retry briefly until values appear, then stop.
        let attempts = 0;
        const maxAttempts = 50; // ~5 seconds at 100ms
        const interval = setInterval(() => {
            attempts += 1;
            const v = apply();
            api = v.api;
            ws = v.ws;

            if ((api && ws) || attempts >= maxAttempts) {
                clearInterval(interval);
            }
        }, 100);

        const onFocus = () => apply();
        const onStorage = () => apply();

        window.addEventListener("focus", onFocus);
        window.addEventListener("storage", onStorage);

        return () => {
            clearInterval(interval);
            window.removeEventListener("focus", onFocus);
            window.removeEventListener("storage", onStorage);
        };
    }, []);

    // Close filter dropdowns when clicking outside
    useEffect(() => {
        const onPointerDown = (e) => {
            const t = e.target;
            if (eventTypeDropdownRef.current && !eventTypeDropdownRef.current.contains(t)) {
                setEventTypeDropdownOpen(false);
            }
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, []);

    const pad2 = (value) => String(value).padStart(2, "0");
    const pad3 = (value) => String(value).padStart(3, "0");

    const toApiFromTo = (date) => {
        if (!(date instanceof Date)) return "";
        if (Number.isNaN(date.getTime())) return "";
        const yyyy = date.getFullYear();
        const mm = pad2(date.getMonth() + 1);
        const dd = pad2(date.getDate());
        const hh = pad2(date.getHours());
        const mi = pad2(date.getMinutes());
        const ss = pad2(date.getSeconds());
        const ms = pad3(date.getMilliseconds());
        return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}.${ms}`;
    };

    const toDatetimeLocalValue = (date) => {
        const d = date instanceof Date ? date : new Date();
        const yyyy = d.getFullYear();
        const mm = pad2(d.getMonth() + 1);
        const dd = pad2(d.getDate());
        const hh = pad2(d.getHours());
        const mi = pad2(d.getMinutes());
        return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
    };

    const applyTimePreset = useCallback(
        (presetKey) => {
            const now = new Date();
            let from = new Date(now);

            switch (presetKey) {
                case "last_1_hour":
                    from = new Date(now.getTime() - 1 * 60 * 60 * 1000);
                    break;
                case "last_12_hours":
                    from = new Date(now.getTime() - 12 * 60 * 60 * 1000);
                    break;
                case "1_day":
                    from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                    break;
                case "7_days":
                    from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    break;
                case "1_month":
                    from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                    break;
                case "3_months":
                    from = new Date(now);
                    from.setMonth(from.getMonth() - 3);
                    break;
                case "6_months":
                    from = new Date(now);
                    from.setMonth(from.getMonth() - 6);
                    break;
                case "1_year":
                    from = new Date(now);
                    from.setFullYear(from.getFullYear() - 1);
                    break;
                default:
                    break;
            }

            setFromLocal(toDatetimeLocalValue(from));
            setToLocal(toDatetimeLocalValue(now));
            return { from, to: now };
        },
        []
    );

    const selectedRange = useCallback(() => {
        const now = new Date();
        const defaultFrom = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const from = fromLocal ? new Date(fromLocal) : defaultFrom;
        const to = toLocal ? new Date(toLocal) : now;
        if (toLocal) {
            to.setSeconds(59, 999);
        }
        return { from, to };
    }, [fromLocal, toLocal]);

    const normalizedEventTypes = useCallback(() => {
        if (!selectedEventTypes || selectedEventTypes.length === 0) return ["All"];
        if (selectedEventTypes.includes("All")) return ["All"];
        return selectedEventTypes;
    }, [selectedEventTypes]);

    const normalizeIp = useCallback((value) => {
        const s = String(value || "").trim();
        if (!s) return "";
        // strip protocol if any
        const noProto = s.replace(/^https?:\/\//i, "");
        // strip port if any
        return noProto.split(":")[0].trim();
    }, []);

    const getHeatmapEventsForCamera = useCallback(
        (cameraIp) => {
            const ip = normalizeIp(cameraIp);
            if (!ip) return [];
            const list = Array.isArray(heatmapEvents) ? heatmapEvents : [];
            return list.filter((e) => normalizeIp(e.cameraIp) === ip);
        },
        [heatmapEvents, normalizeIp]
    );

    const getHeatmapEventSummary = useCallback(
        (events) => {
            const summary = {
                total: 0,
                vids: 0,
                motion: 0,
                videoLoss: 0,
            };
            const arr = Array.isArray(events) ? events : [];
            summary.total = arr.length;
            for (const e of arr) {
                const s = String(e.source || "").toLowerCase();
                if (s === "vids") summary.vids += 1;
                else if (s === "motion") summary.motion += 1;
                else if (s === "video loss" || s === "videoloss" || s === "video_loss") summary.videoLoss += 1;
            }
            return summary;
        },
        []
    );

    const buildHeatmapTimeline = useCallback(
        (events, range) => {
            const arr = Array.isArray(events) ? events : [];
            if (arr.length === 0) return { unit: "day", buckets: [], max: 0 };

            const safeDate = (value) => {
                const d = value instanceof Date ? value : new Date(value);
                return Number.isNaN(d.getTime()) ? null : d;
            };

            const parsed = [];
            for (const e of arr) {
                const d =
                    safeDate(e.timestamp) ||
                    safeDate(e.time) ||
                    safeDate(e.event_time) ||
                    safeDate(e.created_at) ||
                    null;
                if (d) parsed.push(d);
            }
            if (parsed.length === 0) return { unit: "day", buckets: [], max: 0 };

            const minTs = Math.min(...parsed.map((d) => d.getTime()));
            const maxTs = Math.max(...parsed.map((d) => d.getTime()));

            const from = safeDate(range?.from) || new Date(minTs);
            const to = safeDate(range?.to) || new Date(maxTs);
            const fromMs = from.getTime();
            const toMs = to.getTime();
            const spanMs = Math.max(0, toMs - fromMs);

            let unit = "day";
            let bucketMs = 24 * 60 * 60 * 1000;
            if (spanMs <= 48 * 60 * 60 * 1000) {
                unit = "hour";
                bucketMs = 60 * 60 * 1000;
            } else if (spanMs <= 90 * 24 * 60 * 60 * 1000) {
                unit = "day";
                bucketMs = 24 * 60 * 60 * 1000;
            } else if (spanMs <= 365 * 24 * 60 * 60 * 1000) {
                unit = "week";
                bucketMs = 7 * 24 * 60 * 60 * 1000;
            } else {
                unit = "month";
                bucketMs = 30 * 24 * 60 * 60 * 1000;
            }

            const startMs = Math.floor(fromMs / bucketMs) * bucketMs;
            const endMs = Math.ceil(toMs / bucketMs) * bucketMs;
            const bucketsCount = Math.max(1, Math.min(80, Math.ceil((endMs - startMs) / bucketMs)));

            const counts = new Array(bucketsCount).fill(0);
            for (const d of parsed) {
                const t = d.getTime();
                if (t < fromMs || t > toMs) continue;
                const idx = Math.floor((t - startMs) / bucketMs);
                if (idx >= 0 && idx < counts.length) counts[idx] += 1;
            }

            const fmt = (ms) => {
                const d = new Date(ms);
                if (unit === "hour") return d.toLocaleString(undefined, { month: "short", day: "2-digit", hour: "2-digit" });
                if (unit === "day") return d.toLocaleDateString(undefined, { month: "short", day: "2-digit" });
                if (unit === "week") return d.toLocaleDateString(undefined, { month: "short", day: "2-digit" });
                return d.toLocaleDateString(undefined, { year: "2-digit", month: "short" });
            };

            const buckets = counts.map((count, i) => ({
                label: fmt(startMs + i * bucketMs),
                count,
            }));
            const max = Math.max(0, ...counts);
            return { unit, buckets, max };
        },
        []
    );

    const [mapStyle, setMapStyle] = useState(
        "mapbox://styles/mapbox/standard"
    );

    const MAX_SIMULTANEOUS_STREAMS = 100;

    // Marker scaling behavior by distance from the current camera viewpoint.
    // Near the camera => larger markers, far from the camera => scale back to 1.
    const MARKER_SCALE_MAX = 3;
    const DIST_NEAR_M = 100;
    const DIST_FAR_M = 4000;

    const config = {
        isLive: true,
        liveBufferLatencyChasing: true,
        liveBufferLatencyChasingOnPaused: true,
        liveBufferLatencyMaxLatency: 1.0,
        liveBufferLatencyMinRemain: 0.3,
        liveSync: true,
        liveSyncTargetLatency: 0.3,
        liveSyncMaxLatency: 1.0,
        liveSyncPlaybackRate: 1.2,
        autoCleanupSourceBuffer: true,
        autoCleanupMaxBackwardDuration: 3,
        autoCleanupMinBackwardDuration: 2,
    };

    const calculateDistance = useCallback((lat1, lng1, lat2, lng2) => {
        const dx = lat2 - lat1;
        const dy = lng2 - lng1;
        return Math.sqrt(dx * dx + dy * dy);
    }, []);

    const getMarkerScaleForCameraDistanceMeters = useCallback((distM) => {
        if (typeof distM !== 'number' || Number.isNaN(distM)) return 1;
        if (distM <= DIST_NEAR_M) return MARKER_SCALE_MAX;
        if (distM >= DIST_FAR_M) return 1;

        const t = (distM - DIST_NEAR_M) / (DIST_FAR_M - DIST_NEAR_M);
        return MARKER_SCALE_MAX - t * (MARKER_SCALE_MAX - 1);
    }, []);

    const applyMarkerScale = useCallback(() => {
        if (mode === "heatmap") return;
        const map = mapRef.current;
        if (!map) return;

        const freeCam = map.getFreeCameraOptions?.();
        const camPos = freeCam?.position;

        // Fallback if free camera isn't available in this Mapbox GL build.
        const fallbackCenter = !camPos ? map.getCenter() : null;
        const fallbackCenterPx = fallbackCenter ? map.project(fallbackCenter) : null;

        markersRef.current.forEach((markerData) => {
            if (!markerData?.markerElement || !markerData?.feature) return;

            const { longitude, latitude } = markerData.feature;

            let scale = 1;

            if (camPos) {
                const m = mapboxgl.MercatorCoordinate.fromLngLat(
                    { lng: longitude, lat: latitude },
                    0
                );

                const dx = m.x - camPos.x;
                const dy = m.y - camPos.y;
                const dz = (m.z || 0) - (camPos.z || 0);
                const distMerc = Math.hypot(dx, dy, dz);

                const unitsPerMeter = m.meterInMercatorCoordinateUnits();
                const distM = unitsPerMeter > 0 ? (distMerc / unitsPerMeter) : distMerc;

                scale = getMarkerScaleForCameraDistanceMeters(distM);
            } else if (fallbackCenterPx) {
                // Pixel-distance fallback: still tied to the current viewpoint.
                const p = map.project([longitude, latitude]);
                const dx = p.x - fallbackCenterPx.x;
                const dy = p.y - fallbackCenterPx.y;
                const distPx = Math.hypot(dx, dy);

                // Map pixels to a scale range (near center => larger).
                const t = Math.min(1, Math.max(0, distPx / 700));
                scale = MARKER_SCALE_MAX - t * (MARKER_SCALE_MAX - 1);
            }

            markerData.markerElement.style.setProperty('--marker-scale', `${scale}`);
        });
    }, [getMarkerScaleForCameraDistanceMeters]);

    const createHLS = useCallback((url, videoElement, deviceId) => {
        try {
            const player = Mpegts.createPlayer(
                {
                    type: "mpegts",
                    isLive: true,
                    url: url,
                    hasAudio: false,
                },
                config
            );
            player.attachMediaElement(videoElement);
            player.on("error", (err) => {
                console.log(`Stream error for device ${deviceId}:`, err);
            });
            player.load();
            return player;
        } catch (e) {
            console.log(`Failed to create HLS for device ${deviceId}:`, e);
            return null;
        }
    }, []);

    const destroyHLS = useCallback((deviceId) => {
        const markerData = markersRef.current.get(deviceId);
        if (markerData && markerData.hls) {
            try {
                markerData.hls.pause();
                markerData.hls.unload();
                markerData.hls.detachMediaElement();
                markerData.hls.destroy();
                markerData.hls = null;

                const spinner = markerData.element.querySelector('.loading-spinner');
                if (spinner) spinner.remove();
            } catch (e) {
                console.log(`Error destroying HLS for device ${deviceId}:`, e);
            }
        }
    }, []);

    const clearMarkers = useCallback(() => {
        markersRef.current.forEach((markerData, deviceId) => {
            try {
                if (markerData?.hls) destroyHLS(deviceId);
            } catch (e) {
                console.log(e);
            }

            try {
                markerData?.marker?.remove?.();
            } catch (e) {
                console.log(e);
            }
        });
        markersRef.current.clear();
    }, [destroyHLS]);

    const startStream = useCallback((feature) => {
        if (mode !== "live") return;
        if (!wsUrl) return;
        const markerData = markersRef.current.get(feature.device_id);
        if (!markerData || markerData.hls) return;
        if (!markerData.video) return;

        const url = wsUrl + "stream" + (parseInt(feature.device_id) % 5) + "/" + feature.device_name;

        const spinner = document.createElement('div');
        spinner.className = 'loading-spinner';
        markerData.element.appendChild(spinner);

        const player = createHLS(url, markerData.video, feature.device_id);
        if (player) {
            markerData.hls = player;

            markerData.video.addEventListener('playing', () => {
                const existingSpinner = markerData.element.querySelector('.loading-spinner');
                if (existingSpinner) existingSpinner.remove();
            }, { once: true });
        }
    }, [wsUrl, createHLS]);

    const updateVisibleCameras = useCallback(() => {
        const map = mapRef.current;
        if (!map || !wsUrl || geojsonRef.current.length === 0) return;

        if (mode !== "live") {
            // Ensure no background thumbnail streams in non-live modes
            markersRef.current.forEach((markerData, deviceId) => {
                if (markerData?.hls) destroyHLS(deviceId);
            });
            return;
        }

        const bounds = map.getBounds();
        const center = map.getCenter();

        const camerasInViewport = geojsonRef.current
            .filter(cam => bounds.contains([cam.longitude, cam.latitude]))
            .map(cam => ({
                ...cam,
                distance: calculateDistance(center.lat, center.lng, cam.latitude, cam.longitude)
            }))
            .sort((a, b) => a.distance - b.distance);

        const camerasToStream = camerasInViewport.slice(0, MAX_SIMULTANEOUS_STREAMS);
        const cameraIdsToStream = new Set(camerasToStream.map(c => c.device_id));

        markersRef.current.forEach((markerData, deviceId) => {
            if (!cameraIdsToStream.has(deviceId) && markerData.hls) {
                destroyHLS(deviceId);
            }
        });

        camerasToStream.forEach(feature => {
            startStream(feature);
        });
    }, [calculateDistance, destroyHLS, startStream, wsUrl]);

    const buildStreamUrl = useCallback(
        (feature) => {
            if (!feature) return "";
            return wsUrl + "stream" + (parseInt(feature.device_id) % 5) + "/" + feature.device_name;
        },
        [wsUrl]
    );

    const openLiveModal = useCallback(
        (feature) => {
            if (!feature) return;
            const url = buildStreamUrl(feature) + "*";
            setActiveLive({
                url,
                title: feature.device_name,
                deviceId: feature.device_id,
            });

            // Free the thumbnail stream for this camera to avoid duplicate streams.
            destroyHLS(feature.device_id);
        },
        [buildStreamUrl, destroyHLS]
    );

    const closeLiveModal = useCallback(() => {
        setActiveLive(null);
    }, []);

    const createVideoMarker = useCallback((feature) => {
        // Wrapper container - this is what Mapbox positions at the coordinate
        const wrapper = document.createElement("div");
        wrapper.className = "video-marker-wrapper";

        // The actual video marker - positioned relative to wrapper center
        const markerElement = document.createElement("div");
        markerElement.className = "video-marker thumbnail";

        // Inner element: we scale this so the marker stays anchored
        const inner = document.createElement("div");
        inner.className = "video-marker-inner thumbnail";

        const video = document.createElement("video");
        video.autoplay = true;
        video.muted = true;
        video.controls = false;
        video.playsInline = true;
        inner.appendChild(video);

        const overlay = document.createElement("div");
        overlay.className = "marker-overlay";

        const liveIndicator = document.createElement("div");
        liveIndicator.className = "live-indicator";
        overlay.appendChild(liveIndicator);

        const label = document.createElement("span");
        label.className = "marker-label";
        label.textContent = feature.device_name;
        overlay.appendChild(label);

        inner.appendChild(overlay);

        markerElement.appendChild(inner);

        markerElement.addEventListener("click", () => {
            openLiveModal(feature);
        });

        wrapper.appendChild(markerElement);

        return { element: wrapper, video, markerElement };
    }, [openLiveModal]);

    const createCameraDotMarker = useCallback(
        (feature) => {
            const wrapper = document.createElement("div");
            wrapper.className = "video-marker-wrapper";

            const markerElement = document.createElement("div");
            markerElement.className = "camera-dot-marker";

            const dot = document.createElement("div");
            dot.className = "camera-dot";

            const label = document.createElement("div");
            label.className = "camera-dot-label";
            label.textContent = feature.device_name;

            markerElement.appendChild(dot);
            markerElement.appendChild(label);

            markerElement.addEventListener("click", () => {
                openLiveModal(feature);
            });

            wrapper.appendChild(markerElement);
            return { element: wrapper, markerElement };
        },
        [openLiveModal]
    );

    const rebuildMarkers = useCallback(
        (features, nextMode) => {
            const map = mapRef.current;
            if (!map) return;
            const data = Array.isArray(features) ? features : [];
            clearMarkers();
            if (data.length === 0) return;

            // Heatmap mode uses Mapbox layers for hover/click hit testing (no DOM markers).
            if (nextMode === "heatmap") {
                return;
            }

            let totalLat = 0;
            let totalLng = 0;
            let count = 0;

            for (const feature of data) {
                const lng = Number(feature.longitude);
                const lat = Number(feature.latitude);
                if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;

                let element;
                let markerElement;
                let video;

                if (nextMode === "live") {
                    const res = createVideoMarker(feature);
                    element = res.element;
                    markerElement = res.markerElement;
                    video = res.video;
                } else {
                    const res = createCameraDotMarker(feature);
                    element = res.element;
                    markerElement = res.markerElement;
                    video = null;
                }

                const marker = new mapboxgl.Marker({
                    element,
                    anchor: "center",
                    draggable: false,
                })
                    .setLngLat([lng, lat])
                    .addTo(map);

                markersRef.current.set(feature.device_id, {
                    marker,
                    element,
                    markerElement,
                    video,
                    hls: null,
                    feature,
                });

                totalLat += lat;
                totalLng += lng;
                count += 1;
            }

            if (nextMode !== "heatmap") {
                applyMarkerScale();
            }

            // Avoid repeatedly re-centering the user's view.
            // Only auto-center once per map instance (first marker build).
            if (count > 0 && !map.__didAutoCenterOnce) {
                map.__didAutoCenterOnce = true;
                const meanLat = totalLat / count;
                const meanLng = totalLng / count;
                map.flyTo({
                    center: [meanLng, meanLat],
                    zoom: 9,
                    essential: true,
                });
            }
        },
        [applyMarkerScale, clearMarkers, createCameraDotMarker, createVideoMarker]
    );

    const buildCamerasGeojson = useCallback((features) => {
        const data = Array.isArray(features) ? features : [];
        return {
            type: "FeatureCollection",
            features: data
                .map((cam) => {
                    const lng = Number(cam.longitude);
                    const lat = Number(cam.latitude);
                    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
                    return {
                        type: "Feature",
                        properties: {
                            device_id: String(cam.device_id ?? ""),
                            device_name: String(cam.device_name ?? ""),
                            ip_address: String(cam.ip_address ?? ""),
                        },
                        geometry: {
                            type: "Point",
                            coordinates: [lng, lat],
                        },
                    };
                })
                .filter(Boolean),
        };
    }, []);

    const ensureCameraHitLayer = useCallback(() => {
        const map = mapRef.current;
        if (!map) return;

        const sourceId = "cameras-src";
        const layerId = "cameras-hit";

        if (!map.getSource(sourceId)) {
            map.addSource(sourceId, {
                type: "geojson",
                data: camerasGeojsonRef.current,
            });
        }

        if (!map.getLayer(layerId)) {
            map.addLayer({
                id: layerId,
                type: "circle",
                source: sourceId,
                slot: "top",
                paint: {
                    // Invisible hit area; still queryable.
                    "circle-radius": 10,
                    "circle-color": "rgba(0,0,0,0)",
                    "circle-stroke-width": 0,
                    "circle-opacity": 0,
                },
            });
        }

        // Hook up hover/click interactions only once per map instance.
        if (!map.__camerasHitHandlersBound) {
            map.__camerasHitHandlersBound = true;

            const onMove = (e) => {
                if (modeRef.current !== "heatmap") return;
                const features = map.queryRenderedFeatures(e.point, { layers: [layerId] });
                if (!features || features.length === 0) {
                    map.getCanvas().style.cursor = "";
                    if (hoverPopupRef.current) {
                        hoverPopupRef.current.remove();
                        hoverPopupRef.current = null;
                    }
                    return;
                }

                const f = features[0];
                const name = f?.properties?.device_name || "Camera";
                map.getCanvas().style.cursor = "pointer";

                if (!hoverPopupRef.current) {
                    hoverPopupRef.current = new mapboxgl.Popup({
                        closeButton: false,
                        closeOnClick: false,
                        offset: 10,
                        className: "camera-hover-popup",
                    });
                }

                hoverPopupRef.current
                    .setLngLat(e.lngLat)
                    .setHTML(`<div style="font-size:12px;font-weight:600;">${String(name)}</div>`)
                    .addTo(map);
            };

            const onClick = (e) => {
                if (modeRef.current !== "heatmap") return;
                const features = map.queryRenderedFeatures(e.point, { layers: [layerId] });
                if (!features || features.length === 0) return;

                const f = features[0];
                const lngLat = e.lngLat;
                const props = f.properties || {};

                // Heatmap click should NOT open live popup. Instead open the right overlay.
                setSelectedHeatmapCamera({
                    device_id: String(props.device_id ?? ""),
                    device_name: String(props.device_name ?? ""),
                    ip_address: String(props.ip_address ?? ""),
                });
            };

            map.on("mousemove", onMove);
            map.on("click", onClick);

            map.on("mouseleave", layerId, () => {
                if (hoverPopupRef.current) {
                    hoverPopupRef.current.remove();
                    hoverPopupRef.current = null;
                }
                map.getCanvas().style.cursor = "";
            });
        }
    }, []);

    const setCamerasData = useCallback((geojson) => {
        const map = mapRef.current;
        camerasGeojsonRef.current = geojson;
        if (!map) return;
        const src = map.getSource("cameras-src");
        if (src && src.setData) {
            src.setData(geojson);
        }
    }, []);

    const fitToCameras = useCallback((features) => {
        const map = mapRef.current;
        if (!map) return;

        const data = Array.isArray(features) ? features : [];
        const coords = data
            .map((c) => [Number(c.longitude), Number(c.latitude)])
            .filter(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat));

        if (coords.length === 0) return;

        if (coords.length === 1) {
            map.flyTo({ center: coords[0], zoom: 10, essential: true });
            return;
        }

        const bounds = coords.reduce(
            (b, c) => b.extend(c),
            new mapboxgl.LngLatBounds(coords[0], coords[0])
        );

        map.fitBounds(bounds, {
            padding: 80,
            maxZoom: 10,
            duration: 800,
            essential: true,
        });
    }, []);

    const ensureHeatmapLayers = useCallback(() => {
        const map = mapRef.current;
        if (!map) return;

        const sourceId = "events-heat";
        const heatId = "events-heat-layer";
        const circleId = "events-heat-circles";

        if (!map.getSource(sourceId)) {
            map.addSource(sourceId, {
                type: "geojson",
                data: heatmapGeojsonRef.current,
            });
        }

        if (!map.getLayer(heatId)) {
            map.addLayer(
                {
                    id: heatId,
                    type: "heatmap",
                    source: sourceId,
                    maxzoom: 15,
                    slot: "top",
                    paint: {
                        "heatmap-weight": ["interpolate", ["linear"], ["get", "weight"], 0, 0, 1, 1, 50, 4],
                        "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 0, 0.7, 11, 1.2, 15, 2.6],
                        "heatmap-color": [
                            "interpolate",
                            ["linear"],
                            ["heatmap-density"],
                            0,
                            "rgba(236,222,239,0)",
                            0.2,
                            "rgb(59, 130, 246)",
                            0.45,
                            "rgb(34, 197, 94)",
                            0.7,
                            "rgb(245, 158, 11)",
                            0.9,
                            "rgb(239, 68, 68)",
                        ],
                        "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 0, 10, 11, 18, 15, 26],
                        "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], 14, 1, 15, 0],
                    },
                }
            );
        }

        if (!map.getLayer(circleId)) {
            map.addLayer(
                {
                    id: circleId,
                    type: "circle",
                    source: sourceId,
                    minzoom: 14,
                    slot: "top",
                    paint: {
                        "circle-radius": ["interpolate", ["linear"], ["zoom"], 14, 4, 18, 10],
                        "circle-color": "rgba(59, 130, 246, 0.7)",
                        "circle-stroke-color": "rgba(255,255,255,0.8)",
                        "circle-stroke-width": 1,
                        "circle-opacity": ["interpolate", ["linear"], ["get", "weight"], 0, 0, 1, 0.4, 50, 1],
                    },
                }
            );
        }
    }, []);

    const setHeatmapData = useCallback((geojson) => {
        const map = mapRef.current;
        heatmapGeojsonRef.current = geojson;
        if (!map) return;
        const src = map.getSource("events-heat");
        if (src && src.setData) {
            src.setData(geojson);
        }
    }, []);

    const applyEquipmentPermissions = useCallback(
        (list) => {
            const arr = Array.isArray(list) ? list : [];
            if (typeof hasCameraPermission !== "function") return arr;
            return arr.filter((d) => {
                const name = (d?.device_name || "").toString().trim();
                if (!name) return false;
                return hasCameraPermission(name, "view");
            });
        },
        [hasCameraPermission]
    );

    const syncEquipments = useCallback(
        (all) => {
            const allowed = applyEquipmentPermissions(all);

            // Skip updates if the filtered set didn't change (prevents periodic permission refresh from re-centering).
            const key = allowed
                .map((d) => String(d?.device_id ?? ""))
                .filter((s) => s.length > 0)
                .sort()
                .join("|");
            if (key === equipmentsKeyRef.current) {
                return;
            }
            equipmentsKeyRef.current = key;

            setEquipments(allowed);
            geojsonRef.current = allowed;
            const camerasGeo = buildCamerasGeojson(allowed);
            setCamerasData(camerasGeo);
        },
        [applyEquipmentPermissions, buildCamerasGeojson, setCamerasData]
    );

    const buildHeatmapGeojson = useCallback(
        (events, cameraByIp) => {
            const counts = new Map();
            for (const ev of events) {
                const ip = normalizeIp(ev.cameraIp);
                if (!ip) continue;
                counts.set(ip, (counts.get(ip) || 0) + 1);
            }

            const features = [];
            let matchedCameras = 0;
            counts.forEach((count, ip) => {
                const cam = cameraByIp.get(ip);
                if (!cam) return;
                const lng = Number(cam.longitude);
                const lat = Number(cam.latitude);
                if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
                matchedCameras += 1;
                features.push({
                    type: "Feature",
                    properties: {
                        weight: count,
                        count,
                        device_name: cam.device_name,
                        ip_address: cam.ip_address,
                    },
                    geometry: {
                        type: "Point",
                        coordinates: [lng, lat],
                    },
                });
            });

            return {
                geojson: { type: "FeatureCollection", features },
                stats: { events: events.length, matchedCameras },
            };
        },
        [normalizeIp]
    );

    const fetchEquipments = useCallback(async () => {
        if (!apiUrl) return;
        setEquipmentsLoading(true);
        try {
            const res = await axios.get(`${apiUrl}equipments/`);
            const data = Array.isArray(res.data) ? res.data : [];
            const normalized = data
                .map((d) => ({
                    device_id: d.device_id ?? d.deviceId ?? d.id ?? "",
                    device_name: d.device_name ?? d.deviceName ?? "",
                    ip_address: d.ip_address ?? d.ipAddress ?? "",
                    latitude: d.latitude,
                    longitude: d.longitude,
                }))
                .filter((d) => d.device_id !== "" && d.device_name);

            equipmentsAllRef.current = normalized;
            syncEquipments(normalized);
        } catch (e) {
            console.error("Failed to load equipments:", e);
            setEquipments([]);
            geojsonRef.current = [];
            equipmentsAllRef.current = [];

            setCamerasData({ type: "FeatureCollection", features: [] });
        } finally {
            setEquipmentsLoading(false);
        }
    }, [apiUrl, setCamerasData, syncEquipments]);

    // When permissions change, re-apply filtering to the last fetched equipments
    useEffect(() => {
        if (!equipmentsAllRef.current || equipmentsAllRef.current.length === 0) return;
        syncEquipments(equipmentsAllRef.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cameraAccessList]);

    const fetchHeatmapEvents = useCallback(async ({ overrideRange } = {}) => {
        const apiNode = apiNodeUrl || localStorage.getItem("api_node") || "";
        if (!apiNode) {
            setHeatmapError("Missing api_node in localStorage.");
            return;
        }
        const range = overrideRange || selectedRange();
        const fromEpoch = range.from.getTime();
        const toEpoch = range.to.getTime();
        if (!Number.isNaN(fromEpoch) && !Number.isNaN(toEpoch) && fromEpoch > toEpoch) {
            setHeatmapError("From must be earlier than To.");
            return;
        }

        setHeatmapLoading(true);
        setHeatmapError("");
        try {
            const ENDPOINTS = {
                vids: `${apiNode}vids`,
                motion: `${apiNode}motion_detection`,
                videoLoss: `${apiNode}vams_video_loss`,
            };

            const buildCommonParams = () => ({
                from: toApiFromTo(range.from),
                to: toApiFromTo(range.to),
            });

            const fetchVids = async ({ cameraIp } = {}) => {
                const params = buildCommonParams();
                const ip = String(cameraIp || "").trim();
                if (ip) params.cameraIp = ip;
                const res = await axios.get(ENDPOINTS.vids, { params });
                const data = Array.isArray(res.data) ? res.data : [];
                return data.map((item) => {
                    const cam =
                        item.CamIP ||
                        item.CamIp ||
                        item.CameraIP ||
                        item.cameraIp ||
                        item.camera_ip ||
                        item.camIp ||
                        "";
                    const rawTs = item.EventDate || item.timestamp || item.eventDate;
                    return {
                        source: "VIDS",
                        cameraIp: String(cam || ""),
                        timestamp: rawTs,
                    };
                });
            };

            const fetchMotion = async ({ cameraIp } = {}) => {
                const params = buildCommonParams();
                const ip = String(cameraIp || "").trim();
                if (ip) params.camera_ip = ip;
                const res = await axios.get(ENDPOINTS.motion, { params });
                const data = Array.isArray(res.data) ? res.data : [];
                return data.map((item) => ({
                    source: "Motion",
                    cameraIp: String(item.camera_ip || ""),
                    timestamp: item.timestamp,
                }));
            };

            const fetchVideoLoss = async ({ cameraIp } = {}) => {
                const params = buildCommonParams();
                const ip = String(cameraIp || "").trim();
                if (ip) params.cameraIp = ip;
                const res = await axios.get(ENDPOINTS.videoLoss, { params });
                const data = Array.isArray(res.data) ? res.data : [];
                return data.map((item) => ({
                    source: "Video Loss",
                    cameraIp: String(item.cameraIp || item.camera_ip || ""),
                    timestamp: item.timestamp,
                }));
            };

            const types = normalizedEventTypes();
            const typesToFetch = types.includes("All") ? ["VIDS", "Motion", "Video Loss"] : types;
            const requests = [];
            for (const type of typesToFetch) {
                // No camera filter in heatmap mode; fetch once per type.
                if (type === "VIDS") requests.push(fetchVids());
                if (type === "Motion") requests.push(fetchMotion());
                if (type === "Video Loss") requests.push(fetchVideoLoss());
            }

            const settled = await Promise.allSettled(requests);
            const merged = settled
                .filter((r) => r.status === "fulfilled")
                .flatMap((r) => r.value);

            // Ignore events without IP (per requirement)
            const cleaned = merged.filter((r) => normalizeIp(r.cameraIp));

            setHeatmapEvents(cleaned);
            // If a camera is selected, keep overlay data in sync (no-op if none).
            setSelectedHeatmapCamera((prev) => (prev ? { ...prev } : prev));

            // Build camera index from equipments (strip port in IP address)
            const cameraByIp = new Map();
            (geojsonRef.current || []).forEach((cam) => {
                const ip = normalizeIp(cam.ip_address);
                if (ip) cameraByIp.set(ip, cam);
            });

            const { geojson, stats } = buildHeatmapGeojson(cleaned, cameraByIp);
            setHeatmapStats(stats);
            setHeatmapData(geojson);

            const rejectedCount = settled.filter((r) => r.status === "rejected").length;
            if (rejectedCount > 0 && merged.length === 0) {
                setHeatmapError("Failed to fetch events from one or more sources.");
            }
        } catch (e) {
            console.error("Heatmap event fetch failed:", e);
            setHeatmapError("Failed to fetch events.");
        } finally {
            setHeatmapLoading(false);
        }
    }, [apiNodeUrl, buildHeatmapGeojson, normalizeIp, normalizedEventTypes, selectedRange, setHeatmapData, toApiFromTo]);

    const fetchHeatmapEventsForPreset = useCallback(
        async (presetKey) => {
            const range = applyTimePreset(presetKey);
            await fetchHeatmapEvents({ overrideRange: range });
        },
        [applyTimePreset, fetchHeatmapEvents]
    );

    const handleClearFilters = useCallback(() => {
        setSelectedEventTypes(["All"]);
        setTimeRangePreset("1_month");
        applyTimePreset("1_month");
        setHeatmapError("");
        setHeatmapStats({ events: 0, matchedCameras: 0 });
        setHeatmapData({ type: "FeatureCollection", features: [] });
    }, [applyTimePreset, setHeatmapData]);

    const debounce = (func, wait) => {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func(...args), wait);
        };
    };

    const rafThrottle = (fn) => {
        let rafId = 0;
        return (...args) => {
            if (rafId) return;
            rafId = window.requestAnimationFrame(() => {
                rafId = 0;
                fn(...args);
            });
        };
    };

    // 1) Initialize the map regardless of api/ws readiness.
    useEffect(() => {
        mapboxgl.accessToken =
            "pk.eyJ1IjoiaGltYW5zaHVnYXJnMTIzIiwiYSI6ImNsZjlrNDJuaDJncHQ0MnBqcXo4NGY4YmMifQ.T_6vLfl8EKQHLAvbugfiQg";

        const map = new mapboxgl.Map({
            container: "map",
            center: [28.9629, 78.5937],
            zoom: 0,
            style: mapStyle,
            ...(mode === "heatmap"
                ? {
                    config: {
                        basemap: {
                            theme: "monochrome",
                            lightPreset: "night",
                        },
                    },
                }
                : {}),
            minZoom: 0,
            maxZoom: 18,
        });

        mapRef.current = map;

        map.addControl(new mapboxgl.NavigationControl());
        // Avoid passing a null container here; default fullscreen target works.
        map.addControl(new mapboxgl.FullscreenControl());
        map.addControl(
            new mapboxgl.GeolocateControl({
                positionOptions: {
                    enableHighAccuracy: true,
                },
                trackUserLocation: true,
                showAccuracyCircle: true,
            })
        );

        const debouncedUpdate = debounce(() => {
            updateVisibleCameras();
        }, 300);

        const throttledScale = rafThrottle(() => {
            if (mode === "heatmap") return;
            applyMarkerScale();
        });

        map.on('moveend', debouncedUpdate);
        map.on('zoomend', debouncedUpdate);
        map.on('move', throttledScale);
        map.on('zoom', throttledScale);
        map.on('rotate', throttledScale);
        map.on('pitch', throttledScale);

        map.on('load', () => {
            // If heatmap is active when style loads, ensure layers exist
            if (mode === "heatmap") {
                try {
                    ensureHeatmapLayers();
                    setHeatmapData(heatmapGeojsonRef.current);
                    ensureCameraHitLayer();
                    setCamerasData(camerasGeojsonRef.current);
                    fitToCameras(geojsonRef.current);
                } catch (e) {
                    console.log(e);
                }
            }
        });

        return () => {
            if (hoverPopupRef.current) {
                try {
                    hoverPopupRef.current.remove();
                } catch {
                    // ignore
                }
                hoverPopupRef.current = null;
            }
            clearMarkers();
            map.off('moveend', debouncedUpdate);
            map.off('zoomend', debouncedUpdate);
            map.off('move', throttledScale);
            map.off('zoom', throttledScale);
            map.off('rotate', throttledScale);
            map.off('pitch', throttledScale);
            map.remove();
            mapRef.current = null;
        };
    }, [mapStyle, updateVisibleCameras, applyMarkerScale, clearMarkers, ensureHeatmapLayers, ensureCameraHitLayer, mode, setHeatmapData, setCamerasData]);

    // 2) Default time range and load camera equipments once apiUrl exists.
    useEffect(() => {
        const now = new Date();
        const from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        if (!fromLocal) setFromLocal(toDatetimeLocalValue(from));
        if (!toLocal) setToLocal(toDatetimeLocalValue(now));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!apiUrl) return;
        fetchEquipments();
    }, [apiUrl, fetchEquipments]);

    // 3) Rebuild markers whenever mode or camera list changes.
    useEffect(() => {
        if (!mapRef.current) return;
        if (!geojsonRef.current || geojsonRef.current.length === 0) return;

        rebuildMarkers(geojsonRef.current, mode);

        // Heatmap layers are style-specific; ensure when entering heatmap
        if (mode === "heatmap") {
            try {
                ensureHeatmapLayers();
                setHeatmapData(heatmapGeojsonRef.current);

                // Hide DOM markers and enable invisible hitboxes.
                ensureCameraHitLayer();
                setCamerasData(camerasGeojsonRef.current);

                // Restore initial zoom/center behavior (no DOM markers to drive flyTo).
                fitToCameras(geojsonRef.current);
            } catch (e) {
                console.log(e);
            }
        } else {
            // Clear heatmap data if leaving heatmap to avoid stale overlays
            setHeatmapData({ type: "FeatureCollection", features: [] });
        }

        // Kick streaming only in live mode
        mapRef.current.once('moveend', () => {
            updateVisibleCameras();
            if (mode !== "heatmap") {
                applyMarkerScale();
            }
        });
    }, [mode, rebuildMarkers, ensureHeatmapLayers, ensureCameraHitLayer, setHeatmapData, setCamerasData, updateVisibleCameras, applyMarkerScale, fitToCameras]);

    // 3b) When entering Heatmap mode, auto-load last 30 days once.
    useEffect(() => {
        if (mode !== "heatmap") {
            didAutoHeatmapFetchRef.current = false;
            return;
        }
        if (didAutoHeatmapFetchRef.current) return;
        didAutoHeatmapFetchRef.current = true;

        (async () => {
            if (!apiUrl) return;
            if (!geojsonRef.current || geojsonRef.current.length === 0) {
                await fetchEquipments();
            }
            setTimeRangePreset("1_month");
            await fetchHeatmapEventsForPreset("1_month");
        })();
        // Intentionally do not depend on from/to or event type changes; only on entering heatmap.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode, apiUrl]);

    // 4) Once wsUrl arrives (after login), kick streaming for visible cameras.
    useEffect(() => {
        if (!wsUrl) return;
        updateVisibleCameras();
    }, [wsUrl, updateVisibleCameras]);

    // 5) When equipments load, build markers for current mode
    useEffect(() => {
        if (!mapRef.current) return;
        if (!equipments || equipments.length === 0) return;
        rebuildMarkers(equipments, mode);
    }, [equipments, mode, rebuildMarkers]);

    return (
        <>
            <div id="map-container">
                <div id="map" style={{ width: "100%" }}></div>

                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-[280px] max-w-[calc(100vw-2rem)] rounded-xl border border-white/40 bg-white/70 backdrop-blur-md shadow-lg">
                    <div className="p-2">
                        <div className="inline-flex w-full rounded-lg bg-gray-900/10 p-1">
                            <button
                                type="button"
                                onClick={() => setMode("live")}
                                className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${mode === "live" ? "bg-white shadow text-gray-900" : "text-gray-700 hover:bg-white/60"}`}
                            >
                                Live
                            </button>
                            <button
                                type="button"
                                onClick={() => setMode("heatmap")}
                                className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${mode === "heatmap" ? "bg-white shadow text-gray-900" : "text-gray-700 hover:bg-white/60"}`}
                            >
                                Heatmap
                            </button>
                        </div>
                    </div>
                </div>

                {mode === "heatmap" ? (
                    <div className="absolute top-4 left-4 z-20 w-[360px] max-w-[calc(100vw-2rem)] rounded-xl border border-white/40 bg-white/70 backdrop-blur-md shadow-lg">
                        <div className="p-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="text-sm font-semibold text-gray-900">Filters</div>
                                <div className="text-xs text-gray-600">
                                    {equipmentsLoading ? "Loading cameras…" : `${equipments.length} cameras`}
                                </div>
                            </div>

                            <div className="mt-3 space-y-2">
                                <div className="grid grid-cols-1 gap-2">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">Event Type</label>
                                        <div ref={eventTypeDropdownRef} className="relative">
                                            <button
                                                type="button"
                                                onClick={() => setEventTypeDropdownOpen((v) => !v)}
                                                className={`w-full border rounded-lg px-2 py-1.5 text-sm flex items-center justify-between bg-white/80 ${eventTypeDropdownOpen ? "ring-2 ring-gray-200" : ""}`}
                                            >
                                                <span className="truncate">
                                                    {normalizedEventTypes().includes("All")
                                                        ? "All event types"
                                                        : normalizedEventTypes().join(", ") || "All event types"}
                                                </span>
                                                <span className="ml-2 text-gray-500">▾</span>
                                            </button>

                                            {eventTypeDropdownOpen ? (
                                                <div className="absolute z-30 mt-1 w-full rounded-md border border-gray-200 bg-white shadow-lg max-h-56 overflow-auto">
                                                    {eventTypeOptions.map((opt) => {
                                                        const checked = normalizedEventTypes().includes(opt.value);
                                                        return (
                                                            <button
                                                                key={opt.value}
                                                                type="button"
                                                                className="w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50"
                                                                onClick={() => {
                                                                    if (opt.value === "All") {
                                                                        setSelectedEventTypes(["All"]);
                                                                        return;
                                                                    }
                                                                    setSelectedEventTypes((prev) => {
                                                                        const current = Array.isArray(prev) ? prev : [];
                                                                        const withoutAll = current.filter((v) => v !== "All");
                                                                        const exists = withoutAll.includes(opt.value);
                                                                        const next = exists
                                                                            ? withoutAll.filter((v) => v !== opt.value)
                                                                            : [...withoutAll, opt.value];
                                                                        return next.length === 0 ? ["All"] : next;
                                                                    });
                                                                }}
                                                            >
                                                                <input type="checkbox" checked={checked} readOnly />
                                                                <span>{opt.label}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="col-span-2">
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Time Range</label>
                                            <select
                                                value={timeRangePreset}
                                                onChange={(e) => {
                                                    const v = e.target.value;
                                                    setTimeRangePreset(v);
                                                    if (v !== "custom") {
                                                        applyTimePreset(v);
                                                    }
                                                }}
                                                className="w-full border rounded-lg px-2 py-1.5 text-sm bg-white/80"
                                            >
                                                <option value="last_1_hour">Last 1 hour</option>
                                                <option value="last_12_hours">Last 12 hours</option>
                                                <option value="1_day">Last 1 day</option>
                                                <option value="7_days">Last 7 days</option>
                                                <option value="1_month">Last 1 month</option>
                                                <option value="3_months">Last 3 months</option>
                                                <option value="6_months">Last 6 months</option>
                                                <option value="1_year">Last 1 year</option>
                                                <option value="custom">Custom (From/To)</option>
                                            </select>
                                        </div>

                                        {timeRangePreset === "custom" ? (
                                            <>
                                                <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">From</label>
                                                    <input
                                                        type="datetime-local"
                                                        value={fromLocal}
                                                        onChange={(e) => setFromLocal(e.target.value)}
                                                        className="w-full border rounded-lg px-2 py-1.5 text-sm bg-white/80"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">To</label>
                                                    <input
                                                        type="datetime-local"
                                                        value={toLocal}
                                                        onChange={(e) => setToLocal(e.target.value)}
                                                        className="w-full border rounded-lg px-2 py-1.5 text-sm bg-white/80"
                                                    />
                                                </div>
                                            </>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => fetchHeatmapEvents()}
                                        disabled={heatmapLoading}
                                        className={`rounded-lg px-3 py-1.5 text-sm font-medium text-white bg-gray-900 ${heatmapLoading ? "opacity-60 cursor-not-allowed" : "hover:bg-gray-800"}`}
                                    >
                                        {heatmapLoading ? "Applying…" : "Apply"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleClearFilters}
                                        disabled={heatmapLoading}
                                        className={`rounded-lg px-3 py-1.5 text-sm font-medium border border-gray-300 bg-white/70 ${heatmapLoading ? "opacity-60 cursor-not-allowed" : "hover:bg-white"}`}
                                    >
                                        Clear
                                    </button>
                                </div>

                                {heatmapError ? (
                                    <div className="text-sm text-red-600">{heatmapError}</div>
                                ) : (
                                    <div className="text-xs text-gray-700">
                                        Events counted: <span className="font-semibold">{heatmapStats.events}</span> · Cameras matched: <span className="font-semibold">{heatmapStats.matchedCameras}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : null}

                {mode === "heatmap" && selectedHeatmapCamera ? (
                    <div className="absolute top-4 right-4 z-20 w-[420px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-8rem)] overflow-hidden rounded-xl border border-white/40 bg-white/70 backdrop-blur-md shadow-lg">
                        <div className="p-3 border-b border-white/40 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <div className="text-sm font-semibold text-gray-900 truncate">
                                    {selectedHeatmapCamera.device_name || "Camera"}
                                </div>
                                <div className="text-xs text-gray-600 truncate">
                                    IP: {selectedHeatmapCamera.ip_address || "—"}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedHeatmapCamera(null)}
                                className="shrink-0 rounded-md px-2 py-1 text-sm text-gray-700 hover:bg-white/70"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-3 overflow-auto max-h-[calc(100vh-12rem)]">
                            {(() => {
                                const eventsForCam = getHeatmapEventsForCamera(selectedHeatmapCamera.ip_address);
                                const summary = getHeatmapEventSummary(eventsForCam);
                                const recent = [...eventsForCam]
                                    .slice(-50)
                                    .reverse();

                                return (
                                    <>
                                        <div className="grid grid-cols-4 gap-2">
                                            <div className="rounded-lg bg-white/70 border border-white/60 p-2">
                                                <div className="text-[10px] text-gray-600">Total</div>
                                                <div className="text-sm font-semibold text-gray-900">{summary.total}</div>
                                            </div>
                                            <div className="rounded-lg bg-white/70 border border-white/60 p-2">
                                                <div className="text-[10px] text-gray-600">VIDS</div>
                                                <div className="text-sm font-semibold text-gray-900">{summary.vids}</div>
                                            </div>
                                            <div className="rounded-lg bg-white/70 border border-white/60 p-2">
                                                <div className="text-[10px] text-gray-600">Motion</div>
                                                <div className="text-sm font-semibold text-gray-900">{summary.motion}</div>
                                            </div>
                                            <div className="rounded-lg bg-white/70 border border-white/60 p-2">
                                                <div className="text-[10px] text-gray-600">Video Loss</div>
                                                <div className="text-sm font-semibold text-gray-900">{summary.videoLoss}</div>
                                            </div>
                                        </div>

                                        <div className="mt-4">
                                            <div className="text-xs font-semibold text-gray-900 mb-2">Charts</div>

                                            <div className="rounded-lg bg-white/60 border border-white/60 p-3">
                                                <div className="text-[11px] text-gray-700 mb-2">Event types</div>
                                                {(() => {
                                                    const maxVal = Math.max(1, summary.vids, summary.motion, summary.videoLoss);
                                                    const items = [
                                                        { label: "VIDS", value: summary.vids, cls: "bg-gray-900/80" },
                                                        { label: "Motion", value: summary.motion, cls: "bg-gray-700/80" },
                                                        { label: "Video Loss", value: summary.videoLoss, cls: "bg-gray-500/80" },
                                                    ];

                                                    return (
                                                        <div className="space-y-2">
                                                            {items.map((it) => (
                                                                <div key={it.label} className="flex items-center gap-2">
                                                                    <div className="w-20 text-xs text-gray-700">{it.label}</div>
                                                                    <div className="flex-1 h-2 rounded bg-gray-200/70 overflow-hidden">
                                                                        <div
                                                                            className={`h-full ${it.cls}`}
                                                                            style={{ width: `${(it.value / maxVal) * 100}%` }}
                                                                        />
                                                                    </div>
                                                                    <div className="w-8 text-xs text-gray-700 text-right">{it.value}</div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    );
                                                })()}
                                            </div>

                                            <div className="mt-3 rounded-lg bg-white/60 border border-white/60 p-3">
                                                {(() => {
                                                    const range = selectedRange();
                                                    const tl = buildHeatmapTimeline(eventsForCam, range);
                                                    const bars = tl.buckets.slice(-40);
                                                    const maxVal = Math.max(1, tl.max);
                                                    return (
                                                        <>
                                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                                <div className="text-[11px] text-gray-700">Events over time</div>
                                                                <div className="text-[10px] text-gray-600">Bucket: {tl.unit}</div>
                                                            </div>
                                                            {bars.length === 0 ? (
                                                                <div className="text-sm text-gray-600">No timestamped events to chart.</div>
                                                            ) : (
                                                                <div
                                                                    className="grid items-end gap-[2px]"
                                                                    style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))`, height: 64 }}
                                                                >
                                                                    {bars.map((b, i) => (
                                                                        <div
                                                                            key={`${b.label}-${i}`}
                                                                            title={`${b.label}: ${b.count}`}
                                                                            className="rounded-sm bg-gray-900/50"
                                                                            style={{ height: `${Math.max(2, (b.count / maxVal) * 64)}px` }}
                                                                        />
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        </div>

                                        <div className="mt-3">
                                            <div className="text-xs font-semibold text-gray-900 mb-2">Recent events</div>
                                            {recent.length === 0 ? (
                                                <div className="text-sm text-gray-600">No events for this camera in the selected range.</div>
                                            ) : (
                                                <div className="space-y-2">
                                                    {recent.slice(0, 20).map((e, idx) => (
                                                        <div key={`${e.source}-${idx}`} className="rounded-lg bg-white/60 border border-white/60 px-3 py-2">
                                                            <div className="flex items-center justify-between gap-3">
                                                                <div className="text-sm font-semibold text-gray-900">{e.source}</div>
                                                                <div className="text-xs text-gray-600 truncate">{String(e.timestamp || "")}</div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                ) : null}
            </div>

            {activeLive && mode !== "heatmap" ? (
                <LiveStreamPopup url={activeLive.url} title={activeLive.title} onClose={closeLiveModal} />
            ) : null}
        </>
    );
}

export default India2;
