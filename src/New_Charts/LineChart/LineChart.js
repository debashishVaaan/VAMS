import React, { useState, useEffect } from "react";
import { Line } from "react-chartjs-2";
// import Select from 'react-select'; // Importing react-select for dropdown
import "chart.js/auto";
// import './App.css'; // Ensure to import the CSS for styling

const LineChart = () => {
  // Mock data for incidents
  const initialData = [
    {
      date: "2024-05-01",
      vehicles: {
        car: 4,
        bus: 2,
        bike: 1,
        truck: 3,
        van: 0,
        suv: 2,
        taxi: 1,
        motorcycle: 2,
        scooter: 1,
        minivan: 1,
      },
    },
    {
      date: "2024-06-02",
      vehicles: {
        car: 6,
        bus: 1,
        bike: 2,
        truck: 4,
        van: 2,
        suv: 3,
        taxi: 1,
        motorcycle: 1,
        scooter: 0,
        minivan: 1,
      },
    },
    {
      date: "2024-07-03",
      vehicles: {
        car: 3,
        bus: 4,
        bike: 0,
        truck: 1,
        van: 1,
        suv: 4,
        taxi: 2,
        motorcycle: 1,
        scooter: 2,
        minivan: 0,
      },
    },
    {
      date: "2024-08-04",
      vehicles: {
        car: 5,
        bus: 0,
        bike: 3,
        truck: 2,
        van: 3,
        suv: 2,
        taxi: 3,
        motorcycle: 2,
        scooter: 1,
        minivan: 0,
      },
    },
    {
      date: "2024-09-05",
      vehicles: {
        car: 2,
        bus: 3,
        bike: 1,
        truck: 3,
        van: 2,
        suv: 0,
        taxi: 1,
        motorcycle: 1,
        scooter: 2,
        minivan: 2,
      },
    },
  ];

  const [filteredData, setFilteredData] = useState(initialData);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedVehicleTypes, setSelectedVehicleTypes] = useState([]);

  const vehicleTypes = [
    "car",
    "bus",
    "bike",
    "truck",
    "van",
    "suv",
    "taxi",
    "motorcycle",
    "scooter",
    "minivan",
  ];

  // Set initial date range on component mount
  useEffect(() => {
    const minDate = new Date(
      Math.min(...initialData.map((incident) => new Date(incident.date)))
    );
    const today = new Date();

    const formatDate = (date) => {
      return `${String(date.getDate()).padStart(2, "0")}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}-${date.getFullYear()}`;
    };

    setStartDate(formatDate(minDate));
    setEndDate(formatDate(today));
  }, []);

  useEffect(() => {
    if (startDate && endDate) {
      const filtered = initialData.filter((incident) => {
        const incidentDate = new Date(incident.date);
        return (
          incidentDate >= new Date(startDate.split("-").reverse().join("-")) &&
          incidentDate <= new Date(endDate.split("-").reverse().join("-"))
        );
      });
      setFilteredData(filtered);
    } else {
      setFilteredData(initialData);
    }
  }, [startDate, endDate]);

  // Prepare data for the line chart based on selected vehicle types
  const lineChartData = {
    labels: filteredData.map((incident) => incident.date),
    datasets: (selectedVehicleTypes.length > 0
      ? selectedVehicleTypes
      : vehicleTypes
    ).map((vehicleType, index) => ({
      label: vehicleType.charAt(0).toUpperCase() + vehicleType.slice(1),
      data: filteredData.map((incident) => incident.vehicles[vehicleType]),
      borderColor: `hsl(${index * 36}, 70%, 50%)`,
      fill: false,
      tension: 0.1,
      borderWidth: 1,
    })),
  };

  // Handle vehicle type selection from dropdown
  // const handleVehicleTypeChange = (selectedOptions) => {
  //   setSelectedVehicleTypes(selectedOptions.map(option => option.value)); // Get the selected vehicle types
  // };

  // // Options for the dropdown
  // const vehicleTypeOptions = vehicleTypes.map(vehicleType => ({
  //   value: vehicleType,
  //   label: vehicleType.charAt(0).toUpperCase() + vehicleType.slice(1),
  // }));

  return (
    <div
      className="LineChart"
      style={{ width: "79.6%", margin: "0 auto", padding: "4px 0" }}
    >
      <div style={{ flex: 1 }}>
        {/* <h1>Incident Detection Line Chart</h1> */}

        {/* Filter Section */}
        <div className="filter-section ">
          <label htmlFor="start-date">Start Date:</label>
          <input
            type="date"
            id="start-date"
            min={startDate.split("-").reverse().join("-")}
            value={startDate.split("-").reverse().join("-")}
            onChange={(e) =>
              setStartDate(e.target.value.split("-").reverse().join("-"))
            }
          />
          <label htmlFor="end-date">End Date:</label>
          <input
            type="date"
            id="end-date"
            value={endDate.split("-").reverse().join("-")}
            onChange={(e) =>
              setEndDate(e.target.value.split("-").reverse().join("-"))
            }
          />
          <button
            onClick={() => {
              setStartDate("");
              setEndDate("");
            }}
          >
            Clear Filter
          </button>
        </div>

        {/* Chart Container */}
        <div className="chart-container">
          <Line
            data={lineChartData}
            options={{
              responsive: true,
              plugins: {
                legend: {
                  position: "top",
                  labels: {
                    padding: 5, // Space between the legend items
                    boxWidth: 20, // Width of the color box in the legend
                    boxHeight: 10, // Height of the color box in the legend
                  },
                },
                title: {
                  display: true,
                  text: "Incidents by Vehicle Type Over Time",
                },
              },
              scales: {
                y: { title: { display: true, text: "Number of Incidents" } },
                x: { title: { display: true, text: "Date" } },
              },
            }}
          />
        </div>
      </div>

      {/* Vehicle Type Selection on the right side */}
      {/* <div className="vehicle-type-selection" style={{marginTop:'180px'}}>
        <h2>Select Vehicle Types:</h2>
        <Select
          options={vehicleTypeOptions}
          isMulti // Allow multiple selections
          onChange={handleVehicleTypeChange}
          placeholder="Select vehicle types..."
        />
      </div> */}
    </div>
  );
};

export default LineChart;
