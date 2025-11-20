import React, { useEffect, useRef } from 'react';
import './LiveStreamPopup.css';
import Mpegts from 'mpegts.js';

function LiveStreamPopup({ url, onClose }) {
    const videoRef = useRef(null);

    useEffect(() => {
        let player;
        if (Mpegts.getFeatureList().mseLivePlayback) {
            player = Mpegts.createPlayer({
                type: 'mse',
                isLive: true,
                url
            });
            player.attachMediaElement(videoRef.current);
            player.load();
            player.play();
        }

        return () => {
            if (player) {
                player.destroy();
                player = null;
            }
        };
    }, [url]);

    return (
        <div className="live-stream-popup">
            <div className="live-stream-popup-content">
                <button onClick={onClose} className="close-btn">Close</button>
                <video ref={videoRef} controls autoPlay />
            </div>
        </div>
    );
}

export default LiveStreamPopup;


