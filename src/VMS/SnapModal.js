import React from "react";
import { X } from "lucide-react";
import axios from "axios";

export default function SnapModal({ showSnap, dataUrl, onClose }) {
    const nodeApi = localStorage.getItem("api_node");

    if (!showSnap) return null;

    const downloadImage = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append("name", dataUrl[1]);
        formData.append("time", dataUrl[2]);
        formData.append("image", dataUrl[0], "img.png");

        // Create a temporary link for downloading the image
        const a = document.createElement("a");
        a.download = "snapshot.png";
        a.href = dataUrl[3];
        a.click();

        try {
            const res = await axios.post(nodeApi + "uploadSnap", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            console.log("Success: ", res.data);
        } catch (err) {
            console.error("Error: ", err);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[999] p-4">
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-[90%] md:max-w-[70%] max-h-[90vh] flex flex-col overflow-hidden">

                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 md:top-5 md:right-5 text-gray-500 hover:text-red-500 transition"
                >
                    <X size={24} />
                </button>

                {/* Modal Header */}
                <h2 className="text-xl font-semibold text-center mt-4">Snapshot</h2>

                {/* Image Container (Prevents Overflow) */}
                <div className="flex-1 overflow-y-auto flex justify-center items-center p-4">
                    <img
                        className="w-full h-auto max-h-[70vh] rounded-md border shadow-sm object-contain"
                        src={dataUrl[3]}
                        alt="Snapshot"
                    />
                </div>

                {/* Download Button (Always Stays Inside the Box) */}
                <div className="p-4 flex justify-center">
                    <button
                        onClick={downloadImage}
                        className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-md shadow-md transition"
                    >
                        Download
                    </button>
                </div>
            </div>
        </div>
    );
}
