import React from "react";
import { LabelList, PieChart, Pie, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function LinesChart(props) {

    let dateCount = {};

    // counting vehicle in every date

    for (const element of props.chartData.reverse()) {
        if (dateCount[element.EventDate.toString().split(' ')[0]]) dateCount[element.EventDate.toString().split(' ')[0]] += 1;
        else dateCount[element.EventDate.toString().split(' ')[0]] = 1;
    }

    // final data format 
    let dateData = Object.keys(dateCount).map((key)=> {
        return {
            name: key,
            value: dateCount[key],
        }
    })
    // console.log((Object.keys(dateCount)[1]).toString().split(' ')[0])
    // let myDate = new Date(dateCount[1])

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