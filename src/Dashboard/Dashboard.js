import React, { useEffect, useState } from "react";
import "./Dashboard.css";
import Navbar from "../Components/Navbar";
// import LineChart from "../New_Charts/LineChart/LineChart";
import StackedLineChart from "../New_Charts/StackedLineChart/StackedLineChart";
import BarChart from "../New_Charts/BarChart/BarChart";
import PieChart from "../New_Charts/PieChart/PieChart";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { faSun, faMoon } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { CgMaximize } from "react-icons/cg";
// import axios from "axios";

const Dashboard = () => {
  // Date range settings
  const today = new Date();
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(today.getMonth() - 3);

  // State variables for managing different components
  const [pieChartTitle, setPieChartTitle] = useState("");
  const [currentDataType, setCurrentDataType] = useState("events");
  const [dateRange, setDateRange] = useState([oneMonthAgo, today]);
  const [startDate, endDate] = dateRange;
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateApplied, setDateApplied] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0); // Track current slide (0 for Bar+Pie, 1 for Line)
  const [lightMode, setLightMode] = useState(true);
  const [chartColor, setChartColor] = useState("#e2e1e1");
  const [selectedVehicleType, setSelectedVehicleType] = useState("All");
  const [chartGridColor, setChartGridColor] = useState(
    "rgba(224, 224, 224, 0.1)"
  );
  const [incidentData, setIncidentData] = useState([]);
  const [isBackendUp, setIsBackendUp] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [maximizedChart, setMaximizedChart] = useState(null);

  useEffect(() => {
    // fetch('http://127.0.0.1:8000/get-chart-data/')
    fetch("http://127.0.0.1:8000/api/chart-data/")
      .then((response) => response.json())
      .then((data) => {
        console.log(data);
        setIncidentData(data); // Store the fetched data in state
        setIsBackendUp(true);
      })
      .catch((error) => console.error("Error fetching data:", error));
    setIsBackendUp(false);
  }, []);

  // Handles back button in PieChart section
  const handleBackClick = () => {
    if (currentDataType === "timeDetails" || currentDataType === "vehicles") {
      setCurrentDataType(
        currentDataType === "timeDetails" ? "vehicles" : "events"
      );
    }
  };

  // Apply date filter
  const handleApplyFilter = () => {
    if (startDate && endDate) {
      setShowDatePicker(false);
      setDateApplied(true);
    }
  };

  // Toggle date picker dropdown visibility
  const handleDropdownClick = () => {
    setShowDatePicker((prevState) => !prevState);
  };

  // Move to next chart (LineChart) in the slider
  const handleRightArrowClick = () => {
    if (currentSlide < 1) {
      setCurrentSlide(currentSlide + 1); // Move to next slide
    }
  };

  // Move to previous charts (BarChart + PieChart) in the slider
  const handleLeftArrowClick = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1); // Move to previous slide
    }
  };

  // Toggle between light and dark mode
  useEffect(() => {
    if (lightMode) {
      setChartColor("#000"); // Set chart color to black
      setChartGridColor("#e2e2e2"); // Set grid color to black
    } else {
      setChartColor("#e2e1e1"); // Set chart color back to default (light)
      setChartGridColor("rgba(224, 224, 224, 0.1)"); // Set grid color back to default
    }
  }, [lightMode]);

  // Handle vehicle type change for filtering data
  const handleVehicleTypeChange = (e) => {
    setSelectedVehicleType(e.target.value);
  };
  // Function to handle maximize
  const handleMaximize = (chartType) => {
    setIsModalOpen(true);
    setMaximizedChart(chartType); // Set the chart to be maximized
  };

  // Function to close the modal
  const closeMaximizedChart = () => {
    setIsModalOpen(false);
    setMaximizedChart(null); // Close modal by resetting the state
  };

  return (
    <>
      <Navbar />
      <div
        className={`${lightMode ? "light-container" : "dashboard-container"}`}
      >
        {/* Modal */}
        {isModalOpen && (
          <div className={`modal-overlay`}>
            <div
              className={`modal-content ${
                lightMode ? "bg-white" : "bg-gray-600"
              }`}
            >
              <button onClick={closeMaximizedChart} className="close-modal">
                &times;
              </button>
              {maximizedChart} {/* Render the maximized chart inside modal */}
            </div>
          </div>
        )}
        {/* -------------------------------------Light/Dark Mode Toggle Button---------------------------- */}
        <div className={`flex w-full justify-end p-1.5`}>
          <button
            onClick={() => setLightMode(!lightMode)}
            className={`relative w-16 h-7 rounded-full p-1 transition-colors duration-300 ${
              lightMode ? "bg-gray-200" : "bg-gray-600"
            }`}
          >
            <span
              className={`absolute inset-y-0 left-2 flex items-center text-yellow-500 ${
                lightMode ? "opacity-100" : "opacity-0"
              } transition-opacity duration-300`}
            >
              <FontAwesomeIcon icon={faMoon} />
            </span>
            <span
              className={`absolute inset-y-0 right-2 flex items-center text-yellow-500 ${
                lightMode ? "opacity-0" : "opacity-100"
              } transition-opacity duration-300`}
            >
              <FontAwesomeIcon icon={faSun} />
            </span>

            <span
              className={`block w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
                lightMode ? "translate-x-8" : "translate-x-0"
              }`}
            ></span>
          </button>
        </div>

        {/* --------------------------------------- Chart Content Wrapper-------------------------------- */}
        <div className="chart-content-wrapper">
          <div
            className="chart-content"
            style={{ transform: `translateX(-${currentSlide * 50}%)` }}
          >
            {/* -----------------------BarChart Section-------------------- */}
            <div className={`${lightMode ? "light-chart-item" : "chart-item"}`}>
              <div
                className={`${
                  lightMode ? "lightHeading" : "BarHeading"
                } font-bold flex justify-between w-11/12`}
              >
                <h3>Incident Event</h3>
                <CgMaximize
                  onClick={() =>
                    handleMaximize(
                      <BarChart
                        incidentData={incidentData}
                        startDate={startDate}
                        endDate={endDate}
                        chartGridColor={chartGridColor}
                        chartColor={chartColor}
                        isBackendUp={isBackendUp}
                      />
                    )
                  }
                  className="absolute right-4 top-3 text-xl cursor-pointer"
                />

                {/* -----------Date Filter-------- */}
                <div>
                  <button
                    onClick={handleDropdownClick}
                    // className="dropdown-button"
                  >
                    {dateApplied
                      ? `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`
                      : "Select custom range"}{" "}
                    <span className="down-arrow">▼</span>
                  </button>

                  {showDatePicker && (
                    <div className="date-picker-popup">
                      <DatePicker
                        selectsRange
                        startDate={startDate}
                        endDate={endDate}
                        onChange={(update) => {
                          setDateRange(update);
                        }}
                        isClearable={true}
                        className="custom-datepicker"
                        inline
                      />
                      <button
                        onClick={handleApplyFilter}
                        className="apply-button"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="barContainer">
                <BarChart
                  incidentData={incidentData}
                  startDate={startDate}
                  endDate={endDate}
                  chartGridColor={chartGridColor}
                  chartColor={chartColor}
                  isBackendUp={isBackendUp}
                />
              </div>
            </div>

            {/* -------------------PieChart Section-------------------- */}
            <div className={`${lightMode ? "light-chart-item" : "chart-item"}`}>
              <div
                className={`${
                  lightMode ? "lightPieHeading" : "pieHeading"
                } font-bold`}
              >
                <h3>{pieChartTitle}</h3>
                {currentDataType !== "events" && (
                  <button onClick={handleBackClick} className="backButton">
                    <h3>
                      &gt; Back to{" "}
                      {currentDataType === "details"
                        ? "Vehicle Types"
                        : "Events Chart"}
                    </h3>
                  </button>
                )}
                <CgMaximize
                  onClick={() =>
                    handleMaximize(
                      <PieChart
                        data={incidentData}
                        chartGridColor={chartGridColor}
                        chartColor={chartColor}
                        onTitleChange={setPieChartTitle}
                        currentDataType={currentDataType}
                        onDataTypeChange={setCurrentDataType}
                        isBackendUp={isBackendUp}
                      />
                    )
                  }
                  className="absolute right-4 top-3 text-xl cursor-pointer"
                />
              </div>
              <PieChart
                data={incidentData}
                chartGridColor={chartGridColor}
                chartColor={chartColor}
                onTitleChange={setPieChartTitle}
                currentDataType={currentDataType}
                onDataTypeChange={setCurrentDataType}
                isBackendUp={isBackendUp}
              />
            </div>

            {/* -----------------Stacked LineChart Section----------------- */}
            <div
              className={`${
                lightMode ? "light-line-chart-item" : "line-chart-item"
              } w-full flex justify-between`}
            >
              <StackedLineChart
                chartGridColor={chartGridColor}
                chartColor={chartColor}
                vehicleType={selectedVehicleType}
                // isBackendUp={isBackendUp}
              />
              <CgMaximize
                onClick={() =>
                  handleMaximize(
                    <StackedLineChart
                      chartGridColor={chartGridColor}
                      chartColor={chartColor}
                      vehicleType={selectedVehicleType}
                      // isBackendUp={isBackendUp}
                    />
                  )
                }
                className="absolute right-8 top-3 text-xl cursor-pointer"
              />
              <div className="flex flex-col justify-center gap-1">
                <div
                  className="px-8 py-3 flex flex-col rounded-md"
                  style={{
                    backgroundColor: `${lightMode ? "#e5e7eb" : "#9ba4b0"}`,
                  }}
                >
                  <label>Vehicle Type:</label>
                  <select
                    value={selectedVehicleType}
                    onChange={handleVehicleTypeChange}
                    className="rounded-sm p-1"
                  >
                    <option value="All">All</option>
                    <option value="Cars">Cars</option>
                    <option value="Buses">Buses</option>
                    <option value="Trucks">Trucks</option>
                  </select>
                </div>
                <div
                  className="flex items-center flex-col px-8 pt-3 rounded-md"
                  style={{
                    backgroundColor: `${lightMode ? "#e5e7eb" : "#9ba4b0"}`,
                  }}
                >
                  {/* Start Date Input */}
                  <div className="flex flex-col text-gray-900 w-full">
                    <h1 className="text-base font-bold py-2">
                      Select Custom Range
                    </h1>
                    <label className="text-sm font-medium text-gray-700">
                      Start Date:
                    </label>
                    <input
                      type="date"
                      className="border border-gray-300 rounded-md px-2 py-1 w-full"
                      value={startDate}
                      // onChange={(e) => setStartDate(e.target.value)}
                      placeholder="Start Date"
                    />
                  </div>

                  {/* End Date Input */}
                  <div>
                    <label className=" text-sm font-medium text-gray-700">
                      End Date:
                    </label>
                    <input
                      type="date"
                      className="border border-gray-300 rounded-md px-2 py-1 w-full"
                      value={endDate}
                      // onChange={(e) => setEndDate(e.target.value)}
                      placeholder="End Date"
                    />
                  </div>

                  {/* Apply Button */}
                  <div className="p-3">
                    <button
                      // onClick={handleApply}
                      className="bg-blue-500 text-white px-4 py-1.5 rounded-md hover:bg-blue-600 transition"
                    >
                      APPLY
                    </button>
                  </div>
                </div>
              </div>
            </div>
            {/* -----------------Normal LineChart Section----------------- */}
            {/* <div>
              <LineChart/>
            </div> */}
          </div>
        </div>

        {/* ---------------------------------Left and Right Arrows for Pagination------------------------ */}
        <div className="arrow-container">
          {currentSlide === 0 && ( // Only show "Next" when on the first slide
            <div className="arrow-button" onClick={handleRightArrowClick}>
              <span>Next</span>
              <FaChevronRight className="right-arrow" />
            </div>
          )}

          {currentSlide === 1 && ( // Only show "Previous" when on the second slide
            <div className="arrow-button" onClick={handleLeftArrowClick}>
              <FaChevronLeft className="left-arrow" />
              <span>Previous</span>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Dashboard;
