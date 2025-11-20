import React, { useState } from "react";
import { LabelList, PieChart, Pie, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import BarWrong from "./WrongDirection/BarWrong";
import PieWrong from "./WrongDirection/PieWrong";
import PieStop from "./VehicleStop/PieStop";
export default function PiesChart(props){

  // all bolean initially set to true 
  const [isBar, setBar] = useState(true);
  const [iswrong, setWrong] = useState(false);
  const [isStop, setStop] = useState(false);
  const [isTruck, setTruck] = useState(false);
  const [isBus, setBus] = useState(false);
  const [isTractor, setTractor] = useState(false);


  function demoClick(e) {
    // e.preventDefault();
    console.log(e.name);
    if (e.name === 'Wrong Direction') {
      setWrong(true);
      setStop(false);
      setTruck(false);
      setBus(false);
      setTractor(false);
    }
    else if (e.name === 'Vehicle Stop') {
      setWrong(false);
      setStop(true);
      setTruck(false);
      setBus(false);
      setTractor(false);
    }
    else if (e.name === 'Over Speeding') {
      setWrong(false);
      setStop(false);
      setTruck(true);
      setBus(false);
      setTractor(false);
    }
    else if (e.name === 'Cattle Detection') {
      setWrong(false);
      setStop(false);
      setTruck(false);
      setBus(true);
      setTractor(false);
    }
    setBar(!{ isBar });
  };


    const wrongDirectionCount = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Wrong Direction") count = count + 1;
        return count;
      }, 0)
    
      const overSpeedingCount = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Over Speeding") count = count + 1;
        return count;
      }, 0)
    
      const congested = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Congetsed") count = count + 1;
        return count;
      }, 0)
      
      const reverse = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Vehicle Reverse Direction") count = count + 1;
        return count;
      }, 0)

      const vehicleStopCount = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Vehicle Stop") count = count + 1;
        return count;
      }, 0)

      const eventValueData = [
        {
          name: "Wrong Direction",
          value: wrongDirectionCount,
        },
        {
          name: "Over Speeding",
          value: overSpeedingCount,
        },
        {
          name: "Congested",
          value: congested,
        },
        {
          name: "Vehicle Reverse",
          value: reverse,
        },
        {
          name: "Vehicle Stop",
          value: vehicleStopCount,
        }
      ]
// colors set for 6 different category
      const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042","#FA1C4F","#DF1CFA"];

      const RADIAN = Math.PI / 180;
  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.6;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text x={x} y={y} fill="white" fontWeight={800} textAnchor="middle" dominantBaseline="central" >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  }

  function CustomTooltip({ active, payload, label }) {
    if (active) {
      return (
        <div
          className="custom-tooltip"
          style={{
            backgroundColor: "#ffff",
            padding: "5px",
            border: "1px solid #cccc"
          }}
        >
          <label>{`${payload[0].name} : ${payload[0].value}`}</label>
        </div>
      );
    }
  }

  return (
    <div> 
    {isBar? <PieChart width={500} height={300} className="charts-ele">
          <Pie
            data={eventValueData}
            color="#000000"
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={130}
            fill="#8884d8"
             label={renderCustomizedLabel}
             labelLine={false}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            onClick={demoClick}
          >
            {/* <LabelList
              dataKey="value"
              position="right"
              style={{ fontSize: "12px", fontWeight: 'lighter', color: "#000000" }}
            /> */}
            {eventValueData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend />
        </PieChart>: <div></div>}

          {iswrong? <PieWrong chartData={props.chartData}/>:<div></div>}    
          {isStop? <PieStop chartData={props.chartData}/>:<div></div>}    
        </div>
  )
}