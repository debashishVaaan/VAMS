import React from "react";

const LiveGridLayout = () => {
  const defaultPoster =
    process.env.PUBLIC_URL +
    (localStorage.getItem("darkMode") !== "false" ? "/dark-load-modern.jpeg" : "/vid-load-modern.png");
  return (
    <div className="container-fluid">
      <div className="item item-1">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-2">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-3">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-4">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-5">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-6">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-7">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-8">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-9">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-10">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-11">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-12">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-13">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-14">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-15">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-16">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-17">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-18">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-19">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-20">
        <video poster={defaultPoster}></video>
      </div>
      <div className="item item-21">
        <video poster={defaultPoster}></video>
      </div>
    </div>
  );
};

export default LiveGridLayout;
