import React, { useRef } from "react";
import Mpegts from "mpegts.js";
export default function MotionDetectionModal(props) {



    const apiUrl = localStorage.getItem('api')
    const wsUrl = localStorage.getItem('ws')
    const event = localStorage.getItem('event')
    var player = useRef()


    let videoURL = localStorage.getItem('videoURL')

    if (!props.showMotion) {
        return null;
    } else {
        console.log(event)
        const config = {
            liveBufferLatencyChasing: true,
            liveBufferLatencyChasingOnPaused: true,
            // enableStashBuffer: false,
            liveBufferLatencyMaxLatency: 1,
            liveBufferLatencyMinRemain: 0.5,
            liveSync: true,
            liveSyncTargetLatency: 0.5,
            liveSyncMaxLatency: 1,
            liveSyncPlaybackRate: 2,
            // enableWorker: true,
            deferLoadAfterSourceOpen: false,
            // enableWorkerForMSE: true
            autoCleanupSourceBuffer: true,
            autoCleanupMaxBackwardDuration: 10,
            autoCleanupMinBackwardDuration: 5,


        }

        async function createHLS(url, vid) {
            try {

                vid.controls = false
                player.current = Mpegts.createPlayer({
                    type: 'mpegts',  // could also be mpegts, m2ts, flv
                    isLive: true,
                    // url: 'http://192.168.10.88:3001/cam9'
                    url: url,
                    hasAudio: false

                }, config);
                player.current.attachMediaElement(vid);
                player.current.on('error', (err) => {
                    // err.preventDefault()
                    console.log(err)
                })
                player.current.load();
                // vid.addEventListener('canplay', ()=>{
                // player.current.play();
                // })
                player.current.on(Mpegts.Events.ERROR, (e) => {
                    // e.preventDefault()
                    console.log(e)
                });
                player.current.on(Mpegts.ErrorTypes.MEDIA_ERROR, (e) => {
                    // e.preventDefault()
                    console.log(e)
                });
                player.current.on(Mpegts.ErrorTypes.NETWORK_ERROR, (e) => {
                    // e.preventDefault()
                    console.log(e)
                });
                player.current.on(Mpegts.ErrorTypes.OTHER_ERROR, (e) => {
                    // e.preventDefault()
                    console.log(e)
                });
                player.current.on("error", (err) => { console.log(err) })
            } catch (e) {
                console.log(e)
            }
            // vid.play().catch(e=>{console.log(e)})
        }


        // const hls = new Hls(config)
        setTimeout(function () {
            try {

                if (player.current) {
                    player.current.detachMediaElement();
                    player.current.destroy()
                    player.current = null
                }
            } catch (e) {
                console.log(e)
            }
            try {

                // y.className = "vid fb-100"
                var x = document.getElementById("motion-detection-video");
                console.log("motion url is " + props.video)
                createHLS(wsUrl + props.video + '*', x)
            } catch (e) {
                console.log(e)
            }
        }, 100);

        setTimeout(function () {
            props.onClose(player)
        }, 30000);

        // Add the "show" class to DIV

        // After 3 seconds, remove the show class from DIV
        return (
            <div className="motion-detection-modal">
                <div className="motion-detection-modal-content">
                    {event} Detected on {videoURL}
                    {/* <h1 className="mt-3 text-lg font-bold">Snapshot</h1> */}
                    <button className="modal-button" onClick={() => props.onClose(player)}>
                        X
                    </button>
                    <div className="modal-body mt-0">
                        <video autoPlay muted id="motion-detection-video" className="vid"></video>
                        {/* <img className="w-full" src={props.dataUrl} id="snapshot"/> */}
                    </div >
                </div>
            </div>
        );
    }
}