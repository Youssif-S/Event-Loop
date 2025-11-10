import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaTrash, FaEdit, FaArrowLeft, FaUsers, FaMapMarkerAlt, FaClock, FaSearch, FaFilter, FaClipboardList, FaLock } from 'react-icons/fa';
import { getJson, API } from '../utils/api';
import NotificationBell from '../components/NotificationBell';

export default function EventsOfficeEvents() {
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

  const isEventPast = (startDate) => {
    return new Date(startDate) <= new Date();
  };

  const canEditEvent = (event) => {
    return !isEventPast(event.startAt);
  };

  const canDeleteEvent = (event) => {
    return (!event.attendees || event.attendees.length === 0);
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
      setError('Error deleting event: ' + err.message);
    } finally {
      setDeletingEventId(null);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEventTypeBadge = (type) => {
    const badges = {
      bazaar: 'bg-purple-100 text-purple-700',
      trip: 'bg-blue-100 text-blue-700',
      conference: 'bg-indigo-100 text-indigo-700',
      workshop: 'bg-green-100 text-green-700',
      seminar: 'bg-yellow-100 text-yellow-700',
      other: 'bg-gray-100 text-gray-700'
    };
    return badges[type] || badges.other;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-green-50">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-green-50 to-emerald-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-600 to-green-600 text-white shadow-lg">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/events-office/dashboard')}
                className="btn btn-circle btn-outline hover:bg-white hover:text-teal-600 text-white border-white"
              >
                <FaArrowLeft />
              </button>
              <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                  <FaCalendarAlt /> Manage Events
                </h1>
                <p className="text-teal-100 mt-1">View and manage all campus events</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <NotificationBell />
              <button
                onClick={() => {
                  localStorage.removeItem('token');
                  sessionStorage.removeItem('token');
                  navigate('/login');
                }}
                className="btn btn-outline hover:bg-white hover:text-teal-600 text-white border-white"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Alert Messages */}
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <span>{error}</span>
          </div>
        )}
        
        {successMessage && (
          <div className="alert alert-success shadow-lg mb-6">
            <span>{successMessage}</span>
          </div>
        )}

        {/* Info Banner */}
        <div className="bg-gradient-to-r from-teal-500 to-green-500 rounded-2xl shadow-lg p-6 text-white mb-6">
          <div className="flex items-start gap-4">
            <div className="text-3xl">ℹ️</div>
            <div>
              <h3 className="font-bold text-lg mb-2">Events Office Permissions</h3>
              <ul className="space-y-1 text-teal-50">
                <li>✓ You can edit events that <strong>haven't started yet</strong></li>
                <li>✓ You can delete events with <strong>no registered attendees</strong></li>
                <li>✓ Past events are locked and cannot be edited</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div className="form-control">
              <div className="input-group">
                <span className="bg-gray-100">
                  <FaSearch className="text-gray-500" />
                </span>
                <input
                  type="text"
                  placeholder="Search events..."
                  className="input input-bordered w-full"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Type Filter */}
            <div className="form-control">
              <div className="input-group">
                <span className="bg-gray-100">
                  <FaFilter className="text-gray-500" />
                </span>
                <select
                  className="select select-bordered w-full"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="all">All Types</option>
                  <option value="bazaar">Bazaar</option>
                  <option value="trip">Trip</option>
                  <option value="conference">Conference</option>
                  <option value="workshop">Workshop</option>
                  <option value="seminar">Seminar</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-between items-center text-sm text-gray-600">
            <span>Showing {filteredEvents.length} of {events.length} events</span>
            <button
              onClick={() => { setSearchTerm(''); setTypeFilter('all'); }}
              className="btn btn-sm btn-ghost"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow">
            <FaCalendarAlt className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No Events Found</h3>
            <p className="text-gray-500 mb-6">
              {searchTerm || typeFilter !== 'all' 
                ? 'Try adjusting your filters' 
                : 'Get started by creating a new event'
              }
            </p>
            <button
              onClick={() => navigate('/events/create')}
              className="btn btn-primary"
            >
              Create New Event
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => {
              const isPast = isEventPast(event.startAt);
              const editable = canEditEvent(event);
              const deletable = canDeleteEvent(event);

              return (
                <div key={event._id} className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden">
                  {/* Event Header */}
                  <div className={`p-4 ${isPast ? 'bg-gray-200' : 'bg-gradient-to-r from-teal-500 to-green-500'}`}>
                    <div className="flex items-start justify-between">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getEventTypeBadge(event.type)}`}>
                        {event.type}
                      </span>
                      {isPast && (
                        <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-400 text-white flex items-center gap-1">
                          <FaLock /> Past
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
                          <FaMapMarkerAlt className="mr-2 text-teal-500" />
                          {event.location}
                        </div>
                      )}
                      
                      <div className="flex items-center text-sm text-gray-500">
                        <FaClock className="mr-2 text-teal-500" />
                        {formatDate(event.startAt)}
                      </div>

                      {event.attendees && (
                        <div className="flex items-center text-sm text-gray-500">
                          <FaUsers className="mr-2 text-teal-500" />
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

                    {/* Workshop Approval Status */}
                    {event.type === 'workshop' && event.pendingApproval && (
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-semibold text-gray-700">Status:</span>
                          <span className={`badge ${
                            event.pendingApproval === 'Accepted' ? 'badge-success' :
                            event.pendingApproval === 'Rejected' ? 'badge-error' :
                            'badge-warning'
                          }`}>
                            {event.pendingApproval}
                          </span>
                        </div>
                        {event.pendingApproval === 'Pending' && (
                          <button
                            onClick={() => navigate(`/events/${event._id}/edit`)}
                            className="btn btn-sm btn-info w-full"
                          >
                            Review & Approve/Reject
                          </button>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={() => navigate(`/events/${event._id}/edit`)}
                        disabled={!editable}
                        className={`btn btn-sm flex-1 ${editable ? 'btn-outline btn-primary' : 'btn-disabled'}`}
                        title={editable ? 'Edit event' : 'Cannot edit past events'}
                      >
                        {editable ? (
                          <><FaEdit className="mr-1" /> Edit</>
                        ) : (
                          <><FaLock className="mr-1" /> Locked</>
                        )}
                      </button>
                      
                      <button
                        onClick={() => handleDeleteEvent(event._id, event.title)}
                        disabled={deletingEventId === event._id || !deletable}
                        className={`btn btn-sm flex-1 ${deletable ? 'btn-outline btn-error' : 'btn-disabled'}`}
                        title={deletable ? 'Delete event' : 'Cannot delete events with attendees'}
                      >
                        {deletingEventId === event._id ? (
                          <span className="loading loading-spinner loading-sm"></span>
                        ) : (
                          <><FaTrash className="mr-1" /> Delete</>
                        )}
                      </button>
                    </div>

                    {/* Bazaar Applications Link */}
                    {event.type === 'bazaar' && (
                      <button
                        onClick={() => navigate(`/events-office/bazaar/${event._id}/applications`)}
                        className="btn btn-sm btn-outline btn-info w-full mt-2"
                      >
                        <FaClipboardList className="mr-1" /> View Applications
                      </button>
                    )}

                    {/* Warning messages */}
                    {!deletable && event.attendees && event.attendees.length > 0 && (
                      <p className="text-xs text-orange-600 mt-2 text-center">
                        ⚠️ Has {event.attendees.length} attendee(s) - Cannot delete
                      </p>
                    )}
                    {isPast && (
                      <p className="text-xs text-gray-500 mt-2 text-center">
                        🔒 Event has started - Cannot edit
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Summary */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-gray-900">{events.length}</div>
            <div className="text-gray-600">Total Events</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-teal-600">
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
