import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const NotFound = () => {
  const location=useLocation()
  const navigate = useNavigate();

  const message = location.state?.message || "Oops! The page you're looking for doesn't exist.";
  const goHome = () => {
    navigate('/');
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="text-center">
        <h1 className="text-9xl font-bold text-red-500">404</h1>
        <p className="text-xl text-gray-700 mt-4">Page Not Found !</p>
        <button
          onClick={goHome}
          className="mt-6 px-6 py-3 bg-red-500 text-white font-semibold rounded-md shadow-md hover:bg-red-600 transition duration-300"
        >
          Go Back Home
        </button>
      </div>
    </div>
  );
};

export default NotFound;
