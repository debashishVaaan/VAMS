import React, { useState } from "react";
import { LabelList, PieChart, Pie, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';


function TruckBar(props) {

    // code for only truck 
    const wrongDirectionCount = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Wrong Direction" && (real.VehicleClassName === "B_Truck" ||real.VehicleClassName === "Truck")) count = count + 1;
        return count;
      }, 0)
    
      const overSpeedingCount = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Over Speeding" && (real.VehicleClassName === "B_Truck" ||real.VehicleClassName === "Truck")) count = count + 1;
        return count;
      }, 0)
    
      const congested = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Congetsed" && (real.VehicleClassName === "B_Truck" ||real.VehicleClassName === "Truck")) count = count + 1;
        return count;
      }, 0)
      
      const reverse = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Vehicle Reverse Direction" && (real.VehicleClassName === "B_Truck" ||real.VehicleClassName === "Truck")) count = count + 1;
        return count;
      }, 0)
    
      const vehicleStopCount = props.chartData.reduce((count, real) => {
        if (real.EventValue === "Vehicle Stop" && (real.VehicleClassName === "B_Truck" ||real.VehicleClassName === "Truck")) count = count + 1;
        return count;
      }, 0)
    
      const vehicleCarData = [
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
    
    
      
      return (
        <div>
            <BarChart className="charts-ele"
            width={500}
            height={300}
            data={vehicleCarData}
            margin={{
              top: 5,
              right: 30,
              left: 20,
              bottom: 5,
            }}
    
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            {/* <Legend /> */}
            <Bar  dataKey="value" fill="#8884d8" />
          </BarChart>
        </div>
      )
    }

export default TruckBar