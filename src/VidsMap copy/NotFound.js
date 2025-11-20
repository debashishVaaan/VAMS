import React from 'react';
import { Link } from 'react-router-dom';
import './NotFound.css'; // Import the CSS file

function NotFound() {
  return (
    <div className="not-found-container">
      <div className="not-found-content">
        <h1 className="not-found-heading">404</h1>
        <p className="not-found-text">Oops! The page you're looking for doesn't exist.</p>
        <Link to="/" className="not-found-link">
          Go Back Home
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
