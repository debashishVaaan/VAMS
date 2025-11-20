import React from "react";
import { useParams, useLocation } from "react-router-dom";
import "./UserRead.css";

function UserRead() {
  const { username } = useParams();
  const location = useLocation();
  const { data } = location.state;

  return (
    <div className="user-read-container">
      <h1 className="user-read-title">User Details for {username}</h1>
      <div className="user-details">
        <p>
          <strong>Full Name:</strong> {data.fullname}
        </p>
        <p>
          <strong>Username:</strong> {data.username}
        </p>
        <p>
          <strong>Role Name:</strong> {data.role_name}
        </p>
      </div>
    </div>
  );
}

export default UserRead;
