import React, { useState, useEffect, useRef } from "react";
import "./App.css";

const RoadWithStreetLights = () => {
    const [lights, setLights] = useState({
        light1: false,
        light2: false,
        light3: false,
        light4: false,
    });

    const imageRef = useRef(null);
    const [dimensions, setDimensions] = useState({ width: 1, height: 1 });

    const originalCoords = {
        light1: { x: 35, y: 195 },
        light2: { x: 119, y: 159 },
        light3: { x: 209, y: 124 },
        light4: { x: 308, y: 90 },
    };

    useEffect(() => {
        const updateDimensions = () => {
            if (imageRef.current) {
                const { width, height } = imageRef.current.getBoundingClientRect();
                setDimensions({ width, height });
            }
        };

        updateDimensions();
        window.addEventListener("resize", updateDimensions);
        return () => window.removeEventListener("resize", updateDimensions);
    }, []);

    const toggleLight = (light) => {
        setLights((prev) => ({ ...prev, [light]: !prev[light] }));
    };

    const toggleAllLights = () => {
        const allOn = Object.values(lights).every((status) => status);
        const newState = Object.keys(lights).reduce((acc, light) => {
            acc[light] = !allOn;
            return acc;
        }, {});
        setLights(newState);
    };

    return (
        <div className="street-lights-container">
            <h1>Street Light Control</h1>

            {/* Toggle All Lights Button */}
            <button onClick={toggleAllLights} className="bg-amber-500" style={{ marginBottom: "10px", padding: "8px 12px" }}>
                Switch on All Lights
            </button>

            <div className="image-container" style={{ position: "relative" }}>
                <img
                    ref={imageRef}
                    src="modern-light-poleslamp-stands-on-260nw-1756614593 (1).webp"
                    alt="Street Lights"
                    className="street-lights-image"
                    style={{ width: "100%", height: "auto" }}
                />

                {/* Lights as buttons on the image */}
                {Object.keys(originalCoords).map((light, index) => {
                    const scaleX = dimensions.width / 400;
                    const scaleY = dimensions.height / 400;
                    return (
                        <button
                            key={light}
                            onClick={() => toggleLight(light)}
                            style={{
                                position: "absolute",
                                left: `${originalCoords[light].x * scaleX}px`,
                                top: `${originalCoords[light].y * scaleY}px`,
                                width: "20px",
                                height: "3px",
                                borderRadius: "50%",
                                transform: "rotate(10deg)",
                                backgroundColor: lights[light] ? "yellow" : "darkgrey",
                                cursor: "pointer",
                            }}
                        />
                    );
                })}
            </div>

            {/* Individual Toggle Buttons */}
            <div style={{ marginTop: "20px" }}>
                {Object.keys(lights).map((light) => (
                    <button
                        key={light}
                        onClick={() => toggleLight(light)}
                        style={{
                            margin: "5px",
                            padding: "6px 10px",
                            backgroundColor: lights[light] ? "yellow" : "darkgrey",
                            border: "1px solid black",
                            cursor: "pointer",
                        }}
                    >
                        {light.charAt(0).toUpperCase() + light.slice(1)}
                    </button>
                ))}
            </div>

            {/* Light Status */}
            <div className="lights-status">
                {Object.entries(lights).map(([light, state]) => (
                    <p key={light}>
                        {light.charAt(0).toUpperCase() + light.slice(1)}: {state ? "On" : "Off"}
                    </p>
                ))}
            </div>
        </div>
    );
};

export default RoadWithStreetLights;
