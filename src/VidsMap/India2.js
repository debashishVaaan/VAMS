import React, { useEffect, useRef, useState, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import axios from "axios";
import "mapbox-gl/dist/mapbox-gl.css";
import "./India.css";
import Mpegts from "mpegts.js";

function India2() {
    const apiUrl = localStorage.getItem("api");
    const wsUrl = localStorage.getItem("ws");
    const mapRef = useRef(null);
    const markersRef = useRef(new Map()); // deviceId -> { marker, element, video, hls, expanded }
    const geojsonRef = useRef([]);
    const expandedCameraRef = useRef(null);

    const [mapStyle, setMapStyle] = useState(
        "mapbox://styles/mapbox/streets-v12"
    );

    const MAX_SIMULTANEOUS_STREAMS = 10;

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

    const startStream = useCallback((feature) => {
        const markerData = markersRef.current.get(feature.device_id);
        if (!markerData || markerData.hls) return;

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
        if (!map || geojsonRef.current.length === 0) return;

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
    }, [calculateDistance, destroyHLS, startStream]);

    const toggleExpanded = useCallback((deviceId) => {
        const markerData = markersRef.current.get(deviceId);
        if (!markerData) return;

        if (expandedCameraRef.current && expandedCameraRef.current !== deviceId) {
            const prevMarkerData = markersRef.current.get(expandedCameraRef.current);
            if (prevMarkerData && prevMarkerData.markerElement) {
                prevMarkerData.markerElement.classList.remove('expanded');
                prevMarkerData.markerElement.classList.add('thumbnail');
                prevMarkerData.expanded = false;
            }
        }

        const targetElement = markerData.markerElement || markerData.element;

        if (markerData.expanded) {
            targetElement.classList.remove('expanded');
            targetElement.classList.add('thumbnail');
            markerData.expanded = false;
            expandedCameraRef.current = null;
        } else {
            targetElement.classList.remove('thumbnail');
            targetElement.classList.add('expanded');
            markerData.expanded = true;
            expandedCameraRef.current = deviceId;
        }
    }, []);

    const createVideoMarker = useCallback((feature) => {
        // Wrapper container - this is what Mapbox positions at the coordinate
        const wrapper = document.createElement("div");
        wrapper.className = "video-marker-wrapper";

        // The actual video marker - positioned relative to wrapper center
        const markerElement = document.createElement("div");
        markerElement.className = "video-marker thumbnail";

        const video = document.createElement("video");
        video.autoplay = true;
        video.muted = true;
        video.controls = false;
        video.playsInline = true;
        markerElement.appendChild(video);

        const overlay = document.createElement("div");
        overlay.className = "marker-overlay";

        const liveIndicator = document.createElement("div");
        liveIndicator.className = "live-indicator";
        overlay.appendChild(liveIndicator);

        const label = document.createElement("span");
        label.className = "marker-label";
        label.textContent = feature.device_name;
        overlay.appendChild(label);

        markerElement.appendChild(overlay);

        const closeBtn = document.createElement("button");
        closeBtn.className = "close-btn";
        closeBtn.innerHTML = "×";
        closeBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleExpanded(feature.device_id);
        });
        markerElement.appendChild(closeBtn);

        markerElement.addEventListener("click", (e) => {
            if (e.target === closeBtn) return;
            toggleExpanded(feature.device_id);
        });

        wrapper.appendChild(markerElement);

        return { element: wrapper, video, markerElement };
    }, [toggleExpanded]);

    const debounce = (func, wait) => {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func(...args), wait);
        };
    };

    useEffect(() => {
        mapboxgl.accessToken =
            "pk.eyJ1IjoiaGltYW5zaHVnYXJnMTIzIiwiYSI6ImNsZjlrNDJuaDJncHQ0MnBqcXo4NGY4YmMifQ.T_6vLfl8EKQHLAvbugfiQg";

        const indiaBounds = [
            [68.116667, 6.554607],
            [97.402561, 35.674545],
        ];

        const map = new mapboxgl.Map({
            container: "map",
            center: [20.9629, 78.5937],
            zoom: 6,
            style: mapStyle,
            // maxBounds: indiaBounds,
            minZoom: 6,
            maxZoom: 18,
        });

        mapRef.current = map;

        map.addControl(new mapboxgl.NavigationControl());
        map.addControl(
            new mapboxgl.FullscreenControl({
                container: document.querySelector("map"),
            })
        );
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

        axios
            .get(apiUrl + `vids/`)
            .then((res) => {
                const geojson = res.data;
                geojsonRef.current = geojson;

                let totalLat = 0;
                let totalLng = 0;
                const count = geojson.length;

                for (const feature of geojson) {
                    const { element, video, markerElement } = createVideoMarker(feature);

                    const marker = new mapboxgl.Marker({
                        element: element,
                        anchor: 'center',
                        draggable: false
                    })
                        .setLngLat([feature.longitude, feature.latitude])
                        .addTo(map);

                    markersRef.current.set(feature.device_id, {
                        marker,
                        element,
                        markerElement,  // Store the inner marker element for class changes
                        video,
                        hls: null,
                        expanded: false,
                        feature
                    });

                    totalLat += feature.latitude;
                    totalLng += feature.longitude;
                }

                const meanLat = totalLat / count;
                const meanLng = totalLng / count;

                map.flyTo({
                    center: [meanLng, meanLat],
                    zoom: 9,
                    essential: true,
                });

                map.once('moveend', () => {
                    updateVisibleCameras();
                });
            })
            .catch((err) => {
                console.log(err);
            });

        map.on('moveend', debouncedUpdate);
        map.on('zoomend', debouncedUpdate);

        return () => {
            markersRef.current.forEach((markerData, deviceId) => {
                if (markerData.hls) {
                    try {
                        markerData.hls.pause();
                        markerData.hls.unload();
                        markerData.hls.detachMediaElement();
                        markerData.hls.destroy();
                    } catch (e) {
                        console.log(e);
                    }
                }
                markerData.marker.remove();
            });
            markersRef.current.clear();

            map.off('moveend', debouncedUpdate);
            map.off('zoomend', debouncedUpdate);
            map.remove();
        };
    }, [mapStyle, createVideoMarker, updateVisibleCameras]);

    return (
        <>
            <div id="map-container">
                <div id="map" style={{ width: "100%" }}></div>
                <select
                    onChange={(e) => setMapStyle(e.target.value)}
                    className="style-dropdown"
                >
                    <option
                        className="select-items"
                        value="mapbox://styles/mapbox/streets-v12"
                    >
                        streets
                    </option>
                    <option value="mapbox://styles/mapbox/outdoors-v12">outdoors</option>
                    <option value="mapbox://styles/mapbox/light-v11">light</option>
                    <option value="mapbox://styles/mapbox/dark-v11">dark</option>
                    <option value="mapbox://styles/mapbox/satellite-v9">satellite</option>
                    <option value="mapbox://styles/mapbox/satellite-streets-v12">
                        satellite streets
                    </option>
                    <option value="mapbox://styles/mapbox/navigation-day-v1">
                        navigation day
                    </option>
                    <option value="mapbox://styles/mapbox/navigation-night-v1">
                        navigation night
                    </option>
                </select>
            </div>
        </>
    );
}

export default India2;
