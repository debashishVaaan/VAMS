import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { usePagination, DOTS } from "../../VidsMap/usePagination";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { AiOutlineVideoCameraAdd } from "react-icons/ai";
import {
  faLock,
  faPencilSquare,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import Navbar from "../../Components/Navbar";
import "../../UserRoles/Users.css";

function GroupsList() {
  const [tableData, setData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [deletedUpdate, setDeletedUpdate] = useState("");
  const apiUrl = localStorage.getItem("api");

  const navigate = useNavigate();

  // fetching all device data
  const getData = async () => {
    try {
      const { data } = await axios.get(apiUrl + `camera_group_list/`);
      setData(data);
      console.log(data);
    } catch (e) {
      console.log(e);
    }
  };
  useEffect(() => {
    getData();
  }, []);

  //  deleting device function by storing deleting device data into del
  const deleteUser = (data) => {
    // console.log(data);
    const del = {
      group_name: data.group_name,
    };
    const confirmMessage = "Are you sure you want to delete?";
    if (window.confirm(confirmMessage)) {
      axios
        .delete(apiUrl + `camera_group_delete/`, { data: data })
        .then((response) => {
          setDeletedUpdate("Deleted");
          if (response.status === "200") {
            setData((prevData) => {
              return prevData.filter(
                (item) => item.group_name !== data.group_name
              );
            });
          }
        })
        .catch((err) => {
          console.log(err);
        });
    }
  };
  const handleNewGroup = () => {
    navigate("/AddGroup");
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
      <Navbar />
      <header className="bg-white shadow">
        <div className="max-full mx-auto py-1 px-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <AiOutlineVideoCameraAdd className="inline text-xl" />
            Camera Groups
          </h1>
        </div>
      </header>
      <div className="users-page-table-wrapper">
        <div className="users-page-newuser">
          {/* <Link to="/NewUser"> */}
          <button
            className="users-page-newuser-button "
            onClick={handleNewGroup}
          >
            {/* <FontAwesomeIcon icon={faPlus} /> */}
            New User
          </button>
          {/* </Link> */}
        </div>
        {/* <div className='below-nav-users'>VIDS LIST</div> */}
        <table className="fl-table">
          <thead>
            <tr>
              <th>S.N</th>
              <th>Group Name</th>
              <th>Cameras List</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tableData.map((data, index) => {
              // console.log("data", data);
              if (data.group_name)
                return (
                  <tr className="trtable" key={index}>
                    <td>{index}</td>
                    <td>{data.group_name}</td>
                    <td className="text-ellipsis">
                      {data.camera_groups.map((device) => {
                        return device.device_name + ", ";
                      })}
                    </td>
                    <td>
                      <Link
                        className="edit-td"
                        to="/groupEdit"
                        state={{ data }}
                      >
                        <FontAwesomeIcon
                          icon={faPencilSquare}
                          size="1px"
                          color="#31708f"
                        />{" "}
                      </Link>

                      <button
                        className="edit-td-delete"
                        onClick={() => {
                          deleteUser(data);
                        }}
                      >
                        <FontAwesomeIcon
                          icon={faTrash}
                          size="1px"
                          color="#31708f"
                        />{" "}
                      </button>
                    </td>
                  </tr>
                );
            })}
          </tbody>
        </table>

        {/* <div className="newuser">
                 <Link to="/EnterVids">
                   <button className="newuser-button "><FontAwesomeIcon icon={faPlus} size="1px" color="white" />Enter Vids</button>
                 </Link>
               </div> */}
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
    </>
  );
}

export default GroupsList;
