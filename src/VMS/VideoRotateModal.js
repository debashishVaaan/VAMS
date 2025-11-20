import React from "react";
export default function VideoRotateModal(props) {

  if (!props.showRotate) {
    return null;
  } else {
    // setFilteredList([...props.cameraList])
    // const filterbyCamera = (event) => {
    //     const query = event.target.value;
    //     updatedList = [...props.cameraList]
    //     updatedList = updatedList.filter((item) => {
    //         if (item.toLowerCase().includes(query.toLowerCase()))
    //             return item;
    //     })
    //     setFilteredList(updatedList)
    // }
    return (
      <div className="rotate-modal">
        <div className="rotate-modal-content">
          <h1 className="mt-12 text-lg font-bold">Enter Angle in Degrees</h1>
          <button className="rotate-modal-button" onClick={props.onClose}>
            X
          </button>
          <input id="rotate-input" type="number" />

          <button onClick={() => {

            if (document.getElementById("rotate-input").value) {
              let angle = document.getElementById("rotate-input").value
              const radians = angle * Math.PI / 180; // Convert angle to radians

              // Calculate the scale based on the angle of rotation
              const scale = 1 / (Math.abs(Math.cos(radians)) + Math.abs(Math.sin(radians)));
              // const scale = 1 / (Math.max(Math.cos(angle)),Math.abs(Math.sin(angle)));
              // const scale = Math.max(1 /Math.abs(Math.cos(radians)),1/Math.abs(Math.sin(radians)));

              // let video = document.getElementById("hls-"+parseInt(props.video))
              // console.log(props.refer)
              // console.log(props.refer[parseInt(props.video)])
              // width: calc(100% * cos(45deg));
              // height: calc(100% * cos(45deg));
              // props.refer[parseInt(props.video)].style.height =`calc(100%*cos(${document.getElementById("rotate-input").value}deg))`
              // props.refer[parseInt(props.video)].style.width =`calc(100%*cos(${document.getElementById("rotate-input").value}deg))`
              // props.refer[parseInt(props.video)].style.trnasform =`calc(100%*cos(${document.getElementById("rotate-input").value}deg))`


              props.refer[parseInt(props.video)].style.transform = `rotate(${angle}deg) scale(${scale})`
              sessionStorage.setItem(props.video + '-angle', angle)
              sessionStorage.setItem(props.video + '-scale', scale)
              // if(localStorage.getItem("rotated-"+props.video)){
              //     let videoclass = localStorage.getItem("rotated-"+props.video)
              //     console.log(videoclass)
              //     video.classList.remove(videoclass)
              // }
              // let classnameRotate = "rotate-["+(parseInt(document.getElementById("rotate-input").value))+"deg]"
              // video.classList.add(classnameRotate.toString())
              // localStorage.setItem("rotated-"+props.video,classnameRotate)
              // console.log("inside rotate")
            }
            props.onClose()
          }} className="mt-3 text-white rounded-sm bg-green-500 p-2 ml-auto mr-8">Rotate Video</button>

        </div>
      </div>
    );
  }
}