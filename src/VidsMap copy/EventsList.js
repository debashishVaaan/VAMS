import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPencilSquare, faTrash,faPlus } from '@fortawesome/free-solid-svg-icons';
import Navbar from '../Components/Navbar';
import './EventsList.css'; // Add appropriate CSS styles
import { usePagination, DOTS } from './usePagination';
import { FaClipboardList } from "react-icons/fa6";

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};

function EventsList() {
  const [tableData, setData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const apiUrl = localStorage.getItem('api');
  
  const getData = async () => {
    try {
      const { data } = await axios.get(apiUrl + 'events/');
      setData(data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  const deleteEvent = async (event) => {
    const confirmMessage = 'Are you sure you want to delete?';
    if (window.confirm(confirmMessage)) {
      try {
        const response = await axios.delete(`${apiUrl}events/${event.event_name}/`);
        if (response.status === 204) {
          setData((prevData) => prevData.filter((item) => item.event_name !== event.event_name));
        }
      } catch (error) {
        console.error('Error deleting event:', error);
      }
    }
  };
  

  const totalCount = tableData.length;
  const paginationRange = usePagination({ totalCount, pageSize, currentPage, siblingCount: 1 });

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
          <FaClipboardList className='inline'/>
        Reports
        </h1>
      </div>
    </header>

      <div className='events-page-table-wrapper'>
        <div className="events-page-header flex justify-end">
          <Link to="/AddEvent" className="add-event-button hover:bg-customBlue"><FontAwesomeIcon icon={faPlus}/> New Event</Link>
        </div>

        <table className="events-page-fl-table">
          <thead>
            <tr>
              <th>S.N</th>
              <th>Event Name</th>
              <th>Location</th>
              <th>Address</th>
              <th>Image</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentData.map((event, index) => (
              <tr className='events-page-trtable' key={index}>
                <td>{startIndex + index + 1}</td>
                <td>{event.event_name}</td>
                <td>{event.location}</td>
                <td>{event.address}</td>
                <td>
                  {/* Display event image */}
                  {event.event_image ? (
                    <img 
                      src={apiUrl + event.event_image} 
                      alt={event.event_name} 
                      className="event-image" 
                      style={{ width: '100px', height: 'auto' }} 
                    />
                  ) : (
                    'No image'
                  )}
                </td>
                <td>
                  {/* <Link className='events-page-edit-td' to="/EditEvent" state={{ event }}>
                    <FontAwesomeIcon icon={faPencilSquare} size="1x" />
                  </Link> */}
                  <button className='events-page-delete-td' onClick={() => deleteEvent(event)}>
                    <FontAwesomeIcon icon={faTrash} size="1x" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="events-page-pagination-container fixed bottom-7 w-full">
          <button
            className={`events-page-pagination-item ${currentPage === 1 ? 'disabled' : ''}`}
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            &lt;
          </button>
          {paginationRange && paginationRange.map(page => {
            if (page === DOTS) {
              return <span className="events-page-pagination-item dots" key={page}>&#8230;</span>;
            }

            return (
              <button
                key={page}
                className={`events-page-pagination-item ${currentPage === page ? 'active' : ''}`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            );
          })}
          <button
            className={`events-page-pagination-item ${currentPage === Math.ceil(totalCount / pageSize) ? 'disabled' : ''}`}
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

