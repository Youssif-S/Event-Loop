import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaUsers, FaCalendarAlt, FaChartBar, FaFileDownload, FaSearch, FaFilter } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

export default function EventsAttendeeReport() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    
    if (!token) {
      navigate('/login');
      return;
    }

    fetch(`${API_BASE}/events`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.status === 401) {
        navigate('/login');
        return null;
      }
      if (!res.ok) throw new Error('Failed to fetch events');
      return res.json();
    })
    .then(data => {
      if (data) {
        setEvents(Array.isArray(data) ? data : []);
      }
      setLoading(false);
    })
    .catch(err => {
      console.error('Error loading events:', err);
      setError(err.message);
      setLoading(false);
    });
  }, [navigate]);

  const getAttendeeCount = (event) => {
    if (!event) return 0;
    return event.registeredUsers?.length || event.attendees?.length || event.attendeeDetails?.length || 0;
  };

  const filteredEvents = events.filter(event => {
    if (!event) return false;
    
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      const title = (event.title || '').toLowerCase();
      const desc = (event.description || '').toLowerCase();
      const loc = (event.location || '').toLowerCase();
      if (!title.includes(search) && !desc.includes(search) && !loc.includes(search)) {
        return false;
      }
    }
    
    if (typeFilter !== 'all' && event.type !== typeFilter) {
      return false;
    }
    
    if (dateFrom || dateTo) {
      const eventDate = event.startAt ? new Date(event.startAt) : null;
      if (!eventDate) return false;
      if (dateFrom && eventDate < new Date(dateFrom)) return false;
      if (dateTo && eventDate > new Date(dateTo)) return false;
    }
    
    return true;
  });

  const totalAttendees = filteredEvents.reduce((sum, event) => sum + getAttendeeCount(event), 0);
  const totalEvents = filteredEvents.length;
  const avgAttendees = totalEvents > 0 ? (totalAttendees / totalEvents).toFixed(1) : 0;

  const attendeesByType = filteredEvents.reduce((acc, event) => {
    const type = event.type || 'other';
    if (!acc[type]) {
      acc[type] = { count: 0, attendees: 0 };
    }
    acc[type].count++;
    acc[type].attendees += getAttendeeCount(event);
    return acc;
  }, {});

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'N/A';
    }
  };

  const exportToCSV = () => {
    const headers = ['Event Name', 'Event Type', 'Date', 'Location', 'Total Attendees', 'Capacity'];
    const rows = filteredEvents.map(event => {
      const attendeeCount = getAttendeeCount(event);
      return [
        event.title || 'N/A',
        event.type || 'N/A',
        formatDate(event.startAt),
        event.location || 'N/A',
        attendeeCount,
        event.capacity || 'No Limit'
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendee-report-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-primary"></span>
          <p className="mt-4 text-gray-600 font-medium">Loading attendee data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header - Updated to match Revenue Analytics style */}
      <div style={{
        background: "#ffffff",
        boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
        borderBottom: "3px solid #3b82f6",
        padding: "0",
      }}>
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div style={{
                background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                borderRadius: "16px",
                padding: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}>
                <FaChartBar style={{ fontSize: "40px", color: "#ffffff" }} />
              </div>
              <div>
                <h1 style={{
                  fontSize: "32px",
                  fontWeight: "700",
                  color: "#2563eb",
                  margin: "0",
                  lineHeight: "1.2",
                  letterSpacing: "-0.5px",
                }}>
                  Attendee Analytics
                </h1>
                <p style={{
                  fontSize: "16px",
                  fontWeight: "500",
                  color: "#3b82f6",
                  margin: "4px 0 0 0",
                  lineHeight: "1.4",
                }}>
                  Comprehensive attendance insights across all events
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                const token = localStorage.getItem('token') || sessionStorage.getItem('token');
                if (token) {
                  try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    const role = payload.role;
                    if (role === 'admin') {
                      navigate('/admin/dashboard');
                    } else if (role === 'event_office') {
                      navigate('/events-office/dashboard');
                    } else {
                      navigate('/dashboard');
                    }
                  } catch (err) {
                    navigate('/dashboard');
                  }
                } else {
                  navigate('/dashboard');
                }
              }}
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                border: "none",
                boxShadow: "0 2px 8px rgba(59, 130, 246, 0.3)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.2s ease",
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = "scale(1.05)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.boxShadow = "0 2px 8px rgba(59, 130, 246, 0.3)";
              }}
              title="Back to Dashboard"
            >
              <FaArrowLeft style={{ fontSize: "24px", color: "#ffffff" }} />
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Error Alert */}
        {error && (
          <div className="alert alert-error shadow-lg mb-6 animate-pulse">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Summary Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-blue-500 transform hover:scale-105 transition-transform duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Total Events</p>
                <p className="text-5xl font-bold text-blue-600">{totalEvents}</p>
                <p className="text-xs text-gray-500 mt-2">Across all categories</p>
              </div>
              <div className="bg-blue-100 rounded-full p-4">
                <FaCalendarAlt className="text-4xl text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-green-500 transform hover:scale-105 transition-transform duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Total Attendees</p>
                <p className="text-5xl font-bold text-green-600">{totalAttendees}</p>
                <p className="text-xs text-gray-500 mt-2">Registered participants</p>
              </div>
              <div className="bg-green-100 rounded-full p-4">
                <FaUsers className="text-4xl text-green-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-purple-500 transform hover:scale-105 transition-transform duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Average per Event</p>
                <p className="text-5xl font-bold text-purple-600">{avgAttendees}</p>
                <p className="text-xs text-gray-500 mt-2">Mean attendance rate</p>
              </div>
              <div className="bg-purple-100 rounded-full p-4">
                <FaChartBar className="text-4xl text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Breakdown by Event Type */}
        {Object.keys(attendeesByType).length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded-lg">
                📊 Breakdown by Type
              </span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(attendeesByType).map(([type, data]) => (
                <div key={type} className="bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-200 rounded-xl p-5 hover:shadow-lg transition-shadow duration-300">
                  <div className="flex justify-between items-start mb-3">
                    <span className="font-bold capitalize text-xl text-gray-800">{type}</span>
                    <span className="badge badge-primary badge-lg">{data.count} events</span>
                  </div>
                  <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
                    {data.attendees}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">Total Attendees</div>
                  <div className="bg-white rounded-lg px-3 py-2">
                    <div className="text-xs text-gray-500">Average</div>
                    <div className="text-lg font-semibold text-indigo-600">
                      {(data.attendees / data.count).toFixed(1)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
          <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <FaFilter className="text-blue-600" /> 
              <span>Filters</span>
            </h2>
            <button 
              className="btn btn-primary gap-2 shadow-lg hover:shadow-xl"
              onClick={exportToCSV}
            >
              <FaFileDownload /> Export to CSV
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold text-gray-700 flex items-center gap-2">
                  <FaSearch className="text-blue-600" /> Filter by Event Name
                </span>
              </label>
              <input
                type="text"
                placeholder="Search events by name..."
                className="input input-bordered focus:input-primary"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold text-gray-700">Filter by Event Type</span>
              </label>
              <select
                className="select select-bordered focus:select-primary"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="bazaar">🏪 Bazaar</option>
                <option value="conference">🎤 Conference</option>
                <option value="trip">✈️ Trip</option>
                <option value="workshop">🔧 Workshop</option>
                <option value="seminar">📚 Seminar</option>
                <option value="Gym">💪 Gym</option>
                <option value="other">📌 Other</option>
              </select>
            </div>
            
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold text-gray-700">Filter by Date (From)</span>
              </label>
              <input
                type="date"
                className="input input-bordered focus:input-primary"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold text-gray-700">Filter by Date (To)</span>
              </label>
              <input
                type="date"
                className="input input-bordered focus:input-primary"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-3 mt-6 items-center justify-between">
            <button 
              className="btn btn-outline btn-sm gap-2"
              onClick={() => {
                setSearchTerm('');
                setTypeFilter('all');
                setDateFrom('');
                setDateTo('');
              }}
            >
              ✕ Clear All Filters
            </button>
            <div className="badge badge-lg badge-info gap-2">
              📊 Showing {filteredEvents.length} of {events.length} events
            </div>
          </div>
        </div>

        {/* Events Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
            <h2 className="text-2xl font-bold text-white">📋 Detailed Event List</h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="text-left font-bold text-gray-700">Event Name</th>
                  <th className="text-center font-bold text-gray-700">Type</th>
                  <th className="text-center font-bold text-gray-700">Date</th>
                  <th className="text-center font-bold text-gray-700">Location</th>
                  <th className="text-center font-bold text-gray-700">Total Attendees</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-12">
                      <div className="flex flex-col items-center gap-3">
                        <FaCalendarAlt className="text-6xl text-gray-300" />
                        <p className="text-xl text-gray-500 font-medium">No events match your filters</p>
                        <p className="text-sm text-gray-400">Try adjusting your search criteria</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((event, index) => (
                    <tr key={event._id || index} className="hover:bg-blue-50 transition-colors duration-200">
                      <td className="font-semibold text-gray-800">{event.title || 'Untitled'}</td>
                      <td className="text-center">
                        <span className="badge badge-primary badge-lg capitalize">
                          {event.type || 'N/A'}
                        </span>
                      </td>
                      <td className="text-center text-sm text-gray-600">{formatDate(event.startAt)}</td>
                      <td className="text-center text-sm text-gray-600">{event.location || 'N/A'}</td>
                      <td className="text-center">
                        <div className="flex items-center justify-center">
                          <span className="bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold text-xl px-4 py-2 rounded-full shadow-lg">
                            {getAttendeeCount(event)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
