import React, { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import axios from "axios";
// import { useNavigate } from "react-router-dom";
import "mapbox-gl/dist/mapbox-gl.css";
import "./India.css";
import Mpegts from "mpegts.js";
// import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
// import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";

function India() {
  const apiUrl = localStorage.getItem("api");
  const wsUrl = localStorage.getItem("ws");
  const hlsArr = useRef([]);
  const [clsname, setClsname] = useState(
    "fa fa-ell mapboxgl-ctrl mapboxgl-ctrl-group-button"
  );
  const [bell, setBell] = useState(false);
  const [mapStyle, setMapStyle] = useState(
    "mapbox://styles/mapbox/streets-v12"
  ); // Initial style
  // const [liveStreamUrl, setLiveStreamUrl] = useState("");
  // const [showLiveStream, setShowLiveStream] = useState(false);
  // const navigate = useNavigate();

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

  function handleBell() {
    setBell(!bell);
    setClsname(() =>
      bell
        ? "fa fa-bell mapboxgl-ctrl mapboxgl-ctrl-group-button"
        : "fa fa-bell-slash mapboxgl-ctrl mapboxgl-ctrl-group-button"
    );
  }

  async function createHLS(url, vid, i) {
    try {
      var player = Mpegts.createPlayer(
        {
          type: "mpegts",
          isLive: true,
          url: url,
          hasAudio: false,
        },
        config
      );
      player.attachMediaElement(vid);
      player.on("error", (err) => {
        console.log(err);
      });
      player.load();
      hlsArr.current[i] = {
        hls: player,
        url: url,
        video: vid,
      };
    } catch (e) {
      console.log(e);
    }
  }

  class HelloWorldControl {
    onAdd(map) {
      this._map = map;
      this._container = document.createElement("button");
      this._container.addEventListener("click", () => {
        handleBell();
      });
      this._container.className = clsname;
      return this._container;
    }

    onRemove() {
      this._container.parentNode.removeChild(this._container);
      this._map = undefined;
    }
  }

  // let markerList = [];
  // let incidcount = 0;
  // let size = 0;
  // let counter = 1;
  let geojson;
  // let result1;
  // let result2;
  // let geo;
  // let click = 0;

  useEffect(() => {
    mapboxgl.accessToken =
      "pk.eyJ1IjoiaGltYW5zaHVnYXJnMTIzIiwiYSI6ImNsZjlrNDJuaDJncHQ0MnBqcXo4NGY4YmMifQ.T_6vLfl8EKQHLAvbugfiQg";

    const indiaBounds = [
      [68.116667, 6.554607], // Southwest coordinates
      [97.402561, 35.674545], // Northeast coordinates
    ];

    const map = new mapboxgl.Map({
      container: "map",
      center: [20.9629, 78.5937],
      zoom: 6,
      style: mapStyle,
      maxBounds: indiaBounds,
      minZoom: 6,
      maxZoom: 18,
    });

    map.addControl(new mapboxgl.NavigationControl());
    map.addControl(
      new mapboxgl.FullscreenControl({
        container: document.querySelector("map"),
      })
    );
    map.addControl(new HelloWorldControl());
    map.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true,
        },
        trackUserLocation: true,
        showAccuracyCircle: true,
      })
    );

    axios
      .get(apiUrl + `equipments/`)
      .then((res) => {
        geojson = res.data;
        console.log("Fetched video device data:", geojson);

        let totalLat = 0;
        let totalLng = 0;
        const count = geojson.length;
        let i = 0;
        for (const feature of geojson) {
          const el = document.createElement("div");
          const video = document.createElement("video");
          const h3 = document.createElement("h3");
          h3.innerText = feature.device_name;
          const p = document.createElement("p");
          p.innerText = feature.ip_address;
          const button = document.createElement("button");
          button.innerText = "Play Live";
          button.style.backgroundColor = "green";
          button.style.color = "white";
          button.style.borderRadius = "10px";
          button.style.padding = "4px";

          video.controls = false;
          video.autoplay = true;
          video.classList.toggle("hidden");
          el.appendChild(video);
          el.appendChild(h3);
          el.appendChild(p);
          el.appendChild(button);
          el.style.backgroundSize = "100%";

          button.addEventListener("click", () => {
            if (hlsArr.current[i]) {
              try {
                hlsArr.current[i].hls.detachMediaElement();
                hlsArr.current[i].hls.destroy();
                hlsArr.current[i].video.classList.toggle("hidden");
              } catch (e) {
                console.log(e);
              }
            }
            let videos = el.childNodes[0];
            videos.classList.toggle("hidden");

            let url = wsUrl + "stream" + (parseInt(feature.device_id) % 5) + "/" + feature.device_name;
            createHLS(url, videos, i);
            el.style.width = "100%";
            el.style.height = "100%";
          });

          const markerElement = document.createElement("div");
          const icon = document.createElement("img");
          icon.src = "/gps.png"; // Static image located in the public folder
          icon.style.width = "45px"; // Set the desired width
          icon.style.color = "red";
          icon.style.height = "45px"; // Set the desired height
          markerElement.appendChild(icon);

          // Add the marker to the map with the static image icon
          new mapboxgl.Marker({
            element: markerElement, // Use the image element as the marker
          })
            .setLngLat([feature.longitude, feature.latitude])
            .setPopup(
              new mapboxgl.Popup({ offset: 25, maxWidth: "none" })
                .setDOMContent(el)
                .on("close", () => {
                  if (hlsArr.current[i]) {
                    try {
                      hlsArr.current[i].hls.detachMediaElement();
                      hlsArr.current[i].hls.destroy();
                      hlsArr.current[i].video.classList.toggle("hidden");
                    } catch (e) {
                      console.log(e);
                    }
                  }
                })
            )
            .addTo(map);

          totalLat += feature.latitude;
          totalLng += feature.longitude;
          i++;
        }

        const meanLat = totalLat / count;
        const meanLng = totalLng / count;

        map.flyTo({
          center: [meanLng, meanLat],
          zoom: 9,
          essential: true,
        });
      })
      .catch((err) => {
        console.log(err);
      });
  }, [mapStyle]);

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

export default India;
