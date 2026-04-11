import React, { useEffect, useState } from 'react';
import axios from "axios";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import Navbar from '../Components/Navbar';
import './ReportVids.css'; 
import { usePagination, DOTS } from './usePagination';

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};

const loadJsPdf = async () => {
  const { jsPDF } = await import("jspdf");
  return jsPDF;
};

function VidsList() {
  const [tableData, setData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const pageSize = 10;
  const apiUrl = localStorage.getItem('api');

  useEffect(() => {
    const getData = async () => {
      const { data } = await axios.get(apiUrl + `equipments/`);
      setData(data);
    };
    getData();
  }, [apiUrl]);

  const filterDataByDate = (data) => {
    if (!startDate || !endDate) return data;
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    return data.filter(item => {
      const createdAt = new Date(item.created_at).getTime();
      return createdAt >= start && createdAt <= end;
    });
  };

  const filteredData = filterDataByDate(tableData);
  const totalCount = filteredData.length;
  const paginationRange = usePagination({
    totalCount,
    pageSize,
    currentPage,
    siblingCount: 1
  });

  const handlePageChange = (page) => setCurrentPage(page);

  const startIndex = (currentPage - 1) * pageSize;
  const currentData = filteredData.slice(startIndex, startIndex + pageSize);

  const generatePDF = async () => {
    const jsPDF = await loadJsPdf();
    const doc = new jsPDF();
    const lineHeight = 10;
    let startY = 40;
    let pageNumber = 1;
  
    doc.setFontSize(18);
    doc.text("Camera Report", 10, 20);
  
    const addPageNumber = () => {
      doc.setFontSize(10);
      doc.text(`Page ${pageNumber}`, doc.internal.pageSize.width - 20, doc.internal.pageSize.height - 10);
      pageNumber++;
    };
  
    filteredData.forEach((data, index) => {
      if (startY > doc.internal.pageSize.height - 80) { 
        addPageNumber();
        doc.addPage();
        startY = 40;
      }
  
      doc.setFontSize(12);
      doc.text(`S.N: ${index + 1}`, 10, startY);
      doc.text(`Device Name: ${data.device_name}`, 10, startY + lineHeight);
      doc.text(`User Name: ${data.username}`, 10, startY + lineHeight * 2);
      doc.text(`Password: ${data.password}`, 10, startY + lineHeight * 3);
      doc.text(`IP: ${data.ip_address}`, 10, startY + lineHeight * 4);
      doc.text(`Latitude: ${data.latitude}`, 10, startY + lineHeight * 5);
      doc.text(`Longitude: ${data.longitude}`, 10, startY + lineHeight * 6);
      doc.text(`Created At: ${formatDate(data.created_at)}`, 10, startY + lineHeight * 7);
  
      startY += lineHeight * 9;
    });
  
   
    addPageNumber();
  
    const img = new Image();
    img.src = `${process.env.PUBLIC_URL}/VaaanLogo.png`;
    img.onload = () => {
      const imgHeight = 20;
      const imgYPosition = doc.internal.pageSize.height - 50;
  
      if (startY > imgYPosition - 20) {
        doc.addPage();
        startY = 40;
        addPageNumber();
      }
  
      doc.addImage(img, 'PNG', 14, imgYPosition, 50, imgHeight);
  
      const currentDate = formatDate(new Date());
      doc.setFontSize(12);
      doc.text(`Generated on: ${currentDate}`, 15, imgYPosition + imgHeight + 5);
  
    
      doc.save(`Camera_Report.pdf`);
    };
  };
  

  return (
    <>
      <Navbar />
      <header className="bg-white shadow">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Camera Report Page</h1>
        </div>
      </header>
      <div className="filters-container">
        <div className="date-picker-container">
          <label>Start Date:</label>
          <DatePicker
            selected={startDate}
            onChange={(date) => setStartDate(date)}
            dateFormat="yyyy-MM-dd h:mm aa"
            showTimeSelect
            timeFormat="HH:mm"
            timeIntervals={15}
            timeCaption="Time"
            isClearable
            placeholderText="Select start date and time"
            showYearDropdown
            scrollableYearDropdown
            yearDropdownItemNumber={51}
            minDate={new Date(2000, 0, 1)}
            maxDate={new Date(2050, 11, 31)}
          />
        </div>
        <div className="date-picker-container">
          <label>End Date:</label>
          <DatePicker
            selected={endDate}
            onChange={(date) => setEndDate(date)}
            dateFormat="yyyy-MM-dd h:mm aa"
            showTimeSelect
            timeFormat="HH:mm"
            timeIntervals={15}
            timeCaption="Time"
            isClearable
            placeholderText="Select end date and time"
            showYearDropdown
            scrollableYearDropdown
            yearDropdownItemNumber={51}
            minDate={new Date(2000, 0, 1)}
            maxDate={new Date(2050, 11, 31)}
          />
        </div>
        <button 
          className="report-vids-generate-report-button" 
          onClick={generatePDF}
          disabled={!startDate || !endDate || filteredData.length === 0}
        >
          Generate Report
        </button>
      </div>
      <div className="report-vids-table-wrapper">
        <table className="report-vids-fl-table">
          <thead>
            <tr>
              <th>S.N</th>
              <th>Device Name</th>
              <th>User Name</th>
              <th>IP</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody>
            {currentData.length > 0 ? (
              currentData.map((data, index) => (
                <tr key={index} className="report-vids-trtable">
                  <td>{startIndex + index + 1}</td>
                  <td>{data.device_name}</td>
                  <td>{data.username}</td>
                  <td>{data.ip_address}</td>
                  <td>{formatDate(data.created_at)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center' }}>No data available for the selected date range.</td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="report-vids-pagination-container">
          <button
            className={`report-vids-pagination-item ${currentPage === 1 ? 'disabled' : ''}`}
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            &lt;
          </button>
          {paginationRange && paginationRange.map(page => (
            page === DOTS ? (
              <span className="report-vids-pagination-item dots" key={page}>&#8230;</span>
            ) : (
              <button
                key={page}
                className={`report-vids-pagination-item ${currentPage === page ? 'active' : ''}`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            )
          ))}
          <button
            className={`report-vids-pagination-item ${currentPage === Math.ceil(totalCount / pageSize) ? 'disabled' : ''}`}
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


































