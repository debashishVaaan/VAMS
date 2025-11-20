// import { motion, AnimatePresence } from "framer-motion";
import React from "react";
import { useState } from "react";
import { FaFastBackward, FaFastForward } from "react-icons/fa";
import { FaPlay } from "react-icons/fa";

export default function Modal(props) {
  var varDate = new Date();
  const [timeState, setTimeState] = useState(varDate.toLocaleTimeString());
  const [duration, setDuration] = useState(varDate.toLocaleTimeString());
  if (!props.show) {
    return null;
  } else {

    function setIST() {
      try {
        const videoplayer = document.getElementById('video')
        var percentage = (videoplayer.currentTime / videoplayer.duration) * 100;
        var customSeekbar = document.querySelector("#custom-seekbar span");
        customSeekbar.style.width = percentage + "%";

        document.getElementById('custom-seekbar').addEventListener('click', function (e) {
          var offset = e.currentTarget.getBoundingClientRect();
          var left = e.pageX - offset.left;
          var totalWidth = e.currentTarget.clientWidth;
          var percentage = (left / totalWidth);
          var vidTime = videoplayer.duration * percentage;
          videoplayer.currentTime = vidTime;
        })

        // const currvidTime  = event.target.currentSrc;
        const currvidTime = videoplayer.currentSrc;
        const vidDuration = videoplayer.duration;

        varDate.setHours(parseInt(currvidTime.split('T')[1].slice(0, 2)))
        varDate.setMinutes(parseInt(currvidTime.split('T')[1].slice(2, 4)))
        varDate.setSeconds(parseInt(currvidTime.split('T')[1].slice(4, 6)))
        let forDuration = new Date(varDate)
        var timeinseconds = videoplayer.currentTime

        forDuration.setHours(forDuration.getHours() + ((vidDuration / 60) / 60))
        forDuration.setMinutes(forDuration.getMinutes() + (vidDuration / 60))
        forDuration.setSeconds(forDuration.getSeconds() + (vidDuration % 60))
        // var timeinseconds = event.target.currentTime

        // console.log(varDate.getSeconds()+(timeinseconds%60))
        varDate.setHours(varDate.getHours() + ((timeinseconds / 60) / 60))
        varDate.setMinutes(varDate.getMinutes() + (timeinseconds / 60))
        varDate.setSeconds(varDate.getSeconds() + (timeinseconds % 60))
        // console.log(varDate.getSeconds()+'v')
        setTimeState(varDate.toLocaleTimeString())
        setDuration(forDuration.toLocaleTimeString())
        // console.log(dateState.getSeconds())

      }
      catch (e) { console.log(e) }
      // console.log(dateState.getSeconds())
    }
    function prevfunction() {
      console.log('prev')
      const videoplayer = document.getElementById('video')
      videoplayer.controls = false;

      const newVideoPlayer = document.createElement('video');
      newVideoPlayer.id = 'video';
      // newVideoPlayer.setAttribute('controls', '');
      newVideoPlayer.setAttribute('autoplay', '');
      const currentsource = videoplayer.currentSrc;
      const currentIndex = props.videoList.indexOf(currentsource.split('/')[5]);
      console.log(currentIndex)
      const nextIndex = currentIndex - 1;

      if (nextIndex >= 0) {
        const nextVideo = props.videoList[nextIndex];
        const nextSourceElement = document.createElement('source');
        // nextSourceElement.setAttribute('src', 'http://127.0.0.1:8080/Recordings/' + props.cameraName + '/' + nextVideo);
        nextSourceElement.setAttribute('src', 'http://192.168.0.15:8000/Recordings/' + props.cameraName + '/' + nextVideo);

        nextSourceElement.setAttribute('type', 'video/mp4');

        newVideoPlayer.appendChild(nextSourceElement);
        newVideoPlayer.load();
        newVideoPlayer.addEventListener('canplaythrough', () => {
          try {
            videoplayer.parentNode.replaceChild(newVideoPlayer, videoplayer);
            videoplayer.remove();

            newVideoPlayer.play();
            // newVideoPlayer.ontimeupdate
            newVideoPlayer.addEventListener('timeupdate', () => {
              setIST();
            })
          }
          catch (err) { console.log(err) }

        })
        newVideoPlayer.addEventListener('ended', () => {
          endfunction();
        })
      }
    }

    function endfunction() {
      console.log('ended')
      const videoplayer = document.getElementById('video')
      videoplayer.controls = false;

      const newVideoPlayer = document.createElement('video');
      newVideoPlayer.id = 'video';
      // newVideoPlayer.setAttribute('controls', '');
      newVideoPlayer.setAttribute('autoplay', '');
      const currentsource = videoplayer.currentSrc;
      const currentIndex = props.videoList.indexOf(currentsource.split('/')[5]);
      console.log(currentIndex)
      const nextIndex = currentIndex + 1;

      if (nextIndex < props.videoList.length) {
        const nextVideo = props.videoList[nextIndex];
        const nextSourceElement = document.createElement('source');
        // nextSourceElement.setAttribute('src', 'http://127.0.0.1:8080/Recordings/' + props.cameraName + '/' + nextVideo);
        nextSourceElement.setAttribute('src', 'http://192.168.0.15:8000/Recordings/' + props.cameraName + '/' + nextVideo);

        nextSourceElement.setAttribute('type', 'video/mp4');

        newVideoPlayer.appendChild(nextSourceElement);
        newVideoPlayer.load();
        newVideoPlayer.addEventListener('canplay', () => {
          try {
            videoplayer.parentNode.replaceChild(newVideoPlayer, videoplayer);
            videoplayer.remove();

            newVideoPlayer.play();
            // newVideoPlayer.ontimeupdate
            newVideoPlayer.addEventListener('timeupdate', () => {
              setIST();
            })
          }
          catch (err) { console.log(err) }

        })
        newVideoPlayer.addEventListener('ended', () => {
          endfunction();
        })
      }
    }

    function pausefunction() {
      const videoplayer = document.getElementById('video')
      videoplayer.pause();
    }

    function playfunction() {
      const videoplayer = document.getElementById('video')
      videoplayer.play();
    }
    function fullscrn() {
      console.log('full')
      var videoContainer = document.getElementById("video");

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
    return (
      <div className="modal">
        <div className="modal-content">
          <div className="modal-body">
            <div className="videoContainer">
              <div className="customControls">
                <button onClick={fullscrn} className="control-btn">FullScrn</button>
                <button onClick={prevfunction} className="control-btn">Prev</button>
                <button onClick={pausefunction} className="control-btn">Pause</button>
                <button onClick={playfunction} className="control-btn">Play</button>
                <button onClick={endfunction} className="control-btn">Next</button>
                <div id="custom-seekbar">
                  <span>

                  </span>
                </div>
                <div className="time">
                  {/* {dateState.toLocaleString('en-US', {
                  hour: 'numeric',
                  minute: 'numeric',
                  second: 'numeric',
                  hour12: true,
                })} */
                    timeState + ' / '
                  }
                  <span className="duration">{duration}</span>
                </div>

              </div>
              <video onTimeUpdate={setIST} onEnded={endfunction} id='video' autoPlay src={props.videoURL}>Earth says hello!
              </video>
            </div>

          </div>
          <button className="modal-button" onClick={props.onClose}>
            X
          </button>

        </div>
      </div>
    );
  }
}