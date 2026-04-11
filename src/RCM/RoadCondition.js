import React, { useEffect, useState, useMemo, useContext } from 'react'
import axios from "axios";
import mapboxgl, { DoubleClickZoomHandler } from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import Navbar from '../Components/Navbar';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import UploadModal from './UploadModal';

// import {DefaultPlayer as Video} from 'react-html5video'
// let PageSize = 10;

function RoadCondition() {

    const apiUrl = localStorage.getItem('api')
    const defaultPoster = process.env.PUBLIC_URL + (localStorage.getItem('darkMode') !== 'false' ? '/dark-load-modern.jpeg' : '/vid-load-modern.png')

    // let map
    const [map, setMap] = useState('')

    const [markersList, setMarkersList] = useState([])

    const tempdata = [
        {
            "VideoName": "gurgaon",

            "VideoPlusSrt": "http://192.168.0.166:5000/gurgaon_detection.mp4",

            "rcm_video": [
                {
                    "DetectionTime": 6.65,

                    "EventConfidence": "0.30",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23113552.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.450830",

                    "Longitude": "77.306593",

                    "ReferenceNo": "0660000",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "gurgaon",
                },
                {
                    "DetectionTime": 30.8,

                    "EventConfidence": "0.49",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23113601.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.550830",

                    "Longitude": "77.306593",

                    "ReferenceNo": "0819999",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "gurgaon",
                },
                {
                    "DetectionTime": 34.6,

                    "EventConfidence": "0.37",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23113602.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.650830",

                    "Longitude": "77.306593",

                    "ReferenceNo": "0880000",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "gurgaon",
                },
                {
                    "DetectionTime": 36,

                    "EventConfidence": "0.41",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23113603.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.750830",

                    "Longitude": "77.306593",

                    "ReferenceNo": "0900000",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "gurgaon",
                },
                {
                    "DetectionTime": 46.8,

                    "EventConfidence": "0.36",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23113607.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.850830",

                    "Longitude": "77.306593",

                    "ReferenceNo": "0920000",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "gurgaon",
                },
            ]
        },
        {
            "VideoName": "noida",

            "VideoPlusSrt": "http://192.168.0.166:5000/noida_detection.mp4",

            "rcm_video": [
                {
                    "DetectionTime": 0.5,

                    "EventConfidence": "0.30",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23115015.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.450830",

                    "Longitude": "77.406593",

                    "ReferenceNo": "0660005",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "noida",
                },
                {
                    "DetectionTime": 12,

                    "EventConfidence": "0.49",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23115017.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.550830",

                    "Longitude": "77.406593",

                    "ReferenceNo": "0819994",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "noida",
                },
                {
                    "DetectionTime": 12.167,

                    "EventConfidence": "0.37",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23115017.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.650830",

                    "Longitude": "77.406593",

                    "ReferenceNo": "0880003",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "noida",
                },
                {
                    "DetectionTime": 12.833,

                    "EventConfidence": "0.41",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23115017.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.750830",

                    "Longitude": "77.406593",

                    "ReferenceNo": "0900002",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "noida",
                },
                {
                    "DetectionTime": 13,

                    "EventConfidence": "0.36",

                    "EventFrame": "http://192.168.0.166:5001/frame_18Oct23115018.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.850830",

                    "Longitude": "77.406593",

                    "ReferenceNo": "0920001",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "noida",
                },
            ]
        },
        {
            "VideoName": "rcm",

            "VideoPlusSrt": "http://192.168.0.166:5000/rcm_detection.mp4",

            "rcm_video": [
                {
                    "DetectionTime": 0.545,

                    "EventConfidence": "0.30",

                    "EventFrame": "http://192.168.0.15:5001/frame_18Oct23121136.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.450830",

                    "Longitude": "77.506593",

                    "ReferenceNo": "0660005",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "rcm",
                },
                {
                    "DetectionTime": 9.818,

                    "EventConfidence": "0.49",

                    "EventFrame": "http://192.168.0.15:5001/frame_18Oct23121137.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.550830",

                    "Longitude": "77.506593",

                    "ReferenceNo": "0819994",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "rcm",
                },
                {
                    "DetectionTime": 13.091,

                    "EventConfidence": "0.37",

                    "EventFrame": "http://192.168.0.15:5001/frame_18Oct23121138.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.650830",

                    "Longitude": "77.506593",

                    "ReferenceNo": "0880003",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "rcm",
                },
                {
                    "DetectionTime": 13.273,

                    "EventConfidence": "0.41",

                    "EventFrame": "http://192.168.0.15:5001/frame_18Oct23121138.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.750830",

                    "Longitude": "77.506593",

                    "ReferenceNo": "0900002",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "rcm",
                },
                {
                    "DetectionTime": 14,

                    "EventConfidence": "0.36",

                    "EventFrame": "http://192.168.0.15:5001/frame_18Oct23121138.jpg",

                    "EventName": "pothole",

                    "Latitude": "28.850830",

                    "Longitude": "77.506593",

                    "ReferenceNo": "0920001",

                    "TimeOfEvent": "2023-10-18T17:05:52+05:30",

                    "VideoName": "rcm",
                },
            ]
        },
    ]

    const [roadList, setRoadList] = useState([]);
    let doubleClick = false
    const [isActive, setIsActive] = useState(false);
    const [showUpload, setShowUpload] = useState(false)
    function handleUploadModal() {
        const mapbox = document.getElementById('map')
        mapbox.classList.add('hidden')
        setShowUpload(true)
    }
    function handleUploadClose() {
        const mapbox = document.getElementById('map')
        mapbox.classList.remove('hidden')
        setShowUpload(false)
    }
    const handleClick = event => {
        // 👇️ toggle isActive state on click
        setIsActive(current => !current);
    };

    const [roads, setRoads] = useState([])
    const [selectedRoad, setSelectedRoad] = useState([])
    // video path url stored when clicked on play video button 


    const getData = async () => {
        try {
            axios.get(apiUrl + 'rcm_events_list/').then(res => {

                // setRoadList(res.data);
                setRoadList(tempdata)
                console.log(res.data)
                let temp = new Set()

                temp.forEach(ev => setRoads(road => {
                    let tp = [...road]
                    tp.push(ev)
                    return tp
                }))
            });
        } catch (e) {
            console.log(e)
        }
    };
    useEffect(() => {
        setRoadList(tempdata)

        getData();
    }, []);

    useEffect(() => {
        mapboxgl.accessToken = 'pk.eyJ1IjoiaGltYW5zaHVnYXJnMTIzIiwiYSI6ImNsZjlrNDJuaDJncHQ0MnBqcXo4NGY4YmMifQ.T_6vLfl8EKQHLAvbugfiQg';
        setMap(() => {

            let mp = new mapboxgl.Map({
                container: 'map',
                center: [77.40824, 28.65144],
                zoom: 8,
                // Choose from Mapbox's core styles, or make your own style with Mapbox Studio
                style: 'mapbox://styles/mapbox/satellite-streets-v12'
            })
            // mp.doubleClickZoom.disable()
            mp.addControl(new mapboxgl.NavigationControl());
            mp.addControl(new mapboxgl.FullscreenControl({ container: document.querySelector('map') }));
            return mp
        }
        )
    }, [])

    let markerlistnotupdated = []

    function playVideo(road) {
        document.getElementById("rcm-events-list").scroll({ top: 0, behavior: "smooth", })

        const events = document.getElementsByClassName('rcm-event')
        for (let event of events) {
            event.classList.remove('ring-4')
            event.classList.remove('ring-blue-800')
        }
        setSelectedRoad(road.rcm_video)
        markerlistnotupdated.map(marker => {
            console.log("removing-temp")
            marker.remove()
        })
        markerlistnotupdated = []
        const video = document.getElementById('rcm-vid')
        markersList.map(marker => {
            marker.remove()
        })
        setMarkersList([])
        road.rcm_video.map((ev, ind) => {
            setMap(mp => {
                const temp = mp
                const mrkr = new mapboxgl.Marker({ color: 'blue' })
                    .setLngLat([ev.Longitude, ev.Latitude])
                    .addTo(temp);
                markerlistnotupdated.push(mrkr)
                setMarkersList(markersList => {
                    let tempmklst = [...markersList]
                    tempmklst.push(mrkr)
                    return tempmklst
                })
                mrkr.getElement().addEventListener('click', () => { markerClick(road.rcm_video, ind) })
                return temp

            })
        })

        // road.rcm_video.map(event=>{
        // })
        video.setAttribute('src', road.VideoPlusSrt)
        video.play()

    }

    function doubleSeekToEvent(val, index) {
        seekToEvent(val, index)
        map.flyTo({
            center: [val.Longitude, val.Latitude],
            zoom: 16,
            duration: 1500, // Animate over 12 seconds
            essential: true
        })
    }

    function seekToEvent(val, index) {
        const events = document.getElementsByClassName('rcm-event')
        for (let event of events) {
            if (event.id === 'rcm-event-' + index) {
                event.scrollIntoView({ behavior: "smooth", block: "center" })
                event.classList.add('ring-4')
                event.classList.add('ring-blue-400')
                event.classList.add('rounded-lg')
            }
            else {
                event.classList.remove('ring-4')
                event.classList.remove('ring-blue-800')
            }
        }
        const video = document.getElementById('rcm-vid')
        const image = document.getElementById('rcm-img')
        const seek = val.DetectionTime
        console.log("seek is" + seek)
        image.src = val.EventFrame
        video.fastSeek(seek)
        video.pause()
        map.flyTo({
            center: [val.Longitude, val.Latitude],
            duration: 1000,
            zoom: 8,
            essential: true
        })
        // setMarkersList(markersList => {
        //     let tempmklist = markersList
        //     tempmklist[index].color = 'blue'
        //     return tempmklist
        // })
        // markersList[index].remove()
        markerlistnotupdated.map(marker => {
            console.log("removing-temp")
            marker.remove()
        })
        markerlistnotupdated = []
        markersList.map(marker => {
            marker.remove()
        })
        setMarkersList([])
        let rd = selectedRoad
        selectedRoad.map((ev, ind) => {

            setMap(mp => {
                const temp = mp
                if (ind === index) {
                    const mrkr = new mapboxgl.Marker({ color: 'red' })
                        .setLngLat([ev.Longitude, ev.Latitude])
                        .addTo(temp);
                    markerlistnotupdated.push(mrkr)

                    setMarkersList(markersList => {
                        let tempmklst = [...markersList]
                        tempmklst.push(mrkr)
                        return tempmklst
                    })
                    mrkr.getElement().addEventListener('click', () => { markerClick(rd, ind) })
                }
                else {
                    const mrkr = new mapboxgl.Marker({ color: 'blue' })
                        .setLngLat([ev.Longitude, ev.Latitude])
                        .addTo(temp);
                    markerlistnotupdated.push(mrkr)

                    setMarkersList(markersList => {
                        let tempmklst = [...markersList]
                        tempmklst.push(mrkr)
                        return tempmklst
                    })
                    mrkr.getElement().addEventListener('click', () => { markerClick(rd, ind) })

                }

                return temp

            })
        })

    }



    function markerClick(road, index) {
        console.log("false in docble")

        const events = document.getElementsByClassName('rcm-event')
        for (let event of events) {
            if (event.id === 'rcm-event-' + index) {
                event.scrollIntoView({ behavior: "smooth", block: "center" })
                event.classList.add('ring-4')
                event.classList.add('ring-blue-400')
                event.classList.add('rounded-lg')
            }
            else {
                event.classList.remove('ring-4')
                event.classList.remove('ring-blue-800')
            }
        }
        // const event = document.getElementById('rcm-event-'+index)
        // event.scrollIntoView()
        const video = document.getElementById('rcm-vid')
        const image = document.getElementById('rcm-img')
        const seek = road[index].DetectionTime
        console.log("seek is" + seek)
        image.src = road[index].EventFrame
        video.fastSeek(seek)
        video.pause()


        console.log("clicked")
        markerlistnotupdated.map(marker => {
            console.log("removing-temp")
            marker.remove()
        })
        markerlistnotupdated = []
        markersList.map(marker => {
            console.log("removing")
            marker.remove()
        })
        setMarkersList([])

        road.map((ev, ind) => {
            console.log("inside")
            setMap(mp => {
                const temp = mp
                if (ind === index) {
                    console.log("if")
                    const mrkr = new mapboxgl.Marker({ color: 'red' })
                        .setLngLat([ev.Longitude, ev.Latitude])
                        .addTo(temp);
                    markerlistnotupdated.push(mrkr)
                    setMarkersList(markersList => {
                        let tempmklst = [...markersList]
                        tempmklst.push(mrkr)
                        return tempmklst
                    })
                    mrkr.getElement().addEventListener('click', () => { markerClick(road, ind) })

                }
                else {
                    console.log("else")
                    const mrkr = new mapboxgl.Marker({ color: 'blue' })
                        .setLngLat([ev.Longitude, ev.Latitude])
                        .addTo(temp);
                    markerlistnotupdated.push(mrkr)
                    setMarkersList(markersList => {
                        let tempmklst = [...markersList]
                        tempmklst.push(mrkr)
                        return tempmklst
                    })
                    mrkr.getElement().addEventListener('click', () => { markerClick(road, ind) })

                }
                return temp

            })
        })
    }

    return (
        <>
            {/* <Navbar /> */}
            <div className="fixed z-90 w-full text-left bg-gray-700">
                <button onClick={() => setIsActive(current => !current)} className="mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-sm px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800" type="button" data-drawer-target="drawer" data-drawer-show="drawer" aria-controls="drawer">
                    Select Road/Highway <FontAwesomeIcon className='ml-2' />
                </button>
                <button onClick={() => { handleUploadModal() }} className="mt-1 mb-1 ml-2 text-white focus:ring-4 font-medium rounded-md text-sm px-2.5 py-1.5 mr-2 bg-gray-600 hover:bg-blue-700 focus:outline-none focus:ring-blue-800" type="button">
                    Upload Video <FontAwesomeIcon className='ml-2' />
                </button>
            </div>
            <div id="drawer" className="fixed top-12 left-0 z-60 w-64 h-screen p-4 overflow-y-auto transition-transform -translate-x-full bg-gray-800" tabindex="-1" aria-labelledby="drawer-navigation-label">
                <h5 id="drawer-navigation-label" className="text-base font-semibold uppercase text-gray-400">Menu</h5>
                <button onClick={() => handleClick()} type="button" data-drawer-hide="drawer" aria-controls="drawer" className="text-gray-400 bg-transparent rounded-lg text-sm p-1.5 absolute top-2.5 right-2.5 inline-flex items-center hover:bg-gray-600 hover:text-white" >
                    <FontAwesomeIcon icon={faArrowLeft} />
                    <span className="sr-only">Close menu</span>
                </button>
                <div className="py-4 overflow-y-auto">
                    <ul className="space-y-2 font-medium mt-2">
                        {
                            roadList.map(road => {
                                return (
                                    <li >
                                        {/* <FaVideo /> */}
                                        <span className="flex w-full ml-3 items-center p-2 rounded-lg text-white hover:bg-gray-700" onClick={() => playVideo(road)} >{road.VideoName}</span>
                                    </li>
                                )
                            })
                        }
                    </ul>
                </div>
            </div>
            <div id="vid-box" className={"mt-10 p-2 h-full" + (isActive ? " sm:ml-64" : " sm:ml-4")}>
                <div className={"flexing flex-row"}>
                    <div className='fb-50'>
                        <video id='rcm-vid' controls autoplay poster={defaultPoster} className='vid rounded-lg'></video>
                    </div>
                    <div className='fb-50'>
                        <div id="map" className='rounded-lg' style={{ width: '100%', height: '100%' }}></div>
                    </div>
                    <div id="rcm-events-list" className='shadow-inner h-72 space-y-2 shadow-2xl bg-gray-800 text-white p-2 rounded-lg fb-50 overflow-auto'>
                        <span className="ml-3">
                            List of Events
                        </span>
                        <ul className="select-none space-y-2 p-2 font-medium h-auto ">
                            {
                                selectedRoad.map((val, index) => {
                                    return (
                                        <li className='rcm-event' id={"rcm-event-" + index} onDoubleClick={() => { doubleSeekToEvent(val, index) }} onClick={() => { seekToEvent(val, index) }} key={index}>

                                            <div className="w-full border rounded-lg shadow p-2 bg-gray-600 focus:ring-4 focus:ring-blue-700 hover:bg-blue-700 border-gray-700">
                                                <div className="flex items-center justify-between mb-4">
                                                    <h5 className="text-xl font-bold leading-none text-white">Detected Event</h5>
                                                </div>
                                                <div className='flow-root'>
                                                    <ul role="list" className="divide-y divide-gray-700">
                                                        <li >
                                                            <div className="flex items-center ">
                                                                <div className="flex-shrink-0">
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="ml-8 text-xs font-medium truncate text-white">
                                                                        Event Name
                                                                    </p>
                                                                </div>
                                                                <div className="mr-8 inline-flex items-center text-base font-semibold text-white">
                                                                    Pothole
                                                                </div>
                                                            </div>
                                                        </li>
                                                        <li >
                                                            <div className="flex items-center">
                                                                <div className="flex-shrink-0">
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="ml-8 text-xs font-medium truncate text-white">
                                                                        Time
                                                                    </p>
                                                                </div>
                                                                <div className="mr-8 inline-flex items-center text-base font-semibold text-white">
                                                                    {val.TimeOfEvent}
                                                                </div>
                                                            </div>
                                                        </li>
                                                        <li >
                                                            <div className="flex items-center">
                                                                <div className="flex-shrink-0">
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="ml-8 text-xs font-medium truncate text-white">
                                                                        Latitude
                                                                    </p>
                                                                </div>
                                                                <div className="mr-8 inline-flex items-center text-base font-semibold text-white">
                                                                    {val.Latitude}
                                                                </div>
                                                            </div>
                                                        </li>
                                                        <li >
                                                            <div className="flex items-center">
                                                                <div className="flex-shrink-0">
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="ml-8 text-xs font-medium truncate text-white">
                                                                        Longitude
                                                                    </p>
                                                                </div>
                                                                <div className="mr-8 inline-flex items-center text-base font-semibold text-white">
                                                                    {val.Longitude}
                                                                </div>
                                                            </div>
                                                        </li>
                                                        <li>
                                                            <div className="flex items-center">
                                                                <div className="flex-shrink-0">
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="ml-8 text-xs font-medium truncate text-white">
                                                                        Event Confidence
                                                                    </p>
                                                                </div>
                                                                <div className="mr-8 inline-flex items-center text-base font-semibold text-white">
                                                                    {val.EventConfidence}
                                                                </div>
                                                            </div>
                                                        </li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </li>
                                    )
                                })

                            }
                        </ul>
                    </div>
                    <div className='fb-50'>
                        <img id='rcm-img' />
                    </div>
                </div>
            </div>
            <UploadModal showUpload={showUpload} onClose={handleUploadClose} />


        </>

    )
}

export default RoadCondition
