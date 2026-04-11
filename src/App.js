import React, { Suspense, lazy, useEffect, useState } from "react";
import Navbar from "./Components/Navbar";
import { useTheme } from "./ThemeContext";

const India2 = lazy(() => import("./VidsMap/India2"));

const MapLoader = () => <div style={{ padding: "16px" }}>Loading map...</div>;

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const { isDarkMode, toggleDarkMode } = useTheme();

  const checkUserToken = () => {
    const userToken = localStorage.getItem("user-token");
    if (!userToken || userToken === "undefined") {
      setIsLoggedIn(false);
      return;
    }
    setIsLoggedIn(true);
  };

  useEffect(() => {
    checkUserToken();
  }, [isLoggedIn]);

  return (
    <>
      <Navbar isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
      <Suspense fallback={<MapLoader />}>
        <India2 />
      </Suspense>
    </>
  );
}

export default App;
