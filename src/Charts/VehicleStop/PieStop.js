import React, { useState } from "react";
import { LabelList, PieChart, Pie, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';


function PieStop(props) {


  // code for only vehicle stop incident 
    const B_Car = props.chartData.reduce((count, real) => {
        if ((real.VehicleClassName === "B_Car" ||real.VehicleClassName === "Car")&& real.EventValue === "Vehicle Stop") count = count + 1;
        return count;
      }, 0)
    
      const Auto = props.chartData.reduce((count, real) => {
        if (real.VehicleClassName === "Auto" && real.EventValue === "Vehicle Stop") count = count + 1;
        return count;
      }, 0)
    
      const Motorcycle = props.chartData.reduce((count, real) => {
        if (real.VehicleClassName === "Motorcycle" && real.EventValue === "Vehicle Stop") count = count + 1;
        return count;
      }, 0)
    
      const B_Truck = props.chartData.reduce((count, real) => {
        if ((real.VehicleClassName === "B_Truck" ||real.VehicleClassName === "Truck") && real.EventValue === "Vehicle Stop") count = count + 1;
        return count;
      }, 0)
    
      const LCV = props.chartData.reduce((count, real) => {
        if (real.VehicleClassName === "LCV" && real.EventValue === "Vehicle Stop") count = count + 1;
        return count;
      }, 0)
    
      const Bus = props.chartData.reduce((count, real) => {
        if (real.VehicleClassName === "Bus" && real.EventValue === "Vehicle Stop") count = count + 1;
        return count;
      }, 0)
    
      const eventValueData = [
        {
          'name': 'Car',
          value: B_Car,
        },
        {
          'name': 'Auto',
          value: Auto,
        },
        {
          'name': 'Motorcycle',
          value: Motorcycle,
        },
        {
          'name': 'Truck',
          value: B_Truck,
        },
        {
          'name': 'Bus',
          value: Bus,
        },
        {
          'name': 'LCV',
          value: LCV,
        }
      ]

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
        <PieChart width={500} height={300} className="charts-ele">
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
        </PieChart>

    </div>
  )
}

export default PieStop