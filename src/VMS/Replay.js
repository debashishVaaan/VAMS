import React, { useRef } from "react";
import "../App.css";
import { useEffect } from "react";
import { useCallback } from "react";
import {
  FaExpand,
  FaStepBackward,
  FaStepForward,
  FaVideo,
} from "react-icons/fa";
import { useState } from "react";
import axios from "axios";
import { FaFastForward, FaFastBackward, FaPlay, FaPause } from "react-icons/fa";
import { logActivity } from "../logActivity";
import {
  FaArrowDown,
  FaCamera,
  FaChevronDown,
  FaMoon,
  FaSun,
} from "react-icons/fa";
import { faTh } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./custom-calendar.css";
import ArchiveModal from './ArchiveModal'
import {
  faArrowLeft,
  faArrowRight,
  faCamera,
  faRectangleXmark,
  faSpinner,
  faSquare,
  faStepBackward,
  faStepForward,
  faTableCellsLarge,
} from "@fortawesome/free-solid-svg-icons";
import { faTableCells } from "@fortawesome/free-solid-svg-icons";
import Navbar from "../Components/Navbar";
import { MdDeleteForever } from "react-icons/md";
import Calendar from "react-calendar";
import { usePermission } from "../PermissionContext";
import PermissionRequestModal from "../Components/PermissionRequestModal";
import { toast } from "react-toastify";

export default function Replay() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedDate2, setSelectedDate2] = useState(new Date());

  const { hasPermission } = usePermission();
  const [permModalOpen, setPermModalOpen] = useState(false);
  const permModuleRef = useRef(null);
  const permActivityRef = useRef(null);
  const permActionRef = useRef(null);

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

  const handlePermResult = (res) => {
    if (res && res.granted) {
      try {
        permActionRef.current && permActionRef.current();
      } catch (e) {
        console.error('permission action failed', e);
      }
    }
    permActionRef.current = null;
    setPermModalOpen(false);
  };

  const [showDropdown, setShowDropdown] = useState();

  const mode = localStorage.getItem("darkMode");
  const [darkMode, setDarkMode] = useState(mode);
  const [recordingDates, setRecordingDates] = useState([]);

  const apiUrl = localStorage.getItem("api_node");
  const apiDjango = localStorage.getItem("api");

  let set = useRef(new Set());

  const [datetime, setDatetime] = useState("");
  const [exportDate, setExportDate] = useState("");
  const [exportStart, setExportStart] = useState("");
  const [tag, setTag] = useState("Default");
  const [exportEnd, setExportEnd] = useState("");
  const [currentCount, setCurrentCount] = useState(0);

  // const [gamepad, setGamepad] = useState(null);

  // const [bookmarkFlag, setBookmarFlag] = useState(false)

  const [cameraList, setCameraList] = useState([]);
  const [flag, setFlag] = useState(false);
  const [cameraName, setCameraName] = useState("");
  const [videoList, setVideoList] = useState([]);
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

  //   const [videoList1, setVideoList1] = useState([])
  //   const [videoList2, setVideoList2] = useState([])
  //   const [videoList3, setVideoList3] = useState([])
  //   const [videoList4, setVideoList4] = useState([])
  let currvid = 0;

  const handleClick = (event) => {
    // 👇️ toggle isActive state on click
    setIsActive((current) => !current);
  };

  const handleDateChange = (date) => {
    console.log(date);
    setSelectedDate(date);
    setExportDate(date);
    filterbyDate(date);
    console.log("Selected date:", date);
  };

  const handleDateChange2 = (date) => {
    // const selectedDate = new Date(e.target.value)
    // setDatetime(selectedDate)
    setSelectedDate(date);
  };
  var map = new Map();
  map.set(1, "Jan");
  map.set(2, "Feb");
  map.set(3, "Mar");
  map.set(4, "Apr");
  map.set(5, "May");
  map.set(6, "Jun");
  map.set(7, "Jul");
  map.set(8, "Aug");
  map.set(9, "Sep");
  map.set(10, "Oct");
  map.set(11, "Nov");
  map.set(12, "Dec");

  async function getCamerasList() {
    try {
      const groupData = await axios
        .get(apiDjango + "camera_group_list/")
        .catch((res) => {
          console.log(res);
        });

      setCameraList(() => {
        let retlist = [];
        try {
          groupData.data.map((group) => {
            if (group.all_cameras_group) {
              group.all_cameras.map((device) => {
                retlist.push(device.device_name);
              });
            }
          });
        } catch (e) {
          console.log(e);
        }
        return retlist;
      });
      console.log("List is" + cameraList);
      // setGroups(groupData.data)
      console.log(groupData.data);
    } catch (e) {
      console.log(e);
    }
    // const data = await axios.get('http://127.0.0.1:8080/Recordings')
    // const data = axios.get(apiUrl+'Recordings/').then((res) => {

    //     console.log(res)
    //     setCameraList(cameraList => {

    //         return [...res.data]
    //     })
    //     console.log('hi')
    //     console.log(cameraList)
    // }).catch(e=>{console.log(e)})
  }

  function dragStartHandle(ev) {
    // ev.preventDefault()
    const dd = ev.target.getElementsByTagName("span");
    // flagForVideoDrag = false
    // flagForGroupDrag = false
    ev.dataTransfer.setData("text", dd[0].innerText);
  }

  function dragOverHandler(ev) {
    ev.preventDefault();
  }

  function dropHandler(ev) {
    const camera = ev.dataTransfer.getData("text");
    let id = ev.target.id;
    let id_number = id[id.length - 1];
    console.log(camera + " " + id_number);
    setCameraName(camera);
    getVideoList(camera, parseInt(id_number) - 1);
  }

  function getVideoList(cameraName, count = videoCount) {
    logActivity("Replay viewed for camera: " + cameraName);
    // let url = 'http://127.0.0.1:8080/Recordings/' + cameraName
    let url = apiUrl + "Recordings/" + cameraName;                             // videos list
    let url2 = apiUrl + "Archive/" + cameraName;                 // bookmarks list
    const data = axios
      .get(url)
      .then((res) => {
        console.log("searched video list");
        // if (videoCount == 0 && videoList.length == 0) setVidsarr(() => { return res.data })
        // else if (videoCount == 3 && videoList.length != 0) setVidsarr(() => { return res.data })
        // else if (videoCount == 0) setVidsarr(() => { return res.data })
        // else if (videoCount == 1) setVidsarr(() => { return res.data })
        // else if (videoCount == 2) setVidsarr(() => { return res.data })

        const uniqueDates = [
          ...new Set(
            res.data.map((filename) => {
              // Extract date part from filename (e.g., '20241122T123000.mp4' -> '2024-11-22')
              const datePart = filename.substring(0, 8); // Extract '20241122'
              const day = datePart.substring(6, 8); // Extract '22'
              const month = datePart.substring(4, 6); // Extract '11'
              const year = datePart.substring(0, 4); // Extract '2024'
              return `${day}-${month}-${year}`; // Format to 'dd-mm-yyyy'
            })
          ),
        ];
        setRecordingDates((recordingDates) => {
          let temp = [...recordingDates];
          temp[count] = uniqueDates;
          return temp;
        }); // Dates used for marking on the calendar

        setVideoList(() => {
          return res.data;
        });
        let sorted = res.data.sort();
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
        // filterbyDate(Date.now())
        // console.log(res.data)
      })
      .catch((e) => {
        console.log(e);
      });

    axios.get(url2).then(res => {
      let sorted = res.data.sort();
      setBookmarkList((vidsarr) => {
        let temp = [...vidsarr];
        temp[count] = sorted;
        return temp;
      })
    }).catch((e) => {
      console.log(e)
    })
    // filterbyDate(document.getElementById("by-date"))/
    // console.log(data.data)
  }

  const filterbyDate = (date) => {
    // const search = document.getElementById('by-date-2')
    const query = convertDateToVideoName(date).split("T")[0].slice(0, 8);
    // let date = convertDateToVideoName(selectedDate)
    // console.log(date)
    // const query = selectedDate;
    // console.log(search.value)

    var updatedList = [...vidListsarr];
    // console.log(updatedList)
    // updatedList[videoCount] = updatedList[videoCount].filter((item) => {
    //     if ((item.split('T')[0].slice(0, 4) + '-' + item.split('T')[0].slice(4, 6) + '-' + item.split('T')[0].slice(6, 8))
    //         .toLowerCase().includes(query.toLowerCase()))
    //         return item;
    // })
    for (let i = 0; i < 4; i++) {
      if (updatedList[i]) {
        updatedList[i] = updatedList[i].filter((item) => {
          if (
            item
              .split("T")[0]
              .slice(0, 8)
              .toLowerCase()
              .includes(query.toLowerCase())
          )
            return item;
        });
      }
    }
    console.log(updatedList);
    setFilteredList(updatedList);
  };

  const clearSearch = () => {
    const search = document.getElementById("by-date-2");
    search.value = "";
    setFilteredList([...vidListsarr]);
  };

  useEffect(() => {
    getCamerasList();
    // getVideoList(cameraName);
  }, []);

  const [videoCount, setVideoCount] = useState(0);
  const [sidebarvids, setSidebarVids] = useState([[], [], [], []]);
  const [vidLoadArr, setVidLoadArr] = useState([
    false,
    false,
    false,
    false,
    false,
    false,
  ]);

  function playvideo(videoName, synchro = true, camera, count) {
    // if(synchro){
    //         for (let j = 0; j < ((grid + 1) * (grid + 1)); j++) {
    //             playvideo(videoName, false, document.getElementById('cen-'+(j+1)).innerText, j)
    //         }
    //         return
    // }
    // else{

    // }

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
    console.log("apiurl is " + apiUrl);
    video.load();
    video.addEventListener("canplay", () => {
      video.play();
    });

    // if (flag == true) {
    //     const video = document.getElementById('hls-' + parseInt(videoCount + 1))
    //     video.setAttribute('src', apiUrl+'Recordings/' + cameraName + '/' + videoName)
    //     console.log('apiurl is '+ apiUrl)
    //     video.load();
    //     video.addEventListener('canplay',()=>{
    //         video.play();
    //     })
    // }
    // // console.log("cameraname:" + cameraName)
    // // console.log(" videCount" + videoCount)
    // // console.log(videoName)
    // // const video = document.getElementById('hls-' + parseInt(videoCount + 1))
    // // video.pause();
    // // video.removeAttribute('src')
    // // video.load();
    // // video.setAttribute('src', 'http://127.0.0.1:8080/Recordings/' + cameraName + '/' + videoName)
    // // video.load();
    // // video.play();
    // else if (videoCount == 0) {
    //     // if (vidLoadArr[videoCount]) {
    //     //     console.log(videoName)
    //     //     const video = document.getElementById('hls-' + parseInt(6))
    //     //     video.pause();
    //     //     video.removeAttribute('src')
    //     //     video.load();
    //     //     video.setAttribute('src', 'http://127.0.0.1:8080/Recordings/' + cameraName + '/' + videoName)
    //     //     video.load();
    //     //     video.play();
    //     // }
    //     {
    //         // setVidLoadArr(vidLoadArr => {
    //         //     let tempArr = vidLoadArr;
    //         //     tempArr[videoCount] = true;
    //         //     return tempArr
    //         // })
    //         const video = document.getElementById('hls-' + parseInt(6))
    //         video.setAttribute('src', apiUrl+'Recordings/' + cameraName + '/' + videoName)
    //         video.load();
    //         video.addEventListener('canplay',()=>{
    //             video.play();
    //         })
    //     }
    // }
    // // else if (vidLoadArr[videoCount]) {
    // //     console.log(videoName)
    // //     const video = document.getElementById('hls-' + parseInt(videoCount+1))
    // //     video.pause();
    // //     video.removeAttribute('src')
    // //     video.load();
    // //     video.setAttribute('src', 'http://127.0.0.1:8080/Recordings/' + cameraName + '/' + videoName)
    // //     video.load();
    // //     video.play();
    // // }
    // else {
    //     // setVidLoadArr(vidLoadArr => {
    //     //     let tempArr = vidLoadArr;
    //     //     tempArr[videoCount] = true;
    //     //     return tempArr
    //     // })
    //     const video = document.getElementById('hls-' + parseInt(videoCount))
    //     video.setAttribute('src', apiUrl+'Recordings/' + cameraName + '/' + videoName)
    //     video.load();
    //     video.addEventListener('canplay',()=>{
    //         video.play();
    //     })
    // }
  }

  function convertVideoNameToDate(videoName) {
    const dateTimeString = videoName;

    // Extract parts of the string
    const year = dateTimeString.slice(0, 4);
    const month = dateTimeString.slice(4, 6) - 1; // Months are 0-indexed in JavaScript Date
    const day = dateTimeString.slice(6, 8);
    const hours = dateTimeString.slice(9, 11);
    const minutes = dateTimeString.slice(11, 13);
    const seconds = dateTimeString.slice(13, 15);

    // Create a Date object
    const dateTime = new Date(year, month, day, hours, minutes, seconds);

    return dateTime; // Logs the Date object
  }

  function convertDateToVideoName(date) {
    // return (date.toISOString().replaceAll(":", "").replaceAll("-", "").replace(".000Z", ""))
    let year = date.getFullYear();
    let month = date.getMonth() + 1;
    // console.log(month)
    if (month.toString().length == 1) {
      month = "0" + month.toString();
    }
    let day = date.getDate();
    if (day.toString().length == 1) {
      day = "0" + day.toString();
    }
    let hours = date.getHours();
    if (hours.toString().length == 1) {
      hours = "0" + hours.toString();
    }
    let minutes = date.getMinutes();
    if (minutes.toString().length == 1) {
      minutes = "0" + minutes.toString();
    }
    // console.log(date)
    // console.log(year + month + day + "T" + hours + minutes)
    return (
      year.toString() +
      month.toString() +
      day.toString() +
      "T" +
      hours.toString() +
      minutes.toString()
    );
  }

  // function updateDatetime(e) {
  //     const selectedDate = new Date(e.target.value)
  //     setDatetime(selectedDate)
  //     console.log("selected date is " + selectedDate)
  // }

  function updateDatetime(e) {
    const timeValue = e.target.value; // format will be "HH:MM"
    const [hours, minutes] = timeValue.split(":");

    // Extract just the date part from the Date object and combine with time
    setDatetime(
      new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        parseInt(hours),
        parseInt(minutes)
      )
    );
    // console.log("selected date is " + selected)
  }

  function startPlaying(date) {
    let inputDateTime;
    if (date) {
      inputDateTime = date;
    } else {
      const jumpTime = document.getElementById("jump-time");
      const timeValue = jumpTime.value; // format will be "HH:MM"
      const [hours, minutes] = timeValue.split(":");
      inputDateTime = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        parseInt(hours),
        parseInt(minutes)
      );
    }
    // let durationArr = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    let durationArr = [0, 0, 0, 0];
    durationArr[0] = 0;

    console.log("entered function");
    for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
      console.log("strting for loop");
      for (let i = 0; i <= 30; i++) {
        let timeToCheck = inputDateTime.valueOf() - i * 60 * 1000;
        let videoToCheck = convertDateToVideoName(new Date(timeToCheck));
        // console.log(videoToCheck)
        let ans = vidListsarr[j].filter((vid) => {
          let videochecker = vid.slice(0, -6);
          // console.log(videoToCheck + " " + videochecker)
          return videoToCheck.localeCompare(videochecker) == 0;
        });
        console.log("inside filter" + ans);

        if (ans.length >= 1 && vidLoadArr[j]) {
          let val = j;
          let videoName = ans;
          console.log("ans is " + ans);
          let videochecker = ans[0].slice(0, -6);
          // console.log("videochecker is " + videochecker)
          let minutes = videochecker.slice(11, 13);
          let seconds = ans[0].slice(-6, -4);
          console.log("seconds are " + seconds);
          // console.log("seconds are " + seconds)
          // console.log("minutes to subtract " + inputDateTime.getMinutes())
          // console.log("minutes are " + minutes)
          let duration = inputDateTime.getMinutes() - minutes;
          console.log(inputDateTime.getMinutes() + " and " + minutes);
          // console.log("duration is " + parseInt(seconds + duration * 60))
          duration = parseInt(parseInt(duration * 60) + parseInt(seconds)); //should be duration*60 + seconds
          console.log("duration is " + duration);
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
          // nextSourceElement.setAttribute('src', 'http://127.0.0.1:8080/Recordings/' + center.innerText + '/' + nextVideo);
          console.log("inside");
          videoplayerx.pause();

          videoplayerx.removeAttribute("src");
          // videoplayer.load();
          videoplayerx.setAttribute(
            "src",
            apiUrl + "Recordings/" + center.innerText + "/" + nextVideo
          );
          console.log(
            "next source is = " +
            apiUrl +
            "Recordings/" +
            center.innerText +
            "/" +
            nextVideo
          );
          videoplayerx.load();
          const oldSeekbar = document.getElementById("custom-seekbar-" + val);
          const newSeekbar = document.createElement("div");
          const span = document.createElement("span");
          newSeekbar.id = "custom-seekbar-" + val;
          newSeekbar.appendChild(span);
          oldSeekbar.parentNode.replaceChild(newSeekbar, oldSeekbar);

          videoplayerx.addEventListener("canplay", () => {
            let temp = videoplayer.id;
            // console.log("id to be of x is" + temp)
            // videoplayer.id = videoplayerx.id
            // videoplayerx.id = temp
            videoplayerx.classList.remove("hidden");
            videoplayer.classList.add("hidden");
            videoplayer.pause();
            videoplayer.removeAttribute("src");
            videoplayerx.play();
          });
          i = 31;
        }

        // let videochecker = vidListsarr[i].substring(0,vidListsarr[i].length-6)
      }
    }
    durationArr.map((duration, index) => {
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
          console.log("adding " + duration);
          videoplayerx.currentTime = duration;
        }
      } catch (e) {
        console.log(e);
      }
    });
  }

  function addVideo(camera, videos, count = videoCount) {
    ensurePermission("Replay", "View", () => {
      console.log("apiurl is " + apiUrl);

      setFlag(false);
      console.log("event.target.value = " + camera);
      currvid = count;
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
        // const video = document.getElementById('hls-' + parseInt(videoCount + 1))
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
      // setSidebarVids(sidebarvids =>{
      //     let tempsidebarvids = sidebarvids
      //     tempsidebarvids[videoCount] = videos
      //     return tempsidebarvids
      // });
      console.log("camera name = " + camera);
      setVidLoadArr((vidLoadArr) => {
        let tempArr = vidLoadArr;
        tempArr[count] = true;
        return tempArr;
      });
      // const video = document.getElementById('hls-' + parseInt(videoCount + 1))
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
    console.log("removing");
    if (vidLoadArr[videoC]) {
      setVidLoadArr((vidLoadArr) => {
        let tempArr = vidLoadArr;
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
        temp[videoC] = []
        return temp
      })

      // vidLoadArr[videoC-1] = false;
      // videoplayer.parentNode.replaceChild(newVideoPlayer, videoplayer);
      // <div id="custom-seekbar-0">
      const oldSeekbar = document.getElementById("custom-seekbar-" + videoC);
      const newSeekbar = document.createElement("div");
      const span = document.createElement("span");
      newSeekbar.id = "custom-seekbar-" + videoC;
      newSeekbar.appendChild(span);
      oldSeekbar.parentNode.replaceChild(newSeekbar, oldSeekbar);

      // setVideoCount(videoC)
      let video = document.getElementById("hls-" + parseInt(videoC + 1));
      let videoplayerx = document.getElementById(
        "hls-" + parseInt(videoC + 1) + "x"
      );
      if (video.classList.contains("hidden")) {
        let temp = video;
        video = videoplayerx;
        videoplayerx = temp;
      }
      // const video = document.getElementById('hls-' + parseInt(videoC + 1))
      const center = document.getElementById("cen-" + parseInt(videoC + 1));
      center.innerText = "";

      video.pause();
      video.removeAttribute("src");
      video.setAttribute("src", "");
      video.load();
      let time = document.getElementById("time-" + parseInt(videoC));
      time.innerText = "";
      console.log(time);
      setCameraName("");
      // setRecordingDates([]);
      return;
    }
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
                  {/* <label for="remember" class="ms-2 text-xs font-medium text-gray-900 dark:text-gray-300">Remember me</label> */}
                </div>
              </td>
              <td
                // onClick={() => playvideo(videoName, false, cameraName, currentCount)}
                onClick={() => {
                  startPlaying(convertVideoNameToDate(videoName));
                }}
              >
                {videoName.split("T")[0].slice(6, 8) +
                  " " +
                  map.get(parseInt(videoName.split("T")[0].slice(4, 6))) +
                  " " +
                  videoName.split("T")[0].slice(0, 4)}
              </td>
              {/* <td>{videoName.split('T')[1].slice(0, 2) + ':' + videoName.split('T')[1].slice(2, 4) + ' ' + (parseInt(videoName.split('T')[1].slice(0, 2)) < 12 ? 'am' : 'pm')}</td>
             */}
              <td
                onClick={() => {
                  startPlaying(convertVideoNameToDate(videoName));
                }}
              // onClick={() => playvideo(videoName, false, cameraName, currentCount)}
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
                  {/* <label for="remember" class="ms-2 text-xs font-medium text-gray-900 dark:text-gray-300">Remember me</label> */}
                </div>
              </td>
              <td
                onClick={() => playvideo(videoName, false, cameraName, currentCount)}
              // onClick={() => {
              //   startPlaying(convertVideoNameToDate(videoName));
              // }}
              >
                {videoName.split("_")[0]}
              </td>
              {/* <td>{videoName.split('T')[1].slice(0, 2) + ':' + videoName.split('T')[1].slice(2, 4) + ' ' + (parseInt(videoName.split('T')[1].slice(0, 2)) < 12 ? 'am' : 'pm')}</td>
             */}
              <td
                // onClick={() => {
                //   startPlaying(convertVideoNameToDate(videoName));
                // }}
                onClick={() => playvideo(videoName, false, cameraName, currentCount)}
              >
                {videoName.split("_")[1].slice(6, 8) +
                  "/" +
                  // map.get(parseInt(videoName.split("_")[1].slice(4, 6))) +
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

    // }
    return render;
  }

  //********************************************************** CLAUDE CLOCK CODE HERE****************************************************************************/
  // useEffect(()=>{

  //     const clockContainer = document.getElementById('clock-container');
  //     // const timeIndicator = document.getElementById('time-indicator');
  //     const timeDisplay = document.getElementById('time-display');

  //     function createClockMarkings() {
  //         const clockMarkings = document.getElementById('clock-markings');
  //         const totalMinutes = 24 * 60;

  //         for (let i = 0; i < totalMinutes; i++) {
  //             const isHour = i % 60 === 0;
  //             if(i % 5 == 0){
  //                 const mark = document.createElement('div');
  //                 mark.className = isHour ? 'hour-mark' : 'minute-mark';
  //                 mark.style.left = `${(i / totalMinutes) * 100}%`;
  //                 clockMarkings.appendChild(mark);
  //             }

  //             if (isHour) {
  //                 const label = document.createElement('div');
  //                 label.className = 'hour-label';
  //                 label.textContent = `${i / 60}`.padStart(2, '0');
  //                 label.style.left = `${(i / totalMinutes) * 100}%`;
  //                 clockMarkings.appendChild(label);
  //             }
  //         }
  //     }

  //     function handleClockClick(event) {
  //         const rect = clockContainer.getBoundingClientRect();
  //         const x = event.clientX - rect.left;
  //         const percentage = x / rect.width;
  //         const totalMinutes = 24 * 60;
  //         const clickedMinutes = Math.floor(percentage * totalMinutes);

  //         const hours = Math.floor(clickedMinutes / 60);
  //         const minutes = clickedMinutes % 60;

  //         // timeIndicator.style.width = `${percentage * 100}%`;
  //         timeDisplay.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  //     }

  //     createClockMarkings();
  //     clockContainer.addEventListener('click', handleClockClick);

  // },[])

  var varDate = new Date();
  const [timeState, setTimeState] = useState([
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
  ]);
  const [duration, setDuration] = useState([
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
    [varDate.toLocaleTimeString()],
  ]);

  function setIST(val) {
    try {
      const time = document.getElementById("time-" + parseInt(val));
      const duration = document.getElementById("duration-" + parseInt(val));

      let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
      let videoplayerx = document.getElementById(
        "hls-" + parseInt(val + 1) + "x"
      );
      if (videoplayer.classList.contains("hidden")) {
        videoplayer = videoplayerx;
      }
      var percentage = (videoplayer.currentTime / videoplayer.duration) * 100;
      var customSeekbar = document.querySelector(
        "#custom-seekbar-" + parseInt(val) + " span"
      );
      if (customSeekbar) customSeekbar.style.width = percentage + "%";
      else return;

      document
        .getElementById("custom-seekbar-" + parseInt(val))
        .addEventListener("click", function (e) {
          var offset = e.currentTarget.getBoundingClientRect();
          var left = e.pageX - offset.left;
          var totalWidth = e.currentTarget.clientWidth;
          var percentage = left / totalWidth;
          var vidTime = videoplayer.duration * percentage;
          for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
            let videoplayerj = document.getElementById(
              "hls-" + parseInt(j + 1)
            );
            let videoplayerjx = document.getElementById(
              "hls-" + parseInt(j + 1) + "x"
            );
            if (videoplayerj.classList.contains("hidden")) {
              videoplayerj = videoplayerjx;
            }
            console.log("current time to be is " + vidTime);
            if (vidTime) videoplayerj.currentTime = vidTime;
          }
          // console.log("finite value is " + vidTime)

          // if (vidTime)
          //     videoplayer.currentTime = vidTime;
        });

      // const currvidTime  = event.target.currentSrc;
      const currvidTime = videoplayer.currentSrc.slice(-19);
      const vidDuration = videoplayer.duration;
      //   console.log("currvidTime " + currvidTime)
      varDate.setHours(parseInt(currvidTime.split("T")[1].slice(0, 2)));
      // console.log("hours = "+ currvidTime.split('T')[1].slice(0, 2))
      varDate.setMinutes(parseInt(currvidTime.split("T")[1].slice(2, 4)));
      varDate.setSeconds(parseInt(currvidTime.split("T")[1].slice(4, 6)));
      // console.log("varDate= " + varDate)
      let forDuration = new Date(varDate);
      var timeinseconds = videoplayer.currentTime;

      forDuration.setHours(forDuration.getHours() + vidDuration / 60 / 60);
      forDuration.setMinutes(forDuration.getMinutes() + vidDuration / 60);
      forDuration.setSeconds(forDuration.getSeconds() + (vidDuration % 60));
      // var timeinseconds = event.target.currentTime
      // console.log(forDuration)

      // console.log(varDate.getSeconds()+(timeinseconds%60))
      varDate.setHours(varDate.getHours() + timeinseconds / 60 / 60);
      varDate.setMinutes(varDate.getMinutes() + timeinseconds / 60);
      varDate.setSeconds(varDate.getSeconds() + (timeinseconds % 60));
      // console.log(varDate.getSeconds()+'v')
      // setTimeState(varDate.toLocaleTimeString())
      // setTimeState(timestate=>{
      //     var temp = timestate
      //     temp[val]=varDate.toLocaleTimeString()
      //     console.log(temp[val])
      //     return temp
      // })
      // console.log(varDates)
      time.innerText =
        varDate.toLocaleTimeString() + "/" + forDuration.toLocaleTimeString();
      // console.log("inner text = "+varDate.toLocaleTimeString() + "/" + forDuration.toLocaleTimeString())
      // setDuration(forDuration.toLocaleTimeString())
      // setDuration(duration=>{
      //     var temp = duration
      //     temp[val] = forDuration.toLocaleTimeString()
      //     return temp
      // })
      // console.log(dateState.getSeconds())
    } catch (e) {
      console.log(e);
    }
    // console.log(dateState.getSeconds())
  }

  function prevfunction(val) {
    if (val < 0) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        prevfunction(j);
      }
      return;
    }
    console.log("prev");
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
    const currentsource = videoplayer.currentSrc;
    const currentIndex = vidListsarr[val].indexOf(currentsource.split("/")[5]);
    console.log(currentIndex);
    const nextIndex = currentIndex - 1;

    if (nextIndex >= 0) {
      const nextVideo = vidListsarr[val][nextIndex];
      const center = document.getElementById("cen-" + parseInt(val + 1));
      videoplayerx.removeAttribute("src");
      // videoplayer.load();
      videoplayerx.setAttribute(
        "src",
        apiUrl + "Recordings/" + center.innerText + "/" + nextVideo
      );
      console.log(
        "next source is = " +
        apiUrl +
        "Recordings/" +
        center.innerText +
        "/" +
        nextVideo
      );
      videoplayerx.load();

      videoplayerx.addEventListener("canplay", () => {
        // console.log("id to be of x is" + temp)
        videoplayerx.classList.remove("hidden");
        videoplayer.classList.add("hidden");
        videoplayer.removeAttribute("src");
        videoplayerx.play();
        // videoplayerx.removeEventListener('camplay')
        videoplayer.load();
      });
    }
    // if (val + 1 < ((grid + 1) * (grid + 1))) {
    //   prevfunction(val + 1)
    // }
  }

  async function endfunction(val) {
    if (val < 0) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        endfunction(j);
      }
      return;
    }
    console.log("ended");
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
    // videoplayerx.poster = process.env.PUBLIC_URL + 'vid-load.png'
    const currentsource = videoplayer.currentSrc;
    // console.log("ans = " + vidListsarr[val])
    console.log("vidListarr is = " + vidListsarr[val]);
    const currentIndex = vidListsarr[val].indexOf(currentsource.split("/")[5]);
    console.log(currentIndex);
    const nextIndex = currentIndex + 1;

    if (nextIndex < vidListsarr[val].length) {
      const nextVideo = vidListsarr[val][nextIndex];
      const center = document.getElementById("cen-" + parseInt(val + 1));
      // nextSourceElement.setAttribute('src', 'http://127.0.0.1:8080/Recordings/' + center.innerText + '/' + nextVideo);
      console.log("inside");
      // videoplayer.pause();

      videoplayerx.removeAttribute("src");
      // videoplayer.load();
      videoplayerx.setAttribute(
        "src",
        apiUrl + "Recordings/" + center.innerText + "/" + nextVideo
      );
      console.log(
        "next source is = " +
        apiUrl +
        "Recordings/" +
        center.innerText +
        "/" +
        nextVideo
      );
      videoplayerx.load();

      videoplayerx.addEventListener("canplay", () => {
        let temp = videoplayer.id;
        console.log("id to be of x is" + temp);
        // videoplayer.id = videoplayerx.id
        // videoplayerx.id = temp
        videoplayerx.classList.remove("hidden");
        videoplayer.classList.add("hidden");
        videoplayer.removeAttribute("src");
        videoplayerx.play();
        videoplayer.load();
      });
    }
    // if (val + 1 < ((grid + 1) * (grid + 1))) {
    //   endfunction(val + 1)
    // }
  }
  //************************************************************** PREVIOUS AND END FUNCTIONS THAT WERE WORKING USING A SINGLE VIDEO ELEMENT****************************************************************************/
  // function prevfunction(val) {
  //     console.log('prev')
  //     const videoplayer = document.getElementById('hls-' + parseInt(val + 1))
  //     videoplayer.controls = false;

  //     const newVideoPlayer = document.createElement('video');
  //     newVideoPlayer.id = 'hls-' + parseInt(val + 1);
  //     newVideoPlayer.className = 'vid';
  //     // newVideoPlayer.setAttribute('controls', '');
  //     newVideoPlayer.setAttribute('autoplay', '');
  //     const currentsource = videoplayer.currentSrc;
  //     const currentIndex = vidListsarr[val].indexOf(currentsource.split('/')[5]);
  //     console.log(currentIndex)
  //     const nextIndex = currentIndex - 1;

  //     if (nextIndex >= 0) {
  //         const nextVideo = vidListsarr[val][nextIndex];
  //         const nextSourceElement = document.createElement('source');
  //         const center = document.getElementById('cen-' + parseInt(val + 1))
  //         // nextSourceElement.setAttribute('src', 'http://127.0.0.1:8080/Recordings/' + center.innerText + '/' + nextVideo);
  //         nextSourceElement.setAttribute('src', apiUrl + 'Recordings/' + center.innerText + '/' + nextVideo);

  //         nextSourceElement.setAttribute('type', 'video/mp4');

  //         newVideoPlayer.appendChild(nextSourceElement);
  //         newVideoPlayer.load();
  //         newVideoPlayer.addEventListener('canplaythrough', () => {
  //             try {
  //                 videoplayer.parentNode.replaceChild(newVideoPlayer, videoplayer);
  //                 videoplayer.remove();

  //                 newVideoPlayer.play();
  //                 // newVideoPlayer.ontimeupdate
  //                 newVideoPlayer.addEventListener('timeupdate', () => {
  //                     setIST(val);
  //                 })
  //             }
  //             catch (err) { console.log(err) }

  //         })
  //         newVideoPlayer.addEventListener('ended', () => {
  //             endfunction(val);
  //         })
  //     }
  // }

  // function endfunction(val) {
  //     console.log('ended')
  //     const videoplayer = document.getElementById('hls-' + parseInt(val + 1))
  //     videoplayer.controls = false;

  //     const newVideoPlayer = document.createElement('video');
  //     newVideoPlayer.id = 'hls-' + parseInt(val + 1);
  //     newVideoPlayer.className = 'vid-r';
  //     newVideoPlayer.poster = process.env.PUBLIC_URL + 'vid-load.png'
  //     // newVideoPlayer.setAttribute('controls', '');
  //     newVideoPlayer.setAttribute('autoplay', '');
  //     const currentsource = videoplayer.currentSrc;
  //     console.log("ans = " + vidListsarr[val])
  //     const currentIndex = vidListsarr[val].indexOf(currentsource.split('/')[5]);
  //     console.log(currentIndex)
  //     const nextIndex = currentIndex + 1;

  //     if (nextIndex < vidListsarr[val].length) {
  //         const nextVideo = vidListsarr[val][nextIndex];
  //         const nextSourceElement = document.createElement('source');
  //         const center = document.getElementById('cen-' + parseInt(val + 1))
  //         // nextSourceElement.setAttribute('src', 'http://127.0.0.1:8080/Recordings/' + center.innerText + '/' + nextVideo);
  //         console.log("inside")
  //         nextSourceElement.setAttribute('src', apiUrl + 'Recordings/' + center.innerText + '/' + nextVideo);

  //         nextSourceElement.setAttribute('type', 'video/mp4');

  //         newVideoPlayer.appendChild(nextSourceElement);
  //         newVideoPlayer.load();
  //         newVideoPlayer.addEventListener('canplay', () => {
  //             try {
  //                 videoplayer.parentNode.replaceChild(newVideoPlayer, videoplayer);
  //                 videoplayer.remove();

  //                 newVideoPlayer.play();
  //                 // newVideoPlayer.ontimeupdate
  //                 newVideoPlayer.addEventListener('timeupdate', () => {
  //                     setIST(val);
  //                 })
  //             }
  //             catch (err) { console.log(err) }

  //         })
  //         newVideoPlayer.addEventListener('ended', () => {
  //             endfunction(val);
  //         })
  //     }
  // }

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
    if (videoplayer.classList.contains("hidden")) {
      let temp = videoplayer;
      videoplayer = videoplayerx;
      videoplayerx = temp;
    }
    videoplayer.pause();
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
    if (videoplayer.classList.contains("hidden")) {
      let temp = videoplayer;
      videoplayer = videoplayerx;
      videoplayerx = temp;
    }
    if (videoplayer.currentSrc && videoplayer.currentSrc != "")
      videoplayer.play();
  }
  function fullscrn(val) {
    console.log("full");
    let videoContainer = document.getElementById("hls-" + parseInt(val + 1));
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(val + 1) + "x"
    );
    if (videoContainer.classList.contains("hidden")) {
      let temp = videoContainer;
      videoContainer = videoplayerx;
      videoplayerx = temp;
    }

    // Fullscreen button click event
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
    let videosToDelete = [...set.current];
    console.log(videosToDelete);
    axios
      .delete(apiUrl + (bookmarkFlag ? "Archive/" : "Recordings/") + cameraName + "/delete", {
        data: videosToDelete,
      })
      .then((res) => {
        if (res.status == 200) {
          console.log("removed");
          // clearSearch()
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
        console.log(err);
      });
    set.current.clear();
  }

  function updateExportdate(e) {
    const selectedDate = new Date(e.target.value);
    setExportDate(selectedDate);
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
    console.log(selectedDate);
    let date = selectedDate;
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
    document.getElementById("loader").classList.toggle("hidden");
    const data = {
      date: date,
      start: exportStart,
      end: exportEnd,
      camera: cameraName,
      tag: tag,
    };
    axios
      .post(apiUrl + "archiveVideo/", data)
      .then((res) => {
        document.getElementById("loader").classList.toggle("hidden");

        // const a = document.createElement("a");
        // a.href = apiUrl + res.data;
        // document.body.appendChild(a);
        // a.click();
        // document.body.removeChild(a);
      })
      .catch((err) => {
        document.getElementById("loader").classList.toggle("hidden");
        console.log(err);
        window.alert(err.response.data.message);
      });
  }
  function startExport() {
    console.log(selectedDate);
    let date = selectedDate;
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
    document.getElementById("loader").classList.toggle("hidden");
    const data = {
      date: date,
      start: exportStart,
      end: exportEnd,
      camera: cameraName,
    };
    axios
      .post(apiUrl + "exportVideo/", data)
      .then((res) => {
        document.getElementById("loader").classList.toggle("hidden");

        // console.log(res.data.split('/')[1])
        const a = document.createElement("a");
        // a.download = 'video.mp4';
        a.href = apiUrl + res.data;
        // a.download = res.data.split('/')[1]
        document.body.appendChild(a);
        a.click();

        logActivity("Exported Video from " + exportStart + " to " + exportEnd + " on " + selectedDate.toDateString() + " from camera " + cameraName);
        // Remove the anchor from the document after clicking
        document.body.removeChild(a);
      })
      .catch((err) => {
        document.getElementById("loader").classList.toggle("hidden");
        console.log(err);
        window.alert(err.response.data.message);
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
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(val + 1) + "x"
    );
    if (videoplayer.classList.contains("hidden")) {
      let temp = videoplayer;
      videoplayer = videoplayerx;
      videoplayerx = temp;
    }
    let time = videoplayer.currentTime;
    if (time - 10 < 0) {
      prevfunction(val);
      setTimeout(() => {
        console.log("DURATION IS - " + parseInt(videoplayer.duration - 10));
        if (videoplayer.classList.contains("hidden")) {
          let temp = videoplayer;
          videoplayer = videoplayerx;
          videoplayerx = temp;
        }
        if (videoplayer.duration)
          videoplayer.currentTime = videoplayer.duration - 100;
      }, 250);
    } else videoplayer.currentTime = time - 10;
  }

  function skipforward(val) {
    if (val < 0) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        skipforward(j);
      }
      return;
    }
    let videoplayer = document.getElementById("hls-" + parseInt(val + 1));
    let videoplayerx = document.getElementById(
      "hls-" + parseInt(val + 1) + "x"
    );
    if (videoplayer.classList.contains("hidden")) {
      let temp = videoplayer;
      videoplayer = videoplayerx;
      videoplayerx = temp;
    }
    let time = videoplayer.currentTime;
    videoplayer.currentTime = time + 10;
  }

  function maxmize(num) {
    let videobox = document.getElementById("box-" + parseInt(num + 1));
    if (!videobox) return;

    console.log("box id is " + videobox.id);

    if (videobox.classList.contains("fbr-100")) {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        let box = document.getElementById("box-" + parseInt(j + 1));
        if (!box) return;
        box.classList.add("fbr-50");

        if (box.id == videobox.id) {
          box.classList.remove("fbr-100");
        } else {
          box.classList.remove("hidden");
        }
      }
    } else {
      for (let j = 0; j < (grid + 1) * (grid + 1); j++) {
        let box = document.getElementById("box-" + parseInt(j + 1));
        if (!box) return;
        box.classList.remove("fbr-50");
        if (box.id == videobox.id) {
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
                      ensurePermission("Replay", "Export", () => {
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
                          ensurePermission("Replay", "Export", () => {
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
              return (
                <li draggable="true" onDragStart={(ev) => {
                  ensurePermission("Replay", "View", () => {
                    dragStartHandle(ev)
                  });
                }
                }>
                  <a
                    href="#"
                    className="flex items-center p-2 rounded-lg text-white hover:bg-gray-700"
                  >
                    <FaVideo />
                    <span
                      onClick={(e) => {
                        ensurePermission("Replay", "View", () => {
                          setCameraName(e.target.innerText);
                          getVideoList(e.target.innerText);
                          // addVideo(e)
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
      {/* <aside id="logo-sidebar" className="fixed left-0 z-0 w-60 h-screen transition-transform -translate-x-full border-r sm:translate-x-0 bg-neutral-900 border-gray-900" aria-label="Sidebar">
                <div className="h-full px-3 pb-4 overflow-y-auto text-white bg-neutral-900">CAM LIST
                    <ul className="space-y-2 font-medium mt-2">
                        {
                            cameraList.map(camera => {
                                return (
                                    <li>
                                        <a href="#" className="flex items-center p-2 rounded-lg text-white hover:bg-gray-700">
                                            <FaVideo />
                                            <span onClick={(e)=>{
                                                setCameraName(e.target.innerText)
                                                getVideoList(e.target.innerText);
                                                // addVideo(e)
                                            }}  className="w-full ml-3">{camera}</span>
                                        </a>
                                    </li>
                                )
                            })
                        }
                    </ul>
                </div>
            </aside> */}
      <aside
        id="logo-sidebar"
        className="fixed right-0 z-90 w-60 liveSideBar transition-transform -translate-x-0 border-r sm:translate-x-0 bg-neutral-900 border-gray-900"
        aria-label="Sidebar"
      >
        <div className="h-full px-3 pb-4 overflow-y-auto text-white bg-neutral-900">
          <center className="mb-2">{cameraName}</center>
          {/* <input type="date" id="by-date-2" className="text-black w-full mb-4" name="date-search" /> */}
          <Calendar
            className={`${darkMode ? "!bg-gray-700" : "!bg-gray-700 "
              // : "!bg-gray-200"
              } mt-1`}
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
          {/* <ul className="space-y-2 font-medium mt-2">
                        {
                            videoList.map(video => {
                                return (
                                    <li>
                                        <a href="#" className="flex items-center p-2 rounded-lg text-white hover:bg-gray-700">
                                            <FaVideo />
                                            <span className="w-full ml-3">{video}</span>
                                        </a>
                                    </li>
                                )
                            })
                        }
                    </ul> */}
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
                    setFlag(true);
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
                onDrop={(ev) => {
                  ensurePermission("Replay", "View", () => {
                    dropHandler(ev);
                  });
                }}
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
                onDrop={(ev) => {
                  ensurePermission("Replay", "View", () => {
                    dropHandler(ev);
                  });
                }}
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
                    setFlag(true);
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
                onDrop={(ev) => {
                  ensurePermission("Replay", "View", () => {
                    dropHandler(ev);
                  });
                }}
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
                onDrop={(ev) => {
                  ensurePermission("Replay", "View", () => {
                    dropHandler(ev);
                  });
                }}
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
                    setFlag(true);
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
                onDrop={(ev) => {
                  ensurePermission("Replay", "View", () => {
                    dropHandler(ev);
                  });
                }}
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
                onDrop={(ev) => {
                  ensurePermission("Replay", "View", () => {
                    dropHandler(ev);
                  });
                }}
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
                    setFlag(true);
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
                onDrop={(ev) => {
                  ensurePermission("Replay", "View", () => {
                    dropHandler(ev);
                  });
                }}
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
                onDrop={(ev) => {
                  ensurePermission("Replay", "View", () => {
                    dropHandler(ev);
                  });
                }}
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
                    setFlag(true);
                    setCameraName(e.target.innerText);
                    // setVideoCount(4)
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
                    setFlag(true);
                    setCameraName(e.target.innerText);
                    // setVideoCount(5)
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
        onResult={handlePermResult}
      />
    </>
  );
}









// <div className="flex items-center space-x-2 md:space-x-3 bg-black bg-opacity-60 p-2 rounded-b-lg text-white w-full">

// {/* --- Previous Button --- */}
// <button
//   onClick={() => prevfunction(4)}
//   // Transparent background, white text, padding, rounded, hover effect, focus ring, transition
//   className="control-btn p-1.5 md:p-2 rounded-full hover:bg-white hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition-colors duration-150 ease-in-out"
//   aria-label="Rewind" // Accessibility
// >
//   {/* Icon size */}
//   <FaFastBackward className="text-sm md:text-base" />
// </button>

// {/* --- Pause Button --- */}
// {/* Add logic here to conditionally show Play/Pause */}
// <button
//   onClick={() => pausefunction(4)}
//   className="control-btn p-1.5 md:p-2 rounded-full hover:bg-white hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition-colors duration-150 ease-in-out"
//   aria-label="Pause" // Accessibility
// >
//   <FaPause className="text-sm md:text-base" />
// </button>

// {/* --- Play Button --- */}
// {/* Add logic here to conditionally show Play/Pause */}
// <button
//   onClick={() => playfunction(4)}
//   className="control-btn p-1.5 md:p-2 rounded-full hover:bg-white hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition-colors duration-150 ease-in-out"
//   aria-label="Play" // Accessibility
// >
//   <FaPlay className="text-sm md:text-base" />
// </button>

// {/* --- Next Button --- */}
// <button
//   onClick={() => endfunction(4)}
//   className="control-btn p-1.5 md:p-2 rounded-full hover:bg-white hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition-colors duration-150 ease-in-out"
//   aria-label="Fast Forward" // Accessibility
// >
//   <FaFastForward className="text-sm md:text-base" />
// </button>

// {/* --- Seekbar Container --- */}
// {/* Takes up remaining space, relative positioning for the progress bar inside */}
// {/* Added some horizontal margin (mx-2) for spacing */}
// <div
//   id="custom-seekbar-4"
//   // Add seek functionality on click
//   className="flex-grow h-1.5 md:h-2 bg-gray-600 bg-opacity-70 rounded-full cursor-pointer relative mx-2"
// >
//   {/* --- Seekbar Progress --- */}
//   {/* Absolutely positioned inside the seekbar container */}
//   {/* Background color for progress (e.g., red), rounded */}
//   {/* The width style MUST be updated dynamically via JS based on video progress */}
//   <span
//     className="block h-full bg-red-600 rounded-full absolute top-0 left-0"
//   // style={{ width: `${progress}%` }} // Example: Dynamic width
//   ></span>
//   {/* Optional: Add a thumb/handle */}
//   {/* <span
//     className="block w-3 h-3 md:w-4 md:h-4 bg-red-500 rounded-full absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2"
//     style={{ left: `${progress}%` }} // Position based on progress
//   ></span> */}
// </div>

// {/* --- Time Display --- */}
// {/* Small text size, monospace font for consistent character width */}
// <div id="time-4" className="time text-xs md:text-sm font-mono whitespace-nowrap">
//   {/* Replace with your actual time update logic */}
//   {/* {currentTime} / {duration} */}
//   {/* Example: {formatTime(currentTime)} / {formatTime(duration)} */}
// </div>

// {/* --- Fullscreen Button --- */}
// <button
//   onClick={() => fullscrn(4)}
//   className="control-btn p-1.5 md:p-2 rounded-full hover:bg-white hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition-colors duration-150 ease-in-out"
//   aria-label="Fullscreen" // Accessibility
// >
//   <FaExpand className="text-sm md:text-base" />
// </button>

// {/* Optional: Volume Control (Example Structure) */}
// {/* <div className="volume-control flex items-center space-x-1">
// <button aria-label="Mute/Unmute"><FaVolumeUp className="text-sm md:text-base" /></button>
// <input type="range" min="0" max="1" step="0.01" className="w-16 h-1.5 accent-red-600 cursor-pointer" />
// </div> */}

// </div>