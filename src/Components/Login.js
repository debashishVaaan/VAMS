import React, { useEffect, useRef } from "react";
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { BiSolidHide, BiShow } from "react-icons/bi";
import { logActivity } from "../logActivity";
import { usePermission } from "../PermissionContext";


// After successful login and receiving user rights:
// Pass the new permissions data


export default function Login() {
  const { updatePermissions, grantTempPermission, readTempPermissions, revokeTempPermissionById } = usePermission();
  const apiUrl = localStorage.getItem("api");
  const url = apiUrl + "users/";

  // -----------------------------first INput Field is Focused when enter on page----------------------------> 
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current.focus()
  }, [])


  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  const navigate = useNavigate();
  let [authMode, setAuthMode] = useState("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);

  function login(event) {
    event.preventDefault();
    const data = {
      username: username,
      password: password,
    };

    console.log("Req", data);

    axios
      .post(url, data)
      .then((response) => {
        console.log("response", response.data);
        const data = response.data;
        console.log("Role", data.message);
        const token = data.message;
        console.log("token", token);

        if (token !== "Login Successful!") {
          alert("Incorrect Username or Password");
          return;
        }

        localStorage.clear();
        localStorage.setItem("user-token", token);
        localStorage.setItem("username", data.username);
        localStorage.setItem("role", data.role);
        // Persist camera access info if provided by the server
        if (data.camera_access !== undefined) {
          if (typeof data.camera_access === "object") {
            localStorage.setItem("camera_access", JSON.stringify(data.camera_access.split(',')));
          } else {
            localStorage.setItem("camera_access", (data.camera_access).split(','));
          }
        }


        // Ensure role_rights is stored as JSON
        if (data.role_rights && typeof data.role_rights === "object") {
          localStorage.setItem("role_rights", JSON.stringify(data.role_rights));
          updatePermissions(data.role_rights);

          // Setup initial temporary role rights using PermissionContext helpers
          try {
            // clear any existing temp permissions
            const existing = readTempPermissions() || [];
            existing.forEach((t) => {
              if (t && t.id) revokeTempPermissionById(t.id);
            });

            const role = (data.role || "").toString().toLowerCase();
            const modules = [
              { module: "Livestream", activity: "View" },
              { module: "Livestream", activity: "PTZ" },
              { module: "Replay", activity: "View" },
              { module: "Replay", activity: "Export" },
            ];

            if (role === "admin" || role === "operator") {
              const durationMs = 70 * 365 * 24 * 60 * 60 * 1000; // 70 years - adjust if needed
              modules.forEach((m) => {
                try {
                  grantTempPermission(m.module, m.activity, durationMs);
                } catch (e) {
                  console.warn("grantTempPermission failed for", m, e);
                }
              });
            } else {
              // ensure temp_role_rights is an empty array for other roles
              try {
                localStorage.setItem("temp_role_rights", JSON.stringify([]));
              } catch (e) {
                console.warn("Failed to write empty temp_role_rights", e);
              }
            }
          } catch (e) {
            console.warn("Failed to initialize temp_role_rights:", e);
            try { localStorage.setItem("temp_role_rights", JSON.stringify([])); } catch (er) { }
          }
        } else {
          console.warn("role_rights is not an object:", data.role_rights);
        }
        console.log("Stored role_rights:", data.role_rights);

        logActivity(`Logged In`);

        setTimeout(() => {
          navigate("/");
        }, 500);

        // const userDetail = JSON.parse(response.config.data);
        // localStorage.setItem("username", userDetail.username);
      })
      .catch((err) => {
        console.log(err);
      });
  }

  const changeAuthMode = () => {
    setAuthMode(authMode === "signin" ? "signup" : "signin");
  };
  if (authMode === "signup") {
    return (
      <>
        <section className="bg-gray-900">
          <div className="flex flex-col items-center justify-center px-6 py-8 mx-auto md:h-screen lg:py-0">
            <a
              href="#"
              className="flex items-center mb-6 text-3xl font-semibold text-white"
            >
              <img
                className="w-14 h-14 mr-2"
                src={process.env.PUBLIC_URL + "VaaanLogo.png"}
                alt="VaaanInfra"
              />
              VaaaNInfra
            </a>
            <div className="w-full rounded-lg shadow border md:mt-0 sm:max-w-md xl:p-0 bg-gray-800 border-gray-700">
              <div className="p-6 space-y-4 md:space-y-6 sm:p-8">
                <h1 className="text-xl font-bold leading-tight tracking-tight md:text-2xl text-white">
                  Create your account
                </h1>
                <form
                  onSubmit={(e) => {
                    login(e);
                  }}
                  className="space-y-4 md:space-y-6"
                >
                  <div>
                    <label
                      for="email"
                      className="block mb-2 text-sm font-medium text-white"
                    >
                      Your Username
                    </label>
                    <input
                      onChange={(e) => {
                        setUsername(e.target.value);
                      }}
                      type="text"
                      name="email"
                      id="email"
                      className="sm:text-sm rounded-lg block w-full p-2.5 bg-gray-700 border-gray-600 placeholder-gray-400 text-white focus:ring-blue-500 focus:border-blue-500"
                      placeholder="name@company.com"
                      required=""
                    />
                  </div>
                  <div>
                    <label
                      for="password"
                      className="block mb-2 text-sm font-medium text-white"
                    >
                      Password
                    </label>
                    <input
                      onChange={(e) => {
                        setPassword(e.target.value);
                      }}
                      type="password"
                      name="password"
                      id="password"
                      placeholder="••••••••"
                      className="sm:text-sm rounded-lg block w-full p-2.5 bg-gray-700 border-gray-600 placeholder-gray-400 text-white focus:ring-blue-500 focus:border-blue-500"
                      required=""
                    />
                  </div>
                  <div>
                    <label
                      for="confirm-password"
                      className="block mb-2 text-sm font-medium text-white"
                    >
                      Confirm password
                    </label>
                    <input
                      type="confirm-password"
                      name="confirm-password"
                      id="confirm-password"
                      placeholder="••••••••"
                      className="sm:text-sm rounded-lg block w-full p-2.5 bg-gray-700 border-gray-600 placeholder-gray-400 text-white focus:ring-blue-500 focus:border-blue-500"
                      required=""
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full text-white focus:ring-4 focus:outline-none font-medium rounded-lg text-sm px-5 py-2.5 text-center bg-blue-600 hover:bg-blue-700 focus:ring-primary-800"
                  >
                    Create an account
                  </button>
                  <p className="text-sm font-light text-gray-500 dark:text-gray-400">
                    Already have an account?{" "}
                    <span
                      onClick={() => {
                        changeAuthMode();
                      }}
                      className="font-medium text-primary-600 hover:underline dark:text-primary-500"
                    >
                      Signup here
                    </span>
                  </p>
                </form>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }
  return (
    <>
      <section className="bg-gray-900 h-screen">
        <div className="h-full flex flex-col items-center justify-center px-6 py-8 mx-auto md:h-screen lg:py-0">
          <a
            href="#"
            className="flex items-center mb-6 text-3xl font-semibold text-white"
          >
            <img
              className="w-14 h-14 mr-2"
              src={process.env.PUBLIC_URL + "VaaanLogo.png"}
              alt="VaaanInfra"
            />
            VaaaNInfra
          </a>
          <div className="w-full rounded-lg shadow border md:mt-0 sm:max-w-md xl:p-0 bg-gray-800 border-gray-700">
            <div className="p-6 space-y-4 md:space-y-6 sm:p-8">
              <h1 className="text-xl font-bold leading-tight tracking-tight md:text-2xl text-white">
                Sign in to your account
              </h1>
              <form
                onSubmit={(e) => {
                  login(e);
                }}
                className="space-y-4 md:space-y-6"
                action="#"
              >
                <div>
                  <label
                    htmlFor="email"
                    className="block mb-2 text-sm font-medium text-white"
                  >
                    Your Username
                  </label>
                  <input
                    onChange={(e) => {
                      setUsername(e.target.value);
                    }}
                    ref={inputRef}
                    type="text"
                    name="email"
                    id="email"
                    className="border sm:text-sm rounded-lg block w-full p-2.5 bg-gray-700 border-gray-600 placeholder-gray-400 text-white focus:ring-blue-500 focus:border-blue-500"
                    placeholder="name@company.com"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="password"
                    className="block mb-2 text-sm font-medium text-white"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      onChange={(e) => {
                        setPassword(e.target.value);
                      }}
                      type={passwordVisible ? "text" : "password"}
                      name="password"
                      id="password"
                      placeholder="Enter your Password"
                      className="border sm:text-sm rounded-lg block w-full p-2.5 bg-gray-700 border-gray-600 placeholder-gray-400 text-white focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                    <span
                      className="absolute right-3 top-2 cursor-pointer text-white"
                      onClick={togglePasswordVisibility}
                    >
                      {password &&
                        (passwordVisible ? (
                          <BiShow size={20} />
                        ) : (
                          <BiSolidHide size={20} />
                        ))}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full text-white focus:ring-4 focus:outline-none font-medium rounded-lg text-sm px-5 py-2.5 text-center bg-blue-600 hover:bg-blue-700 focus:ring-primary-800"
                >
                  Sign in
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
