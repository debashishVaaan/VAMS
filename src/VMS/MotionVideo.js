import React, { useState, useEffect } from "react";
import axios from "axios";
import Navbar from "../Components/Navbar";
import "../VidsMap/VidsList.css";

export default function MotionVideoRefactored() {
  const [allEvents, setAllEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [eventTypeFilter, setEventTypeFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(false);

  const apiVIDS = localStorage.getItem("api_vids") || "http://192.168.11.161:8080/vids";
  const apiMotion = localStorage.getItem("api_motion") || "http://192.168.11.161:8080/motion_detection";

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch from both APIs
        const [vidsRes, motionRes] = await Promise.all([
          axios.get(apiVIDS),
          axios.get(apiMotion),
        ]);

        // Normalize VIDS data
        const vidsData = (vidsRes.data || []).map((item) => ({
          id: item.id,
          reference_no: item.ReferenceNo,
          timestamp: item.EventDate,
          image_url: item.PlateImageURL || item.EventImageUrl?.split(";")[0],
          video_url: item.EventUrl,
          event_value: item.EventValue,
          event_source: "VIDS",
        }));

        // Normalize Motion Detection data
        const motionData = (motionRes.data || []).map((item) => ({
          id: item.id,
          reference_no: item.reference_no,
          timestamp: item.timestamp,
          image_url: item.image_url,
          video_url: item.full_video_url || item.short_video_url,
          event_value: "Motion",
          event_source: "Motion",
        }));

        // Merge and sort all events
        const merged = [...vidsData, ...motionData].sort(
          (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
        );

        setAllEvents(merged);
        setFilteredEvents(merged);
      } catch (error) {
        console.error("Error fetching events:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [apiVIDS, apiMotion]);

  // Apply filters
  useEffect(() => {
    let filtered = [...allEvents];

    if (eventTypeFilter !== "All") {
      filtered = filtered.filter(
        (item) => item.event_source === eventTypeFilter
      );
    }

    if (dateFrom) {
      filtered = filtered.filter(
        (item) => new Date(item.timestamp) >= new Date(dateFrom)
      );
    }

    if (dateTo) {
      filtered = filtered.filter(
        (item) => new Date(item.timestamp) <= new Date(dateTo)
      );
    }

    setFilteredEvents(filtered);
  }, [eventTypeFilter, dateFrom, dateTo, allEvents]);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-700 text-white p-6">
        <h2 className="text-xl font-semibold mb-4">Unified Event Viewer</h2>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-gray-800 p-4 rounded-lg mb-6">
          <div>
            <label className="block text-sm mb-1">Event Type</label>
            <select
              value={eventTypeFilter}
              onChange={(e) => setEventTypeFilter(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 p-2 rounded"
            >
              <option value="All">All</option>
              <option value="VIDS">VIDS Events</option>
              <option value="Motion">Motion Events</option>
            </select>
          </div>

          <div>
            <label className="block text-sm mb-1">From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 p-2 rounded"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 p-2 rounded"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setEventTypeFilter("All");
                setDateFrom("");
                setDateTo("");
                setFilteredEvents(allEvents);
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 p-2 rounded"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Data Table */}
        {loading ? (
          <div className="text-center ">Loading events...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center ">No events found.</div>
        ) : (
          <div className="max-h-screen overflow-auto text-black">
            <table className="w-full max-h-screen overflow-x-auto text-sm  border border-gray-700 vids-page-fl-table">
              <thead className="bg-gray-800 sticky top-0 z-10">
                <tr className="vids-page-trtable">
                  <th className="p-2 border border-gray-700">ID</th>
                  <th className="p-2 border border-gray-700">Reference No</th>
                  <th className="p-2 border border-gray-700">Timestamp</th>
                  <th className="p-2 border border-gray-700">Event Value</th>
                  <th className="p-2 border border-gray-700">Image</th>
                  <th className="p-2 border border-gray-700">Video</th>
                  <th className="p-2 border border-gray-700">Source</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((event) => (
                  <tr key={`${event.event_source}-${event.id}`} className="hover:bg-gray-700">
                    <td className="p-2 border border-gray-700">{event.id}</td>
                    <td className="p-2 border border-gray-700">{event.reference_no}</td>
                    <td className="p-2 border border-gray-700">
                      {event.timestamp}
                    </td>
                    <td className="p-2 border border-gray-700">
                      {event.event_value}
                    </td>
                    <td className="p-2 border border-gray-700 text-center">
                      {event.image_url ? (
                        <a
                          href={event.image_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:underline"
                        >
                          View
                        </a>
                      ) : (
                        "N/A"
                      )}
                    </td>
                    <td className="p-2 border border-gray-700 text-center">
                      {event.video_url ? (
                        <a
                          href={event.video_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:underline"
                        >
                          Watch
                        </a>
                      ) : (
                        "N/A"
                      )}
                    </td>
                    <td className="p-2 border border-gray-700 text-center">
                      {event.event_source}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
