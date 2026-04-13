import React, { useEffect, useState } from "react";
import axios from "axios";
import "./Reports.css";
import "../UserRoles/ReportUsers.css"
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { TbReportSearch } from "react-icons/tb";
import { IoIosArrowDropdownCircle } from "react-icons/io";
import { logActivity } from "../logActivity";
import { IoMdArrowDropdown } from "react-icons/io";
import { usePermission } from "../PermissionContext";
import { ToastContainer, toast } from "react-toastify";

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

function Report() {

  const { hasPermission } = usePermission();

  const [tableData, setData] = useState([]);
  const [cameraData, setCameraData] = useState([]);
  const [info, setInfo] = useState([]);
  const [eventsData, setEventsData] = useState([]);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [selectedReport, setSelectReport] = useState("Activities");
  const [userActivityData, setUserActivityData] = useState([])
  const [username, setUsername] = useState("All Users Activities");
  const [customRange, setCustomRange] = useState({ start: "", end: "" });
  const [unique, setUniqueUser] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Combined camera info state: merges `cameraData` and `info` by matching `ip_address`.
  const [cameraInfo, setCameraInfo] = useState([]);

  // Combine cameraData and info by matching `ip_address`.
  // For each entry in cameraData, if a matching ip_address exists in info,
  // merge the two objects (info fields merged first, cameraData fields override on conflict).
  const combineCameraInfo = (cameraDataArr = [], infoArr = []) => {
    const infoMap = new Map();
    infoArr.forEach((item) => {
      if (item && item.ip_address) {
        infoMap.set(String(item.ip_address).trim(), item);
      }
    });

    return cameraDataArr.map((cam) => {
      if (!cam) return cam;
      const key = cam.ip_address ? String(cam.ip_address).trim() : null;
      const matched = key ? infoMap.get(key) : undefined;
      // Merge matched info into camera entry. Camera data fields remain if keys overlap.
      return matched ? { ...matched, ...cam } : cam;
    });
  };

  // Keep `cameraInfo` in sync whenever `cameraData` or `info` changes.
  useEffect(() => {
    try {
      const combined = combineCameraInfo(cameraData, info);
      setCameraInfo(combined);
    } catch (err) {
      console.error("Error combining camera info:", err);
    }
  }, [cameraData, info]);

  const apiUrl = localStorage.getItem("api");

  useEffect(() => {
    const getData = async () => {
      try {
        const { data } = await axios.get(apiUrl + `users/`);
        setData(data);
      } catch (error) {
        if (error.response) {
          console.error("Server error. Please try again later.");
        } else if (error.request) {
          console.error('Caught error:", error.message');
        } else {
          console.error("An unknown error occurred. Please try again.");
        }
      }
    };
    getData();
  }, [apiUrl]);

  useEffect(() => {
    const getCameraData = async () => {
      try {
        const { data } = await axios.get(apiUrl + `equipments/`);
        setCameraData(data);
      } catch (error) {
        if (error.response) {
          console.error("Server error. Please try again later.");
        } else if (error.request) {
          console.error('Caught error:", error.message');
        } else {
          console.error("An unknown error occurred. Please try again.");
        }
      }
    };
    const getInfo = async () => {
      try {
        const { data } = await axios.get(apiUrl + `cameras_info/`);
        // data.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        setInfo(data);
        console.log("Cameras: ", data);

      } catch (error) {
        if (error.response) {
          console.error("Server error. Please try again later.");
        } else if (error.request) {
          console.error('Caught error:", error.message');
        } else {
          console.error("An unknown error occurred. Please try again.");
        }
      }
    };
    getCameraData();
    getInfo();
  }, [apiUrl]);

  useEffect(() => {
    const getEventsData = async () => {
      try {
        const { data } = await axios.get(apiUrl + "events/");
        setEventsData(data);
      } catch (error) {
        if (error.response) {
          console.error("Server error. Please try again later.");
        } else if (error.request) {
          console.error('Caught error:", error.message');
        } else {
          console.error("An unknown error occurred. Please try again.");
        }
      }
    };
    getEventsData();
  }, [apiUrl]);

  // -------------------------------User Activity Tracking ------------------------------------

  useEffect(() => {
    const getUserActivityData = async () => {
      let url = apiUrl + "api/activity-logs/";
      const params = new URLSearchParams();

      if (username !== "All Users Activities") {
        params.append("username", username);
      }
      if (customRange.start) {
        params.append("start_date", customRange.start);
      }
      if (customRange.end) {
        params.append("end_date", customRange.end);
      }

      const queryString = params.toString();
      if (queryString) {
        url += `?${queryString}`;
        console.log(url);
      }

      try {

        const { data } = await axios.get(url);
        if (unique.length === 0) {
          const uniqueUsers = Array.from(new Set(data.map(user => user.loggedInUser)));
          setUniqueUser(uniqueUsers);        // Set unique users only once
        }
        setUserActivityData(data);

      } catch (error) {
        console.error("Error fetching activity logs:", error);
      }
    };
    getUserActivityData();
  }, [apiUrl, customRange, username]);


  const generateUsersActivitiesPdf = async () => {

    if (!hasPermission("report", "report generate")) {
      toast.error(`You do not have permission generate report`);
      return;
    }

    const jsPDF = await loadJsPdf();
    const doc = new jsPDF({
      unit: "mm",
      format: [210, 250],
      orientation: "portrait",
    });
    let totalPages = 0;

    const img = new Image();
    img.src = process.env.PUBLIC_URL + "/VaaanLogo.png";

    img.onload = () => {
      // Add Logo to the first page (header)
      doc.addImage(img, "PNG", 10, 10, 50, 20);

      // Title
      doc.setFontSize(18);
      doc.setFont("helvetica", "normal");
      doc.text("VaaaN Infra Pvt Limited", 105, 20, null, null, "center");

      // Users Report
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("Users Activities Report", 105, 30, null, null, "center");

      // Divider line after title
      doc.setLineWidth(0.5);
      doc.line(10, 40, 200, 40);

      // Report information section
      const location = "VaaaN Infra Pvt Limited";
      doc.setFontSize(12);
      doc.text(`Location Name: ${location}`, 10, 50);

      // Divider line after report information
      doc.line(10, 60, 200, 60);

      // Add table with autoTable and bottom margin adjustment
      doc.autoTable({
        head: [["S.N", "User", "Action", "Timestamp"]],
        body: userActivityData.map((data, index) => [
          index + 1,
          data.loggedInUser,
          data.activity_action,
          new Date(data.timestamp).toLocaleString("en-IN", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false
          })
        ]),
        startY: 65,
        theme: "grid",
        styles: {
          cellPadding: 4,
          lineColor: [0, 0, 0],
          lineWidth: 0.5,
          fontSize: 12,
        },
        margin: { top: 10, bottom: 30 }, // Adjust bottom margin for footer space
        pageBreak: "auto",
        didDrawPage: function (data) {
          // Footer with page number on every page
          let pageCount = doc.internal.getNumberOfPages();
          totalPages = pageCount;
          let pageWidth = doc.internal.pageSize.width;
          let pageHeight = doc.internal.pageSize.height;

          doc.setFontSize(10);
          doc.text(`Page ${pageCount}`, pageWidth - 20, pageHeight - 10);
        },
      });

      const currentDate = formatDate(new Date());
      doc.setFontSize(12);
      doc.text(
        `Generated on: ${currentDate}`,
        10,
        doc.internal.pageSize.height - 15
      );

      // Footer on the last page with extra padding
      doc.setPage(totalPages);
      doc.addImage(img, "PNG", 10, doc.internal.pageSize.height - 30, 10, 10);
      doc.setFontSize(10);
      doc.text(
        "Copyright © Developed by VaaaN Infra PVT LTD",
        20,
        doc.internal.pageSize.height - 5
      );

      doc.save(`Users_Activities.pdf`);
      logActivity(`The Users_Activities.pdf report was generated.`);
    };
  };
  // --------------------------End User Activity Tracking -----------------------------------

  const handleReportChange = (e) => {
    setSelectReport(e.target.value);
  };

  // Users report function
  const generatePdf = async () => {
    if (!hasPermission("report", "report generate")) {
      toast.error(`You do not have permission generate report`);
      return;
    }
    const jsPDF = await loadJsPdf();
    const doc = new jsPDF({
      unit: "mm",
      format: [210, 250],
      orientation: "portrait",
    });
    let totalPages = 0;

    const img = new Image();
    img.src = `${process.env.PUBLIC_URL}/VaaanNHAI.png`;

    img.onload = () => {
      // Add Logo to the first page (header)
      doc.addImage(img, "PNG", 10, 10, 50, 20);

      // Title
      doc.setFontSize(18);
      doc.setFont("helvetica", "normal");
      doc.text("VaaaN Infra Pvt Limited", 105, 20, null, null, "center");

      // Users Report
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("Users Report", 105, 30, null, null, "center");

      // Divider line after title
      doc.setLineWidth(0.5);
      doc.line(10, 40, 200, 40);

      // Report information section
      const location = "VaaaN Infra Pvt Limited";
      doc.setFontSize(12);
      doc.text(`Location Name: ${location}`, 10, 50);

      // Divider line after report information
      doc.line(10, 60, 200, 60);

      // Add table with autoTable and bottom margin adjustment
      doc.autoTable({
        head: [["S.N", "Full Name", "User Name", "Role Name", "Created At"]],
        body: tableData.map((data, index) => [
          index + 1,
          data.fullname,
          data.username,
          data.role_name,
          formatDate(data.created_at),
        ]),
        startY: 65,
        theme: "grid",
        styles: {
          cellPadding: 4,
          lineColor: [0, 0, 0],
          lineWidth: 0.5,
          fontSize: 12,
        },
        margin: { top: 10, bottom: 30 }, // Adjust bottom margin for footer space
        pageBreak: "auto",
        didDrawPage: function (data) {
          // Footer with page number on every page
          let pageCount = doc.internal.getNumberOfPages();
          totalPages = pageCount;
          let pageWidth = doc.internal.pageSize.width;
          let pageHeight = doc.internal.pageSize.height;

          doc.setFontSize(10);
          doc.text(`Page ${pageCount}`, pageWidth - 20, pageHeight - 10);
        },
      });

      const currentDate = formatDate(new Date());
      doc.setFontSize(12);
      doc.text(
        `Generated on: ${currentDate}`,
        10,
        doc.internal.pageSize.height - 15
      );

      // Footer on the last page with extra padding
      doc.setPage(totalPages);
      doc.addImage(img, "PNG", 10, doc.internal.pageSize.height - 30, 10, 10);
      doc.setFontSize(10);
      doc.text(
        "Copyright © Developed by VaaaN Infra PVT LTD",
        20,
        doc.internal.pageSize.height - 5
      );

      doc.save(`Users_Report.pdf`);
      logActivity(`The Users_Report.pdf report was generated.`);
    };
  };

  // Camera report function (unchanged)
  const generateCameraReport = async () => {
    if (!hasPermission("report", "report generate")) {
      toast.error(`You do not have permission generate report`);
      return;
    }
    const jsPDF = await loadJsPdf();
    const doc = new jsPDF({
      unit: "mm",
      format: [297, 210], // Landscape orientation
      orientation: "landscape",
    });

    const img = new Image();
    img.src = `${process.env.PUBLIC_URL}/VaaanNHAI.png`;

    img.onload = () => {
      // Add Logo to the first page (header)
      doc.addImage(img, "PNG", 10, 10, 50, 20);

      // Title
      doc.setFontSize(18);
      doc.setFont("helvetica", "normal");
      doc.text("VaaaN Infra Pvt Limited", 148, 30, null, null, "center"); // Centered title

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Camera Report", 148, 40, null, null, "center"); // Centered subtitle

      // Divider line after the title
      doc.setLineWidth(0.5);
      doc.line(10, 45, 287, 45); // Horizontal line width increased to match landscape

      // Report information section
      const location = "VaaaN Infra Pvt Limited";

      // Adjusted gap for the location text
      doc.setFontSize(12);
      doc.text(`Location Name: ${location}`, 10, 55); // Reduced space between the line and text

      // Divider line after report information, closer to the text
      doc.line(10, 65, 287, 65); // Horizontal line after location name

      // Add the camera report table using autoTable
      doc.autoTable({
        head: [
          [
            "S.N",
            "Device Name",
            "User Name",
            "Password",
            "IP",
            "Lat",
            "Long",
            "Manufacturer",
            "Model",
            "MAC Address",
            "Codec",
            "Resolution",
            "Frame Rate",
            "Created At",
          ],
        ],
        body: cameraInfo.map((data, index) => [
          index + 1,
          data.device_name,
          data.username,
          data.password,
          data.ip_address,
          data.latitude,
          data.longitude,
          data.manufacturer ? data.manufacturer : "",
          data.cam_model ? data.cam_model : "",
          data.mac_address ? data.mac_address : "",
          data.codec ? data.codec : "",
          data.resolution ? data.resolution : "",
          data.frame_rate ? data.frame_rate : "",
          formatDate(data.created_at), // Created At
        ]),
        startY: 70, // Adjusted starting point for the table, just below the second line
        theme: "grid",
        styles: {
          cellPadding: 2,
          lineColor: [0, 0, 0],
          lineWidth: 0.5,
          fontSize: 6,
          overflow: "linebreak",
        },
        margin: { top: 10 },
        columnStyles: {
          3: { cellWidth: 30 },
          4: { cellWidth: 25 },
          5: { cellWidth: 25 },
        },
        didDrawPage: function (data) {
          let pageCount = doc.internal.getNumberOfPages();
          let pageWidth = doc.internal.pageSize.width;
          let pageHeight = doc.internal.pageSize.height;

          doc.setFontSize(10);
          doc.text(`Page ${pageCount}`, pageWidth - 20, pageHeight - 10);
        },
      });

      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;

        doc.setFontSize(10);
        doc.text(`Page ${i} of ${totalPages}`, pageWidth - 20, pageHeight - 10);

        const currentDate = formatDate(new Date());
        doc.text(`Generated on: ${currentDate}`, 10, pageHeight - 10);
      }

      // Add logo and copyright notice on the last page
      doc.setPage(totalPages);

      doc.setFontSize(10);
      doc.addImage(img, "PNG", 10, doc.internal.pageSize.height - 30, 10, 10); // Logo at bottom

      doc.text(
        "Copyright © Developed by VaaaN Infra PVT LTD",
        10,
        doc.internal.pageSize.height - 5
      );

      doc.save("Camera_Report.pdf");
      logActivity(`The Camera_Report.pdf report was generated.`);
    };
  };

  // Events report function

  const generateEventsReport = async ({
    startDate = null,
    endDate = null,
    logoPath = `${process.env.PUBLIC_URL}/VaaanNHAI.png`,
    companyName = "VaaaN Infra Pvt Limited",
    reportTitle = "Events Report",
    locationName = "VaaaN Infra Pvt Limited",
    logoPosition = { x: 10, y: 10, width: 50, height: 20 },
    tableConfig = { fontSize: 12, theme: "grid", cellPadding: 4 },
    pageMargins = { top: 10, bottom: 20, left: 10, right: 10 },
  } = {}) => {
    if (!hasPermission("report", "report generate")) {
      toast.error(`You do not have permission generate report`);
      return;
    }
    const jsPDF = await loadJsPdf();
    const filteredEventsData = eventsData.filter((event) => {
      const eventDate = new Date(event.created_at);
      return (
        (!startDate || eventDate >= startDate) &&
        (!endDate || eventDate <= endDate)
      );
    });

    const preloadImages = async (events) => {
      const imagePromises = events.map((event) => {
        if (event.event_image) {
          const imageUrl = `${apiUrl + event.event_image}`;
          return loadImage(imageUrl).catch(() => null);
        }
        return null;
      });

      const images = await Promise.all(imagePromises);
      return images;
    };

    const preloadedImages = await preloadImages(filteredEventsData);

    const doc = new jsPDF({
      unit: "mm",
      format: [210, 297],
      orientation: "portrait",
    });
    let totalPages = 0;

    const loadLogoImage = () => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = logoPath;
        img.onload = () => resolve(img);
        img.onerror = () => reject("Logo failed to load");
      });
    };

    try {
      const img = await loadLogoImage();

      doc.addImage(
        img,
        "PNG",
        logoPosition.x,
        logoPosition.y,
        logoPosition.width,
        logoPosition.height
      );

      doc.setFontSize(18);
      doc.setFont("helvetica", "normal");
      doc.text(companyName, 105, 20, null, null, "center");

      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text(reportTitle, 105, 30, null, null, "center");

      // Add the date range if provided

      doc.setLineWidth(0.5);
      doc.line(pageMargins.left, 45, 200, 45);

      const location = "VaaaN Infra Pvt Limited";

      // Adjusted gap for the location text
      doc.setFontSize(12);
      // Adjusting the Y-position of the location text
      doc.text(`Location Name: ${location}`, 10, 55); // Reduced from 55 to 50

      if (startDate || endDate) {
        const formattedStartDate = startDate ? formatDate(startDate) : "N/A";
        const formattedEndDate = endDate ? formatDate(endDate) : "N/A";
        doc.setFontSize(12);
        // Adjusting the Y-position of the report date range text
        doc.text(
          `Report Date Range: ${formattedStartDate} to ${formattedEndDate}`,
          pageMargins.left,
          40
        ); // Reduced from 40 to 35
      }

      doc.autoTable({
        head: [
          [
            "S.N",
            "Event Name",
            "Description",
            "Category",
            "Timestamp",
            "Image",
          ],
        ],
        body: filteredEventsData.map((event, index) => [
          index + 1,
          event.event_name,
          event.description,
          event.category,
          formatDate(event.created_at),
          event.event_image ? "" : "No Image",
        ]),
        startY: 65,
        theme: tableConfig.theme,
        styles: {
          cellPadding: tableConfig.cellPadding,
          lineColor: [0, 0, 0],
          lineWidth: 0.5,
          fontSize: tableConfig.fontSize,
        },
        margin: pageMargins,
        pageBreak: "auto",
        didDrawCell: (data) => {
          const eventIndex = data.row.index;

          if (
            data.row.section === "body" &&
            eventIndex !== undefined &&
            filteredEventsData[eventIndex]
          ) {
            const event = filteredEventsData[eventIndex];

            if (data.column.index === 5 && preloadedImages[eventIndex]) {
              const image = preloadedImages[eventIndex];

              const cellWidth = data.cell.width;
              const cellHeight = data.cell.height;
              const aspectRatio = image.width / image.height;

              let imgWidth, imgHeight;

              if (cellWidth < cellHeight * aspectRatio) {
                imgWidth = cellWidth - 2;
                imgHeight = imgWidth / aspectRatio;
              } else {
                imgHeight = cellHeight - 2;
                imgWidth = imgHeight * aspectRatio;
              }

              const xPos = data.cell.x + (cellWidth - imgWidth) / 2;
              const yPos = data.cell.y + (cellHeight - imgHeight) / 2;

              doc.addImage(image, "JPEG", xPos, yPos, imgWidth, imgHeight);
            }
          }
        },
        didDrawPage: function (data) {
          let pageCount = doc.internal.getNumberOfPages();
          totalPages = pageCount;
          let pageWidth = doc.internal.pageSize.width;
          let pageHeight = doc.internal.pageSize.height;

          doc.setFontSize(10);
          doc.text(`Page ${pageCount}`, pageWidth - 20, pageHeight - 10);
        },
      });

      const currentDate = formatDate(new Date());
      doc.setFontSize(12);
      doc.text(
        `Generated on: ${currentDate}`,
        pageMargins.left,
        doc.internal.pageSize.height - pageMargins.bottom + 5
      );

      doc.setPage(totalPages);
      doc.addImage(img, "PNG", 10, doc.internal.pageSize.height - 30, 10, 10);
      doc.setFontSize(10);
      doc.text(
        "Copyright © Developed by VaaaN Infra PVT LTD",
        pageMargins.left,
        doc.internal.pageSize.height - 5
      );

      doc.save("Events_Report.pdf");
      logActivity(`The Events_Report.pdf report was generated.`);
    } catch (error) {
      console.error("Error generating the report:", error);
    }
  };

  // Helper function to load images asynchronously
  const loadImage = (url) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = url;
      img.crossOrigin = "Anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject("Image failed to load");
    });
  };

  // Helper function to format date
  const formatDate = (date) => {
    const d = new Date(date);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  };

  return (
    <>
      <ToastContainer />
      <div className="relative report-users-page min-h-max bg-slate-50">
        <header className="relative z-30 bg-slate-800">
          <div className="max-full mx-auto px-5 py-2">
            <h1 className="flex items-center gap-2 text-xl font-semibold text-white">
              <TbReportSearch className="inline text-indigo-200" />
              Reports
            </h1>
          </div>
        </header>
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-slate-500 via-white to-indigo-500">
          <div className="pointer-events-none absolute inset-0 opacity-0"></div>
        </div>

        <div className="max-w-7xl mx-auto pt-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center">
          {/* Dropdown for selecting report */}
          <div className="relative inline-block w-64 ">
            <select
              id="report-select"
              value={selectedReport}
              onChange={handleReportChange}
              className="mb-6 block w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="" disabled hidden>
                Select Report Type
              </option>
              <option value="Activities">Generate Activities Report</option>
              <option value="Camera">Generate Camera Report</option>
              <option value="Users">Generate Users Report</option>
              <option value="Events">Generate Events Report</option>

            </select>
            {/* Custom dropdown icon */}
            <IoIosArrowDropdownCircle className="pointer-events-none absolute inset-y-0 right-4 flex h-3/5 items-center text-2xl text-slate-500" />
          </div>

          {/* Generate Events Report Section */}
          {selectedReport === "Events" && (
            <div className="absolute top-28 rounded-xl border border-slate-200 bg-white px-6 py-8 shadow-lg">
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-slate-900">
                  Generate {selectedReport} Report{" "}
                </h2>
                <span className="text-xs text-rose-600">
                  (*Select a date range to filter the events report.)
                </span>
              </div>

              <div className="flex max-sm:flex-col max-sm:gap-3 gap-5 mb-6">
                <div className="eventdatepicker">
                  <label className="inline eventLabel">Start Date: </label>
                  <DatePicker
                    selected={startDate}
                    onChange={(date) => setStartDate(date)}
                    dateFormat="yyyy-MM-dd h:mm aa"
                    showTimeSelect
                    timeFormat="HH:mm"
                    timeIntervals={5}
                    timeCaption="Time"
                    isClearable
                    placeholderText="Select start date and time"
                    className="rounded-lg border border-slate-300 p-1 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    showYearDropdown
                    scrollableYearDropdown
                    yearDropdownItemNumber={51}
                    minDate={new Date(2000, 0, 1)}
                    maxDate={new Date(2050, 11, 31)}
                  />
                </div>
                <div className="eventdatepicker">
                  <label className="inline eventLabel">End Date: </label>
                  <DatePicker
                    selected={endDate}
                    onChange={(date) => setEndDate(date)}
                    dateFormat="yyyy-MM-dd h:mm aa"
                    showTimeSelect
                    timeFormat="HH:mm"
                    timeIntervals={5}
                    timeCaption="Time"
                    isClearable
                    placeholderText="Select end date and time"
                    className="rounded-lg border border-slate-300 p-1 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    showYearDropdown
                    scrollableYearDropdown
                    yearDropdownItemNumber={51}
                    minDate={new Date(2000, 0, 1)}
                    maxDate={new Date(2050, 11, 31)}
                  />
                </div>
              </div>

              <button
                className={`w-full md:w-fit rounded-lg bg-indigo-600 px-4 py-1.5 font-medium text-white shadow-sm transition duration-200 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${hasPermission("report", "report generate") ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
                onClick={generateEventsReport}
              >
                Generate {selectedReport} Report
              </button>
            </div>
          )}

          {/* Generate Users Report Section */}
          {selectedReport === "Users" && (
            <div className="generateBtn absolute top-28 rounded-xl border border-slate-200 bg-white px-6 py-5 shadow-lg">
              <h2 className="mb-4 text-lg font-semibold text-slate-900">
                Generate {selectedReport} Reports
              </h2>
              <button
                className={`w-fit rounded-lg bg-indigo-600 px-4 py-1.5 font-medium text-white shadow-sm transition duration-200 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:w-auto ${hasPermission("report", "report generate") ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
                onClick={generatePdf}
              >
                Generate {selectedReport} Report
              </button>
            </div>
          )}
          {selectedReport === "Activities" && (
            // <div className="generateBtn bg-white shadow px-6 py-5 rounded-md absolute top-28">
            //   <h2 className="text-lg font-semibold text-gray-800 mb-4">
            //     Generate {selectedReport} Reports
            //   </h2>
            //   <button
            //     className="text-white bg-gradient-to-r from-cyan-400 via-cyan-500 to-cyan-600 hover:bg-gradient-to-br focus:ring-4 focus:outline-none focus:ring-cyan-300 dark:focus:ring-teal-800 font-medium rounded-lg py-1.5 px-4 transition ease-in-out duration-300 w-fit sm:w-auto"
            //     onClick={generateUsersActivitiesPdf}
            //   >
            //     Generate {selectedReport} Report
            //   </button>
            // </div>
            <div className="absolute top-28 rounded-xl border border-slate-200 bg-white px-6 py-8 shadow-lg">
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-slate-900">
                  Generate {selectedReport} Report{" "}
                </h2>

                <span className="text-xs text-rose-600">
                  (*Filter the Activity report by Date Range and User.)
                </span>
              </div>
              <div className="relative">
                <div className="flex gap-1"> <label className="eventLabel">Select User: </label>
                  <button
                    className="mr-2 flex items-center rounded-lg border border-slate-300 bg-white px-2 py-1 text-slate-900 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    onClick={() => setDropdownOpen(!dropdownOpen)} // Toggle dropdown
                  >
                    {username}
                    <span className="text-slate-600"><IoMdArrowDropdown /></span>
                  </button></div>

                {dropdownOpen && (
                  <div className="absolute z-50 w-56 rounded-lg border border-slate-200 bg-white shadow-lg">
                    <button
                      // key={index}
                      onClick={() => {
                        setUsername("All Users Activities");
                        setDropdownOpen(false);
                      }}
                      className={`block w-full px-4 py-2 text-left text-sm transition hover:bg-slate-50 ${username === "All Users Activities" ? "bg-indigo-50 font-semibold text-indigo-700" : "text-slate-800"
                        }`}
                    >
                      All Users Activities
                    </button>
                    {unique.map((item, index) => {
                      console.log(item);
                      return (
                        <button
                          // key={index}
                          onClick={() => {
                            setUsername(item);
                            setDropdownOpen(false);
                          }}
                          className={`block w-full px-4 py-2 text-left text-sm transition hover:bg-slate-50 ${username === item ? "bg-indigo-50 font-semibold text-indigo-700" : "text-slate-800"
                            }`}
                        >
                          {item}
                        </button>)
                    })}
                  </div>
                )}
              </div>
              <div className="flex max-sm:flex-col max-sm:gap-3 gap-5 mb-6 mt-2">
                <div className="eventdatepicker">
                  <label className="inline eventLabel">Start Date: </label>
                  <input
                    type="date"
                    id="start_date"
                    name="start_date"
                    onChange={(e) =>
                      setCustomRange((prev) => ({
                        ...prev,
                        start: e.target.value,
                      }))
                    }
                    className="rounded-lg border border-slate-300 p-1 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  />
                </div>

                <div className="eventdatepicker">
                  <label className="inline eventLabel">End Date: </label>
                  <input
                    type="date"
                    id="end_date"
                    name="end_date"
                    onChange={(e) =>
                      setCustomRange((prev) => ({
                        ...prev,
                        end: e.target.value,
                      }))
                    }
                    className="rounded-lg border border-slate-300 p-1 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  />
                </div>

              </div>

              <button
                className={`w-full md:w-fit rounded-lg bg-indigo-600 px-4 py-1.5 font-medium text-white shadow-sm transition duration-200 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${hasPermission("report", "report generate") ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
                onClick={generateUsersActivitiesPdf}
              >
                Generate {selectedReport} Report
              </button>
            </div>
          )}

          {/* Generate Camera Report Section */}
          {selectedReport === "Camera" && (
            <div className="genrateBtn absolute top-28 rounded-xl border border-slate-200 bg-white px-6 py-5 shadow-lg ">
              <h2 className="mb-4 text-lg font-semibold text-slate-900">
                Generate {selectedReport} Reports
              </h2>
              <button
                className={`w-fit rounded-lg bg-indigo-600 px-4 py-1.5 font-medium text-white shadow-sm transition duration-200 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:w-auto ${hasPermission("report", "report generate") ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
                onClick={generateCameraReport}
              >
                Generate {selectedReport} Report
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Report;
