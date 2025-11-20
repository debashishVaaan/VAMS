// SuccessOverlay.js
import React from "react";
import "./AddOverlay.css";

function SuccessOverlay({ message }) {
  return <div className="top-overlay">{message}</div>;
}

export default SuccessOverlay;
