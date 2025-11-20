import React from "react";
import { useEffect } from "react";
import { useState } from "react";
import Navbar from "../Components/Navbar";
import { FaEraser, FaMinus, FaPencilAlt, FaPlus, FaPooStorm, FaSave, FaSquareFull, FaTrash, FaWindowMinimize, FaWindowRestore } from "react-icons/fa";
export default function VIDS() {
    const [zoneOrLineFLag, setZoneOrLineFlag] = useState(false) //true means draw line and false means draw zone
    const [imgsrc, setImgsrc] = useState("")
    const [chooseCam, setChooseCam] = useState(1)
    const [showDropdown, setShowDropdown] = useState(false)
    let edges = [];
    // let zones = [];
    const [zones, setZones] = useState([])
    const [lines, setLines] = useState([])
    // let lines = [];
    let coordinates = new Set();
    let isDrawing = false;
    let coord = { x: 0, y: 0 };

    let paint = false;
    const socket = new WebSocket('ws://192.168.0.165:8001/ws/data/', 'echo-protocol');

    socket.binaryType = "arraybuffer"

    function getPosition(event) {
        const canvas2 = document.getElementById('canvas2')
        coord.x = event.clientX - canvas2.offsetLeft;
        coord.y = event.clientY - canvas2.offsetTop - 60;
    }


    function startDrawing(e) {
        const canvas2 = document.getElementById('canvas2')
        if (zoneOrLineFLag) {
            edges = []
            getPosition(e);
            if (!paint)
                edges.push({ x: e.clientX - canvas2.offsetLeft, y: e.clientY - canvas2.offsetTop - 60 })
            paint = true;
        }
        else {
            const edge = {
                startX: e.clientX - canvas2.offsetLeft,
                startY: e.clientY - canvas2.offsetTop - 60,
                endX: e.clientX - canvas2.offsetLeft,
                endY: e.clientY - canvas2.offsetTop - 60,
            };
            console.log(edge.startY)
            edges.push(edge);
            isDrawing = true;
        }
    }
    function draw(e) {

        const canvas2 = document.getElementById('canvas2')
        const ctx2 = canvas2.getContext('2d');

        if (zoneOrLineFLag) {
            console.log("inside lines")
            if (!paint) return;

            ctx2.clearRect(0, 0, canvas2.width, canvas2.height);
            if (zones) {
                ctx2.strokeStyle = 'red'
                ctx2.fillStyle = 'rgba(255, 0, 0, 0.2)';
                console.log("making zones " + zones.length)

                for (const zone of zones) {
                    let firstFlag = false
                    ctx2.beginPath();
                    for (const edge of zone) {
                        if (firstFlag === false) {
                            firstFlag = true
                            ctx2.moveTo(edge.startX, edge.startY);
                        }
                        ctx2.lineTo(edge.endX, edge.endY);
                        ctx2.stroke();
                    }
                    if (zone.length > 1) {
                        ctx2.lineTo(zone[zone.length - 1].endX, zone[zone.length - 1].endY);
                        ctx2.closePath(); // Close the path for filling
                        ctx2.stroke();
                        ctx2.fill(); // Fill the shape with the fill color
                    }

                }
            }
            ctx2.beginPath();
            ctx2.strokeStyle = 'blue'
            if (lines.length >= 1) {
                for (const line of lines) {
                    ctx2.moveTo(line.startX, line.startY)
                    ctx2.lineTo(line.endX, line.endY)
                    ctx2.stroke()
                }
            }
            ctx2.moveTo(edges[0].x, edges[0].y);
            getPosition(e);
            ctx2.lineTo(coord.x, coord.y);
            ctx2.stroke();
        }
        else {
            ctx2.strokeStyle = 'red'
            ctx2.fillStyle = 'rgba(255, 0, 0, 0.2)';
            if (!isDrawing) {
                return;
            }
            let lastedge
            let currentedge
            if (edges.length - 2 >= 0) {
                lastedge = edges[edges.length - 2]
                currentedge = edges[edges.length - 1];
                currentedge.endX = e.clientX - canvas2.offsetLeft;
                currentedge.endY = e.clientY - canvas2.offsetTop - 60;
                currentedge.startX = lastedge.endX;
                currentedge.startY = lastedge.endY;
            }
            else {
                currentedge = edges[edges.length - 1];
                currentedge.endX = e.clientX - canvas2.offsetLeft;
                currentedge.endY = e.clientY - canvas2.offsetTop - 60;
            }
            ctx2.clearRect(0, 0, canvas2.width, canvas2.height);
            let flag = false
            ctx2.beginPath();
            ctx2.strokeStyle = 'blue'
            if (lines.length >= 1) {
                for (const line of lines) {
                    ctx2.moveTo(line.startX, line.startY)
                    ctx2.lineTo(line.endX, line.endY)
                    ctx2.stroke()
                }
            }
            ctx2.strokeStyle = 'red'
            if (zones) {
                for (const zone of zones) {
                    let firstFlag = false
                    ctx2.beginPath();
                    for (const edge of zone) {
                        if (firstFlag === false) {
                            firstFlag = true
                            ctx2.moveTo(edge.startX, edge.startY);
                        }
                        ctx2.lineTo(edge.endX, edge.endY);
                        ctx2.stroke();
                    }
                    if (zone.length > 1) {
                        ctx2.lineTo(zone[zone.length - 1].endX, zone[zone.length - 1].endY);
                        ctx2.closePath(); // Close the path for filling
                        ctx2.stroke();
                        ctx2.fill(); // Fill the shape with the fill color
                    }

                }
            }
            ctx2.beginPath();
            for (const edge of edges) {
                if (flag === false) {
                    flag = true
                    ctx2.moveTo(edge.startX, edge.startY);
                }
                ctx2.lineTo(edge.endX, edge.endY);
                ctx2.stroke();
            }

            if (edges.length > 1) {
                ctx2.lineTo(edges[edges.length - 1].endX, edges[edges.length - 1].endY);
                ctx2.closePath(); // Close the path for filling
                ctx2.stroke();
                ctx2.fill(); // Fill the shape with the fill color
            }
        }
    }
    function stopDrawing() {
        if (zoneOrLineFLag) {
            if (edges.length >= 1) {
                const line = {
                    startX: edges[0].x,
                    startY: edges[0].y,
                    endX: coord.x,
                    endY: coord.y,
                }
                setLines([...lines, line])
            }
            edges = []
        }
        paint = false;
        isDrawing = false;
    }

    useEffect(() => {
        // const headersDisplay = document.getElementById('headers-display');
        // const wsProtocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
        // console.log(wsProtocol)
        // const stream = document.getElementById('stream')
        const canvas = document.getElementById('canvas')
        const ctx = canvas.getContext('2d');
        let image

        socket.onerror = function (err) {
            console.log(err)
        }
        socket.onopen = function () {
            console.log("connected to websocket")
        }
        socket.onmessage = function (event) {
            const data = JSON.parse(event.data);
            // const dataJSON = JSON.stringify(data.data, null, 2);
            if (data.data.frame) {

                // console.log("received data")
                image = new Image();
                if (chooseCam === 1) {

                    if (data.headers.id === 1) {
                        console.log("id is = " + data.headers.id)
                        image.src = 'data:image/jpeg;base64,' + data.data.frame;
                        image.addEventListener('load', function () {
                            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

                        });
                    }
                }
                else if (chooseCam === 2) {
                    if (data.headers.id === 2) {
                        console.log("id is = " + data.headers.id)
                        image.src = 'data:image/jpeg;base64,' + data.data.frame;
                        image.addEventListener('load', function () {
                            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

                        });
                    }
                }
                // Image loaded, draw it on the canvas
                // stream.src = 'data:image/jpeg;base64,' + data.data.frame;
            }
            const headersJSON = JSON.stringify(data.headers, null, 2);

            // socket.send(JSON.stringify({message : Math.random()*100}))
            // Update the display with data and headers
            // dataDisplay.innerHTML = '<pre>' + dataJSON + '</pre>';
            // headersDisplay.innerHTML = '<pre>' + headersJSON + '</pre>';
            // socket.send(Math.random()*100)
        };

        socket.onclose = function (event) {
            console.error(event.code + ' WebSocket closed unexpectedly');
        };

        return () => {
            socket.close()
        }



    }, [chooseCam])

    function clearCanvas() {
        let canvas2 = document.getElementById('canvas2');
        let ctx2 = canvas2.getContext('2d');
        ctx2.clearRect(0, 0, canvas2.width, canvas2.height);
        edges = []
        setLines([])
        setZones([])
        coordinates = new Set()
    }

    function addLine() {
        if (!zoneOrLineFLag) {
            if (edges.length >= 1)
                setZones([...zones, edges])
        }
        edges = []
        setZoneOrLineFlag(true)
    }
    function addZone() {
        if (!zoneOrLineFLag) {
            if (edges.length >= 1)
                setZones([...zones, edges])
        }
        // if (edges.length >= 1)
        //     setZones([...zones, edges])
        edges = [];
        setZoneOrLineFlag(false)
    }



    function saveZone() {
        addZone();
        let data = {
            "show_cams": "True",
            "show_zones": "False",
            "show_boxes": "False",
            "all_zones": {},
            "atcc_lines": {}
        }
        let ln = { "atcc_line": {} }
        let zn = {}
        let start = []
        let end = []
        let count = 0;
        if (zones) {
            for (const zone of zones) {
                for (const edge of zone) {
                    coordinates.add([parseInt((edge.startX / 661) * 661), parseInt((edge.startY / 1024) * 1024)])
                }
                if (zone.length > 1) {
                    coordinates.add([parseInt(zone[zone.length - 1].endX * (661 / 661)), parseInt(zone[zone.length - 1].endY * (1024 / 1024))]);
                }

                console.log(coordinates)
                zn[count] = [...coordinates]
                coordinates = new Set();
                count = count + 1;
                data["all_zones"] = zn
                start.push(lines[0].startX)
                start.push(lines[0].startY)
                end.push(lines[0].endX)
                end.push(lines[0].endY)
                ln.atcc_line = [start, end]
                data["atcc_lines"] = ln
                socket.send({ message: data })
                console.log({ message: data })
            }

        }

    }

    return (
        <>
            <Navbar />
            <aside id="default-sidebar" className="fixed top-12 right-0 z-40 w-64 h-screen transition-transform -translate-x-full sm:translate-x-0" aria-label="Sidebar">
                <div className="h-full px-3 py-4 overflow-y-auto bg-gray-50 dark:bg-gray-800">
                    <ul className="space-y-2 font-medium">
                        <li onClick={addLine} >
                            <a href="#" className="flex items-center p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700 group">
                                <FaMinus />
                                <span className="flex-1 ms-3 text-white whitespace-nowrap">Draw Line</span>
                            </a>
                        </li>
                        <li onClick={addZone}>
                            <a href="#" className="flex items-center p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700 group">
                                <FaSquareFull />
                                <span className="flex-1 ms-3 text-white whitespace-nowrap">Draw Zone</span>
                            </a>
                        </li>
                        <li onClick={clearCanvas}>
                            <a href="#" className="flex items-center p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700 group">
                                <FaTrash />
                                <span className="flex-1 ms-3 text-white whitespace-nowrap">Delete Config</span>
                            </a>
                        </li>
                        <li onClick={saveZone}>
                            <a href="#" className="flex items-center p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700 group">
                                <FaSave />
                                <span className="flex-1 ms-3 text-white whitespace-nowrap">Save Config</span>
                            </a>
                        </li>
                    </ul>
                </div>
            </aside>
            <div className="relative">
                <canvas className="absolute top-0 left-0 z-0 border-2 " id="canvas" width="1024" height="611"></canvas>
                <canvas onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing} className="absolute top-0 left-0 z-2 border-2 " id="canvas2" width="1024" height="611"></canvas>
                {/* <canvas className="absolute top-0 left-0 z-1 border-2 " id="canvas3" width="1024" height="611"></canvas> */}
            </div>
            {/* <img src={process.env.PUBLIC_URL +'Untitled.jpg'}></img> */}
        </>
    )
}


