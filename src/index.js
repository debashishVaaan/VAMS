import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import "./App.css";
import "./preloadStyles";
import reportWebVitals from "./reportWebVitals";
import { Routes, Route, BrowserRouter } from "react-router-dom";
import ProtectedRoute from "./Components/ProtectedRoute";
import { UserActivityProvider } from "./UserActivityContext";
import { ThemeProvider } from "./ThemeContext";
import { EventsProvider } from "./EventsContext";
import { PermissionProvider } from "./PermissionContext";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { setupAxiosAuth } from "./auth";
import LoadingScreen from "./Components/LoadingScreen";

const App = lazy(() => import("./App"));
const AddCamera = lazy(() => import("./VMS/AddCamera"));
const India = lazy(() => import("./VidsMap/India"));
const Users = lazy(() => import("./UserRoles/Users"));
const Usersedit = lazy(() => import("./UserRoles/Usersedit"));
const Navbar = lazy(() => import("./Components/Navbar"));
const NewUser = lazy(() => import("./UserRoles/NewUser"));
const VidsList = lazy(() => import("./VidsMap/VidsList"));
const VidsEdit = lazy(() => import("./VidsMap/VidsEdit"));
const CameraConfig = lazy(() => import("./VidsMap/CameraConfig"));
const Reports = lazy(() => import("./Report/Reports"));
const Login = lazy(() => import("./Components/Login"));
const Replay = lazy(() => import("./VMS/Replay"));
const AddGroup = lazy(() => import("./VMS/AddGroup/AddGroup"));
const Liscense = lazy(() => import("./Components/Liscense"));
const LLLive = lazy(() => import("./VMS/LLlivestream"));
const SnapClips = lazy(() => import("./VMS/SnapClips"));
const UserRead = lazy(() => import("./UserRoles/UserRead"));
const Dashboard = lazy(() => import("./Dashboard/Dashboard"));
const ErrorPage = lazy(() => import("./404"));
const Footer = lazy(() => import("./Footer/Footer"));
const GroupEdit = lazy(() => import("./VMS/GroupEdit/GroupEdit"));
const GroupConfig = lazy(() => import("./VMS/AddGroup/GroupConfig"));
const GroupsList = lazy(() => import("./VMS/GroupList/GroupsList"));
const UserActivity = lazy(() => import("./VMS/UserActivity"));
const MotionVideo = lazy(() => import("./VMS/MotionVideo"));
const Events = lazy(() => import("./VMS/Events"));
const CameraHealth = lazy(() => import("./VMS/CameraHealth"));
const Messidata = lazy(() => import("./messidata"));
const RoadCondition = lazy(() => import("./RCM/RoadCondition"));
const India2 = lazy(() => import("./VidsMap/India2"));

const PageLoader = () => (
  <LoadingScreen
    title="Loading"
    message="Securing the session and preparing the dashboard experience."
  />
);

const root = ReactDOM.createRoot(document.getElementById("root"));

setupAxiosAuth();

root.render(
  <BrowserRouter basename={"/"}>
    <PermissionProvider>
      <ToastContainer />
      <UserActivityProvider>
        <EventsProvider>
          <ThemeProvider>
            <Suspense fallback={<PageLoader />}>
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
                <Route
                  path="/CameraHealth"
                  element={
                    <ProtectedRoute pageKey="health_monitoring">
                      <Navbar />
                      <CameraHealth />
                      <Footer />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/UserRead/:username"
                  element={
                    <ProtectedRoute pageKey="users">
                      <UserRead />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </Suspense>
          </ThemeProvider>
        </EventsProvider>
      </UserActivityProvider>
    </PermissionProvider>
  </BrowserRouter>
);

reportWebVitals();
