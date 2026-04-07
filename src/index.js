import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import reportWebVitals from "./reportWebVitals";
import { Routes, Route } from "react-router-dom";
import { BrowserRouter } from "react-router-dom";
import AddCamera from "./VMS/AddCamera";
import India from "./VidsMap/India";
import Users from "./UserRoles/Users";
import Usersedit from "./UserRoles/Usersedit";
import Navbar from "./Components/Navbar";
import NewUser from "./UserRoles/NewUser";
import VidsList from "./VidsMap/VidsList";
import VidsEdit from "./VidsMap/VidsEdit";
import CameraConfig from "./VidsMap/CameraConfig";
import Reports from "./Report/Reports";
import Login from "./Components/Login";
import ProtectedRoute from "./Components/ProtectedRoute";
import Replay from "./VMS/Replay";
import AddGroup from "./VMS/AddGroup/AddGroup";
import Liscense from "./Components/Liscense";
import LLLive from "./VMS/LLlivestream";
import SnapClips from "./VMS/SnapClips";
import UserRead from "./UserRoles/UserRead";
import Dashboard from "./Dashboard/Dashboard";
import ErrorPage from "./404";
import Footer from "./Footer/Footer";
import { UserActivityProvider } from "./UserActivityContext";
import { ThemeProvider } from "./ThemeContext";
import { EventsProvider } from "./EventsContext";
import GroupEdit from "./VMS/GroupEdit/GroupEdit";
import GroupConfig from "./VMS/AddGroup/GroupConfig";
import GroupsList from "./VMS/GroupList/GroupsList";
import UserActivity from "./VMS/UserActivity";
import MotionVideo from "./VMS/MotionVideo";
import Events from "./VMS/Events";
import Messidata from "./messidata";
import { PermissionProvider } from "./PermissionContext";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import RoadCondition from "./RCM/RoadCondition"
import India2 from "./VidsMap/India2";
import { setupAxiosAuth } from "./auth";

const root = ReactDOM.createRoot(document.getElementById("root"));

setupAxiosAuth();

root.render(
  <BrowserRouter basename={"/"}>
    <PermissionProvider>
      <ToastContainer />
      <UserActivityProvider>
        <EventsProvider>
          <ThemeProvider>
            <Routes>
              <Route path="*" element={<ErrorPage />} />
              <Route path="/Liscense" element={<Liscense />} />
              <Route path="/Login" element={<Login />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <App />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/India"
                element={
                  <ProtectedRoute>
                    <India />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/India2"
                element={
                  <ProtectedRoute>
                    <India2 />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/Users"
                element={
                  <ProtectedRoute pageKey="users">
                    <Navbar />
                    <Users />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/NewUser"
                element={
                  <ProtectedRoute pageKey="users">
                    <NewUser />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/Usersedit"
                element={
                  <ProtectedRoute pageKey="users">
                    <Navbar />
                    <Usersedit />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/VidsList"
                element={
                  <ProtectedRoute pageKey="camera">
                    <Navbar />
                    <VidsList />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/AddCamera"
                element={
                  <ProtectedRoute pageKey="camera">
                    <Navbar />
                    <AddCamera />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/VidsEdit"
                element={
                  <ProtectedRoute pageKey="camera">
                    <VidsEdit />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cameraConfig"
                element={
                  <ProtectedRoute pageKey="camera">
                    <Navbar />
                    <CameraConfig />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/Messidata"
                element={
                  <ProtectedRoute>
                    <Navbar />
                    <Messidata />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/Live"
                element={
                  <ProtectedRoute pageKey="live_stream">
                    <LLLive />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/Replay"
                element={
                  <ProtectedRoute pageKey="replay">
                    <Replay />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/MotionVideo"
                element={
                  <ProtectedRoute>
                    <MotionVideo />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/SnapClips"
                element={
                  <ProtectedRoute>
                    <SnapClips />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/GroupsList"
                element={
                  <ProtectedRoute pageKey="camera_group">
                    <GroupsList />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/AddGroup"
                element={
                  <ProtectedRoute pageKey="camera_group">
                    <Navbar />
                    <AddGroup />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/groupEdit"
                element={
                  <ProtectedRoute pageKey="camera_group">
                    <Navbar />
                    <GroupEdit />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/groupConfig"
                element={
                  <ProtectedRoute pageKey="camera_group">
                    <Navbar />
                    <GroupConfig />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/Reports"
                element={
                  <ProtectedRoute pageKey="reports">
                    <Navbar />
                    <Reports />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              {/* ------------------------------------------------------Graphical DashBoard------------------------------ */}
              <Route
                path="/graphdashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/usersActivity"
                element={
                  <ProtectedRoute pageKey="user_activities">
                    <Navbar />
                    <UserActivity />
                    <Footer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/Road"
                element={
                  <ProtectedRoute>
                    <Navbar />
                    <RoadCondition />
                    <Footer />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/Events"
                element={
                  <ProtectedRoute pageKey="events">
                    <Navbar />
                    <Events />
                    <Footer />
                  </ProtectedRoute>
                }
              />

              {/* ------------------------------------------------------Graphical DashBoard------------------------------ */}
              <Route
                path="/UserRead/:username"
                element={
                  <ProtectedRoute pageKey="users">
                    <UserRead />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </ThemeProvider>
        </EventsProvider>
      </UserActivityProvider>
    </PermissionProvider>
  </BrowserRouter>
);
reportWebVitals();
