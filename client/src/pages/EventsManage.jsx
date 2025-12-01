import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaTrash, FaEdit, FaArrowLeft, FaUsers, FaMapMarkerAlt, FaClock, FaSearch, FaFilter, FaClipboardList, FaPlus, FaEllipsisV } from 'react-icons/fa';
import { getJson } from '../utils/api';
import toast from 'react-hot-toast';

export default function EventsManage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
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
    if (searchTerm) {
      const search = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(event =>
        (event.title && event.title.toLowerCase().includes(search)) ||
        (event.description && event.description.toLowerCase().includes(search)) ||
        (event.location && event.location.toLowerCase().includes(search))
      );
    }
    if (typeFilter !== 'all') {
      filtered = filtered.filter(event => event.type === typeFilter);
    }
    setFilteredEvents(filtered);
  };

  const loadEvents = async () => {
    setIsLoading(true);
    try {
      const result = await getJson('http://localhost:4000/api/events');
      if (result.status === 200) setEvents(result.body || []);
      else toast.error('Failed to load events');
    } catch (err) {
      toast.error(err.message || 'An error occurred while loading events');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId, eventTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${eventTitle}"?`)) return;

    setDeletingEventId(eventId);
    const toastId = toast.loading('Deleting event...');

    try {
      const token = localStorage.getItem('token');
      if (!token) { navigate('/login'); return; }

      const response = await fetch(`http://localhost:4000/api/events/${eventId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();

      if (response.status === 200) {
        toast.success(`Event "${eventTitle}" deleted!`, { id: toastId });
        setEvents(prev => prev.filter(e => e._id !== eventId));
      } else {
        toast.error(data.message || 'Failed to delete event', { id: toastId });
      }
    } catch (err) {
      toast.error(err.message, { id: toastId });
    } finally {
      setDeletingEventId(null);
    }
  };

  const getEventTypeBadge = (type) => {
    const colors = {
      bazaar: 'badge-primary',
      trip: 'badge-secondary',
      workshop: 'badge-accent',
      conference: 'badge-info',
      booth: 'badge-warning',
      other: 'badge-ghost',
    };
    return colors[type] || colors.other;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  if (isLoading) return <div className="min-h-screen flex justify-center items-center"><span className="loading loading-spinner loading-lg text-primary"></span></div>;

  return (
    <div className="min-h-screen bg-base-200/50 py-10 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            <button onClick={() => navigate('/admin/dashboard')} className="btn btn-ghost btn-sm gap-2 mb-2 rounded-full">
              <FaArrowLeft /> Dashboard
            </button>
            <h1 className="text-4xl font-black text-base-content">Event Management</h1>
            <p className="text-base-content/60">Oversee and manage all campus events</p>
          </div>
          <button onClick={() => navigate('/events/create')} className="btn btn-primary rounded-full shadow-lg gap-2">
            <FaPlus /> Create Event
          </button>
        </div>

        {/* Filters */}
        <div className="card bg-base-100 shadow-xl rounded-[2rem] mb-8 border border-base-200">
          <div className="card-body p-6">
            <div className="flex flex-col md:flex-row gap-4 items-center">
              <div className="relative w-full md:w-1/2">
                <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-base-content/40" />
                <input
                  type="text"
                  placeholder="Search events..."
                  className="input input-bordered w-full pl-10 rounded-full"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                {['all', 'bazaar', 'trip', 'workshop', 'conference'].map(type => (
                  <button
                    key={type}
                    onClick={() => setTypeFilter(type)}
                    className={`btn btn-sm rounded-full capitalize ${typeFilter === type ? 'btn-neutral' : 'btn-ghost'}`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 bg-base-200 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl text-base-content/20">
              <FaCalendarAlt />
            </div>
            <h3 className="text-xl font-bold opacity-60">No events found</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => (
              <div key={event._id} className="card bg-base-100 shadow-lg hover:shadow-2xl transition-all duration-300 rounded-[2rem] border border-base-200 group">
                <div className="card-body p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className={`badge ${getEventTypeBadge(event.type)} badge-lg font-bold capitalize`}>
                      {event.type}
                    </div>
                    <div className="dropdown dropdown-end">
                      <label tabIndex={0} className="btn btn-ghost btn-circle btn-sm">
                        <FaEllipsisV />
                      </label>
                      <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52">
                        <li><a onClick={() => navigate(`/events/${event._id}`)}><FaCalendarAlt /> View Details</a></li>
                        <li><a onClick={() => navigate(`/events/${event._id}/edit`)}><FaEdit /> Edit Event</a></li>
                        {event.type === 'bazaar' && <li><a onClick={() => navigate(`/admin/bazaar/${event._id}/applications`)}><FaClipboardList /> Applications</a></li>}
                        <li><a onClick={() => handleDeleteEvent(event._id, event.title)} className="text-error"><FaTrash /> Delete</a></li>
                      </ul>
                    </div>
                  </div>

                  <h3 className="card-title text-xl font-bold mb-2 group-hover:text-primary transition-colors line-clamp-1">
                    {event.title}
                  </h3>

                  <div className="space-y-2 text-sm opacity-70 mb-6">
                    <div className="flex items-center gap-2">
                      <FaClock className="text-primary" /> {formatDate(event.startAt)}
                    </div>
                    {event.location && (
                      <div className="flex items-center gap-2">
                        <FaMapMarkerAlt className="text-primary" /> {event.location}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <FaUsers className="text-primary" /> {event.attendees?.length || 0} Attendees
                    </div>
                  </div>

                  <div className="card-actions mt-auto">
                    <button onClick={() => navigate(`/events/${event._id}/edit`)} className="btn btn-outline btn-sm rounded-full w-full hover:btn-primary">
                      Manage Event
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}