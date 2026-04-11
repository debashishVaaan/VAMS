import React, { useEffect, useState } from "react";
import axios from "axios";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./ReportUsers.css";
import Navbar from "../Components/Navbar";
import { usePagination, DOTS } from "../VidsMap/usePagination";

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};

const loadJsPdf = async () => {
  const [{ jsPDF }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  return jsPDF;
};

function ReportUsers() {
  const [tableData, setData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const pageSize = 5;
  const apiUrl = localStorage.getItem("api");

  const getData = async () => {
    try {
      const { data } = await axios.get(apiUrl + `users/`);
      setData(data);
      console.log(data);
    } catch (e) {
      console.log(e);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  const filterDataByDate = (data) => {
    if (!startDate || !endDate) return data;
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    return data.filter((user) => {
      const createdAt = new Date(user.created_at).getTime();
      return createdAt >= start && createdAt <= end;
    });
  };

  const generatePdf = async () => {
    const filteredData = filterDataByDate(tableData);
    const jsPDF = await loadJsPdf();
    const doc = new jsPDF();

    // Title
    doc.setFontSize(18);
    doc.text("Users Report", 14, 20);

    // Table
    const tableColumn = [
      "S.N",
      "Full Name",
      "User Name",
      "Role Name",
      "Created At",
    ];
    const tableRows = [];

    filteredData.forEach((data, index) => {
      const userData = [
        index + 1,
        data.fullname,
        data.username,
        data.role_name,
        formatDate(data.created_at),
      ];
      tableRows.push(userData);
    });

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      theme: "striped",
      headStyles: { fillColor: [41, 128, 185] }, // Customizing the header color
      margin: { top: 10 },
    });

    // Page numbers
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(10);
      doc.text(
        `Page ${i} of ${pageCount}`,
        doc.internal.pageSize.width - 20,
        doc.internal.pageSize.height - 10
      );
    }

    // Add logo and date
    const img = new Image();
    img.src = `${process.env.PUBLIC_URL}/VaaanLogo.png`;
    img.onload = () => {
      doc.addImage(img, "PNG", 10, doc.internal.pageSize.height - 50, 50, 20);
      const currentDate = formatDate(new Date());
      doc.setFontSize(12);
      doc.text(
        `Generated on: ${currentDate}`,
        10,
        doc.internal.pageSize.height - 15
      );
      doc.save("Users_Report.pdf");
    };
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
  const currentData = filterDataByDate(tableData).slice(startIndex, endIndex);

  return (
    <div className="report-users-page">
      <Navbar />
      <header className="bg-white shadow">
        <div className="report-users-header-container">
          <h1 className="report-users-header-title">Users Report</h1>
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
          className="generate-pdf-button"
          onClick={generatePdf}
          disabled={
            !startDate || !endDate || filterDataByDate(tableData).length === 0
          }
        >
          Generate Report
        </button>
      </div>
      <div className="report-users-table-wrapper">
        <table className="report-users-fl-table">
          <thead>
            <tr>
              <th>S.N</th>
              <th>Full Name</th>
              <th>User Name</th>
              <th>Role Name</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody>
            {currentData.length > 0 ? (
              currentData.map((data, index) => (
                <tr key={index} className="report-users-trtable">
                  <td>{startIndex + index + 1}</td>
                  <td>{data.fullname}</td>
                  <td>{data.username}</td>
                  <td>{data.role_name}</td>
                  <td>{formatDate(data.created_at)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" style={{ textAlign: "center" }}>
                  No data available for the selected date range.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {currentData.length > 0 && (
          <div className="pagination-container">
            <button
              className={`pagination-item ${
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
                    <span className="pagination-item dots" key={page}>
                      &#8230;
                    </span>
                  );
                }

                return (
                  <button
                    key={page}
                    className={`pagination-item ${
                      currentPage === page ? "active" : ""
                    }`}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                );
              })}
            <button
              className={`pagination-item ${
                currentPage === Math.ceil(totalCount / pageSize)
                  ? "disabled"
                  : ""
              }`}
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === Math.ceil(totalCount / pageSize)}
            >
              &gt;
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReportUsers;
