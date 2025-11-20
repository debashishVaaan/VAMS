import React, { useEffect, useState } from "react";
import { useRef } from 'react';

import Mpegts from "mpegts.js";
import axios from "axios";
import Hls from "hls.js";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faCamera, faRecordVinyl, faRectangleXmark, faSpinner, faSquareFull, faTimes } from '@fortawesome/free-solid-svg-icons';
import SnapModal from "./SnapModal";
export default function InstantModal(props) {

    const apiUrl = localStorage.getItem('api_node')
    const wsUrl = localStorage.getItem('ws')
    let instantCamera = localStorage.getItem('instantCamera')
    var record = useRef()
    const [recording, setRecording] = useState(false)
    var recordedChunks = useRef()
    var media = useRef()


    //   useEffect(()=>{
    //     function getVideoList(cameraName) {
    //         // let url = 'http://127.0.0.1:8080/Recordings/' + cameraName
    //         let url = apiUrl + 'Recordings/' + instantCamera

    //         const data = axios.get(url).then((res) => {
    //             // if (videoCount == 0 && videoList.length == 0) setVidsarr(() => { return res.data })
    //             // else if (videoCount == 3 && videoList.length != 0) setVidsarr(() => { return res.data })
    //             // else if (videoCount == 0) setVidsarr(() => { return res.data })
    //             // else if (videoCount == 1) setVidsarr(() => { return res.data })
    //             // else if (videoCount == 2) setVidsarr(() => { return res.data })
    //             let temp = res.data.sort()
    //             localStorage.setItem('instantURL',temp[0])
    //             console.log(res.data)
    //         }).catch(e => { console.log(e) })
    //         // filterbyDate(document.getElementById("by-date"))/
    //         // console.log(data.data)
    //     }
    //     getVideoList()
    //   },[])
    var player

    var dataUrl = useRef([])

    let canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    let ctx = canvas.getContext('2d');

    // function start(){
    //     setRecording(record=>!record)

    // }
    // function stop(){
    //     setRecording(record=>!record)

    // }

    // function stopRecording() {
    //     media.current.stop()
    //     // setRecording(record=>!record)
    //     record.current = true
    // }



    function handleSnapClose() {
        props.showSnap(false)
    }

    if (!props.showInstant) {
        return null;
    } else {
        function startRecording() {
            if (!record.current) {
                document.getElementById('recordVinyl').classList.toggle('text-red-500')
                record.current = true
                let time = new Date()
                time = time.toISOString().replaceAll("/", '').replaceAll('T', '').replaceAll(',', '').replaceAll(' ', '').replaceAll(':', '')
                time = time.substring(0, 16).replaceAll('-', '')

                const video = document.getElementById("instant-replay-video");
                const stream = video.captureStream()
                recordedChunks.current = []
                const options = { mimeType: "video/webm;codecs=h264" }
                const mediaRecorder = new MediaRecorder(stream, options)
                media.current = mediaRecorder
                mediaRecorder.ondataavailable = handleDataAvailable;
                mediaRecorder.start()
                // setRecording(record=>!record)
                record.current = true


                function handleDataAvailable(e) {
                    if (e.data.size > 0) {
                        recordedChunks.current.push(e.data)
                        download()
                    }
                }

                function download() {
                    const blob = new Blob(recordedChunks.current, { type: 'video/webm' })
                    const url = URL.createObjectURL(blob)
                    const formData = new FormData();
                    formData.append('name', instantCamera)
                    formData.append('time', time)
                    formData.append('video', blob, 'recording.webm');

                    // formData.append('name', document.getElementById('cen'+i).innerText)
                    axios.post(apiUrl + 'uploadClip', formData, {
                        headers: {
                            'Content-Type': 'multipart/form-data'
                        }
                    }).then(res => {
                        console.log(res)
                    }).catch(err => { console.log(err) })
                    const a = document.createElement('a')
                    a.href = url;
                    a.download = "video.webm"
                    a.click();
                    window.URL.revokeObjectURL(url)
                }
            }
            else {
                document.getElementById('recordVinyl').classList.toggle('text-red-500')
                record.current = false
                media.current.stop()
            }
        }


        function snapshot() {
            let video = document.getElementById("instant-replay-video");
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            let camera = instantCamera
            let time = new Date()
            time = time.toISOString().replaceAll("/", '').replaceAll('T', '').replaceAll(',', '').replaceAll(' ', '').replaceAll(':', '')
            time = time.substring(0, 16).replaceAll('-', '')
            // time = time.toLocaleString().replaceAll("/", '').replaceAll('T', '').replaceAll(',', '').replaceAll(' ', '').replaceAll(':', '')
            //convert to desired file format

            let dataURI
            canvas.toBlob((blob) => {
                dataURI = blob
                dataUrl.current = [dataURI, camera, time, canvas.toDataURL()]
                props.showSnap(true)
            });

            // setDataUrl([dataURI, camera, time])

        }
        function getVideoList(cameraName) {
            // let url = 'http://127.0.0.1:8080/Recordings/' + cameraName
            let url = apiUrl + 'Instant/' + instantCamera
            setTimeout(function () {
                var x = document.getElementById("instant-replay-video");
                // console.log(apiUrl + 'Recordings/' + instantCamera + '/' + temp[temp.length - 1])
                createHLS(apiUrl + 'Instant/' + instantCamera + '/' + "index.m3u8", x)
            }, 50);

            // const data = axios.get(url).then((res) => {
            //     // if (videoCount == 0 && videoList.length == 0) setVidsarr(() => { return res.data })
            //     // else if (videoCount == 3 && videoList.length != 0) setVidsarr(() => { return res.data })
            //     // else if (videoCount == 0) setVidsarr(() => { return res.data })
            //     // else if (videoCount == 1) setVidsarr(() => { return res.data })
            //     // else if (videoCount == 2) setVidsarr(() => { return res.data })

            //     console.log(res.data)
            //     let temp = res.data.sort()
            //     // localStorage.setItem('instantURL',temp[0])
            // }).catch(e => { console.log(e) })
            // filterbyDate(document.getElementById("by-date"))/
            // console.log(data.data)
        }
        getVideoList()
        async function createHLS(url, vid) {
            var config = {
                maxBufferLength: 3600,                  // Maximum buffer length in seconds
                // backBufferLength: 3600,                // Buffer up to 30 minutes for seeking
                manifestLoadPolicy: {
                    default: {
                        maxTimeToFirstByteMs: 20000,
                        maxLoadTimeMs: 20000,
                        timeoutRetry: {
                            maxNumRetry: 2,
                            retryDelayMs: 5000
                        },
                        errorRetry: {
                            maxNumRetry: 1,
                            retryDelayMs: 5000,
                            maxRetryDelayMs: 8000
                        }
                    }
                },
                fragLoadPolicy: {
                    default: {
                        maxTimeToFirstByteMs: 20000,
                        maxLoadTimeMs: 20000,
                        timeoutRetry: {
                            maxNumRetry: 4,
                            retryDelayMs: 2000
                        },
                        errorRetry: {
                            maxNumRetry: 6,
                            retryDelayMs: 2000,
                            maxRetryDelayMs: 8000
                        }
                    }
                },
                debug: true,
            }
            var hls = new Hls(config);
            hls.on(Hls.Events.MEDIA_ATTACHED, function () {
                console.log('video and hls.js are now bound together !');
            });
            hls.on(Hls.Events.MANIFEST_PARSED, function (event, data) {
                console.log(
                    'manifest loaded, found ' + data.levels.length + ' quality level',
                );
            });
            console.log(url)
            hls.loadSource(url);
            hls.attachMedia(vid);
            player = hls
            //   vid.play()
            // console.log("inside mpegts live")
            // try {
            //     vid.removeAttribute('src')
            //     vid.load();
            //     vid.setAttribute('src', url)
            //     vid.load();
            //     vid.addEventListener('canplay', () => {
            //         vid.play();
            //     })
            // } catch (e) {
            //     console.log(e)
            // }
        }
        //   setTimeout(function () { 
        //       var x = document.getElementById("motion-detection-video");
        //       createHLS(wsUrl+instantCamera+localStorage.getItem('instantURL') ,x)
        //      }, 50);


        return (
            <>
                <div className="motion-detection-modal">
                    <div className="instant-replay-modal-content">
                        {/* Instant Replay {instantCamera} */}
                        {/* <h1 className="mt-3 text-lg font-bold">Snapshot</h1> */}
                        <div className="flex justify-between">
                            <div>
                                <button className="cursor-pointer ml-1 mt-1 text-md" onClick={() => snapshot()}>
                                    <FontAwesomeIcon className='mr-2' icon={faCamera} />
                                </button>
                                <button id="recordVinyl" onClick={() => startRecording()}>
                                    <FontAwesomeIcon className='cursor-pointer mr-2' icon={faRecordVinyl} />
                                </button>

                            </div>
                            <div>
                                Instant Replay {instantCamera}
                            </div>
                            <div>

                                <button className="instant-modal-button" onClick={() => props.onClose(player)}>
                                    X
                                </button>
                            </div>
                        </div>
                        <div className="modal-body mt-5 pb-5">
                            <video autoPlay muted controls id="instant-replay-video" className="vid"></video>
                            {/* <img className="w-full" src={props.dataUrl} id="snapshot"/> */}
                        </div >
                    </div>
                </div>
                <SnapModal dataUrl={dataUrl.current} showSnap={props.snap} onClose={handleSnapClose} />
            </>
        );
    }
}