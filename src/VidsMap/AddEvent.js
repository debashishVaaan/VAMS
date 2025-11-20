import React, { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { MdAssignmentAdd } from "react-icons/md";

function AddEvent() {
  const apiUrl = localStorage.getItem('api');
  const url = apiUrl + 'events/';
  const navigate = useNavigate();
  
  const [eventName, setEventName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [eventImage, setEventImage] = useState(null); // Add state for image

  // Function to handle form submission
  function addEvent(e) {
    e.preventDefault();
    if (!eventName || !description || !category || !eventImage) {
      alert('Please fill in all required fields and upload an image.');
      return;
    }

    // Use FormData to handle file uploads
    const formData = new FormData();
    formData.append('event_name', eventName);
    formData.append('description', description);
    formData.append('category', category);
    formData.append('event_image', eventImage); // Append the image

    // API call to add the event
    axios.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
      .then(response => {
        console.log(response);
        if (response.status === 201 || response.status === 200) {
          alert('Event created successfully');
          navigate('/EventsList'); // Navigate to event list page after success
        }
      })
      .catch(err => {
        console.error(err);
        alert('Failed to create event');
      });
  }

  return (
    <>
      <Navbar />
      <div>
        <header className="bg-white shadow">
      <div className="max-full mx-auto py-1 px-5">
      
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
        <MdAssignmentAdd className='inline' />
         Add Event
        </h1>
      </div>
    </header>
       <form className="max-w-3xl mx-auto bg-white shadow-md rounded px-10 pt-4 pb-6 mt-2 h-auto md:h-auto lg:h-auto overflow-auto" onSubmit={addEvent}>
  <div className="mb-4">
    <label className="block text-gray-700 text-sm font-bold mb-1">Event Name</label>
    <input 
      className="shadow appearance-none border rounded w-full py-1.5 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" 
      type="text" 
      value={eventName} 
      onChange={(e) => setEventName(e.target.value)} 
      required 
    />
  </div>

  <div className="mb-4">
    <label className="block text-gray-700 text-sm font-bold mb-1">Description</label>
    <input 
      className="shadow appearance-none border rounded w-full py-1.5 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" 
      type="text" 
      value={description} 
      onChange={(e) => setDescription(e.target.value)} 
      required 
    />
  </div>

  <div className="mb-4">
    <label className="block text-gray-700 text-sm font-bold mb-1">Category</label>
    <textarea 
      className="shadow appearance-none border rounded w-full py-1.5 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" 
      value={category} 
      onChange={(e) => setCategory(e.target.value)} 
      required 
      rows="1"
    />
  </div>

  <div className="mb-5">
    <label className="block text-gray-700 text-sm font-bold mb-1">Event Image</label>
    <input 
      className="shadow appearance-none border rounded w-full py-1.5 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" 
      type="file" 
      accept="image/*" 
      onChange={(e) => setEventImage(e.target.files[0])} 
      required
    />
  </div>

  <div className="flex items-center justify-start gap-3">
    <button 
      className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-1.5 px-4 rounded focus:outline-none focus:shadow-outline" 
      type="submit"
    >
      Submit
    </button>

    <Link to="/EventsList">
      <button 
        className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-1.5 px-4 rounded focus:outline-none focus:shadow-outline" 
        type="button"
      >
        Back
      </button>
    </Link>
  </div>
</form>

      </div>
    </>
  );
}

export default AddEvent;
