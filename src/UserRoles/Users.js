import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { usePermission } from "../PermissionContext";


import {
  faLock,
  faPencilSquare,
  faPlus,
  faTrash,
  faEye,
} from "@fortawesome/free-solid-svg-icons";
import { HiUsers } from "react-icons/hi";
import "../VidsMap/paginationvidslist.css";
import "./Users.css";
import { usePagination, DOTS } from "../VidsMap/usePagination";
import { ToastContainer, toast } from "react-toastify"; // Import Toast components
import "react-toastify/dist/ReactToastify.css";
import { logActivity } from "../logActivity";

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};

function Users() {

  const { hasPermission } = usePermission();
  const [tableData, setData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const apiUrl = localStorage.getItem("api");
  const navigate = useNavigate();



  const getData = async () => {
    try {
      const { data } = await axios.get(apiUrl + "users/");
      data.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      setData(data);
    } catch (e) {
      console.log(e);
    }
  };

  useEffect(() => {
    getData();
  }, []);


  const handleNewUserClick = () => {

    navigate("/NewUser");

  };
  const handleEditClick = (moduleName, activityName) => {
    if (!hasPermission(moduleName, activityName)) {
      toast.error(`You do not have permission for ${activityName} in ${moduleName}`);
      return;
    }
  };

  const handleDeleteClick = (data) => {

    if (!hasPermission("user", "delete")) {
      toast.error(`You do not have permission for delete user`);
      return;
    }

    const confirmMessage = "Are you sure you want to delete?";
    if (window.confirm(confirmMessage)) {
      const del = {
        username: data.username,
      };
      axios
        .delete(apiUrl + "users/", { data: del })
        .then((response) => {
          if (response.status === 200) {
            setData((x) =>
              x.filter((item) => item.username !== data.username)
            );
            logActivity(`User deleted: Username (${data.username})`);
          }
        })
        .catch((err) => {
          console.log(err);
        });
    }
  };

  // paggination Logic.............................................
  const totalCount = tableData.length;
  const paginationRange = usePagination({
    totalCount,
    pageSize: itemsPerPage,
    currentPage,
    siblingCount: 1,
  });

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = tableData.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <>
      <ToastContainer />
      <div className="users-page">
        <header className="bg-white shadow">
          <div className="max-full mx-auto py-1 px-5">
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <HiUsers className="inline" />
              Users
            </h1>
          </div>
        </header>

        <div className="users-page-table-wrapper">
          <div className="users-page-newuser">
            {/* <Link to="/NewUser"> */}
            <button
              className="users-page-newuser-button "
              onClick={handleNewUserClick}
              disabled={!hasPermission("user", "add")}
            >
              <FontAwesomeIcon icon={faPlus} /> New User
            </button>
            {/* </Link> */}
          </div>

          {/* Table layout for screens larger than 768px */}
          <table className="users-page-fl-table w-full hidden md:table">
            <thead>
              <tr>
                <th className="p-2">S.N</th>
                <th className="p-2">Full Name</th>
                <th className="p-2">User Name</th>
                <th className="p-2">Role name</th>
                {/* <th className="p-2">Created At</th> */}
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.map((data, index) => (
                <tr className="users-page-trtable" key={index}>
                  <td>{indexOfFirstItem + index + 1}</td>
                  <td>{data.fullname}</td>
                  <td>{data.username}</td>
                  <td>{data.role_name}</td>
                  {/* <td>{formatDate(data.created_at)}</td> */}
                  <td>
                    <div className="tooltip-wrapper">
                      <Link
                        className="users-page-edit-td"
                        // to="/Usersedit"
                        to={!hasPermission("user", "edit") ? "#" : "/Usersedit"}
                        state={{ data }}
                        onClick={() => handleEditClick("user", "edit")}
                      >
                        <FontAwesomeIcon icon={faPencilSquare} />
                        <span className="tooltip-text">Edit</span>
                      </Link>
                    </div>
                    <div className="tooltip-wrapper">
                      <button
                        className="users-page-edit-td-delete"

                        onClick={() => handleDeleteClick(data)}

                      >
                        <FontAwesomeIcon icon={faTrash} />
                        <span className="tooltip-text">Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Card layout for screens smaller than 769px */}
          {/* <div className="md:hidden">
            {currentItems.map((data, index) => (
              <div
                key={index}
                className="bg-white shadow-md p-4 mb-4 border rounded-lg"
              >
                <p className="font-bold text-gray-700 before:content-['S.N:'] before:font-bold before:text-gray-600">
                  <span className="font-normal">
                    {indexOfFirstItem + index + 1}
                  </span>
                </p>
                <p className="font-bold text-gray-700 before:content-['Full Name:'] before:font-bold before:text-gray-600">
                  Full Name:
                  <span className="font-normal">{data.fullname}</span>
                </p>
                <p className="font-bold text-gray-700 before:content-['User Name:'] before:font-bold before:text-gray-600">
                  User Name:
                  <span className="font-normal">{data.username}</span>
                </p>
                <p className="font-bold text-gray-700 before:content-['Role Name:'] before:font-bold before:text-gray-600">
                  Role Name:
                  <span className="font-normal">{data.role_name}</span>
                </p>
                <p className="font-bold text-gray-700 before:content-['Created At:'] before:font-bold before:text-gray-600">
                  Created At:
                  <span className="font-normal">
                    {formatDate(data.created_at)}
                  </span>
                </p>
                <div className="mt-2">
                  <div className="tooltip-wrapper inline-block">
                    <Link
                      className="users-page-edit-td"
                      to="/Usersedit"
                      state={{ data }}
                    >
                      <FontAwesomeIcon icon={faPencilSquare} />
                      <span className="tooltip-text">Edit</span>
                    </Link>
                  </div>
                  <div className="tooltip-wrapper inline-block ml-2">
                    <button
                      className="users-page-edit-td-delete"
                      onClick={() => testAlert(data)}
                    >
                      <FontAwesomeIcon icon={faTrash} />
                      <span className="tooltip-text">Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div> */}
          <div className="md:hidden">
            {/* style={{ height: "58vh" }} */}
            {currentItems.map((data, index) => (
              <div
                key={index}
                className="bg-white shadow-md p-4 mb-4 border rounded-lg user-card"
              >
                <div className="user-card-item">
                  <span className="data-label">S.N:</span>
                  <span>{indexOfFirstItem + index + 1}</span>
                </div>
                <div className="user-card-item">
                  <span className="data-label">Full Name:</span>
                  <span>{data.fullname}</span>
                </div>
                <div className="user-card-item">
                  <span className="data-label">User Name:</span>
                  <span>{data.username}</span>
                </div>
                <div className="user-card-item">
                  <span className="data-label">Role Name:</span>
                  <span>{data.role_name}</span>
                </div>
                <div className="user-card-item">
                  <span className="data-label">Created At:</span>
                  <span>{formatDate(data.created_at)}</span>
                </div>
                <div className="user-card-item actions">
                  <div className="tooltip-wrapper inline-block">
                    <Link
                      className="users-page-edit-td"
                      to={!hasPermission("user", "edit") ? "#" : "/Usersedit"}
                      state={{ data }}
                      onClick={() => handleEditClick("user", "edit")}
                    >
                      <FontAwesomeIcon icon={faPencilSquare} />
                      <span className="tooltip-text">Edit</span>
                    </Link>
                  </div>
                  <div className="tooltip-wrapper inline-block ml-2">
                    <button
                      className="users-page-edit-td-delete"
                      onClick={() => handleDeleteClick(data)}
                    >
                      <FontAwesomeIcon icon={faTrash} />
                      <span className="tooltip-text">Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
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
      </div>
    </>
  );
}

export default Users;
