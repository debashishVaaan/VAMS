import React, { useEffect, useRef, useState } from "react";
import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

const PieChart = ({
  onTitleChange,
  currentDataType,
  onDataTypeChange,
  chartColor,
  data,
  isBackendUp,
}) => {
  const chartRef = useRef(null);
  const [chartData, setChartData] = useState({
    labels: [],
    datasets: [
      {
        data: [],
        backgroundColor: [],
      },
    ],
  });
  const [chartTitle, setChartTitle] = useState("Events Chart");

  const processData = (data) => {
    const eventCounts = {};
    const vehicleCounts = {};
    if (!Array.isArray(data) || data.length === 0) {
      console.warn("Data is either undefined or empty");
      return { eventCounts, vehicleCounts }; // Return empty objects to avoid errors
    }
    data.forEach((item) => {
      // Count events
      if (!eventCounts[item.event]) {
        eventCounts[item.event] = 0;
      }
      eventCounts[item.event] += item.count;

      // Count vehicles
      if (!vehicleCounts[item.vehicle]) {
        vehicleCounts[item.vehicle] = 0;
      }
      vehicleCounts[item.vehicle] += item.count;
    });

    return { eventCounts, vehicleCounts };
  };

  useEffect(() => {
    const { eventCounts, vehicleCounts } = processData(data);

    if (currentDataType === "events") {
      setChartData({
        labels: Object.keys(eventCounts),
        datasets: [
          {
            data: Object.values(eventCounts),
            backgroundColor: [
              "rgba(54, 162, 235, 0.5)",
              "rgba(75, 192, 192, 0.5)",
              "rgba(255, 99, 132, 0.5)",
            ],
          },
        ],
      });
      setChartTitle("Events Chart");
      onDataTypeChange("events");
    } else if (currentDataType === "vehicles") {
      setChartData({
        labels: Object.keys(vehicleCounts),
        datasets: [
          {
            data: Object.values(vehicleCounts),
            backgroundColor: [
              "rgba(54, 162, 235, 0.5)",
              "rgba(75, 192, 192, 0.5)",
              "rgba(255, 99, 132, 0.5)",
            ],
          },
        ],
      });
      setChartTitle("Vehicle Types");
      onDataTypeChange("vehicles");
    } else if (currentDataType === "timeDetails") {
      const selectedVehicle = chartTitle.split(" ")[2];
      const timeDetails = data.filter(
        (item) => item.vehicle === selectedVehicle
      );

      if (timeDetails.length > 0) {
        setChartData({
          labels: timeDetails.map((item) => item.timestamp),
          datasets: [
            {
              data: timeDetails.map((item) => item.count),
              backgroundColor: [
                "rgba(54, 162, 235, 0.5)",
                "rgba(75, 192, 192, 0.5)",
                "rgba(255, 99, 132, 0.5)",
              ],
            },
          ],
        });
        setChartTitle(`Time Details for ${selectedVehicle}`);
        onDataTypeChange("timeDetails");
      } else {
        console.log(`No time details found for vehicle: ${selectedVehicle}`);
      }
    }

    if (onTitleChange) {
      onTitleChange(chartTitle);
    }
  }, [currentDataType, data, onTitleChange, chartTitle]);

  const handleChartClick = (event) => {
    const chart = chartRef.current;
    if (chart) {
      const elements = chart.getElementsAtEventForMode(
        event,
        "nearest",
        { intersect: true },
        false
      );
      if (elements.length) {
        const index = elements[0].index;
        const clickedLabel = chartData.labels[index];

        if (currentDataType === "events") {
          const selectedEvent = clickedLabel;
          const vehicleCounts = data
            .filter((item) => item.event === selectedEvent)
            .reduce((acc, curr) => {
              acc[curr.vehicle] = (acc[curr.vehicle] || 0) + curr.count;
              return acc;
            }, {});

          setChartData({
            labels: Object.keys(vehicleCounts),
            datasets: [
              {
                data: Object.values(vehicleCounts),
                backgroundColor: Object.keys(vehicleCounts).map(
                  () =>
                    `rgba(${Math.floor(Math.random() * 255)}, ${Math.floor(
                      Math.random() * 255
                    )}, ${Math.floor(Math.random() * 255)}, 0.5)`
                ),
              },
            ],
          });
          setChartTitle(`Vehicle Types for ${selectedEvent}`);
          onDataTypeChange("vehicles");
        } else if (currentDataType === "vehicles") {
          const selectedVehicle = clickedLabel;
          const timeDetails = data.filter(
            (item) => item.vehicle === selectedVehicle
          );

          if (timeDetails.length > 0) {
            setChartData({
              labels: timeDetails.map((item) => item.timestamp),
              datasets: [
                {
                  data: timeDetails.map((item) => item.count),
                  backgroundColor: timeDetails.map(
                    () =>
                      `rgba(${Math.floor(Math.random() * 255)}, ${Math.floor(
                        Math.random() * 255
                      )}, ${Math.floor(Math.random() * 255)}, 0.5)`
                  ),
                },
              ],
            });
            setChartTitle(`Time Details for ${selectedVehicle}`);
            onDataTypeChange("timeDetails");
          } else {
            console.log(
              `No time details found for vehicle: ${selectedVehicle}`
            );
          }
        }
      }
    }
  };

  return (
    <div className="PieContainer" style={{ width: "95%", height: "90%" }}>
      {isBackendUp ? (
        <Pie
          ref={chartRef}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            layout: {
              padding: {
                left: 10,
                right: 10,
                top: 20,
                bottom: 20,
              },
            },
            plugins: {
              legend: {
                labels: {
                  color: chartColor,
                },
                position: "bottom",
              },
              tooltip: { enabled: true },
            },
          }}
          data={chartData}
          onClick={handleChartClick}
        />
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
          Backend is down. Please wait or try again later.
        </p>
      )}
    </div>
  );
};

export default PieChart;
