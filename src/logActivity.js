import { buildAuthHeaders } from "./auth";

export const logActivity = async (activity_action) => {
  const apiUrl = localStorage.getItem("api");
  const formateActivityDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0"); // Add leading 0
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");

    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
  };

  const now = new Date();
  const formattedTime = formateActivityDate(now);

  const loggedInUser = localStorage.getItem("username");
  const activity = {
    loggedInUser: loggedInUser,
    activity_action,
    timestamp: formattedTime,
  };

  try {
    const response = await fetch(apiUrl + "api/log-activity/", {
      method: "POST",
      headers: buildAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(activity),
    });

    if (!response.ok) {
      const errorDetails = await response.json();
      console.error("Failed to log activity:", errorDetails);
    } else {
      console.log("Activity logged successfully:", activity);
    }
  } catch (error) {
    console.error("Error logging activity:", error);
  }
};
