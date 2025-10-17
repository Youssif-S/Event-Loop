import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaTrash, FaEdit, FaArrowLeft, FaUsers, FaMapMarkerAlt, FaClock, FaSearch, FaFilter, FaClipboardList } from 'react-icons/fa';
import { getJson, API } from '../utils/api';

export default function EventsManage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [deletingEventId, setDeletingEventId] = useState(null);

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [events, searchTerm, typeFilter]);

  const applyFilters = () => {
    let filtered = [...events];
    
    // Apply search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(event => 
        (event.title && event.title.toLowerCase().includes(search)) ||
        (event.description && event.description.toLowerCase().includes(search)) ||
        (event.location && event.location.toLowerCase().includes(search))
      );
    }
    
    // Apply type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(event => event.type === typeFilter);
    }
    
    setFilteredEvents(filtered);
  };

  const loadEvents = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const result = await getJson('http://localhost:4000/api/events');
      
      if (result.status === 200) {
        setEvents(result.body || []);
      } else {
        setError('Failed to load events');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while loading events');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId, eventTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${eventTitle}"?\n\nNote: You can only delete events with no registered attendees.`)) {
      return;
    }

    setDeletingEventId(eventId);
    setError('');
    setSuccessMessage('');

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const response = await fetch(`http://localhost:4000/api/events/${eventId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      
      if (response.status === 200) {
        setSuccessMessage(`Event "${eventTitle}" deleted successfully!`);
        // Remove event from list
        setEvents(prevEvents => prevEvents.filter(e => e._id !== eventId));
        setTimeout(() => setSuccessMessage(''), 3000);
      } else if (response.status === 400) {
        setError(data.message || 'Cannot delete event with registered attendees');
      } else if (response.status === 401 || response.status === 403) {
        setError('Unauthorized. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(data.message || 'Failed to delete event');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while deleting event');
    } finally {
      setDeletingEventId(null);
    }
  };

  const getEventTypeBadge = (type) => {
    const colors = {
      bazaar: 'bg-purple-100 text-purple-800',
      trip: 'bg-blue-100 text-blue-800',
      workshop: 'bg-green-100 text-green-800',
      conference: 'bg-red-100 text-red-800',
      booth: 'bg-yellow-100 text-yellow-800',
      other: 'bg-gray-100 text-gray-800',
    };
    return colors[type] || colors.other;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isEventPast = (startAt) => {
    return new Date(startAt) < new Date();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-primary"></div>
          <p className="mt-4 text-gray-600">Loading events...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="btn btn-ghost gap-2 mb-4"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold text-gray-900">Event Management</h1>
          <p className="text-lg text-gray-600 mt-2">
            View, edit, and delete events
          </p>
        </div>

        {/* Messages */}
        {error && (
          <div className="alert alert-error shadow-lg mb-6 animate-pulse">
            <div>
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="alert alert-success shadow-lg mb-6">
            <div>
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{successMessage}</span>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <FaFilter className="text-primary" />
            <h2 className="text-xl font-semibold">Filters & Search</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Search</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by title, description, or location..."
                  className="input input-bordered w-full pr-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            {/* Type Filter */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Event Type</span>
              </label>
              <select
                className="select select-bordered w-full"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="bazaar">Bazaar</option>
                <option value="trip">Trip</option>
                <option value="workshop">Workshop</option>
                <option value="conference">Conference</option>
                <option value="booth">Booth</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          {/* Results count */}
          <div className="mt-4 text-sm text-gray-600">
            Showing {filteredEvents.length} of {events.length} events
          </div>
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <FaCalendarAlt className="mx-auto text-6xl text-gray-300 mb-4" />
            <h3 className="text-2xl font-semibold text-gray-600 mb-2">No Events Found</h3>
            <p className="text-gray-500">
              {events.length === 0 
                ? 'No events have been created yet.' 
                : 'No events match the current filters.'}
            </p>
            <button
              onClick={() => navigate('/events/create')}
              className="btn btn-primary mt-6"
            >
              Create New Event
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => (
              <div key={event._id} className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden">
                {/* Event Header */}
                <div className={`p-4 ${isEventPast(event.startAt) ? 'bg-gray-100' : 'bg-gradient-to-r from-blue-500 to-purple-500'}`}>
                  <div className="flex items-start justify-between">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getEventTypeBadge(event.type)}`}>
                      {event.type}
                    </span>
                    {isEventPast(event.startAt) && (
                      <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-300 text-gray-700">
                        Past
                      </span>
                    )}
                  </div>
                </div>

                {/* Event Body */}
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2">
                    {event.title}
                  </h3>
                  
                  {event.description && (
                    <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                      {event.description}
                    </p>
                  )}

                  <div className="space-y-2 mb-4">
                    {event.location && (
                      <div className="flex items-center text-sm text-gray-500">
                        <FaMapMarkerAlt className="mr-2 text-primary" />
                        {event.location}
                      </div>
                    )}
                    
                    <div className="flex items-center text-sm text-gray-500">
                      <FaClock className="mr-2 text-primary" />
                      {formatDate(event.startAt)}
                    </div>

                    {event.attendees && (
                      <div className="flex items-center text-sm text-gray-500">
                        <FaUsers className="mr-2 text-primary" />
                        {event.type === 'trip' && event.capacity ? (
                          <span>
                            {event.attendees.length}/{event.capacity} spots filled
                            {event.attendees.length >= event.capacity && 
                              <span className="ml-2 badge badge-error badge-sm">FULL</span>
                            }
                          </span>
                        ) : (
                          <span>{event.attendees.length} {event.attendees.length === 1 ? 'attendee' : 'attendees'}</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => navigate(`/events/${event._id}/edit`)}
                      className="btn btn-sm btn-outline btn-primary flex-1"
                    >
                      <FaEdit className="mr-1" /> Edit
                    </button>
                    
                    <button
                      onClick={() => handleDeleteEvent(event._id, event.title)}
                      disabled={deletingEventId === event._id}
                      className="btn btn-sm btn-outline btn-error flex-1"
                    >
                      {deletingEventId === event._id ? (
                        <span className="loading loading-spinner loading-sm"></span>
                      ) : (
                        <>
                          <FaTrash className="mr-1" /> Delete
                        </>
                      )}
                    </button>
                  </div>

                  {/* Bazaar Applications Link */}
                  {event.type === 'bazaar' && (
                    <button
                      onClick={() => navigate(`/admin/bazaar/${event._id}/applications`)}
                      className="btn btn-sm btn-outline btn-info w-full mt-2"
                    >
                      <FaClipboardList className="mr-1" /> View Applications
                    </button>
                  )}

                  {event.attendees && event.attendees.length > 0 && (
                    <p className="text-xs text-orange-600 mt-2 text-center">
                      ⚠️ Has {event.attendees.length} attendee(s) - Cannot delete
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Summary */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-gray-900">{events.length}</div>
            <div className="text-gray-600">Total Events</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-blue-600">
              {events.filter(e => new Date(e.startAt) > new Date()).length}
            </div>
            <div className="text-gray-600">Upcoming Events</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-gray-600">
              {events.filter(e => new Date(e.startAt) <= new Date()).length}
            </div>
            <div className="text-gray-600">Past Events</div>
          </div>
        </div>
      </div>
    </div>
  );
}