import React,{useState,useEffect} from 'react'
import BarsChart from './BarsChart';
import axios from 'axios';
import { useContext } from 'react';
import { Configuration } from '../Components/Configuration';
import { Link } from "react-router-dom";
import { LabelList, PieChart, Pie, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import LinesChart from './LinesChart';
import PiesChart from './PiesChart';
import Navbar from '../Components/Navbar';

export default function BarPage() {
  const config  = useContext(Configuration)
  const apiUrl = config[1]
  const [tableData, setData] = useState([]);

  // creating dummy hard coded data but not used anywhere currently 
  const realData = [
    {
      "CameraIP": "192.168.10.235",
      "EventValue": "Wrong Direction",
      "EventDate": "14-Dec-2022 15:47:10",
      "EventUrl": "http://192.168.0.154:3333/VIDS01/14-12-22/010814122215471024.mp4",
      "VehicleClassId": 1,
      "VehicleName": "Car"
    },
    {
      "CameraIP": "192.168.10.235",
      "EventValue": "Over Speeding",
      "EventDate": "15-Dec-2022 15:47:10",
      "EventUrl": "http://192.168.0.154:3333/VIDS01/14-12-22/010814122215471024.mp4",
      "VehicleClassId": 2,
      "VehicleName": "Bike"
    },
    {
      "CameraIP": "192.168.10.235",
      "EventValue": "Vehicle Stop",
      "EventDate": "15-Dec-2022 15:47:10",
      "EventUrl": "http://192.168.0.154:3333/VIDS01/14-12-22/010814122215471024.mp4",
      "VehicleClassId": 5,
      "VehicleName": "Bus"
    },
    {
      "CameraIP": "192.168.10.235",
      "EventValue": "Over Speeding",
      "EventDate": "16-Dec-2022 15:47:10",
      "EventUrl": "http://192.168.0.154:3333/VIDS01/14-12-22/010814122215471024.mp4",
      "VehicleClassId": 4,
      "VehicleName": "Tractor"
    },
    {
      "CameraIP": "192.168.10.235",
      "EventValue": "Cattle Detection",
      "EventDate": "17-Dec-2022 15:47:10",
      "EventUrl": "http://192.168.0.154:3333/VIDS01/14-12-22/010814122215471024.mp4",
      "VehicleClassId": 0,
      "VehicleName": ""
    },
    {
      "CameraIP": "192.168.10.235",
      "EventValue": "Over Speeding",
      "EventDate": "18-Dec-2022 15:47:10",
      "EventUrl": "http://192.168.0.154:3333/VIDS01/14-12-22/010814122215471024.mp4",
      "VehicleClassId": 5,
      "VehicleName": "Bus"
    },
    {
      "CameraIP": "192.168.10.235",
      "EventValue": "Wrong Direction",
      "EventDate": "18-Dec-2022 15:47:10",
      "EventUrl": "http://192.168.0.154:3333/VIDS01/14-12-22/010814122215471024.mp4",
      "VehicleClassId": 3,
      "VehicleName": "Truck"
    },
    {
      "CameraIP": "192.168.10.235",
      "EventValue": "Over Speeding",
      "EventDate": "18-Dec-2022 15:47:10",
      "EventUrl": "http://192.168.0.154:3333/VIDS01/14-12-22/010814122215471024.mp4",
      "VehicleClassId": 2,
      "VehicleName": "Bike"
    },
    {
      "CameraIP": "192.168.10.235",
      "EventValue": "Wrong Direction",
      "EventDate": "19-Dec-2022 15:47:10",
      "EventUrl": "http://192.168.0.154:3333/VIDS01/14-12-22/010814122215471024.mp4",
      "VehicleClassId": 2,
      "VehicleName": "Bike"
    },
  ]
  

  const getData = async () => {
    const { data } = await axios.get(apiUrl+'incidents/');
    setData(data);
    console.log(data)
  };

  useEffect(() => {
    
    getData();
    console.log('Hlo');
    // console.log(tableData);

  }, []);



  return (
    <>


        <BarsChart chartData={tableData}/>

       
    </>
  )

}