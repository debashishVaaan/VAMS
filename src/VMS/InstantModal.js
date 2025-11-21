import React, { useEffect, useState, useRef } from "react";
import Hls from "hls.js";
import axios from "axios";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCamera, faRecordVinyl } from '@fortawesome/free-solid-svg-icons';
import SnapModal from "./SnapModal";

export default function InstantModal(props) {
    const apiUrl = localStorage.getItem('api_node');
    const instantCamera = localStorage.getItem('instantCamera');

    const hlsRef = useRef(null);
    const videoRef = useRef(null);
    const record = useRef(false);
    const recordedChunks = useRef([]);
    const media = useRef(null);
    const dataUrl = useRef([]);
    const savedPosition = useRef(0);
    const isUserSeeking = useRef(false);

    const [recording, setRecording] = useState(false);

    let canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    let ctx = canvas.getContext('2d');

    // Initialize HLS only once when modal opens
    useEffect(() => {
        if (!props.showInstant || !instantCamera) return;

        const video = document.getElementById("instant-replay-video");
        if (!video) return;

        videoRef.current = video;

        const config = {
            maxBufferLength: 180,
            backBufferLength: 1800,
            maxBufferSize: 600 * 1000 * 1000,
            maxBufferHole: 0.5,

            // Critical DVR settings
            liveSyncDuration: 0,
            liveMaxLatencyDuration: Infinity,
            liveDurationInfinity: true,
            lowLatencyMode: false,
            highBufferWatchdogPeriod: 3,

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
        };

        const hls = new Hls(config);
        hlsRef.current = hls;

        hls.on(Hls.Events.MEDIA_ATTACHED, function () {
            console.log('video and hls.js are now bound together !');
        });

        hls.on(Hls.Events.MANIFEST_PARSED, function (event, data) {
            console.log('manifest loaded, found ' + data.levels.length + ' quality level');
        });

        // Prevent position jumping on manifest updates
        hls.on(Hls.Events.LEVEL_UPDATED, (event, data) => {
            if (!video.paused && !isUserSeeking.current) {
                savedPosition.current = video.currentTime;
            }
        });

        // Track user position
        const handleTimeUpdate = () => {
            if (!isUserSeeking.current) {
                const currentPos = video.currentTime;
                const timeDiff = Math.abs(currentPos - savedPosition.current);

                // If position jumped more than 5 seconds, restore it
                if (timeDiff > 5 && savedPosition.current > 0) {
                    console.log('Position jumped from', savedPosition.current, 'to', currentPos, '- restoring');
                    video.currentTime = savedPosition.current;
                } else {
                    savedPosition.current = currentPos;
                }
            }
        };

        const handleSeeking = () => {
            isUserSeeking.current = true;
            savedPosition.current = video.currentTime;
            setTimeout(() => {
                isUserSeeking.current = false;
            }, 1000);
        };

        video.addEventListener('timeupdate', handleTimeUpdate);
        video.addEventListener('seeking', handleSeeking);

        // Error handling
        hls.on(Hls.Events.ERROR, function (event, data) {
            console.error('HLS error:', data);

            if (data.fatal) {
                switch (data.type) {
                    case Hls.ErrorTypes.NETWORK_ERROR:
                        console.log('Network error, trying to recover...');
                        hls.startLoad();
                        break;
                    case Hls.ErrorTypes.MEDIA_ERROR:
                        console.log('Media error, trying to recover...');
                        hls.recoverMediaError();
                        break;
                    default:
                        console.log('Fatal error');
                        break;
                }
            }
        });

        // Load the stream
        const streamUrl = apiUrl + 'Instant/' + instantCamera + '/index.m3u8';
        console.log('Loading stream:', streamUrl);
        hls.loadSource(streamUrl);
        hls.attachMedia(video);

        // Cleanup function - CRITICAL!
        return () => {
            console.log('Cleaning up HLS instance');
            video.removeEventListener('timeupdate', handleTimeUpdate);
            video.removeEventListener('seeking', handleSeeking);

            if (hlsRef.current) {
                hlsRef.current.destroy();
                hlsRef.current = null;
            }
        };
    }, [props.showInstant, instantCamera, apiUrl]); // Only re-run if these change

    function startRecording() {
        if (!record.current) {
            document.getElementById('recordVinyl').classList.toggle('text-red-500');
            record.current = true;
            let time = new Date();
            time = time.toISOString().replaceAll("/", '').replaceAll('T', '').replaceAll(',', '').replaceAll(' ', '').replaceAll(':', '');
            time = time.substring(0, 16).replaceAll('-', '');

            const video = document.getElementById("instant-replay-video");
            const stream = video.captureStream();
            recordedChunks.current = [];
            const options = { mimeType: "video/webm;codecs=h264" };
            const mediaRecorder = new MediaRecorder(stream, options);
            media.current = mediaRecorder;
            mediaRecorder.ondataavailable = handleDataAvailable;
            mediaRecorder.start();

            function handleDataAvailable(e) {
                if (e.data.size > 0) {
                    recordedChunks.current.push(e.data);
                    download();
                }
            }

            function download() {
                const blob = new Blob(recordedChunks.current, { type: 'video/webm' });
                const url = URL.createObjectURL(blob);
                const formData = new FormData();
                formData.append('name', instantCamera);
                formData.append('time', time);
                formData.append('video', blob, 'recording.webm');

                axios.post(apiUrl + 'uploadClip', formData, {
                    headers: {
                        'Content-Type': 'multipart/form-data'
                    }
                }).then(res => {
                    console.log(res);
                }).catch(err => { console.log(err); });

                const a = document.createElement('a');
                a.href = url;
                a.download = "video.webm";
                a.click();
                window.URL.revokeObjectURL(url);
            }
        } else {
            document.getElementById('recordVinyl').classList.toggle('text-red-500');
            record.current = false;
            media.current.stop();
        }
    }

    function snapshot() {
        let video = document.getElementById("instant-replay-video");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        let camera = instantCamera;
        let time = new Date();
        time = time.toISOString().replaceAll("/", '').replaceAll('T', '').replaceAll(',', '').replaceAll(' ', '').replaceAll(':', '');
        time = time.substring(0, 16).replaceAll('-', '');

        canvas.toBlob((blob) => {
            dataUrl.current = [blob, camera, time, canvas.toDataURL()];
            props.showSnap(true);
        });
    }

    function handleSnapClose() {
        props.showSnap(false);
    }

    function handleClose() {
        // Cleanup before closing
        if (hlsRef.current) {
            hlsRef.current.destroy();
            hlsRef.current = null;
        }
        props.onClose();
    }

    if (!props.showInstant) {
        return null;
    }

    return (
        <>
            <div className="motion-detection-modal">
                <div className="instant-replay-modal-content">
                    <div className="flex justify-between">
                        <div>
                            <button className="cursor-pointer ml-1 mt-1 text-md" onClick={snapshot}>
                                <FontAwesomeIcon className='mr-2' icon={faCamera} />
                            </button>
                            <button id="recordVinyl" onClick={startRecording}>
                                <FontAwesomeIcon className='cursor-pointer mr-2' icon={faRecordVinyl} />
                            </button>
                        </div>
                        <div>
                            Instant Replay {instantCamera}
                        </div>
                        <div>
                            <button className="instant-modal-button" onClick={handleClose}>
                                X
                            </button>
                        </div>
                    </div>
                    <div className="modal-body mt-5 pb-5">
                        <video autoPlay muted controls id="instant-replay-video" className="vid"></video>
                    </div>
                </div>
            </div>
            <SnapModal dataUrl={dataUrl.current} showSnap={props.snap} onClose={handleSnapClose} />
        </>
    );
}