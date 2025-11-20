import React from "react";
import { useState } from "react";
import axios from "axios";
export default function UploadModal(props) {
    const [VideoFile, setVideoFile] = useState("")
    const [ProjectName, setProjectName] = useState("")
    const [StreetName, setStreetname] = useState()
    const [SRTFile, setSRTFile] = useState()
    const [uploadProgress, setUploadProgress] = useState(0);
    const apiUrl = localStorage.getItem('api')

    if (!props.showUpload) {
        return null;
    } else {


        function handleSubmit(event) {
            event.preventDefault()
            const url = apiUrl+'rcm_data_upload/';
            const formData = new FormData();
            formData.append('VideoFile', VideoFile);
            formData.append('SRTFile', SRTFile)
            const Data = {
                // 'ProjectName':ProjectName,
                // 'StreetName':StreetName,
                'VideoFile': VideoFile,
                'SRTFile':SRTFile,
            }
            const config = {
                headers: {
                    'content-type': 'multipart/form-data',
                },
                onUploadProgress: function (progressEvent) {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(percentCompleted);
                }
            };
            axios.post(url, formData, config).then((response) => {
                console.log(response.data);
            });

        }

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
        // let myImg  = document.getElementById("snapshot")
        // myImg.src = props.dataUrl
        return (
            <div className="snap-modal bg-gray-800">
                <div className="upload-modal-content bg-gray-800">
                    {/* <h1 className="mt-3 text-lg font-bold">Snapshot</h1> */}
                    <div className="flex flex-row justify-between">
                        <h1 className="block mb-4 text-lg font-medium text-white">Upload Video and Lat/Lng</h1>
                        <button className=" rounded-md modal-button" onClick={props.onClose}>
                            X
                        </button>

                    </div>
                    {

                        <div className="modal-body mt-0">
                        <label className="mt-4 block mb-2 text-md font-medium text-white" for="project_input">Project Name</label>
                        <input onChange={(e) => setProjectName(e.target.value)} className="block w-full text-sm border rounded-sm text-gray-400 focus:outline-none bg-gray-700 border-gray-600 placeholder-gray-400" id="project_input" type="text" ></input>
                        <label className="mt-4 block mb-2 text-md font-medium text-white" for="street_input">Road/Highway Name</label>
                        <input onChange={(e) => setStreetname(e.target.value)} className="block w-full text-sm border rounded-sm text-gray-400 focus:outline-none bg-gray-700 border-gray-600 placeholder-gray-400" id="street_input" type="text" ></input>
                        <label className="mt-4 block mb-2 text-md font-medium text-white" for="file_input">Video file</label>
                        <input onChange={(e) => setVideoFile(e.target.files[0])} className="block w-full text-sm border rounded-lg cursor-pointer text-gray-400 focus:outline-none bg-gray-700 border-gray-600 placeholder-gray-400" id="file_input" type="file"></input>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-300" id="file_input_help">MP4, MKV, AVI or TS Files.</p>
                        <label className="mt-4 block mb-2 text-md font-medium text-white" for="file_input">Lat/Lng file</label>
                        <input onChange={(e) => setSRTFile(e.target.files[0])} className="block w-full text-sm border rounded-lg cursor-pointer text-gray-400 focus:outline-none bg-gray-700 border-gray-600 placeholder-gray-400" id="file_input" type="file"></input>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-300" id="file_input_help">TXT files</p>


                        {/* <label className="mt-2 block mb-2 text-lg font-medium text-gray-900 dark:text-white" for="large_size">SRT file input</label>
                        <div className="flex items-center justify-center w-full">
                            <label for="dropzone-file" className="flex flex-col items-center justify-center w-full h-64 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 dark:hover:bg-bray-800 dark:bg-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:hover:border-gray-500 dark:hover:bg-gray-600">
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <svg className="w-8 h-8 mb-4 text-gray-500 dark:text-gray-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
                                        <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2" />
                                        </svg>
                                    <p className="mb-2 text-sm text-gray-500 dark:text-gray-400"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">SVG, PNG, JPG or GIF (MAX. 800x400px)</p>
                                    </div>
                                <input id="dropzone-file" type="file" className="hidden" />
                            </label>
                        </div> */}
                        <div className="flex flex-row justify-between">
                            <div></div>
                            <button onClick={handleSubmit} className='mb-4 rounded-md submit-button' type="submit">Submit</button>
                            {/* <progress value={uploadProgress} max="100"></progress> */}
                        </div>



                        <div className="flex justify-between mb-1">
                            <span className="text-base font-medium text-blue-700 dark:text-white">Progress</span>
                            <span className="text-sm font-medium text-blue-700 dark:text-white">{uploadProgress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                            <div className="bg-blue-600 h-2.5 rounded-full" style={{width:uploadProgress+"%"}}></div>
                        </div>



                    </div >
                    }
                </div>
            </div>
        );
    }
}