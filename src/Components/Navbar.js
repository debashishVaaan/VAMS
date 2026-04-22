import React, {
  useEffect,
  useState,
  useRef,
} from "react";
import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { initFlowbite } from "flowbite";
import { UserCircleIcon } from "@heroicons/react/24/solid";
import { BellIcon } from "@heroicons/react/24/outline";
import "./Navbar.css";
import { useEvents } from "../EventsContext";
import { usePermission } from "../PermissionContext";
import { clearStoredAuth } from "../auth";

export default function AlternateNav() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [health] = useState(localStorage.getItem("health"));
  const { hasPageAccess, hasAnyPageAccess } = usePermission();
  const apiUrl = localStorage.getItem("api");
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [surveillanceDropdownOpen, setSurveillanceDropdownOpen] =
    useState(false);
  const [usersDropdownOpen, setUsersDropdownOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const loginUserRole = localStorage.getItem("role");
  const loginUserName = localStorage.getItem("username");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);
  const { events, clearEvents, removeEvent } = useEvents();
  const [navbarTitle, setNavbarTitle] = useState(
    () => localStorage.getItem("navbar_title") || ""
  );

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formattedDate = now.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const formattedTime = now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setCurrentTime(`${formattedDate} ${formattedTime}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // ----------------------click anywhere close sidebar------------------------>

  const sidebarRef = useRef(null);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        setDrawerOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);
  // close bell dropdown when clicking outside
  useEffect(() => {
    const handleClickOutsideBell = (event) => {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutsideBell);
    return () => document.removeEventListener("mousedown", handleClickOutsideBell);
  }, []);
  // ----------------------click anywhere close sidebar------------------------>

  const masterdropdown = (menu) => {
    setUsersDropdownOpen(menu);
    setSurveillanceDropdownOpen(false);
    // setReportDropdownOpen(false)
  };
  const DashboardDropdown = (menu) => {
    setSurveillanceDropdownOpen(menu);
    setUsersDropdownOpen(false);
    // setReportDropdownOpen(false)
  };

  async function logout() {
    setIsLoggingOut(true); // Start logout process
    try {
      // await logActivity(`Logged out`);

      if (apiUrl) {
        await axios.post(apiUrl + "auth/logout/").catch(() => { });
      }

      clearStoredAuth();

      // navigate("/Login");
      setTimeout(() => {
        navigate("/Login");
      }, 500);
    } catch (error) {
      console.error("Error during logout:", error);
    } finally {
      setIsLoggingOut(false); // End the loading state
      setIsModalOpen(false); // Close the confirmation modal
    }
  }

  const handleCancelLogout = () => {
    setIsModalOpen(false); // Close the confirmation modal
  };
  useEffect(() => {
    initFlowbite();
  }, []);

  useEffect(() => {
    const syncNavbarTitle = () => {
      setNavbarTitle(localStorage.getItem("navbar_title") || "");
    };

    const handleStorageChange = (event) => {
      if (!event || event.key === "navbar_title") {
        syncNavbarTitle();
      }
    };

    window.addEventListener("app:config-updated", syncNavbarTitle);
    window.addEventListener("storage", handleStorageChange);
    syncNavbarTitle();

    return () => {
      window.removeEventListener("app:config-updated", syncNavbarTitle);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  const location = useLocation();
  const showConfiguration = hasAnyPageAccess([
    "users",
    "camera",
    "camera_group",
    "user_activities",
    "health_monitoring",
  ]);
  const showSurveillance = hasAnyPageAccess([
    "live_stream",
    "replay",
    "events",
  ]);
  const showReports = hasPageAccess("reports");

  // Function to determine if a nav link is active
  const isActive = (path) => location.pathname === path;

  return (
    <>

      {isLoggingOut && (
        <div className="fixed top-0 left-0 right-0 bottom-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
          <div className="flex flex-col justify-center items-center space-y-4">
            <div className="flex space-x-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
              <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
              <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
            </div>
            <div className="text-white text-2xl font-semibold">
              Logging out...
            </div>
          </div>
        </div>
      )}
      {/* Logout Confirmation Modal */}
      {isModalOpen && !isLoggingOut && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[999]">
          <div className="bg-white p-6 rounded-lg shadow-lg w-96 max-w-[85%]">
            <h2 className="text-xl font-semibold text-gray-800">Confirm Logout</h2>
            <p className="text-gray-600 mt-2">Are you sure you want to logout?</p>
            <div className="mt-4 flex justify-end gap-3">
              <button
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                onClick={handleCancelLogout}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                onClick={() => {
                  logout();
                }}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}



      <div className="sticky top-0 z-[100] flex items-center justify-between px-4 py-2 bg-gray-900 h-12">
        {/* Left side (Menu Icon and Logo) */}
        <div className="flex items-center">
          {/* Sidebar Icon */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="text-white hover:text-blue-500 focus:outline-none"
          >
            <svg
              className="w-6 h-6 md:w-8 md:h-5 lg:h-6"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                clipRule="evenodd"
              ></path>
            </svg>
          </button>

          {/* Logo */}
          <Link to="/" className="ml-4 mt-1">
            <img
              title="Home"
              // className="h-10 w-auto"
              className="h-7 w-auto sm:h-7 md:h-8 lg:h-10"
              src={process.env.PUBLIC_URL + "/VaaanLogo.png"}
              alt="VaaanInfra"
            />
          </Link>
          <span style={{ whiteSpace: 'nowrap' }} className="!no-wrap ml-12 navbar-title-heading text-white font-bold text-sm sm:text-sm md:text-base lg:text-lg xl:text-2xl">
            Video Analytics and Management System
          </span>
        </div>

        {/* Center Title - Always visible, responsive */}
        <div className="text-center flex-grow">
        </div>

        <div className="flex gap-8 items-center space-x-2">
          {navbarTitle.trim() ? (
            <span style={{ whiteSpace: 'nowrap' }} className="navbar-title-heading text-white font-bold text-sm sm:text-sm md:text-base lg:text-lg xl:text-2xl">
              <img
                src={`${process.env.PUBLIC_URL}/National_Highways_Authority_of_India_logo.svg.png`}
                alt="NHAI Logo"
                className="h-6 navbar-nhai-logo w-auto mr-4"
              />
              {navbarTitle}
            </span>
          ) : null}
          {/* Username and Current Time */}

          {/* User Icon with Dropdown */}
          <div className="relative flex items-center gap-2 text-xs">
            <div className="text-right text-white text-sm sm:text-sm md:text-base lg:text-lg xl:text-xl">
              <span className="inline-block font-bold px-1">
                {loginUserName ? loginUserName : "Guest"}
              </span>

              <span className="inline-block text-gray-400">{currentTime}</span>
            </div>

            <button
              id="dropdownNavbarLink"
              data-dropdown-toggle="dropdownNavbar4"
              className="text-white hover:text-blue-500 focus:outline-none"
            >
              <UserCircleIcon
                className="h-6 w-6"
                aria-hidden="true"
                color="#FFFFFF"
              />
            </button>

            {/* Bell icon */}
            <div className="relative" ref={bellRef}>
              <button
                onClick={() => setBellOpen((s) => !s)}
                className="ml-2 text-white hover:text-blue-400 focus:outline-none relative"
                title="Events"
              >
                <BellIcon className="h-6 w-6" aria-hidden="true" />
                {events && events.length > 0 && (
                  <span className="absolute -top-2 -right-2 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white bg-red-600 rounded-full">
                    {events.length}
                  </span>
                )}
              </button>

              {/* Bell dropdown */}
              {bellOpen && (
                <div className="absolute right-0 mt-3 w-80 max-w-[90vw] bg-gray-800 text-gray-200 rounded-lg shadow-lg z-50">
                  <div className="p-2 border-b border-gray-700 flex items-center justify-between">
                    <strong>Events</strong>
                    <div className="flex items-center gap-2">
                      <button onClick={() => clearEvents()} className="text-sm text-red-400 hover:text-red-300">Clear all</button>
                    </div>
                  </div>
                  <div className="max-h-64 overflow-auto">
                    {events && events.length > 0 ? (
                      events.map((ev) => (
                        <div key={ev.id} className="p-2 hover:bg-gray-700 flex justify-between items-start">
                          <div className="text-left text-xs">
                            <div className="font-semibold">{ev.type?.toString().toUpperCase() || "EVENT"}</div>
                            <div className="text-gray-400">{ev.device}</div>
                            <div className="text-gray-400 text-[10px] truncate">{JSON.stringify(ev.payload)}</div>
                            <div className="text-gray-500 text-[10px] mt-1">{new Date(ev.time).toLocaleString()}</div>
                          </div>
                          <div className="ml-2">
                            <button onClick={() => removeEvent(ev.id)} className="text-sm text-gray-400 hover:text-white">x</button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-gray-400">No events</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Dropdown */}
            {/* <div className="relative"> */}
            {/* Dropdown Menu */}
            <div
              id="dropdownNavbar4"
              className="absolute top-full mt-3 hidden font-normal rounded-lg shadow-lg w-40 bg-gray-800 text-gray-300 divide-y divide-gray-600 z-50"
            >
              {/* Arrow at the Top */}
              <div className="absolute top-0 right-6 -mt-2 w-4 h-4 rotate-45 bg-gray-800 border-l border-t border-gray-600"></div>

              {/* Profile Header */}
              <div className="p-2 text-center">
                <h2 className="text-lg font-semibold">{loginUserName || "Guest"}</h2>
                <span className="text-sm text-gray-400">{loginUserRole || "No role assigned"}</span>
              </div>

              {/* Menu Options */}
              <ul className="py-2 text-sm text-center divide-y divide-gray-600">
                {/* <li>
                  <Link
                    to="/Users"
                    className="block px-4 py-2 transition hover:bg-gray-700 hover:text-white rounded-md"
                  >
                    Your Profile
                  </Link>
                </li> */}
                <li className="px-4 py-2 transition hover:bg-gray-700 hover:text-white rounded-md text-center">
                  {loginUserName ? (
                    <button onClick={() => setIsModalOpen(true)} className="w-full">
                      Sign out
                    </button>
                  ) : (
                    <button onClick={() => setIsModalOpen(true)} className="w-full">
                      Sign In
                    </button>
                  )}
                </li>
              </ul>

              {/* Dark Mode Toggle */}
              {/* <div className="flex items-center justify-between p-3">
                  <span className="text-sm text-gray-400">
                    {isDarkMode ? "Dark Mode" : "Light Mode"}
                  </span>
                  <label htmlFor="theme-toggle" className="flex items-center cursor-pointer">
                    <div className="relative">
                      <input
                        type="checkbox"
                        id="theme-toggle"
                        className="sr-only"
                        checked={isDarkMode}
                        onChange={toggleDarkMode}
                      />
                      <div className="block bg-gray-600 w-10 h-5 rounded-full"></div>
                      <div
                        className={`dot absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-all 
            ${isDarkMode ? "translate-x-5" : "translate-x-0"}`}
                      ></div>
                    </div>
                  </label>
                </div> */}
              {/* </div> */}
            </div>




          </div>
        </div>
      </div >

      {/* {drawerOpen && ( */}
      <div div
        ref={sidebarRef}
        className={`navbox fixed left-0 top-0 h-full bg-gray-900 shadow-lg z-[120] overflow-hidden 
    transition-transform duration-500 ${drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`
        }
      >
        <div className="h-full w-64 p-4 relative overflow-y-auto max-h-screen">
          <button
            onClick={() => setDrawerOpen(false)}
            className="absolute top-4 right-4 text-gray-500 hover:text-white pt-8"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              ></path>
            </svg>
          </button>
          <nav className="p-4">
            <div className="max-w-screen-xl flex flex-wrap items-center mx-auto p-2">
              <Link to="/">
                <img
                  title="Home"
                  className="h-14 w-auto"
                  src={process.env.PUBLIC_URL + "/VaaanLogo.png"}
                  alt="VaaanInfra"
                />
              </Link>
              <div className="w-full pt-10 sm:pt-10">
                <ul className="text-white space-y-1 sm:space-y-0">
                  {showConfiguration && (
                    <li>
                      <button
                        onClick={() => masterdropdown(!usersDropdownOpen)}
                        className="flex items-center w-full py-3 sm:py-4 md:py-4 pl-1 pr-4 border-b md:w-full text-white md:hover:text-blue-500 focus:text-white border-gray-700 hover:bg-gray-700 md:hover:bg-transparent"
                      >
                        Configuration
                        <svg
                          className={`w-5 h-5 ml-1 transition-transform duration-200 ${usersDropdownOpen ? "rotate-0" : "-rotate-90"
                            }`}
                          aria-hidden="true"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          ></path>
                        </svg>
                      </button>
                      <div
                        className={`z-10 font-normal divide-y rounded-lg shadow w-44 bg-white divide-gray-600 ${usersDropdownOpen ? "" : "hidden"
                          }`}
                      >
                        <ul className="py-2 text-sm text-gray-700 text-black">
                          {hasPageAccess("users") && (
                            <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/Users"
                                className="block px-4 p-2 hover:bg-gray-900 hover:text-white"
                              >
                                Users
                              </Link>
                            </li>
                          )}
                          {hasPageAccess("camera") && (
                            <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/VidsList"
                                className="block px-4 p-2 hover:bg-gray-900 hover:text-white"
                              >
                                Camera
                              </Link>
                            </li>
                          )}
                          {hasPageAccess("camera_group") && (
                            <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/AddGroup?tab=groupList"
                                className="block px-4 p-2 hover:bg-gray-900 hover:text-white"
                              >
                                Camera group
                              </Link>
                            </li>
                          )}
                          {hasPageAccess("user_activities") && (
                            <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/usersActivity"
                                className="block px-4 p-2 hover:bg-gray-900 hover:text-white"
                              >
                                User Activities
                              </Link>
                            </li>
                          )}
                          {hasPageAccess("health_monitoring") && (
                            <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/CameraHealth"
                                className="block px-4 p-2 hover:bg-gray-900 hover:text-white"
                              >
                                Health
                              </Link>
                            </li>
                          )}
                          {hasPageAccess("health_monitoring") && health && (
                            <li>
                              <a
                                onClick={() => setDrawerOpen(false)}
                                href={health}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block px-4 p-2 hover:bg-gray-900 hover:text-white"
                              >
                                External Health
                              </a>
                            </li>
                          )}
                          {/* {permissions.toString().includes(3) && (
                            <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/EventsList"
                                className="block px-4 p-2 hover:bg-gray-900 hover:text-white"
                              >
                                Events
                              </Link>
                            </li>
                          )} */}
                        </ul>
                      </div>
                    </li>
                  )}

                  {showSurveillance && (
                    <li>
                      <button
                        onClick={() =>
                          DashboardDropdown(!surveillanceDropdownOpen)
                        }
                        className="flex items-center w-full py-3 sm:py-4 md:py-4 pl-1 pr-4 border-b md:w-full text-white md:hover:text-blue-500 focus:text-white border-gray-700 hover:bg-gray-700 md:hover:bg-transparent"
                      >
                        Surveillance
                        <svg
                          className={`w-5 h-5 ml-1 transition-transform duration-200 ${surveillanceDropdownOpen ? "rotate-0" : "-rotate-90"
                            }`}
                          aria-hidden="true"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          ></path>
                        </svg>
                      </button>
                      <div
                        className={`z-10 font-normal divide-y rounded-lg shadow w-44 bg-white divide-gray-600 ${surveillanceDropdownOpen ? "" : "hidden"
                          }`}
                      >
                        <ul className="py-2 text-sm text-gray-700 text-black">
                          {hasPageAccess("live_stream") && (
                            <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/live"
                                className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
                              >
                                Live Stream
                              </Link>
                            </li>
                          )}
                          {hasPageAccess("replay") && (
                            <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/Replay"
                                className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
                              >
                                Replay
                              </Link>
                            </li>
                          )}
                          {hasPageAccess("events") && (
                            <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/Events"
                                className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
                              >
                                Events
                              </Link>
                            </li>
                          )}
                          {/* --------------------------------------Graphical Dashboard Or Charts ------------------------------------------- */}
                          {/* <li>
                              <Link
                                onClick={() => setDrawerOpen(false)}
                                to="/graphdashboard"
                                className="block px-4 py-2 hover:bg-gray-900 hover:text-white"
                              >
                                Graphical Dashboard
                              </Link>
                            </li> */}

                          {/* ----------------------------------Graphical Dashboard Or Charts----------------------------------------- */}
                        </ul>
                      </div>
                    </li>
                  )}
                  {showReports && (
                    <li>
                      <Link to="/Reports">
                        <button
                          onClick={() => setDrawerOpen(false)}
                          className={`${isActive("/Reports")
                            ? "text-blue-500"
                            : "text-white"
                            } flex items-center w-full py-3 sm:py-4 md:py-4 pl-1 pr-4 border-b md:w-full md:hover:text-blue-500 focus:text-white border-gray-700 hover:bg-gray-700 md:hover:bg-transparent`}
                        >
                          Reports
                        </button>
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </nav>
        </div >
      </div >
      {/* )} */}
    </>
  );
}
