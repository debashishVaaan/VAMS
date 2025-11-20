import React from "react";
import { LabelList, PieChart, Pie, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function CarPie() {
    const vehicleCarData = [
        {
          'name': 'Suv',
          value: 20,
        },
        {
          'name': 'Sedan',
          value: 15,
        },
        {
          'name': 'Hatchback',
          value: 12,
        },
        {
          'name': 'Sports car',
          value: 2,
        },
        {
          'name': 'Coupe',
          value: 8,
        }
      ]

      const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042" ,"#FF9942"];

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
            data={vehicleCarData}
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
            {vehicleCarData.map((entry, index) => (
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

export default CarPie