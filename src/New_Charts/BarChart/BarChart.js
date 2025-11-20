import React from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

import "react-datepicker/dist/react-datepicker.css";
// import { color } from "chart.js/helpers";

// Register Chart.js components
Chart.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const BarChart = ({
  startDate,
  endDate,
  chartGridColor,
  chartColor,
  incidentData,
  isBackendUp,
}) => {
  // const incidents = [
  //   {
  //     event: "Accident",
  //     date: "2024-01-13",
  //     cars: 12,
  //     trucks: 8,
  //     buses: 3,
  //     vans: 5,
  //     taxis: 7,
  //     ambulances: 0,
  //     policeCars: 1,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Traffic Violation",
  //     date: "2024-02-05",
  //     cars: 19,
  //     trucks: 14,
  //     buses: 10,
  //     vans: 6,
  //     taxis: 4,
  //     ambulances: 0,
  //     policeCars: 2,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Obstruction",
  //     date: "2024-03-10",
  //     cars: 3,
  //     trucks: 5,
  //     buses: 2,
  //     vans: 2,
  //     taxis: 1,
  //     ambulances: 0,
  //     policeCars: 1,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Unusual Movement",
  //     date: "2024-04-15",
  //     cars: 5,
  //     trucks: 2,
  //     buses: 8,
  //     vans: 4,
  //     taxis: 2,
  //     ambulances: 0,
  //     policeCars: 1,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Vehicle Breakdown",
  //     date: "2024-05-20",
  //     cars: 10,
  //     trucks: 33,
  //     buses: 17,
  //     vans: 9,
  //     taxis: 4,
  //     ambulances: 1,
  //     policeCars: 0,
  //     fireTrucks: 1,
  //   },
  //   {
  //     event: "Pedestrian Crossing",
  //     date: "2024-05-22",
  //     cars: 23,
  //     trucks: 28,
  //     buses: 23,
  //     vans: 10,
  //     taxis: 8,
  //     ambulances: 0,
  //     policeCars: 2,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Reckless Driving",
  //     date: "2024-06-25",
  //     cars: 27,
  //     trucks: 22,
  //     buses: 28,
  //     vans: 12,
  //     taxis: 3,
  //     ambulances: 0,
  //     policeCars: 1,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Unauthorized Entry",
  //     date: "2024-07-27",
  //     cars: 29,
  //     trucks: 29,
  //     buses: 99,
  //     vans: 5,
  //     taxis: 6,
  //     ambulances: 0,
  //     policeCars: 0,
  //     fireTrucks: 1,
  //   },
  //   {
  //     event: "Hit and Run",
  //     date: "2024-08-01",
  //     cars: 30,
  //     trucks: 10,
  //     buses: 39,
  //     vans: 7,
  //     taxis: 3,
  //     ambulances: 0,
  //     policeCars: 2,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Parking Violation",
  //     date: "2024-09-05",
  //     cars: 5,
  //     trucks: 20,
  //     buses: 23,
  //     vans: 3,
  //     taxis: 2,
  //     ambulances: 0,
  //     policeCars: 0,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Speeding",
  //     date: "2024-03-10",
  //     cars: 17,
  //     trucks: 15,
  //     buses: 10,
  //     vans: 8,
  //     taxis: 5,
  //     ambulances: 0,
  //     policeCars: 1,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Running Red Light",
  //     date: "2024-10-6",
  //     cars: 9,
  //     trucks: 7,
  //     buses: 12,
  //     vans: 4,
  //     taxis: 6,
  //     ambulances: 0,
  //     policeCars: 0,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Illegal U-turn",
  //     date: "2024-11-13",
  //     cars: 22,
  //     trucks: 18,
  //     buses: 6,
  //     vans: 9,
  //     taxis: 2,
  //     ambulances: 0,
  //     policeCars: 1,
  //     fireTrucks: 0,
  //   },
  //   {
  //     event: "Drunk Driving",
  //     date: "2024-12-14",
  //     cars: 34,
  //     trucks: 20,
  //     buses: 9,
  //     vans: 4,
  //     taxis: 7,
  //     ambulances: 0,
  //     policeCars: 2,
  //     fireTrucks: 1,
  //   },
  // ];

  // Filter incidents based on the selected date range
  const filteredIncidents = incidentData.filter((incident) => {
    const incidentDate = new Date(incident.timestamp);
    return incidentDate >= startDate && incidentDate <= endDate;
  });
  // console.log("filteredIncidents",filteredIncidents);

  // Find the event with the most occurrences during the filtered period
  const mostEvents = filteredIncidents.reduce(
    (max, incident) => {
      const total = incident.cars + incident.trucks + incident.buses;
      return total > max.total ? { event: incident.event, total } : max;
    },
    { event: "", total: 0 }
  );

  // Assuming you have the incidents in the format you mentioned
  const vehicleTypes = [
    ...new Set(filteredIncidents.map((incident) => incident.vehicle)),
  ];

  const data = {
    labels: filteredIncidents.map((incident) => incident.event), // Use 'event' field for labels
    datasets: vehicleTypes.map((vehicle) => ({
      label: vehicle.charAt(0).toUpperCase() + vehicle.slice(1), // Capitalize first letter
      data: filteredIncidents.map(
        (incident) => (incident.vehicle === vehicle ? incident.count : 0) // Map count if vehicle matches
      ),
      backgroundColor:
        vehicle === "bus"
          ? "rgba(255, 99, 132, 0.5)"
          : vehicle === "bike"
          ? "rgba(54, 162, 235, 0.5)"
          : "rgba(75, 192, 192, 0.5)",
      categoryPercentage: 0.14, // Adjusts the category (space between bars)
      barPercentage: 9,
    })),
  };

  // const data = {
  //   labels: filteredIncidents.map((incident) => incident.event),
  //   datasets: [
  //     {
  //       label: "Cars",
  //       data: filteredIncidents.map((incident) => incident.vehicle),
  //       backgroundColor: "rgba(255, 99, 132, 0.5)",
  //     },
  //     {
  //       label: "Trucks",
  //       data: filteredIncidents.map((incident) => incident.vehicle),
  //       backgroundColor: "rgba(54, 162, 235, 0.5)",
  //     },
  //     {
  //       label: "Buses",
  //       data: filteredIncidents.map((incident) => incident.vehicle),
  //       backgroundColor: "rgba(75, 192, 192, 0.5)",
  //     },
  //   ],
  // };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: chartColor, // Change legend text color to #e2e1e1
        },
        position: "top",
      },
      title: {
        display: true,
        text: "Incident Events by Vehicle Type",
        color: chartColor,
      },
    },

    scales: {
      x: {
        ticks: {
          color: chartColor, // Change x-axis ticks color to #e2e1e1
        },
        border: {
          color: chartColor, // X-axis line color
        },
        grid: {
          color: chartGridColor, // Change x-axis grid line color to white
          // lineWidth: 0.5,
          // tickColor: chartColor,
          // tickLength: 10,
        },
        title: { display: true, text: "Event Types", color: chartColor },
        // ticks: {
        //     maxRotation: 0, // Rotate the labels at a 45-degree angle
        //     minRotation:90, // Ensure it remains consistent
        //   },
      },
      y: {
        ticks: {
          color: chartColor, // Change x-axis ticks color to #e2e1e1
        },
        border: {
          color: chartColor, // X-axis line color
        },
        grid: {
          color: chartGridColor, // Light grid color
          // lineWidth: 0.5, // Set the line width for the grid
          // tickColor: chartColor,
          tickLength: 20, // Length of the tick marks
        },
        title: { display: true, text: "Number of Events", color: chartColor },

        beginAtZero: true,
      },
    },
  };

  return (
    <div style={{ width: "95%", height: "80%" }}>
      {/* <div>
        <h3 style={{color:'#1f1f1f'}}>Event with the Most Occurrences: {mostEvents.event} ({mostEvents.total} total)</h3>
      </div> */}
      {isBackendUp ? (
        <Bar data={data} options={options} />
      ) : (
        <p
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          Backend is down. Please Wait or try again later.
        </p>
      )}
    </div>
  );
};

export default BarChart;
