import React, { useEffect, useState } from 'react';
import axios from "axios";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLock, faPencilSquare, faPlus, faTrash, faEye } from '@fortawesome/free-solid-svg-icons';
import './VidsList.css'; 
import './paginationvidslist.css';
import { usePagination, DOTS } from './usePagination';
import { useNavigate } from 'react-router-dom';
import { GiCctvCamera } from "react-icons/gi";


const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};



function VidsList() {
  const [tableData, setData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;
  const apiUrl = localStorage.getItem('api');
  const apiNode = localStorage.getItem('api_node');

  const navigate = useNavigate();

  const getData = async () => {
    try{const { data } = await axios.get(apiUrl + `equipments/`);
    setData(data);}
    catch(error){
      if (error.response) {
        console.error('Server error. Please try again later.')
      } else if (error.request) {
        console.error('Caught error:", error.message')
      } else {
       console.error('An unknown error occurred. Please try again.');
       
      }
    }
  };

  useEffect(() => {
    getData();
  }, []);

  const deleteUser = async (data) => {
    const confirmMessage = 'Are you sure you want to delete?';
    if (window.confirm(confirmMessage)) {
      try {
        const response = await axios.delete(apiUrl + `equipments/`, { data: data });
        if (response.status === 200) {
          setData((prevData) => prevData.filter((item) => item.device_name !== data.device_name));
          await axios.post(apiNode + 'cameraDeleted', { data: data });
          const event = new CustomEvent('cameraDeleted', { detail: data });
          document.dispatchEvent(event);
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const totalCount = tableData.length;
  const paginationRange = usePagination({
    totalCount,
    pageSize,
    currentPage,
    siblingCount: 1
  });

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentData = tableData.slice(startIndex, endIndex);

  return (
    <>
      <header className="bg-white shadow">
      <div className="max-full mx-auto py-1 px-5">
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
        <GiCctvCamera className='inline text-xl'/>
        Camera List
        </h1>
      </div>
    </header>

      <div className='vids-page-table-wrapper'>
        <div className="vids-page-header w-full flex items-center justify-end">
          <Link to="/AddCamera" className="add-camera-button"><FontAwesomeIcon icon={faPlus}/> New Camera</Link>
        </div>

        <table className="vids-page-fl-table">
          <thead>
            <tr>
              <th>S.N</th>
              <th>Device Name</th>
              <th>User Name</th>
              <th>Password</th>
              <th>IP</th>
              <th>Created At</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentData.map((data, index) => (
              <tr className='vids-page-trtable' key={index}>
                <td>{startIndex + index + 1}</td>
                <td>{data.device_name}</td>
                <td>{data.username}</td>
                <td>{data.password}</td>
                <td>{data.ip_address}</td>
                <td>{formatDate(data.created_at)}</td>
                <td>
                  <Link className='vids-page-edit-td' to="/VidsEdit" state={{ data }}>
                    <FontAwesomeIcon icon={faPencilSquare} size="1x" />
                  </Link>
                  <button className='vids-page-delete-td' onClick={() => deleteUser(data)}>
                    <FontAwesomeIcon icon={faTrash} size="1x" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="vids-page-pagination-container">
          <button
            className={`vids-page-pagination-item ${currentPage === 1 ? 'disabled' : ''}`}
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            &lt;
          </button>
          {paginationRange && paginationRange.map(page => {
            if (page === DOTS) {
              return <span className="vids-page-pagination-item dots" key={page}>&#8230;</span>;
            }

            return (
              <button
                key={page}
                className={`vids-page-pagination-item ${currentPage === page ? 'active' : ''}`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            );
          })}
          <button
            className={`vids-page-pagination-item ${currentPage === Math.ceil(totalCount / pageSize) ? 'disabled' : ''}`}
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

export default VidsList;
