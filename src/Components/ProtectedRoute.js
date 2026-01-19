import React, { useCallback, useEffect, useState } from "react";
import { createContext } from "react";
import { Route, useNavigate } from "react-router-dom";
import { Configuration } from "./Configuration";
import axios from "axios";

const ProtectedRoute = (props) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate();
  const [isValidLiscense, setIsValidLiscense] = useState(false);
  const [permissions, setPermissions] = useState([]);
  const fetchUrl = process.env.PUBLIC_URL + "all_configurations.json";
  // console.log("the address is "+ process.env.PUBLIC_URL)

  const geturl = useCallback(() => {
    fetch(fetchUrl)
      .then((res) => {
        return res.json();
      })
      .then((data) => {
        localStorage.setItem("api_node", data.api_node);
        localStorage.setItem("ws", data.ws);
        localStorage.setItem("motion", data.motion);
        localStorage.setItem("platform", data.platform);
        localStorage.setItem("health", data.health);
        localStorage.setItem("api", data.api_ip_port);
        // localStorage.setItem("api", "http://192.168.0.165:8000/");

        // Notify same-tab listeners (storage event won't fire in same tab)
        try {
          window.dispatchEvent(
            new CustomEvent("app:config-updated", { detail: data })
          );
        } catch (e) {
          // ignore
        }
      })
      .catch((err) => {
        console.log(err);
      });
  }, [fetchUrl]);

  useEffect(() => {
    geturl();
  }, [geturl]);

  const checkValidLiscense = async () => {
    var url;
    fetch(fetchUrl)
      .then((res) => {
        return res.json();
      })
      .then((data) => {
        url = data.api_ip_port;
        localStorage.setItem("api_node", data.api_node);
        localStorage.setItem("ws", data.ws);
        localStorage.setItem("api", data.api_ip_port);
        console.log("response is " + data.api_ip_port);
      })
      .then(() => {
        const apiUrl = localStorage.getItem("api");
        console.log("api is " + url + "license_check/");
        axios
          .get(url + "license_check/")
          .then((data) => {
            const license = data;
            console.log("yelling" + JSON.stringify(data));
            if (
              !license.data.message ||
              license.data.message === "Key not found"
            ) {
              console.log(license);
              setIsValidLiscense(false);
              localStorage.setItem("license", "post");
              return navigate("/Liscense");
            } else if (license.data.message === "License key has expired") {
              console.log(license);
              setIsValidLiscense(false);
              localStorage.setItem("license", "put");
              return navigate("/Liscense");
            }

            setPermissions(license.data.Modules);
            // console.log("Modules are " + license.data.Modules)
            setIsValidLiscense(true);
            checkUserToken();
          })
          .catch((e) => {
            console.log(e);
          });
      })
      .catch((err) => {
        console.log(err);
      });
  };

  const checkUserToken = () => {
    const userToken = localStorage.getItem("user-token");
    if (!userToken || userToken === "undefined") {
      setIsLoggedIn(false);
      return navigate("/Login");
    }
    // console.log("isloggedin=" + isLoggedIn)
    setPermissions([1, 2, 3, 4, 5, 6]);
    setIsLoggedIn(true);
  };
  useEffect(() => {
    checkUserToken();
    // checkValidLiscense();
  }, []);
  return (
    <React.Fragment>
      {
        // isValidLiscense?(isLoggedIn ? <Configuration.Provider value={permissions}> {props.children} </Configuration.Provider>:null):null
        // isLoggedIn ? <Configuration.Provider value={permissions}> {props.children} </ConfigurationContext.Provider>:null
        isLoggedIn ? (
          <Configuration.Provider value={permissions}>
            {props.children}
          </Configuration.Provider>
        ) : null
        // props.children
      }
    </React.Fragment>
  );
};
export default ProtectedRoute;
