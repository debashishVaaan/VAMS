// LoadingOverlay.js
import React from 'react';
import './AddOverlay.css';

function LoadingOverlay({ message }) {
    return (
        <div className="fullscreen-overlay">
            {message}
        </div>
    );
}

export default LoadingOverlay;
