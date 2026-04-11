// import React, { useEffect, useState } from "react";
// import axios from "axios";
// import { Link } from "react-router-dom";
// import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
// import {
//   faPencilSquare,
//   faTrash,
//   faPlus,
// } from "@fortawesome/free-solid-svg-icons";
// import Navbar from "../Components/Navbar";
// import "./EventsList.css"; // Add appropriate CSS styles
// import { usePagination, DOTS } from "./usePagination";
// import { FaClipboardList } from "react-icons/fa6";

// const formatDate = (dateString) => {
//   const date = new Date(dateString);
//   return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
// };

// function EventsList() {
//   const [tableData, setData] = useState([]);
//   const [currentPage, setCurrentPage] = useState(1);
//   const pageSize = 10;
//   const apiUrl = localStorage.getItem("api");

//   const getData = async () => {
//     try {
//       const { data } = await axios.get(apiUrl + "events/");
//       setData(data);
//     } catch (error) {
//       console.error("Error fetching data:", error);
//     }
//   };

//   useEffect(() => {
//     getData();
//   }, []);

//   const deleteEvent = async (event) => {
//     const confirmMessage = "Are you sure you want to delete?";
//     if (window.confirm(confirmMessage)) {
//       try {
//         const response = await axios.delete(
//           `${apiUrl}events/${event.event_name}/`
//         );
//         if (response.status === 204) {
//           setData((prevData) =>
//             prevData.filter((item) => item.event_name !== event.event_name)
//           );
//         }
//       } catch (error) {
//         console.error("Error deleting event:", error);
//       }
//     }
//   };

//   const totalCount = tableData.length;
//   const paginationRange = usePagination({
//     totalCount,
//     pageSize,
//     currentPage,
//     siblingCount: 1,
//   });

//   const handlePageChange = (page) => {
//     setCurrentPage(page);
//   };

//   const startIndex = (currentPage - 1) * pageSize;
//   const endIndex = startIndex + pageSize;
//   const currentData = tableData.slice(startIndex, endIndex);

//   return (
//     <>
//       <Navbar />
//       <header className="bg-white shadow">
//         <div className="max-full mx-auto py-1 px-5">
//           <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
//             <FaClipboardList className="inline" />
//             Reports
//           </h1>
//         </div>
//       </header>

//       <div className="events-page-table-wrapper">
//         <div className="events-page-header flex justify-end">
//           <Link to="/AddEvent" className="add-event-button hover:bg-customBlue">
//             <FontAwesomeIcon icon={faPlus} /> New Event
//           </Link>
//         </div>

//         <table className="events-page-fl-table">
//           <thead>
//             <tr>
//               <th>S.N</th>
//               <th>Event Name</th>
//               <th>Location</th>
//               <th>Address</th>
//               <th>Image</th>
//               <th>Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {currentData.map((event, index) => (
//               <tr className="events-page-trtable" key={index}>
//                 <td>{startIndex + index + 1}</td>
//                 <td>{event.event_name}</td>
//                 <td>{event.location}</td>
//                 <td>{event.address}</td>
//                 <td>
//                   {/* Display event image */}
//                   {event.event_image ? (
//                     <img
//                       src={apiUrl + event.event_image}
//                       alt={event.event_name}
//                       className="event-image"
//                       style={{ width: "100px", height: "auto" }}
//                     />
//                   ) : (
//                     "No image"
//                   )}
//                 </td>
//                 <td>
//                   {/* <Link className='events-page-edit-td' to="/EditEvent" state={{ event }}>
//                     <FontAwesomeIcon icon={faPencilSquare} size="1x" />
//                   </Link> */}
//                   <button
//                     className="events-page-delete-td"
//                     onClick={() => deleteEvent(event)}
//                   >
//                     <FontAwesomeIcon icon={faTrash} size="1x" />
//                   </button>
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>

//         <div className="events-page-pagination-container fixed bottom-7 w-full">
//           <button
//             className={`events-page-pagination-item ${
//               currentPage === 1 ? "disabled" : ""
//             }`}
//             onClick={() => handlePageChange(currentPage - 1)}
//             disabled={currentPage === 1}
//           >
//             &lt;
//           </button>
//           {paginationRange &&
//             paginationRange.map((page) => {
//               if (page === DOTS) {
//                 return (
//                   <span className="events-page-pagination-item dots" key={page}>
//                     &#8230;
//                   </span>
//                 );
//               }

//               return (
//                 <button
//                   key={page}
//                   className={`events-page-pagination-item ${
//                     currentPage === page ? "active" : ""
//                   }`}
//                   onClick={() => handlePageChange(page)}
//                 >
//                   {page}
//                 </button>
//               );
//             })}
//           <button
//             className={`events-page-pagination-item ${
//               currentPage === Math.ceil(totalCount / pageSize) ? "disabled" : ""
//             }`}
//             onClick={() => handlePageChange(currentPage + 1)}
//             disabled={currentPage === Math.ceil(totalCount / pageSize)}
//           >
//             &gt;
//           </button>
//         </div>
//       </div>
//     </>
//   );
// }

// export default EventsList;

import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faPlus } from "@fortawesome/free-solid-svg-icons";
import Navbar from "../Components/Navbar";
import "./EventsList.css"; // Add appropriate CSS styles
import { usePagination, DOTS } from "./usePagination";
import { FaClipboardList } from "react-icons/fa6";

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};

const loadJsPdf = async () => {
  const { jsPDF } = await import("jspdf");
  return jsPDF;
};

function EventsList() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tableData, setData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;
  const apiUrl = localStorage.getItem("api");

  const getData = async () => {
    try {
      const { data } = await axios.get(apiUrl + "events/");
      data.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      setData(data);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  const deleteEvent = async (event) => {
    const confirmMessage = "Are you sure you want to delete?";
    if (window.confirm(confirmMessage)) {
      try {
        const response = await axios.delete(
          `${apiUrl}events/${event.event_name}/`
        );
        if (response.status === 204) {
          setData((prevData) =>
            prevData.filter((item) => item.event_name !== event.event_name)
          );
        }
      } catch (error) {
        console.error("Error deleting event:", error);
      }
    }
  };
  const handleImageClick = (imageSrc) => {
    setSelectedImage(imageSrc);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedImage(null);
  };
  const generatePDF = async () => {
    const jsPDF = await loadJsPdf();
    const doc = new jsPDF();
    let yOffset = 10;

    doc.text("Event Report", 14, yOffset);
    yOffset += 10;

    const convertImageToBase64 = async (imageUrl) => {
      const image = new Image();
      image.crossOrigin = "Anonymous"; // Needed for cross-origin images
      image.src = imageUrl;

      return new Promise((resolve, reject) => {
        image.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d");
          context.drawImage(image, 0, 0);
          const base64Image = canvas.toDataURL("image/png"); // or 'image/jpeg'
          resolve(base64Image);
        };
        image.onerror = (error) => reject(error);
      });
    };

    for (let i = 0; i < tableData.length; i++) {
      const event = tableData[i];

      doc.text(`Entry ID: ${i + 1}`, 14, yOffset);
      doc.text(`Event Name: ${event.event_name}`, 14, yOffset + 10);
      doc.text(`Description: ${event.description}`, 14, yOffset + 20);
      doc.text(`Category: ${event.category}`, 14, yOffset + 30);
      doc.text(`Timestamp: ${formatDate(event.created_at)}`, 14, yOffset + 40);

      // If event_image exists, render the image
      if (event.event_image) {
        const imageUrl = apiUrl + event.event_image;

        try {
          const base64Image = await convertImageToBase64(imageUrl);
          doc.addImage(base64Image, "PNG", 14, yOffset + 50, 50, 50); // X, Y, width, height
          yOffset += 60; // Adjust the Y offset based on the image height
        } catch (error) {
          console.error("Error loading image:", error);
          doc.text("Image not available", 14, yOffset + 50);
        }
      } else {
        doc.text("No image available", 14, yOffset + 50);
      }

      yOffset += 70; // Space between entries

      // Add a new page if content exceeds page size
      if (yOffset > 250) {
        doc.addPage();
        yOffset = 10;
      }
    }

    doc.save("EventReport.pdf");
  };

  const totalCount = tableData.length;
  const paginationRange = usePagination({
    totalCount,
    pageSize,
    currentPage,
    siblingCount: 1,
  });

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentData = tableData.slice(startIndex, endIndex);

  return (
    <>
      <Navbar />

      <header className="bg-white shadow">
        <div className="max-full mx-auto py-1 px-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <FaClipboardList className="inline" />
            Reports
          </h1>
        </div>
      </header>

      <div className="events-page-table-wrapper">
        <div className="events-page-header flex justify-end">
          <Link to="/AddEvent" className="add-event-button hover:bg-customBlue">
            <FontAwesomeIcon icon={faPlus} /> New Event
          </Link>
        </div>
        <table className="events-page-fl-table">
          <thead>
            <tr>
              <th>Entry ID</th>
              <th>Event Name</th>
              <th>Event Description</th>
              <th>Event Category</th>
              <th>Image</th>
              <th>TimeStamp</th> {/* New column for Created At */}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentData.map((event, index) => (
              <tr className="events-page-trtable" key={index}>
                <td>{startIndex + index + 1}</td>
                <td>{event.event_name}</td>
                <td>{event.description}</td>
                <td>{event.category}</td>
                <td>
                  {event.event_image ? (
                    <img
                      onClick={() =>
                        handleImageClick(apiUrl + event.event_image)
                      }
                      src={apiUrl + event.event_image}
                      alt={event.event_name}
                      className="event-image"
                      style={{ width: "100px", height: "auto" }}
                    />
                  ) : (
                    "No image"
                  )}
                </td>
                <td>{formatDate(event.created_at)}</td>{" "}
                {/* Display formatted Created At date */}
                <td>
                  {/* <Link
                    className="events-page-edit-td"
                    to="/EditEvent"
                    state={{ event }}
                  >
                    <FontAwesomeIcon icon={faPencilSquare} size="1x" />
                  </Link> */}
                  <button
                    className="events-page-delete-td"
                    onClick={() => deleteEvent(event)}
                  >
                    <FontAwesomeIcon icon={faTrash} size="1x" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-white p-4 rounded relative w-[500px] h-[300px] flex justify-center items-center">
              {/* Close Button */}
              <button
                className="absolute top-2 right-2 text-white bg-red-500 rounded-full w-6 h-6 flex justify-center items-center"
                onClick={closeModal}
              >
                &times;
              </button>
              {/* Image with white border */}
              <div className="w-[100%] h-[100%] flex justify-center items-center border-2 border-white">
                <img
                  src={selectedImage}
                  alt="Selected"
                  className="object-contain max-w-full max-h-full"
                />
              </div>
            </div>
          </div>
        )}

        <div className="events-page-pagination-container">
          <button
            className={`events-page-pagination-item ${
              currentPage === 1 ? "disabled" : ""
            }`}
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            &lt;
          </button>
          {paginationRange &&
            paginationRange.map((page) => {
              if (page === DOTS) {
                return (
                  <span className="events-page-pagination-item dots" key={page}>
                    &#8230;
                  </span>
                );
              }

              return (
                <button
                  key={page}
                  className={`events-page-pagination-item ${
                    currentPage === page ? "active" : ""
                  }`}
                  onClick={() => handlePageChange(page)}
                >
                  {page}
                </button>
              );
            })}
          <button
            className={`events-page-pagination-item ${
              currentPage === Math.ceil(totalCount / pageSize) ? "disabled" : ""
            }`}
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === Math.ceil(totalCount / pageSize)}
          >
            &gt;
          </button>
        </div>
      </div>
    </>
  );
}

export default EventsList;
