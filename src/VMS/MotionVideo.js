import React, { useRef } from "react";
import Navbar from "../Components/Navbar";
import axios from "axios";
import { useState } from "react";
import { useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Link } from "react-router-dom";
import { FaChevronDown, FaVideo } from "react-icons/fa";
import {
  faArrowLeft,
  faCamera,
  faCameraRetro,
  faDownload,
  faImagePortrait,
  faImages,
  faVideoCamera,
} from "@fortawesome/free-solid-svg-icons";
// import { setCurrentTime } from "react-html5video";
export default function MotionVideo() {
  const [isActive, setIsActive] = useState(false);
  const [isAlsoActive, setIsAlsoActive] = useState(false);
  const [expand, setExpand] = useState(-1);
  const [groups, setGroups] = useState([]);
  const [snapList, setSnapList] = useState([]);
  const [clipList, setClipList] = useState([]);

  const [snapshotActive, setSnapshotActive] = useState(true);
  const [clipsActive, setClipsActive] = useState(true);
  // const [currentCam, setCurrentcam] = useState('')
  var currentCam = useRef("");
  console.log("currentCam", currentCam);

  const apiUrl = localStorage.getItem("api");

  const nodeApi = localStorage.getItem("api_node");

  var map = new Map();
  map.set("01", "Jan");
  map.set("02", "Feb");
  map.set("03", "Mar");
  map.set("04", "Apr");
  map.set("05", "May");
  map.set("06", "Jun");
  map.set("07", "Jul");
  map.set("08", "Aug");
  map.set("09", "Sep");
  map.set("10", "Oct");
  map.set("11", "Nov");
  map.set("12", "Dec");

  const handleClick = (event) => {
    // 👇️ toggle isActive state on click
    setIsActive((current) => !current);
  };

  async function getCamerasList() {
    try {
      const groupData = await axios
        .get(apiUrl + "camera_group_list/")
        .catch((res) => {
          console.log(res);
        });
      setGroups(groupData.data);
      console.log(groupData.data);
      // axios.get(nodeApi + 'Snapshots').then(res=>{
      //     console.log(res.data)
      //     setSnapList(res.data)
      // }).catch(err=>console.log(err))
    } catch (e) {
      console.log(e);
    }
  }

  async function getSnapList() {
    try {
      axios
        .get(nodeApi + "MotionDetection/" + currentCam.current + "/Images")
        .then((res) => {
          console.log(res.data);
          setSnapList(res.data);
        })
        .catch((err) => console.log(err));
    } catch (e) {
      setSnapList([]);
      console.log(e);
    }
  }

  async function getClipList() {
    try {
      axios
        .get(nodeApi + "MotionDetection/" + currentCam.current + "/Videos")
        .then((res) => {
          console.log(res.data);
          if (res.data.length >= 1) setClipList(res.data);
          else setClipList([]);
        })
        .catch((err) => console.log(err));
    } catch (e) {
      console.log(e);
      setClipList([]);
    }
  }

  useEffect(() => {
    getCamerasList();
  }, []);

  async function playVideo(e) {
    const video = document.getElementById("clip");
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.setAttribute(
      "src",
      nodeApi + "MotionDetection/" + currentCam.current + "/Videos/" + e
    );
    video.load();
    video.addEventListener("canplay", () => {
      video.play();
    });
  }

  async function playImage(e) {
    console.log(nodeApi + "Snapshots/" + currentCam.current + "/" + e);
    const image = (document.getElementById("snap-img").src =
      nodeApi + "Snapshots/" + currentCam.current + "/" + e);
  }

  const downloads = (url, name) => {
    const a = document.createElement("a");

    if (snapshotActive) {
      url = document.getElementById("snap-img").src;
      if (url !== process.env.PUBLIC_URL + "vid-load.png") {
        console.log(url);
        a.click();
      } else return;
    } else if (clipsActive) {
      const video = document.getElementById("clip");
      url = video.currentSrc;
      a.click();
    } else return;

    fetch(url)
      .then((response) => response.blob())
      .then((blob) => {
        const blobURL = URL.createObjectURL(blob);
        //  const a = document.createElement("a");s
        a.href = blobURL;
        a.style = "display: none";
        a.download = "download";
        //  if (name && name.length) a.download = name;
        document.body.appendChild(a);
        a.click();
      })
      .catch((err) => console.log(err));
  };

  return (
    <>
      <Navbar />
      <div className="w-full flex justify-between text-left bg-gray-700">
        <button
          onClick={() => setIsActive((current) => !current)}
          className="mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-sm px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          type="button"
          data-drawer-target="drawer-navigation"
          data-drawer-show="drawer-navigation"
          aria-controls="drawer-navigation"
        >
          Select Cameras <FontAwesomeIcon className="ml-1" icon={faCamera} />
        </button>

        {/* <button onClick={() => { setSnapshotActive(true); setIsAlsoActive(true); setClipsActive(false) }} className="mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-sm px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800" type="button" data-drawer-target="drawer-right" data-drawer-hide="drawer-right-2" data-drawer-show="drawer-right" data-drawer-placement="right" aria-controls="drawer-right">
                    Snapshots <FontAwesomeIcon className='ml-1' icon={faImages} />
                </button> */}
        <button
          onClick={() => {
            setIsAlsoActive(true);
            setSnapshotActive(false);
          }}
          className="mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-sm px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800"
          type="button"
          data-drawer-target="drawer-right-2"
          data-drawer-hide="drawer-right"
          data-drawer-show="drawer-right-2"
          data-drawer-placement="right"
          aria-controls="drawer-right-2"
        >
          Clips <FontAwesomeIcon className="ml-1" icon={faVideoCamera} />
        </button>
        {/* <button onClick={() => { downloads() }} className="mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-sm px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800" type="button">
                    Download <FontAwesomeIcon className='ml-1' icon={faDownload} />
                </button> */}
      </div>
      <div
        id="drawer-navigation"
        className="fixed left-0 z-40 w-64 liveSideBar p-4 overflow-y-auto transition-transform -translate-x-full bg-gray-800"
        tabIndex="-1"
        aria-labelledby="drawer-navigation-label"
      >
        {/* <h5 id="drawer-navigation-label" className="text-base font-semibold uppercase text-gray-400">Menu</h5> */}
        <Link
          to="/AddGroup"
          className="text-base font-semibold uppercase text-gray-400"
        >
          Add Group +
        </Link>
        {/* <button onClick={handleAddGroup} id="drawer-group-add" className='text-base font-semibold uppercase text-gray-400'>Add Group +</button> */}
        <button
          onClick={() => handleClick()}
          type="button"
          data-drawer-hide="drawer-navigation"
          aria-controls="drawer-navigation"
          className="text-gray-400 bg-transparent rounded-lg text-sm p-1.5 absolute top-2.5 right-2.5 inline-flex items-center hover:bg-gray-600 hover:text-white"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <span className="sr-only">Close menu</span>
        </button>
        <div className="py-4 overflow-y-auto">
          <ul className="space-y-2 font-medium mt-2">
            {groups.map((group, index) => {
              return (
                <li>
                  <ul className="space-y-2 text-white font-medium mt-2">
                    <div className="flex">
                      <span className="flex">
                        {group.group_name
                          ? group.group_name
                          : group.all_cameras_group}
                      </span>
                      <FaChevronDown
                        onClick={() => {
                          if (expand != index) setExpand(index);
                          else setExpand(-1);

                        }}
                        className="ml-1 mt-1"
                      />
                    </div>

                    {expand == index &&
                      (group.camera_groups
                        ? group.camera_groups.map((device) => {
                          if (device.device_name)
                            return (
                              <li onClick={() => {
                                setExpand(index)
                              }}>
                                <a
                                  onClick={() => setExpand(index)}
                                  href="#"
                                  className="flex items-center p-2 rounded-lg text-white  hover:bg-gray-700"
                                >
                                  <FaVideo />
                                  <span
                                    onClick={(event) => {
                                      console.log(index);
                                      currentCam.current =
                                        event.target.innerText;
                                      getSnapList();


                                      getClipList();
                                      // setCurrentCam()
                                    }}
                                    className="w-full ml-3"
                                  >
                                    {device.device_name}
                                  </span>
                                </a>
                              </li>
                            );
                          else return;
                        })
                        : group.all_cameras.map((device) => {
                          if (device.device_name)
                            return (
                              <li onClick={() => setExpand(index)}>
                                <a
                                  onClick={() => setExpand(index)}
                                  href="#"
                                  className={`${currentCam.current == device.device_name && "bg-gray-700"} flex items-center p-2 rounded-lg text-white hover:bg-gray-700`}
                                >
                                  <FaVideo />
                                  <span
                                    onClick={(event) => {
                                      console.log(index);
                                      currentCam.current =
                                        event.target.innerText;
                                      getSnapList();
                                      getClipList();
                                    }}
                                    className={`w-full ml-3 `}
                                  >
                                    {device.device_name}
                                  </span>
                                </a>
                              </li>
                            );
                          else return;
                        }))}
                  </ul>
                </li>
              );
            })}
            {/* {
              cameraList.map(camera => {
                return (
                  <li draggable="true" onDragStart={(ev) => dragStartHandle(ev)}>
                    <a href="#" className="flex items-center p-2 rounded-lg text-white hover:bg-gray-700">
                      <FaVideo />
                      <span onClick={(event) => addVideo(event)} className="w-full ml-3">{camera}</span>
                    </a>
                  </li>
                )
              })
            } */}
          </ul>
        </div >
      </div >
      <div
        id="vid-box"
        className={
          "h-full" +
          (isActive ? " sm:ml-64" : " ") +
          (isAlsoActive ? " sm:mr-64" : " ")
        }
      >
        {clipsActive ? (
          <div className="rounded-lg border-gray-700">
            <div className={"flexing"}>
              <div className="fb-100">
                <video
                  controls
                  autoPlay
                  id="clip"
                  poster={process.env.PUBLIC_URL + "vid-load.png"}
                  className="vid"
                ></video>
              </div>
            </div>
          </div>
        ) : null}
        {/* {
                    snapshotActive ?
                        <div className="rounded-lg border-gray-700">
                            <div className={"flexing"}>
                                <div className="fb-100">
                                    <img id='snap-img' className='vid' src={process.env.PUBLIC_URL + 'vid-load.png'}></img>
                                </div>
                            </div>
                        </div>
                        :
                        null

                } */}
      </div>

      {/* <div id="drawer-right" className="fixed top-12 right-0 z-40 w-64 h-screen p-4 overflow-y-auto transition-transform translate-x-full bg-gray-800" tabindex="-1" aria-labelledby="drawer-right-label">
                <h2 id="drawer-right-label" className="inline-flex items-center mb-4 font-semibold text-gray-400">
                    Snapshots</h2>

                <div className='left-12 flex flex-col'>
                    <div className="inline-flex items-center text-center mb-4 font-semibold text-gray-400">Selected Camera: {currentCam.current}</div>
                </div>
                <button onClick={() => { setIsAlsoActive(false) }} type="button" data-drawer-hide="drawer-right" aria-controls="drawer-right" className="text-gray-400 bg-transparent rounded-lg text-sm w-8 h-8 absolute top-2.5 end-2.5 inline-flex items-center justify-center hover:bg-gray-600 hover:text-blue-500" >
                    <svg className="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
                        <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6" />
                    </svg>
                    <span className="sr-only">Close menu</span>
                </button>
                <ul className="space-y-2 text-white font-medium mt-2">
                    {snapList.length >= 1 ? snapList.map(snap => {
                        return (
                            <li >
                                <a className="flex items-center p-2 rounded-lg text-white hover:bg-gray-700">
                                    <FaVideo />
                                    <span onClick={(e) => { playImage(snap) }} className="w-full ml-3">
                                    {
                                        snap.substring(6, 8)+
                                        ' '+map.get(snap.substring(4, 6))+
                                        ' '+snap.substring(0, 4)+
                                            ' '+(parseInt(snap.substring(8, 10))+5)%24+
                                            ':'+(parseInt(snap.substring(10, 12))+30)%60+
                                            ':'+snap.substring(12, 14)
                                        // snap
                                    }
                                        </span>
                                </a>
                            </li>
                        )
                    }) : null}
                </ul>

            </div> */}

      <div
        id="drawer-right-2"
        className="fixed liveSideBar right-0 z-40 w-64 p-4 overflow-y-auto transition-transform translate-x-full bg-gray-800"
        tabindex="-1"
        aria-labelledby="drawer-right-label-2"
      >
        <h2
          id="drawer-right-label-2"
          className="inline-flex items-center mb-4 font-semibold text-gray-400"
        >
          Clips
        </h2>

        <div className="left-12 flex flex-col">
          <div className="inline-flex items-center text-center mb-4 font-semibold text-gray-400">
            Selected Camera: {currentCam.current}
          </div>
        </div>
        <button
          onClick={() => {
            setIsAlsoActive(false);
          }}
          type="button"
          data-drawer-hide="drawer-right-2"
          aria-controls="drawer-right-2"
          className="text-gray-400 bg-transparent rounded-lg text-sm w-8 h-8 absolute top-2.5 end-2.5 inline-flex items-center justify-center hover:bg-gray-600 hover:text-blue-500"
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
        </button>
        <ul className="space-y-2 text-white font-medium mt-2">
          {clipList.length >= 1
            ? clipList.map((clip) => {
              return clip.length == 19 ? (
                <li>
                  <a className="flex items-center p-2 rounded-lg text-white hover:bg-gray-700">
                    <FaVideo />
                    <span
                      onClick={(e) => {
                        playVideo(clip);
                      }}
                      className="w-full ml-3"
                    >
                      {
                        // clip.length==19?
                        clip.substring(6, 8) +
                        " " +
                        map.get(clip.substring(4, 6)) +
                        " " +
                        clip.substring(0, 4) +
                        " " +
                        clip.substring(9, 11) +
                        ":" +
                        clip.substring(11, 13) +
                        ":" +
                        clip.substring(13, 15)
                        // :null
                        // clip
                        // snap
                      }
                    </span>
                  </a>
                </li>
              ) : null;
            })
            : null}
        </ul>
      </div>
    </>
  );
}
