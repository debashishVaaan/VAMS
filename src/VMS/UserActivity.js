import React, { useState, useEffect } from "react";
import axios from "axios";
import { FaUsersGear } from "react-icons/fa6";
import { IoMdArrowDropdown } from "react-icons/io";
import { usePagination, DOTS } from "../VidsMap/usePagination";
import { usePermission } from "../PermissionContext";
import "../UserRoles/Users.css";

const UserActivity = () => {

  const apiUrl = localStorage.getItem("api");
  const [customRange, setCustomRange] = useState({ start: "", end: "" });
  const [activities, setActivities] = useState([]);
  const [expandedUser, setExpandedUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [username, setUsername] = useState("All Users Activities");
  const [filterSection, setFilterSection] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [dropdownOpen, setDropdownOpen] = useState(false); // Dropdown visibility state
  const [unique, setUniqueUser] = useState([]);
  const [selectedLogs, setSelectedLogs] = useState([]); // Store selected logs
  const { hasPermission } = usePermission();
  const loggedInUser = localStorage.getItem("role");


  // ----------------------------------------fetch and post logic------------------------------

  const activitylogs = async () => {
    let url = apiUrl + "api/activity-logs/";
    const params = new URLSearchParams();

    if (username !== "All Users Activities") {
      params.append("username", username);
    }
    if (customRange.start) {
      params.append("start_date", customRange.start);
    }
    if (customRange.end) {
      params.append("end_date", customRange.end);
    }

    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
      console.log(url)
    }
    console.log(url);

    try {
      const { data } = await axios.get(url);
      if (unique.length === 0) {
        const uniqueUsers = Array.from(new Set(data.map(user => user.loggedInUser)));
        setUniqueUser(uniqueUsers);        // Set unique users only once
      }
      setActivities(data);
    } catch (error) {
      console.error("Error fetching activity logs:", error);
    }
  };

  useEffect(() => {
    activitylogs();
  }, [username, customRange]);


  // -----------------------------------------End Fetch and post logic--------------------------------

  // -----------------------------------------End Fetch and post logic--------------------------------
  const groupByUser = (activities) => {
    return activities.reduce((acc, activity) => {
      const { loggedInUser } = activity;
      if (!acc[loggedInUser]) {
        acc[loggedInUser] = [];
      }
      acc[loggedInUser].push(activity);
      return acc;
    }, {});
  };

  const groupedActivities = groupByUser(activities);
  // -----------------------------------------End Fetch and post logic----------------------------

  // -----------------------------------------Handle Filters logic -------------------------------
  const handleFilterChange = () => {
    activitylogs();
    setCurrentPage(1)
  };

  const handleResetFilter = () => {
    setCustomRange({ start: "", end: "" });

    activitylogs();
  };
  // -----------------------------------------End Handle Filters logic----------------------------

  // -----------------------------------------paggination Loggic----------------------------------

  const itemsPerPage = 10;

  const totalCount = activities.length;
  const paginationRange = usePagination({
    totalCount,
    pageSize: itemsPerPage,
    currentPage,
    siblingCount: 1,
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = activities.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  // -------------------------------------End paggination Loggic----------------------------------
  // -------------------------------------Delete Activities Loggic--------------------------------

  // Handle selecting/deselecting a log
  const handleCheckboxChange = (entry_id) => {
    setSelectedLogs((prevSelected) =>
      prevSelected.includes(entry_id)
        ? prevSelected.filter((id) => id !== entry_id)
        : [...prevSelected, entry_id]
    );
  };

  // Handle "Select All" functionality
  const handleSelectAll = () => {
    const currentPageIds = currentItems.map((log) => log.entry_id); // Get only current page IDs

    if (currentPageIds.every((id) => selectedLogs.includes(id))) {
      setSelectedLogs(selectedLogs.filter((id) => !currentPageIds.includes(id))); // Unselect current page items
    } else {
      setSelectedLogs([...selectedLogs, ...currentPageIds]); // Add current page items
    }
  };

  const deleteSelectedLogs = async () => {

    if (selectedLogs.length === 0) {
      alert('Please select logs to delete.');
      return;
    }

    if (!window.confirm(`Are you sure you want to delete ${selectedLogs.length} logs?`)) return;
    try {
      await axios.delete(apiUrl + "api/activity-logs/", {
        headers: { "Content-Type": "application/json" },
        data: { log_ids: selectedLogs }, // Send selected log IDs
      });

      setActivities((prevLogs) => {
        const updatedLogs = prevLogs.filter((log) => !selectedLogs.includes(log.entry_id));

        // Ensure unique users update correctly
        const updatedUniqueUsers = [...new Set(updatedLogs.map((log) => log.loggedInUser))];
        setUniqueUser(updatedUniqueUsers);

        return updatedLogs; // Return the new logs state
      });

      setSelectedLogs([]); // Clear selected logs after deletion
    } catch (error) {
      console.error('Error deleting logs:', error.response?.data || error.message);
      console.error('Full error response:', error.response)
    }
  };
  // ----------------------------------End Delete Activities Loggic------------------------------


  return (
    <div className="h-screen flex flex-col">
      {/* Fixed Header */}
      <header className="bg-white shadow z-10">
        <div className="max-w-full mx-auto py-1 px-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <FaUsersGear
              className="inline text-2xl"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            />
            User Activities
          </h1>
        </div>
      </header>

      <div className="users-page-table-wrapper">

        <div className="users-page-newuser">
          <div className="relative">
            <button
              className="users-page-newuser-button mr-2"
              onClick={() => setDropdownOpen(!dropdownOpen)} // Toggle dropdown
            >
              {username}
              <span><IoMdArrowDropdown /></span>
            </button>
            {dropdownOpen && (
              <div className="fixed mt-2 bg-white shadow-md rounded-lg w-40 z-50">
                <button
                  // key={index}
                  onClick={() => {
                    setUsername("All Users Activities");
                    setDropdownOpen(false);
                  }}
                  className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-200 ${username === "All Users Activities" ? "bg-gray-300 font-semibold" : "text-gray-800"
                    }`}
                >
                  All Users Activities
                </button>
                {unique.map((item, index) => {
                  console.log(item);
                  return (
                    <button
                      // key={index}
                      onClick={() => {
                        setUsername(item);
                        setDropdownOpen(false);
                      }}
                      className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-200 ${username === item ? "bg-gray-300 font-semibold" : "text-gray-800"
                        }`}
                    >
                      {item}
                    </button>)
                })}
              </div>
            )}
          </div>



          {!filterSection && (
            <button
              className="users-page-newuser-button relative"
              onClick={() => setFilterSection(true)}
            >
              Custom Date
              <span><IoMdArrowDropdown /></span>
            </button>
          )}

          {loggedInUser === "admin" && <button
            onClick={deleteSelectedLogs}
            className="block bg-red-500 hover:bg-red-600 text-white px-4 py-[5px] ml-2 text-sm rounded"
          // disabled={selectedLogs.length === 0}
          >
            Delete
          </button>}


          {filterSection && (
            <div className="p-4 bg-gray-700 rounded-lg shadow-lg w-96 mx-auto absolute right-30 top-24 z-50">

              <div className="mb-4">
                <label className="text-white text-sm font-medium">Date Range</label>
                <div className="flex items-center space-x-2 mt-1">
                  <input
                    type="date"
                    id="start_date"
                    onChange={(e) =>
                      setCustomRange((prev) => ({
                        ...prev,
                        start: e.target.value,
                      }))
                    }
                    name="start_date"
                    className="w-full px-4 py-2 rounded-md bg-gray-800 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-white text-sm">to</span>
                  <input
                    type="date"
                    id="end_date"
                    name="end_date"
                    onChange={(e) =>
                      setCustomRange((prev) => ({
                        ...prev,
                        end: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2 rounded-md bg-gray-800 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>


              <div className="flex justify-end space-x-2">

                <button
                  className="px-4 py-2 text-sm bg-gray-600 text-white rounded-md hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-400"
                  onClick={() => setFilterSection(false)}
                >
                  Cancel
                </button>

                <button
                  className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onClick={handleFilterChange}
                >
                  Apply
                </button>
                <button
                  className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onClick={handleResetFilter}
                >
                  Clear
                </button>
              </div>
            </div>
          )}
          {/* </div>  */}



        </div>

        {/* Table layout for screens larger than 768px */}
        <table className="activityTable users-page-fl-table w-full hidden md:table">

          <thead>
            <tr>
              <th className="p-2">S.N</th>
              <th className="p-2 !text-center">User</th>
              <th className="p-2 w-auto">Action</th>
              <th className="p-2  !text-center">Date</th>
              <th className="p-2 !w-1/12">Time</th>
              {loggedInUser === "admin" &&
                <th className="!w-[65px] min-w-[50px] max-w-[80px]"><input type="checkbox" onChange={handleSelectAll} checked={currentItems.every((log) => selectedLogs.includes(log.entry_id))} /></th>
              }
            </tr>
          </thead>
          <tbody>
            {currentItems.map((item, index) => {
              const timestamp = new Date(item.timestamp);

              // Extract date in "DD-MM-YYYY" format
              const date = timestamp.toLocaleDateString("en-GB"); // "10/01/2025"

              // Extract time in "HH:MM:SS" format
              const time = timestamp.toLocaleTimeString("en-US", { hour12: false }); // "16:59:07"
              return (
                <tr className="users-page-trtable" key={index}>
                  <td>{indexOfFirstItem + index + 1}</td>
                  <td className="!text-center">{item.loggedInUser}</td>
                  {/* Action Column - Truncate with Ellipsis and Tooltip */}
                  <td className="p-2 w-auto max-w-[300px] relative group">
                    <span className="block text-ellipsis overflow-hidden whitespace-nowrap ">
                      {item.activity_action}
                    </span>
                    {/* Tooltip (Appears Only on Hover) */}
                    <span className="absolute hidden group-hover:block bg-gray-700 text-white text-xs rounded p-1 z-50">
                      {item.activity_action}
                    </span>
                  </td>

                  <td className="!text-center">{date}</td>
                  <td>{time}</td>
                  {loggedInUser === "admin" &&
                    <td className="!w-[65px] min-w-[50px] max-w-[80px]">
                      <input type="checkbox" checked={selectedLogs.includes(item.entry_id)}
                        onChange={() => handleCheckboxChange(item.entry_id)} />
                    </td>
                  }
                </tr>
              )
            })}
          </tbody>
        </table>

        <div className="md:hidden">
          {/* style={{ height: "58vh" }} */}
          {loggedInUser === "admin" &&

            <div className="flex items-center gap-2 p-2">
              <input type="checkbox" onChange={handleSelectAll} checked={currentItems.every((log) => selectedLogs.includes(log.entry_id))} />
              <span>Select All</span>
            </div>
          }


          {currentItems.map((item, index) => {
            const timestamp = new Date(item.timestamp);

            // Extract date in "DD-MM-YYYY" format
            const date = timestamp.toLocaleDateString("en-GB"); // "10/01/2025"

            // Extract time in "HH:MM:SS" format
            const time = timestamp.toLocaleTimeString("en-US", { hour12: false }); // "16:59:07"

            return <div key={index}
              className="bg-white shadow-md p-4 mb-4 border rounded-lg user-card">
              {loggedInUser === "admin" &&

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedLogs.includes(item.entry_id)}
                    onChange={() => handleCheckboxChange(item.entry_id)}
                  />
                </div>
              }
              <div className="user-card-item">
                <span className="data-label">S.N:</span>
                <span>{indexOfFirstItem + index + 1}</span>
              </div>

              <div className="user-card-item">
                <span className="data-label">Action:</span>
                <span>{item.activity_action}</span>
              </div>
              <div className="user-card-item">
                <span className="data-label">Date:</span>
                <span>{date}</span>
              </div>
              <div className="user-card-item">
                <span className="data-label">Time:</span>
                <span>{time}</span>
              </div>
            </div >
          })}

        </div>
        <div className="users-page-pagination-container">
          <button
            className={`users-page-pagination-item ${currentPage === 1 ? "disabled" : ""
              }`}
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            &lt;
          </button>
          {paginationRange &&
            paginationRange.map((page) => {
              if (page === DOTS) {
                return (
                  <span
                    className="users-page-pagination-item dots"
                    key={page}
                  >
                    &#8230;
                  </span>
                );
              }

              return (
                <button
                  key={page}
                  className={`users-page-pagination-item ${currentPage === page ? "active" : ""
                    }`}
                  onClick={() => handlePageChange(page)}
                >
                  {page}
                </button>
              );
            })}
          <button
            className={`users-page-pagination-item ${currentPage === Math.ceil(totalCount / itemsPerPage)
              ? "disabled"
              : ""
              }`}
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === Math.ceil(totalCount / itemsPerPage)}
          >
            &gt;
          </button>
        </div>
      </div>





      {/* Main Layout */}
      {/* <div className="relative flex flex-1 !max-h-[86vh]">
        <div class="w-fit absolute right-3 top-2 rounded-lg shadow-lg">
          
          {!filterSection && (
            <button
              class="px-4 py-2 bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              onClick={() => setFilterSection(true)}
            >
              Apply Filter
            </button>
          )}

         
          {filterSection && (
            <div class="p-4 bg-gray-700 rounded-lg shadow-lg w-96 mx-auto">
             
              <div class="mb-4">
                <label for="username" class="text-white text-sm font-medium">
                  Username
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  class="w-full px-4 py-2 mt-1 text-sm rounded-md bg-gray-800 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

             
              <div class="mb-4">
                <label class="text-white text-sm font-medium">Date Range</label>
                <div class="flex items-center space-x-2 mt-1">
                  <input
                    type="date"
                    id="start_date"
                    onChange={(e) =>
                      setCustomRange((prev) => ({
                        ...prev,
                        start: e.target.value,
                      }))
                    }
                    name="start_date"
                    class="w-full px-4 py-2 rounded-md bg-gray-800 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span class="text-white text-sm">to</span>
                  <input
                    type="date"
                    id="end_date"
                    name="end_date"
                    onChange={(e) =>
                      setCustomRange((prev) => ({
                        ...prev,
                        end: e.target.value,
                      }))
                    }
                    class="w-full px-4 py-2 rounded-md bg-gray-800 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

             
              <div class="flex justify-end space-x-2">
                
                <button
                  class="px-4 py-2 text-sm bg-gray-600 text-white rounded-md hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-400"
                  onClick={() => setFilterSection(false)}
                >
                  Cancel
                </button>
                
                <button
                  class="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onClick={handleFilterChange}
                >
                  Apply
                </button>
                <button
                  class="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onClick={handleResetFilter}
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>
        
        <div
          className={`${sidebarOpen ? "w-60" : "w-12"
            } bg-gray-800 text-white transition-all duration-300 flex flex-col z-10`}
        >
          <div
            className="flex items-center justify-between p-2 cursor-pointer"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <h2 className="text-xl font-bold flex items-center gap-2 !m-0">
              {sidebarOpen ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke-width="2"
                  stroke="currentColor"
                  class="w-6 h-6"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="2"
                  stroke="currentColor"
                  className="w-6 h-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              )}

              {sidebarOpen && "Users"}
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {Object.keys(groupedActivities).map((user, index) => (
              <div
                key={index}
                onClick={() =>
                  setExpandedUser(expandedUser === user ? null : user)
                }
                className={`py-3  cursor-pointer hover:bg-gray-700 ${expandedUser === user ? "bg-gray-700" : ""
                  }`}
              >
                {sidebarOpen ? (
                  <p className="text-sm font-medium pl-10 ">{user}</p>
                ) : (
                  <p className="text-center pl-3">
                    <RiUserShared2Fill />
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

       
        <div className="!h-[94%]  flex-1 bg-gray-100 px-3 pt-14 overflow-y-auto">
          {expandedUser ? (
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold mb-4">
                {expandedUser}'s Activities
              </h2>
              <ul className="space-y-4">
                {groupedActivities[expandedUser].map((activity, idx) => {
                  const timestamp = new Date(activity.timestamp);
                  const date = timestamp.toLocaleDateString("en-GB");
                  const time = timestamp.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  return (
                    <li key={idx} className="border p-4 bg-gray-50 rounded-lg">
                      <p>
                        <strong>Action:</strong> {activity.activity_action}
                      </p>
                      <p className="text-sm text-gray-600">
                        <strong>Time:</strong> {date} {time}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="text-center text-gray-500">
              <p>Select a user from the sidebar to view activities.</p>
            </div>
          )}
        </div>
      </div> */}
    </div>
  );
};

export default UserActivity;




// import React, { useState, useEffect } from "react";
// import axios from "axios";
// import { FaUsersGear } from "react-icons/fa6";

// const UserActivity = () => {
//   const apiUrl = localStorage.getItem("api");
//   const [customRange, setCustomRange] = useState({ start: "", end: "" });
//   const [activities, setActivities] = useState([]);
//   const [username, setUsername] = useState("");
//   const [filterSection, setFilterSection] = useState(false);

//   const activitylogs = async () => {
//     let url = apiUrl + "api/activity-logs/";
//     const params = new URLSearchParams();

//     if (username !== "") {
//       params.append("username", username);
//     }
//     if (customRange.start) {
//       params.append("start_date", customRange.start);
//     }
//     if (customRange.end) {
//       params.append("end_date", customRange.end);
//     }

//     const queryString = params.toString();
//     if (queryString) {
//       url += `?${queryString}`;
//     }

//     try {
//       const { data } = await axios.get(url);
//       setActivities(data);
//     } catch (error) {
//       console.error("Error fetching activity logs:", error);
//     }
//   };

//   useEffect(() => {
//     activitylogs();
//   }, [username, customRange]);

//   const groupByUser = (activities) => {
//     return activities.reduce((acc, activity) => {
//       const { loggedInUser } = activity;
//       if (!acc[loggedInUser]) {
//         acc[loggedInUser] = [];
//       }
//       acc[loggedInUser].push(activity);
//       return acc;
//     }, {});
//   };

//   const groupedActivities = groupByUser(activities);

//   const handleFilterChange = () => {
//     activitylogs();
//   };

//   const handleResetFilter = () => {
//     setUsername(""); // Reset username
//     setCustomRange({ start: "", end: "" }); // Reset date range
//     activitylogs(); // Fetch initial data
//   };

//   return (
//     <div className="h-screen flex flex-col bg-gray-100">
//       {/* Header */}
//       <header className="bg-white shadow py-4 px-6">
//         <div className="max-w-full mx-auto flex items-center gap-2">
//           <FaUsersGear className="inline text-2xl text-blue-600" />
//           <h1 className="text-2xl font-bold text-gray-900">User Activities</h1>
//         </div>
//       </header>

//       {/* Content */}
//       <div className="flex-1 p-6 bg-gray-50 overflow-y-auto">
//         <div className="max-w-3xl mx-auto bg-white p-6 rounded-lg shadow-lg">
//           {/* Filter Section */}
//           {/* <div className="mb-6">
//             <div className="flex justify-between items-center mb-4">
//               <h2 className="text-xl font-semibold text-gray-800">Filters</h2>
//               <button
//                 className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-700"
//                 onClick={() => setFilterSection(!filterSection)}
//               >
//                 {filterSection ? "Hide Filter" : "Apply Filter"}
//               </button>
//             </div>

//             {filterSection && (
//               <div className="space-y-4">
//                 <div>
//                   <label htmlFor="username" className="text-gray-700 text-sm font-medium">
//                     Username
//                   </label>
//                   <input
//                     type="text"
//                     id="username"
//                     value={username}
//                     onChange={(e) => setUsername(e.target.value)}
//                     className="w-full px-4 py-2 mt-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
//                     placeholder="Enter username"
//                   />
//                 </div>

//                 <div>
//                   <label className="text-gray-700 text-sm font-medium">Date Range</label>
//                   <div className="flex items-center space-x-4 mt-2">
//                     <input
//                       type="date"
//                       onChange={(e) =>
//                         setCustomRange((prev) => ({
//                           ...prev,
//                           start: e.target.value,
//                         }))
//                       }
//                       className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
//                     />
//                     <span className="text-gray-700">to</span>
//                     <input
//                       type="date"
//                       onChange={(e) =>
//                         setCustomRange((prev) => ({
//                           ...prev,
//                           end: e.target.value,
//                         }))
//                       }
//                       className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
//                     />
//                   </div>
//                 </div>

//                 <div className="flex justify-end space-x-3 mt-4">
//                   <button
//                     className="px-4 py-2 text-sm bg-gray-600 text-white rounded-md hover:bg-gray-500"
//                     onClick={handleResetFilter}
//                   >
//                     Clear
//                   </button>
//                   <button
//                     className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
//                     onClick={handleFilterChange}
//                   >
//                     Apply
//                   </button>
//                 </div>
//               </div>
//             )}
//           </div> */}

//           <div className="mb-6">
//             <label htmlFor="user" className="text-gray-700 text-sm font-medium">
//               Select User
//             </label>
//             <select
//               id="user"
//               className="w-full px-4 py-2 mt-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
//               onChange={(e) => setUsername(e.target.value)}
//             >
//               <option value="">Select User</option>
//               {Object.keys(groupedActivities).map((user, index) => (
//                 <option key={index} value={user}>
//                   {user}
//                 </option>
//               ))}
//             </select>
//           </div>

//           {/* Table to Display Activities */}
//           {username && (
//             <div className="overflow-x-auto">
//               <table className="min-w-full table-auto">
//                 <thead className="bg-gray-200">
//                   <tr>
//                     <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Date</th>
//                     <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Action</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {groupedActivities[username].map((activity, idx) => {
//                     const timestamp = new Date(activity.timestamp);
//                     const date = timestamp.toLocaleDateString("en-GB");
//                     return (
//                       <tr key={idx} className="border-b">
//                         <td className="px-4 py-2 text-sm text-gray-700">{date}</td>
//                         <td className="px-4 py-2 text-sm text-gray-700">{activity.activity_action}</td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// };

// export default UserActivity;
