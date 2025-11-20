import React, { useState } from "react";
import { LabelList, PieChart, Pie, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function BarWrong(props) {

    const B_Car = props.chartData.reduce((count, real) => {
        if ((real.VehicleClassName === "B_Car" ||real.VehicleClassName === "Car")&& real.EventValue === "Wrong Direction") count = count + 1;
        return count;
      }, 0)
    
      const Auto = props.chartData.reduce((count, real) => {
        if (real.VehicleClassName === "Auto" && real.EventValue === "Wrong Direction") count = count + 1;
        return count;
      }, 0)
    
      const Motorcycle = props.chartData.reduce((count, real) => {
        if (real.VehicleClassName === "Motorcycle" && real.EventValue === "Wrong Direction") count = count + 1;
        return count;
      }, 0)
    
      const B_Truck = props.chartData.reduce((count, real) => {
        if ((real.VehicleClassName === "B_Truck" ||real.VehicleClassName === "Truck") && real.EventValue === "Wrong Direction") count = count + 1;
        return count;
      }, 0)
    
      const LCV = props.chartData.reduce((count, real) => {
        if (real.VehicleClassName === "LCV" && real.EventValue === "Wrong Direction") count = count + 1;
        return count;
      }, 0)
    
      const Bus = props.chartData.reduce((count, real) => {
        if (real.VehicleClassName === "Bus" && real.EventValue === "Wrong Direction") count = count + 1;
        return count;
      }, 0)
    
      const vehicleClassData = [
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

  return (
    <div>
        <BarChart className="charts-ele"
        width={500}
        height={300}
        data={vehicleClassData}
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

export default BarWrong