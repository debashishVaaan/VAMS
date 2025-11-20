// import React, { useEffect, useState } from "react";
// import { useLocation } from "react-router-dom";
// import { Link } from "react-router-dom";
// import axios from "axios";
// import "./UserRights.css"; // Import the CSS file

// function UserRights() {
//   const location = useLocation();
//   const apiUrl = localStorage.getItem("api");
//   const url = `${apiUrl}users/`;
//   const [testData] = useState(location.state.data);
//   const [showPopup, setShowPopup] = useState(false);
//   const [rights,setRights]=useState(null)

//   // Initial permissions by role
//   const initialPermissions = {
//     "Administrator": {
//       Users: { view: true, add: false, edit: true, delete: true, generate: true },
//       Camera: { view: true, add: false, edit: true, delete: true, generate: true },
//       Reports: { view: true, add: true , edit: false, delete: false, generate: true},
//       LiveStream: { view: true, add: true , edit: true, delete: true, generate: true},
//       Dashboard: { view: true, add: true , edit: true, delete: false, generate: true},
//       Replay: { view: true, add: true , edit: true, delete: true, generate: true},
//     },
//     "Afcon Safety Team": {
//       Users: { view: true, add: false, edit: true, delete: false, generate: true },
//       Camera: { view: true, add: false, edit: false, delete: true, generate: true },
//       Reports: { view: true, add: false, edit: false, delete: false, generate: true },
//       LiveStream: { view: true, add: false, edit: false, delete: false, generate: true },
//       Dashboard: { view: true, add: false, edit: false, delete: false, generate: true },
//       Replay: { view: true, add: false, edit: false, delete: false, generate: true },
//     },
//     "ATMS Operator": {
//       Users: { view: false, edit: true, delete: false, generate: true,add:false},
//       Camera: { view: false, edit: false, delete: false, generate: true ,add:false},
//       Reports: { view: false, edit: false, delete: false, generate: true ,add:false},
//       LiveStream: { view: false, edit: false, delete: true, generate: false ,add:false},
//       Dashboard: { view: true, edit: false, delete: false, generate: false,add:false},
//       Replay: { view: false, edit: false, delete: false, generate: false,add:false},
//     },
//     "ATMS Supervisor": {
//       Users: { view: true, edit: false, delete: true, generate: true,add:false},
//       Camera: { view: false, edit: false, delete: false, generate: true ,add:false},
//       Reports: { view: true, edit: false, delete: false, generate: true ,add:true},
//       LiveStream: { view: true, edit: false, delete: false, generate: false ,add:false},
//       Dashboard: { view: true, edit: false, delete: false, generate: false,add:false},
//       Replay: { view: true, edit: false, delete: false, generate: false,add:false},
//     },
//     "NCCL Safety Team":{
//       Users: { view: true, edit: false, delete: false, generate: true,add:false},
//       Camera: { view: true, edit: false, delete: false, generate: true ,add:false},
//       Reports: { view: true, edit: false, delete: false, generate: true ,add:false},
//       LiveStream: { view: true, edit: false, delete: false, generate: false ,add:false},
//       Dashboard: { view: true, edit: false, delete: false, generate: false,add:false},
//       Replay: { view: true, edit: false, delete: false, generate: false,add:false},
//     },
//     "EPC Contractor":{
//       Users: { view: true, edit: false, delete: false, generate: true,add:false},
//       Camera: { view: true, edit: false, delete: false, generate: true ,add:false},
//       Reports: { view: true, edit: false, delete: false, generate: true ,add:false},
//       LiveStream: { view: false, edit: false, delete: false, generate: false ,add:false},
//       Dashboard: { view: false, edit: false, delete: false, generate: false,add:false},
//       Replay: { view: true, edit: false, delete: false, generate: false,add:false},
//     },
//     "Enforcement Team":{
//       Users: { view: false, edit: false, delete: false, generate: true,add:false},
//       Camera: { view: false, edit: false, delete: false, generate: true ,add:false},
//       Reports: { view: false, edit: false, delete: false, generate: true ,add:false},
//       LiveStream: { view: false, edit: false, delete: false, generate: false ,add:false},
//       Dashboard: { view: false, edit: false, delete: false, generate: false,add:false},
//       Replay: { view: false, edit: false, delete: false, generate: false,add:false},
//     },
//     "ECB Operator":{
//       Users: { view: false, edit: false, delete: false, generate: true,add:false},
//       Camera: { view: false, edit: false, delete: false, generate: true ,add:false},
//       Reports: { view: false, edit: false, delete: false, generate: true ,add:false},
//       LiveStream: { view: false, edit: false, delete: false, generate: false ,add:false},
//       Dashboard: { view: false, edit: false, delete: false, generate: false,add:false},
//       Replay: { view: false, edit: false, delete: false, generate: false,add:false},
//     },
//     "CSO":{
//       Users: { view: true, edit: false, delete: true, generate: true,add:false},
//       Camera: { view: true, edit: false, delete: true, generate: true ,add:false},
//       Reports: { view: true, edit: false, delete: true, generate: true ,add:false},
//       LiveStream: { view: true, edit: true, delete: true, generate: false ,add:false},
//       Dashboard: { view: true, edit: true, delete: false, generate: false,add:false},
//       Replay: { view: true, edit: true, delete: false, generate: false,add:false},
//     },
//     "Authority Engineer":{
//       Users: { view: false, edit: false, delete: false, generate: true,add:false},
//       Camera: { view: false, edit: false, delete: false, generate: true ,add:false},
//       Reports: { view: false, edit: false, delete: false, generate: true ,add:false},
//       LiveStream: { view: false, edit: false, delete: false, generate: false ,add:false},
//       Dashboard: { view: false, edit: false, delete: false, generate: false,add:false},
//       Replay: { view: false, edit: false, delete: false, generate: false,add:false},
//     },

//   };

//   const roles = Object.keys(initialPermissions);
//   const [selectedRole, setSelectedRole] = useState(roles[0]);
//   const [permissions, setPermissions] = useState(initialPermissions);

//   // Handle role change to show permissions of the selected role
//   const handleRoleChange = (e) => {
//     setSelectedRole(e.target.value);
//   };

//   // Handle checkbox changes for each permission
//   const handleCheckboxChange = (page, permType) => {
//     setPermissions((prevPermissions) => ({
//       ...prevPermissions,
//       [selectedRole]: {
//         ...prevPermissions[selectedRole],
//         [page]: {
//           ...prevPermissions[selectedRole][page],
//           [permType]: !prevPermissions[selectedRole][page][permType],
//         },
//       },
//     }));
//   };

//   // Submit handler
//   // const handleSubmit = (e) => {
//   //   e.preventDefault();
//   //   const data = {
//   //     ...testData,
//   //     user_rights: Object.entries(permissions).map(([role, pages]) => ({
//   //       role,
//   //       permissions: Object.entries(pages).map(([module, perms]) => ({
//   //         module,
//   //         ...perms,
//   //       })),
//   //     })),
//   //   };

//   //   axios
//   //     .put(url, data)
//   //     .then((response) => {
//   //       console.log(response);
//   //       setShowPopup(true); // Show popup on success
//   //     })
//   //     .catch((err) => {
//   //       console.log(err);
//   //     });
//   // };
//   // Submit handler
//   const handleSubmit = (e) => {
//     e.preventDefault();
//     const data = {
//       ...testData,
//       user_rights: Object.entries(permissions).map(([role, modules]) => ({
//         name: role,
//         permissions: Object.entries(modules).map(([module, perms]) => ({
//           module,
//           ...perms,
//         })),
//       })),
//     };

//     // Debug: log the data to check if the format is correct
//     console.log('Submitted Data:', data);

//     // Send data to the API
//     axios.put(url, data)
//       .then(response => {
//         console.log('Response:', response);
//         setShowPopup(true); // Show success popup
//       })
//       .catch(err => {
//         console.error('Error:', err);
//       });
//   };
//   useEffect(() => {
//     axios.get(url)
//       .then(response => {
//         console.log('Fetched Data:', response.data);
//         setRights(response.data); // Store fetched data in rights state
//       })
//       .catch(err => {
//         console.error('Error:', err);
//       });
//   }, [url]); // Added dependency on `url` to re-run if it changes

//   return (
//     <>
//       <div className="rightswrapper">
//         <form className="table-wrapper" onSubmit={handleSubmit}>
//           {/* Role Selection */}
//           <div className="role-selector mb-4">
//             <label htmlFor="role-select" className="mr-2">Select Module:</label>
//             <select id="role-select" value={selectedRole} onChange={handleRoleChange}>
//               {roles.map((role) => (
//                 <option key={role} value={role}>
//                   {role}
//                 </option>
//               ))}
//             </select>
//           </div>

//           {/* Permissions Table for Selected Role */}
//           <table className="fl-table">
//             <thead>
//               <tr>
//                 <th>Module</th>
//                 <th>View</th>
//                 <th>Add</th>
//                 <th>Edit</th>
//                 <th>Delete</th>
//                 <th>Generate</th>

//               </tr>
//             </thead>
//             <tbody>
//               {/* {Object.entries(permissions[selectedRole]).map(([page, perms]) => (
//                 <tr key={page}>
//                   <td>{page}</td>
//                   {Object.keys(perms).map((permType) => (
//                     <td key={permType}>
//                       <input
//                         type="checkbox"
//                         checked={perms[permType]}
//                         onChange={() => handleCheckboxChange(page, permType)}
//                       />
//                     </td>
//                   ))}
//                 </tr>
//               ))} */}
//               {Object.entries(permissions[selectedRole]).map(([page, perms]) => (
//     <tr key={page}>
//       <td>{page}</td>
//       {Object.keys(perms).map((permType) => (
//         <td key={permType}>
//           {permType === 'generate' ? (
//             // Only enable "Generate" checkbox for Users, Report, and Camera
//             <input
//               type="checkbox"
//               checked={perms[permType]}
//               disabled={!(page === 'Users' || page === 'Reports' || page === 'Camera')} // Disable for all pages except Users, Report, and Camera
//               onChange={() => handleCheckboxChange(page, permType)}
//             />
//           ) : (
//             // Render other checkboxes normally
//             <input
//               type="checkbox"
//               checked={perms[permType]}
//               onChange={() => handleCheckboxChange(page, permType)}
//             />
//           )}
//         </td>
//       ))}
//     </tr>
//   ))}
//             </tbody>
//           </table>

//           <div className="footerBtn flex justify-end px-5">
//             <button className="mt-4 submit-button bg-customBlue" type="submit">
//               Save
//             </button>
//             <Link to="/Users">
//               <button className="mt-4 back-button bg-slate-500" type="button">
//                 Back
//               </button>
//             </Link>
//           </div>
//         </form>
//       </div>

//       {showPopup && (
//         <div className="popup">
//           <div className="popup-content">
//             <h2>User Rights Edited Successfully</h2>
//             <button onClick={() => setShowPopup(false)}>Close</button>
//           </div>
//         </div>
//       )}
//     </>
//   );
// }

// export default UserRights;

import axios from "axios";
import React, { useEffect, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import "./UserRights.css";

function UserRights() {
  const apiUrl = localStorage.getItem("api");
  const url = `${apiUrl}users/`;

  const location = useLocation();
  const [testData] = useState(location.state.data);
  const [data, setData] = useState(null);

  const initialModule = testData.user_rights[0];
  // console.log(testData);

  const [selectedModule, setSelectedModule] = useState(initialModule.module);
  const [modulePermissions, setModulePermissions] = useState(initialModule);
  const [showPopup, setShowPopup] = useState(false);

  const handleModuleChange = (e) => {
    const moduleName = e.target.value;
    setSelectedModule(moduleName);
    const permissions = data.user_rights.find(
      (mod) => mod.module === moduleName
    );
    setModulePermissions(permissions);
  };

  // Change: Created a function to handle permission change when a checkbox is toggled
  const handlePermissionChange = (e, perm) => {
    const updatedPermissions = {
      ...modulePermissions,
      [perm]: e.target.checked,
    }; // Update the permission state
    setModulePermissions(updatedPermissions);
  };
  const fetchUserRights = () => {
    axios
      .get(url)
      .then((response) => {
        const matchedUser = response.data.find(
          (user) => user.username === testData.username
        );
        if (matchedUser) {
          setData(matchedUser);
          setModulePermissions(
            matchedUser.user_rights.find(
              (mod) => mod.module === initialModule.module
            ) || {}
          );
        }
      })
      .catch((err) => console.error("Error fetching data:", err));
  };
  useEffect(() => {
    fetchUserRights();
  }, [url, testData.username, initialModule.module]);


  const handleSave = () => {
    // Get the user rights with the updated module permissions
    const updatedUserRights = data.user_rights.map((mod) => {
      if (mod.module === selectedModule) {
        return modulePermissions; // Update permissions for the selected module
      }
      return mod; // Keep other modules unchanged
    });

    axios
      .put(url, {
        ...data,
        user_rights: updatedUserRights,
      })
      .then((response) => {
        fetchUserRights();
        console.log("User rights updated successfully:", response);
        setShowPopup(true); // Show confirmation popup
      })
      .catch((err) => console.error("Error updating user rights:", err));
    // setShowPopup(true);
  };
  console.log("modulePermissions", modulePermissions);

  return (
    <div className="userright_wrapper mx-auto my-2 p-6 bg-white rounded-lg shadow-lg relative">
      <h2 className="text-lg font-semibold text-gray-800 mb-4 ">
        {`Role: ${testData.role_name}`}
      </h2>

      {data ? (
        <>
          <div className="flex items-center gap-2 mb-4">
            <label className="text-gray-700 font-semibold">
              Select Module:
            </label>
            <select
              onChange={handleModuleChange}
              value={selectedModule}
              className="w-full max-w-xs p-2 border border-gray-300 rounded-md text-gray-800 focus:ring-2 focus:ring-blue-500"
            >
              {data.user_rights.map((mod, index) => (
                <option key={index} value={mod.module}>
                  {mod.module}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-y-auto max-h-60">
            <h3 className="font-semibold text-gray-800 mb-2 ">
              Permissions for {selectedModule}
            </h3>
            <ul className="flex flex-col items-start gap-2 px-2">
              {Object.entries(modulePermissions)
                .filter(([perm]) => {
                  if (selectedModule === "reports") {
                    return perm === "view" || perm === "generate";
                  }
                  return perm !== "generate" && perm !== "module";
                })
                .map(([perm, value], index) => (
                  <li key={index} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={value}
                      onChange={(e) => handlePermissionChange(e, perm)}
                      className="text-blue-500 h-5 w-5"
                    />
                    <label className="text-gray-700 font-medium capitalize">
                      {perm}
                    </label>
                  </li>
                ))}
            </ul>
          </div>
        </>
      ) : (
        <p className="text-center text-gray-500">No matching user found.</p>
      )}

      <div className="footerBtn flex justify-end gap-4">
        {/* {testData.role_name === "Administrator" && ( */}
        <button
          className="bg-blue-500 text-white py-2 px-6 rounded-md hover:bg-blue-600 transition duration-200"
          onClick={handleSave}
        >
          Save
        </button>
        {/* )} */}
        <Link to="/Users">
          <button className="bg-gray-500 text-white py-2 px-6 rounded-md hover:bg-gray-600 transition duration-200">
            Back
          </button>
        </Link>
      </div>

      {showPopup && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded-md shadow-lg">
            <h2 className="text-lg font-medium text-gray-800 mb-4">
              User Rights Edited Successfully
            </h2>
            <button
              onClick={() => setShowPopup(false)}
              className="bg-blue-500 text-white py-1 px-4 rounded-md hover:bg-blue-600 transition duration-200"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserRights;

// import axios from "axios";
// import React, { useEffect, useState } from "react";
// import { useLocation, Link } from "react-router-dom";

// function UserRights() {
//   const apiUrl = localStorage.getItem("api");
//   const url = apiUrl + "users/";
//   const location = useLocation();
//   const [testData] = useState(location.state.data);
//   const [data, setData] = useState(null);

//   const initialModule = testData.user_rights[0];
//   const [selectedModule, setSelectedModule] = useState(initialModule.module);
//   const [modulePermissions, setModulePermissions] = useState(initialModule);
//   const [showPopup, setShowPopup] = useState(false);

//   const handleModuleChange = (e) => {
//     const moduleName = e.target.value;
//     setSelectedModule(moduleName);
//     const permissions = data.user_rights.find(mod => mod.module === moduleName);
//     setModulePermissions(permissions);
//   };

//   useEffect(() => {
//     axios.get(url)
//       .then(response => {
//         console.log("testData", testData);
//         // console.log("Fetched Data:", response.data);

//         // Filter to find the specific user matching `testData.username`
//         const matchedUser = response.data.find(user => user.username === testData.username);
//         console.log("match user:", matchedUser);
//         if (matchedUser) {
//           setData(matchedUser); // Set the matched user data to state
//           setModulePermissions(matchedUser.user_rights.find(mod => mod.module === initialModule.module) || {});
//         } else {
//           console.log("No matching user found");
//         }
//       })
//       .catch(err => {
//         console.error("Error fetching data:", err);
//       });
//   }, [url, testData.username, initialModule.module]);

//   const handleSave = () => {
//     setShowPopup(true);
//   };

//   return (
//     <div className="max-w-lg mx-auto mt-10 p-8 bg-white rounded-lg shadow-lg">
//       <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">
//         {`Role Name: ${testData.role_name}`}
//       </h2>

//       {data ? (
//         <>
//           <div className="flex items-center gap-4 mb-6">
//             <label className="text-gray-700 font-medium">Select Module:</label>
//             <select
//               onChange={handleModuleChange}
//               value={selectedModule}
//               className="w-full max-w-xs p-2 border border-gray-300 rounded-md text-gray-800 focus:ring-2 focus:ring-blue-500"
//             >
//               {data.user_rights.map((mod, index) => (
//                 <option key={index} value={mod.module}>
//                   {mod.module}
//                 </option>
//               ))}
//             </select>
//           </div>

//           {modulePermissions && (
//   <div className="mt-6">
//     <h3 className="text-xl font-semibold text-gray-800 mb-4 text-center">
//       Permissions for {selectedModule}:
//     </h3>
//     <ul className="flex flex-wrap gap-4 justify-center">
//       {Object.entries(modulePermissions)
//         .filter(([perm]) => {
//           // If "Reports" module, only show "view" and "generate"
//           if (selectedModule === "reports") {
//             return perm === "view" || perm === "generate";
//           }
//           // For other modules, show all except "generate" and "module"
//           return perm !== "generate" && perm !== "module";
//         })
//         .map(([perm, value], index) => (
//           <li key={index} className="flex flex-col items-center space-x-2">
//             <input
//               type="checkbox"
//               checked={value}
//               readOnly
//               className="text-blue-500 h-5 w-5"
//             />
//             <label className="text-gray-700 font-medium">
//               {perm.charAt(0).toUpperCase() + perm.slice(1)}
//             </label>
//           </li>
//         ))}
//     </ul>
//   </div>
// )}

//         </>
//       ) : (
//         <p className="text-center text-gray-500">No matching user found.</p>
//       )}

//       <div className="footerBtn flex justify-end gap-4 mt-8 px-5">
//         {testData.role_name==="Administrator"?(<button
//           className="submit-button bg-blue-500 text-white py-2 px-6 rounded-md hover:bg-blue-600 transition duration-200"
//           onClick={handleSave}
//         >
//           Save
//         </button>):null}
//         <Link to="/Users">
//           <button className="back-button bg-gray-500 text-white py-2 px-6 rounded-md hover:bg-gray-600 transition duration-200">
//             Back
//           </button>
//         </Link>
//       </div>

//       {showPopup && (
//         <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
//           <div className="popup-content bg-white p-6 rounded-md shadow-lg">
//             <h2 className="text-lg font-medium text-gray-800 mb-4">User Rights Edited Successfully</h2>
//             <button
//               onClick={() => setShowPopup(false)}
//               className="bg-blue-500 text-white py-1 px-4 rounded-md hover:bg-blue-600 transition duration-200"
//             >
//               Close
//             </button>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// export default UserRights;
