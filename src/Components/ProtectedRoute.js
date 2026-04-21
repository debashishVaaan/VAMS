import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Configuration } from "./Configuration";
import axios from "axios";
import { clearStoredAuth } from "../auth";
import { normalizePageAccess } from "../pageAccess";
import LoadingScreen from "./LoadingScreen";

const ProtectedRoute = ({ children, pageKey }) => {
  const getStoredAccessState = useCallback(() => {
    const userToken = localStorage.getItem("user-token");
    const hasStoredToken = Boolean(userToken && userToken !== "undefined");
    const storedPageAccess = normalizePageAccess(
      JSON.parse(localStorage.getItem("page_access") || "[]")
    );
    const hasStoredPageAccess = !pageKey || storedPageAccess.includes(pageKey);

    return {
      hasStoredToken,
      hasStoredPageAccess,
    };
  }, [pageKey]);
  const initialAccessState = getStoredAccessState();
  const [isLoggedIn, setIsLoggedIn] = useState(initialAccessState.hasStoredToken);
  const [authChecked, setAuthChecked] = useState(initialAccessState.hasStoredToken);
  const [pageAllowed, setPageAllowed] = useState(initialAccessState.hasStoredPageAccess);
  const navigate = useNavigate();
  const location = useLocation();
  const [isValidLiscense, setIsValidLiscense] = useState(false);
  const [permissions, setPermissions] = useState([]);
  const fetchUrl = process.env.PUBLIC_URL + "all_configurations.json";
  // console.log("the address is "+ process.env.PUBLIC_URL)

  const geturl = useCallback(() => {
    return fetch(fetchUrl)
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
        localStorage.setItem("navbar_title", data.navbar_title || "");
        // localStorage.setItem("api", "http://192.168.0.165:8000/");

        // Notify same-tab listeners (storage event won't fire in same tab)
        try {
          window.dispatchEvent(
            new CustomEvent("app:config-updated", { detail: data })
          );
        } catch (e) {
          // ignore
        }

        return data;
      });
  }, [fetchUrl]);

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
        localStorage.setItem("navbar_title", data.navbar_title || "");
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

  const checkUserToken = useCallback(async () => {
    const userToken = localStorage.getItem("user-token");
    if (!userToken || userToken === "undefined") {
      setIsLoggedIn(false);
      setPageAllowed(false);
      setAuthChecked(true);
      navigate("/Login");
      return;
    }

    const apiUrl = localStorage.getItem("api");
    if (!apiUrl) {
      setIsLoggedIn(false);
      setPageAllowed(false);
      setAuthChecked(true);
      navigate("/Login");
      return;
    }

    try {
      const response = await axios.get(apiUrl + "auth/me/");
      const data = response.data || {};

      localStorage.setItem("username", data.username || "");
      localStorage.setItem("role", data.role || "");

      const roleRights = Array.isArray(data.role_rights) ? data.role_rights : [];
      localStorage.setItem("role_rights", JSON.stringify(roleRights));
      setPermissions(roleRights);

      const pageAccess = normalizePageAccess(data.page_access);
      localStorage.setItem("page_access", JSON.stringify(pageAccess));

      if (data.camera_access !== undefined && data.camera_access !== null) {
        const cameraAccessArray = Array.isArray(data.camera_access)
          ? data.camera_access
          : typeof data.camera_access === "string"
            ? data.camera_access.split(",").map((c) => c.trim()).filter((c) => c.length > 0)
            : [];
        localStorage.setItem("camera_access", JSON.stringify(cameraAccessArray));
      } else {
        localStorage.setItem("camera_access", JSON.stringify([]));
      }

      if (data.token_expires_at) {
        localStorage.setItem("token_expires_at", data.token_expires_at);
      }

      if (pageKey && !pageAccess.includes(pageKey)) {
        setPageAllowed(false);
        setIsLoggedIn(true);
        if (location.pathname !== "/") {
          navigate("/");
        }
        return;
      }

      setPageAllowed(true);
      setIsLoggedIn(true);
    } catch (err) {
      console.log(err);
      clearStoredAuth();
      setPermissions([]);
      setIsLoggedIn(false);
      setPageAllowed(false);
      navigate("/Login");
    } finally {
      setAuthChecked(true);
    }
  }, [location.pathname, navigate, pageKey]);

  useEffect(() => {
    let isMounted = true;

    const bootstrapAuth = async () => {
      try {
        await geturl();
        if (isMounted) {
          await checkUserToken();
        }
      } catch (err) {
        console.log(err);
        if (!isMounted) {
          return;
        }
        clearStoredAuth();
        setPermissions([]);
        setIsLoggedIn(false);
        setPageAllowed(false);
        setAuthChecked(true);
        navigate("/Login");
      }
    };

    bootstrapAuth();

    const handleConfigUpdated = () => {
      if (isMounted) {
        checkUserToken();
      }
    };

    window.addEventListener("app:config-updated", handleConfigUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener("app:config-updated", handleConfigUpdated);
    };
    // checkValidLiscense();
  }, [checkUserToken, geturl, navigate]);
  return (
    <React.Fragment>
      {
        !authChecked ? (
          <LoadingScreen
            title="Loading"
            message="Securing the session and preparing the dashboard experience."
          />
        ) : authChecked && isLoggedIn && pageAllowed ? (
          <Configuration.Provider value={permissions}>
            {children}
          </Configuration.Provider>
        ) : null
        // props.children
      }
    </React.Fragment>
  );
};
export default ProtectedRoute;
