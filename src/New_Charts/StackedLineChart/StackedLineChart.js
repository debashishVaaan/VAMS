import React from "react";
import { Line } from "react-chartjs-2";
import {
  Chart,
  LineController,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { color } from "chart.js/helpers";

// Register necessary components for Chart.js
Chart.register(
  LineController,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler,
  Title,
  Tooltip,
  Legend
);

const StackedLineChart = ({ chartGridColor, chartColor, vehicleType }) => {
  // Sample data for incidents by vehicle type over a week
  const data = {
    labels: [
      "Over Speeding",
      "Accident",
      "Wrong-Way Driving",
      "Congestion",
      "Collision",
      "Reckless Driving",
      "Hit and Run",
    ], // X-axis labels (time periods)
    datasets: [
      {
        label: "Cars",
        data: [12, 15, 14, 18, 10, 5, 20], // Incident counts for cars
        backgroundColor: "rgba(255, 99, 132, 0.5)",
        borderColor: "rgba(255, 99, 132, 0.5)",
        borderWidth: 2,
        fill: true,
      },
      {
        label: "Buses",
        data: [8, 6, 7, 12, 9, 15, 10], // Incident counts for buses
        backgroundColor: "rgba(54, 162, 235, 0.5)",
        borderColor: "rgba(54, 162, 235, 0.5)",
        borderWidth: 2,
        fill: true,
      },
      {
        label: "Trucks",
        data: [5, 7, 10, 15, 12, 10, 6], // Incident counts for trucks
        backgroundColor: "rgba(75, 192, 192, 0.5)",
        borderColor: "rgba(75, 192, 192, 0.5)",
        borderWidth: 2,
        fill: true,
      },
    ],
  };
  const filteredData = {
    ...data, // Use 'data' here instead of 'originalData'
    datasets: data.datasets.filter(
      (dataset) => vehicleType === "All" || dataset.label === vehicleType
    ),
  };

  // Chart options to enable stacking
  const options = {
    responsive: true,
    plugins: {
      title: {
        display: true,
        color: chartColor,
        text: "Incident Count by Vehicle Type (Stacked Line Chart)",
      },
      tooltip: {
        mode: "index",
        intersect: false,
      },
      legend: {
        color: chartColor,
        position: "top",
      },
    },
    scales: {
      x: {
        border: {
          color: chartColor, // X-axis line color
        },
        ticks: {
          color: chartColor,
        },
        title: {
          display: true,
          color: chartColor,
          text: "Events Types",
        },
        grid: {
          color: chartGridColor, // Change x-axis grid line color to white
        },
      },
      y: {
        border: {
          color: chartColor, // X-axis line color
        },
        ticks: {
          color: chartColor,
        },
        stacked: true, // Enable stacking of lines
        title: {
          display: true,
          color: chartColor,
          text: "Incident Count",
        },
        grid: {
          color: chartGridColor, // Change x-axis grid line color to white
        },
      },
    },
  };

  return (
    <div
      style={{
        width: "80%",
        height: "100%",
        display: "flex",
        alignItems: "center",
      }}
    >
      <Line data={filteredData} options={options} />
    </div>
  );
};

export default StackedLineChart;
