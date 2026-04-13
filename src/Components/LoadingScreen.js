import React from "react";
import "./LoadingScreen.css";

function LoadingScreen({ title = "Loading", message = "Preparing your workspace and loading the latest view." }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite" aria-busy="true">
      <div className="loading-screen__backdrop" />

      <div className="loading-screen__panel">
        <div className="loading-screen__accent" />

        <div className="loading-screen__inner">
          <div className="loading-screen__logo-shell">
            <img
              className="loading-screen__logo"
              src={`${process.env.PUBLIC_URL}/VaaanLogo.png`}
              alt="VaaaN Infra logo"
            />
          </div>

          <p className="loading-screen__eyebrow">VaaaN Infra</p>
          <h1 className="loading-screen__title">{title}</h1>
          <p className="loading-screen__message">{message}</p>

          <div className="loading-screen__progress" aria-hidden="true">
            <div className="loading-screen__bar" />
            <span className="loading-screen__status">Syncing</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoadingScreen;
