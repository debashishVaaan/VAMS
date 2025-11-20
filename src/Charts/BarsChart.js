import React, { useState} from "react";
import { Link } from "react-router-dom";
import { LabelList, PieChart, Pie, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import PiesChart from './PiesChart';
import LinesChart from "./LinesChart";
import CarBar from "./Car/CarBar";
// import Auto from "./Auto/Auto";
import AutoBar from "./Auto/AutoBar";
import MotorcycleBar from "./Motorcycle/MotorcycleBar";
import BusBar from "./Bus/BusBar";
import LcvBar from "./LCV/LcvBar";
import TruckBar from "./Truck/TruckBar";
import { faRefresh } from "@fortawesome/free-solid-svg-icons";
import { FaRedo } from "react-icons/fa";
import CarPie from "./Car/CarPie";
export default function BarsChart(props) {

  // initially all bolean variable true 
  const [isBar, setBar] = useState(true);
  const [isAuto, setAuto] = useState(false);
  const [isCar, setCar] = useState(false);
  const [isBike, setBike] = useState(false);
  const [isTruck, setTruck] = useState(false);
  const [isBus, setBus] = useState(false);
  // const [isTractor, setTractor] = useState(false);
  const [isLcv, setLcv] = useState(false);

  function def(e){
    // e.preventDefault()
    setBar(true); 
    setCar(false);
      setBike(false);
      setTruck(false);
      setBus(false);
      setAuto(false);
      // setTractor(false);
      setLcv(false);

  };

  // function run when clicked on bar chart 
  function demoClick(e) {
    // e.preventDefault();
    console.log(e.activeLabel);
    if (e.activeLabel === 'Car') {
      setCar(true);
      setBike(false);
      setTruck(false);
      setBus(false);
      setAuto(false);

      // setTractor(false);
      setLcv(false)

    }
    else if (e.activeLabel === 'Motorcycle') {
      setCar(false);
      setBike(true);
      setTruck(false);
      setBus(false);
      setAuto(false);

      // setTractor(false);
      setLcv(false)

    }
    else if (e.activeLabel === 'Truck') {
      setCar(false);
      setBike(false);
      setTruck(true);
      setBus(false);
      setAuto(false);

      // setTractor(false);
      setLcv(false)

    }
    else if (e.activeLabel === 'Bus') {
      setCar(false);
      setBike(false);
      setTruck(false);
      setAuto(false);

      setBus(true);
      // setTractor(false);
      setLcv(false)

    }
    else if (e.activeLabel === 'Auto') {
      console.log("ghj")
      setCar(false);
      setBike(false);
      setTruck(false);
      setBus(false);
      setAuto(true);

      // setTractor(true);
      setLcv(false)

    }
    else if (e.activeLabel === 'LCV') {
      setCar(false);
      setBike(false);
      setTruck(false);
      setBus(false);
      // setTractor(true);
      setLcv(true)
      setAuto(false);

    }
    setBar(!{ isBar });
  };


  // counting different vehicle in data 
  const B_Car = props.chartData.reduce((count, real) => {
    if (real.VehicleClassName === "B_Car" ||real.VehicleClassName === "Car") count = count + 1;
    return count;
  }, 0)

  const Auto = props.chartData.reduce((count, real) => {
    if (real.VehicleClassName === "Auto") count = count + 1;
    return count;
  }, 0)

  const Motorcycle = props.chartData.reduce((count, real) => {
    if (real.VehicleClassName === "Motorcycle") count = count + 1;
    return count;
  }, 0)

  const B_Truck = props.chartData.reduce((count, real) => {
    if (real.VehicleClassName === "B_Truck") count = count + 1;
    return count;
  }, 0)

  const LCV = props.chartData.reduce((count, real) => {
    if (real.VehicleClassName === "LCV") count = count + 1;
    return count;
  }, 0)

  const Bus = props.chartData.reduce((count, real) => {
    if (real.VehicleClassName === "Bus") count = count + 1;
    return count;
  }, 0)

  // creating data format for creating in bar chart 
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
    
    <> 
    
    <div className="charts">
      {isBar ? <BarChart className="charts-ele"
        width={500}
        height={300}
        data={vehicleClassData}
        margin={{
          top: 5,
          right: 30,
          left: 20,
          bottom: 5,
        }}
        onClick={demoClick}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        {/* <Legend /> */}
        <Bar  dataKey="value" fill="#8884d8" />
      </BarChart> : <div></div>}

        <button onClick={()=>def()}>
        <FaRedo/>
        </button>

        {/* will be active when we clicked on any bar of bar chart  */}
      {isCar ? <CarBar chartData={props.chartData}/> : <div></div>}
      {isBike ? <MotorcycleBar chartData={props.chartData}/> : <div></div>}
      {isTruck ? <TruckBar chartData={props.chartData} /> : <div></div>}
      {isBus ? <BusBar chartData={props.chartData} /> : <div></div>}
      {isLcv ? <LcvBar chartData={props.chartData} /> : <div></div>}
      {isAuto ? <AutoBar chartData={props.chartData} /> : <div></div>}
      {/* {isCar?<div></div>:<PiesChart chartData={props.chartData}/>} */}

      
    {isBar ?<LinesChart chartData={props.chartData}/>:<div></div>}

    {isCar ?<LinesChart chartData={props.chartData}/>:<div></div>}
    {isBike ?<LinesChart chartData={props.chartData}/>:<div></div>}
    {isTruck ?<LinesChart chartData={props.chartData}/>:<div></div>}
    {isBus ?<LinesChart chartData={props.chartData}/>:<div></div>}
    {isLcv ?<LinesChart chartData={props.chartData}/>:<div></div>}
    {isAuto ?<LinesChart chartData={props.chartData}/>:<div></div>}


    {isBar ?<PiesChart chartData={props.chartData}/>:<div></div>}
    {isCar ? <PiesChart chartData={props.chartData} /> : <div></div>}
    {isBike ? <PiesChart chartData={props.chartData} /> : <div></div>}
    {isTruck ? <PiesChart chartData={props.chartData} /> : <div></div>}
    {isBus ? <PiesChart chartData={props.chartData} /> : <div></div>}
    {isLcv ? <PiesChart chartData={props.chartData} /> : <div></div>}
    {isAuto ? <PiesChart chartData={props.chartData} /> : <div></div>}
        {/* {isCar ? <CarPie/> : <div></div>} */}

        
        </div>
    </>
  )
}

