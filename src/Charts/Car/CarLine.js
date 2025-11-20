import React from "react";
import { LabelList, PieChart, Pie, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function CarLine(props) {
    let dateCount = {};

    for (const element of props.chartData) {
        if (dateCount[element.EventDate]) dateCount[element.EventDate] += 1;
        else dateCount[element.EventDate] = 1;
    }

    let dateData = Object.keys(dateCount).map((key)=> {
        return {
            name: key.toString().split(' ')[0],
            value: dateCount[key],
        }
    })
  return (
    <LineChart className="charts-ele"
            width={500}
            height={300}
            data={dateData}
            margin={{
                top: 5,
                right: 30,
                left: 20,
                bottom: 5,
            }}
        >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" interval={0} />
            <YAxis />
            <Tooltip />
            {/* <Legend /> */}
            <Line type="monotone" dataKey="value" stroke="#8884d8" activeDot={{ r: 8 }} />
            {/* <Line type="monotone" dataKey="uv" stroke="#82ca9d" /> */}
        </LineChart>
  )
}

export default CarLine