import React from "react";
import { X } from "lucide-react";
import axios from "axios";

export default function ArchiveModal({ showSnap, dat, exportEnd, exportStart, cameraName, onClose }) {
    const apiUrl = localStorage.getItem("api_node");

    if (!showSnap) return null;

    function startArchive() {

        if (document.getElementById('tag').value.includes(" ")) {
            alert("Tag must not contain spaces");
            return;
        }
        if (document.getElementById('tag').value == "") {
            alert("Enter a Tag");
            return;
        }
        // console.log(selectedDate);
        let date = dat;
        date.setHours(6);
        if (!cameraName) {
            window.alert("Please Select a Camera");
            return;
        }
        if (!exportStart || !exportEnd || !date) {
            window.alert("Please Provide Values for all fields");
            return;
        }
        if (exportStart > exportEnd) {
            window.alert("Choose Valid Time Ranges");
            return;
        }
        document.getElementById("loader").classList.toggle("hidden");
        const data = {
            date: date,
            start: exportStart,
            end: exportEnd,
            camera: cameraName,
            tag: document.getElementById('tag').value,
        };
        axios
            .post(apiUrl + "archiveVideo/", data)
            .then((res) => {
                document.getElementById("loader").classList.toggle("hidden");

                // const a = document.createElement("a");
                // a.href = apiUrl + res.data;
                // document.body.appendChild(a);
                // a.click();
                // document.body.removeChild(a);
                onClose()
            })
            .catch((err) => {
                document.getElementById("loader").classList.toggle("hidden");
                console.log(err);
                window.alert(err.response.data.message);
                onClose()
            });
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[98] p-4">
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-[90%] md:max-w-[70%] max-h-[90vh] flex flex-col overflow-hidden">

                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 md:top-5 md:right-5 text-gray-500 hover:text-red-500 transition"
                >
                    <X size={24} />
                </button>

                {/* Modal Header */}
                <h2 className="text-xl font-semibold text-center mt-4">Archive Video</h2>
                <div
                    className=" ml-8 mr-8 mt-8 flex-grow grid grid-cols-1 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-3 2xl:gap-10 "
                >

                    <div>
                        <label
                            htmlFor="tag"
                            className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-bold text-gray-700"
                        >
                            Enter Tag
                        </label>
                        <input
                            id="tag"
                            name="tag"
                            className="mt-1 2xl:mt-4 block w-full rounded-lg border-4 border-gray-700 p-1 sm:p-1 md:p-1   shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="device-name"
                            className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                        >
                            Camera Name
                        </label>
                        <input
                            readOnly
                            name="device-name"
                            value={cameraName}
                            className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1   shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="start"
                            className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                        >
                            Start Time
                        </label>
                        <input
                            readOnly
                            name="start"
                            value={exportStart}
                            className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1   shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="end"
                            className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                        >
                            End Time
                        </label>
                        <input
                            readOnly
                            name="end"
                            value={exportEnd}
                            className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1   shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="date"
                            className="block text-sm md:!text-sm lg:text-base xl:text-base 2xl:text-4xl font-medium text-gray-700"
                        >
                            Date
                        </label>
                        <input
                            readOnly
                            name="date"
                            value={dat}
                            className="mt-1 2xl:mt-4 block w-full rounded-lg border border-gray-300 p-1 sm:p-1 md:p-1   shadow-sm focus:border-green-500 focus:ring-1 focus:ring-green-500"
                        />
                    </div>


                </div>
                {/* Image Container (Prevents Overflow) */}
                {/* <input id="tag" className="flex-1 overflow-y-auto flex justify-center items-center p-4 mr-4 ml-4 border-2 border-gray-700" /> */}


                {/* Download Button (Always Stays Inside the Box) */}
                <div className="p-4 flex justify-center">
                    <button
                        onClick={startArchive}
                        className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-md shadow-md transition"
                    >
                        Archive
                    </button>
                </div>
            </div>
        </div>
    );
}
