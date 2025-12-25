import React, { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Components/Navbar";
import India from "./VidsMap/India";
import India2 from "./VidsMap/India2";

import { useTheme } from "./ThemeContext";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const { isDarkMode, toggleDarkMode } = useTheme();

  const checkUserToken = () => {
    const userToken = localStorage.getItem("user-token");
    if (!userToken || userToken === "undefined") {
      setIsLoggedIn(false);
    }
    setIsLoggedIn(true);
  };

  useEffect(() => {
    checkUserToken();
  }, [isLoggedIn]);

  return (
    <>
      <Navbar
        isDarkMode={isDarkMode}
        toggleDarkMode={toggleDarkMode}
      />
      <India2 />
    </>
  );
}
export default App;
