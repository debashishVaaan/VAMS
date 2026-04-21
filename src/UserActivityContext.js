import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useCallback,
  useState,
} from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";

import "./UserActivityContext.css";
import { clearStoredAuth } from "./auth";

const UserActivityContext = createContext();
const INACTIVITY_EXCLUDED_PATH_PREFIXES = ["/live", "/replay", "/login"];

function normalizePathname(pathname = "") {
  if (!pathname) {
    return "/";
  }

  const normalized = pathname.trim().toLowerCase();
  if (normalized === "/") {
    return normalized;
  }

  return normalized.replace(/\/+$/, "") || "/";
}

function isInactivityExcludedPath(pathname) {
  const normalizedPath = normalizePathname(pathname);
  return INACTIVITY_EXCLUDED_PATH_PREFIXES.some((prefix) => (
    normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
  ));
}

export const UserActivityProvider = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const timeout = useRef(null);
  const warningTimeout = useRef(null);
  const inactivityLimit = 600000; // 5 minutes (300,000 ms)
  const warningTime = 60000; // Show warning 1 minute (60,000 ms) before logout

  const [showWarning, setShowWarning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);

  useEffect(() => {
    if (showWarning && timeLeft > 0) {
      const interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [showWarning, timeLeft]);

  const clearTimersAndState = () => {
    if (timeout.current) {
      clearTimeout(timeout.current);
    }
    if (warningTimeout.current) {
      clearTimeout(warningTimeout.current);
    }
    setShowWarning(false);
  };

  const handleLogout = useCallback(() => {
    clearTimersAndState();
    setShowWarning(false);
    const apiUrl = localStorage.getItem("api");
    if (apiUrl) {
      axios.post(apiUrl + "auth/logout/").catch(() => {});
    }
    clearStoredAuth();
    navigate("/Login", { replace: true });
  }, [navigate]);

  const resetTimer = useCallback(() => {
    clearTimersAndState();
    setTimeLeft(60); // Reset countdown when warning appears

    if (isInactivityExcludedPath(location.pathname)) {
      return;
    }

    warningTimeout.current = setTimeout(() => {
      setShowWarning(true);
    }, inactivityLimit - warningTime);

    timeout.current = setTimeout(() => {
      handleLogout();
    }, inactivityLimit);
  }, [location.pathname, handleLogout]);

  useEffect(() => {
    const handleUserActivity = () => {
      if (!isInactivityExcludedPath(location.pathname)) {
        resetTimer();
      }
    };

    if (!isInactivityExcludedPath(location.pathname)) {
      window.addEventListener("mousemove", handleUserActivity);
      window.addEventListener("keydown", handleUserActivity);

      resetTimer();
    } else {
      clearTimersAndState();
    }

    return () => {
      window.removeEventListener("mousemove", handleUserActivity);
      window.removeEventListener("keydown", handleUserActivity);
      clearTimersAndState();
    };
  }, [resetTimer, location.pathname]);

  // const handleCloseWarning = () => {
  //   setShowWarning(false);
  //   resetTimer();
  // };


  return (
    <UserActivityContext.Provider value={{ resetTimer }}>
      {children}
      {showWarning && !isInactivityExcludedPath(location.pathname) && (
        // <div style={popupStyle}>
        //   <p>You will be logged out in 1 minute due to inactivity. </p>
        //   {/* <button onClick={handleCloseWarning}>Stay logged in</button> */}
        // </div>
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-gray-900 text-white p-6 rounded-2xl shadow-lg w-96 text-center">
            <h2 className="text-xl font-semibold mb-2">Session Expiring</h2>
            <p className="text-gray-300">
              You will be logged out in{" "}
              <span className="font-bold text-red-400">{timeLeft}</span> seconds due to inactivity.
            </p>
          </div>
        </div>

      )}
    </UserActivityContext.Provider>
  );
};

export const useUserActivity = () => useContext(UserActivityContext);
