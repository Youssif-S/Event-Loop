import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft, FaInbox } from 'react-icons/fa';
import EventCard from "../components/EventCard";
import EventFilters from "../components/EventFilters";

const API_BASE = "http://localhost:4000/api";

export default function EventsBrowse() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [viewMode, setViewMode] = useState('upcoming');

  // Filter States
  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem('browse_searchQuery') || "");
  const [typeFilter, setTypeFilter] = useState(() => sessionStorage.getItem('browse_typeFilter') || "");
  const [sortOption, setSortOption] = useState(() => sessionStorage.getItem('browse_sortOption') || 'none');
  const [creatorNameFilter, setCreatorNameFilter] = useState(() => sessionStorage.getItem('browse_creatorNameFilter') || "");
  const [locationFilter, setLocationFilter] = useState(() => sessionStorage.getItem('browse_locationFilter') || "");
  const [startDateFilter, setStartDateFilter] = useState(() => sessionStorage.getItem('browse_startDateFilter') || "");
  const [endDateFilter, setEndDateFilter] = useState(() => sessionStorage.getItem('browse_endDateFilter') || "");

  useEffect(() => {
    sessionStorage.setItem('browse_searchQuery', searchQuery);
    sessionStorage.setItem('browse_typeFilter', typeFilter);
    sessionStorage.setItem('browse_sortOption', sortOption);
    sessionStorage.setItem('browse_creatorNameFilter', creatorNameFilter);
    sessionStorage.setItem('browse_locationFilter', locationFilter);
    sessionStorage.setItem('browse_startDateFilter', startDateFilter);
    sessionStorage.setItem('browse_endDateFilter', endDateFilter);
  }, [searchQuery, typeFilter, sortOption, creatorNameFilter, locationFilter, startDateFilter, endDateFilter]);

  useEffect(() => {
    if (viewMode === 'favorites') {
      fetchFavoritesWithEvents();
    } else {
      fetchEvents();
      fetchFavorites();
    }
  }, [viewMode, searchQuery, typeFilter, sortOption, creatorNameFilter, locationFilter, startDateFilter, endDateFilter]);

  const fetchEvents = async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

      const params = new URLSearchParams();
      if (viewMode === 'upcoming') params.append('upcoming', 'true');
      else if (viewMode === 'past') params.append('upcoming', 'false');
      
      if (searchQuery) params.append("q", searchQuery);
      if (typeFilter) params.append("type", typeFilter);
      if (creatorNameFilter) params.append("creatorName", creatorNameFilter);
      if (locationFilter) params.append("location", locationFilter);
      if (startDateFilter) params.append("startDate", startDateFilter);
      if (endDateFilter) params.append("endDate", endDateFilter);
      
      if (sortOption.startsWith('date')) {
        params.append("sortBy", "startAt");
        params.append("order", sortOption === 'date-asc' ? 'asc' : 'desc');
      }

      const response = await fetch(`${API_BASE}/events?${params}`, { headers });
      if (!response.ok) throw new Error("Failed to fetch events");
      setEvents(await response.json() || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchFavorites = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await fetch(`${API_BASE}/users/favorites`, { headers: { 'Authorization': `Bearer ${token}` }});
      if (res.ok) {
        const data = await res.json();
        setFavorites(data.favorites.map(e => e._id));
      }
    } catch (err) { console.error('Fav fetch error:', err); }
  };

  const fetchFavoritesWithEvents = async () => {
    setLoading(true); setError("");
    try {
      const token = localStorage.getItem('token');
      if (!token) { setError('Please login to view favorites'); setEvents([]); return; }
      
      const res = await fetch(`${API_BASE}/users/favorites`, { headers: { 'Authorization': `Bearer ${token}` }});
      if (res.ok) {
        const data = await res.json();
        setFavorites(data.favorites.map(e => e._id));
        let filtered = data.favorites || [];
        if (searchQuery) {
             const q = searchQuery.toLowerCase();
             filtered = filtered.filter(e => e.title?.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q));
        }
        if (typeFilter) filtered = filtered.filter(e => e.type === typeFilter);
        setEvents(filtered);
      } else { setError('Failed to fetch favorites'); }
    } catch (err) { setError(err.message); } 
    finally { setLoading(false); }
  };

  const toggleFavorite = async (eventId, e) => {
    e.stopPropagation();
    const token = localStorage.getItem('token');
    if (!token) return alert('Please login to manage favorites');

    const isFav = favorites.includes(eventId);
    try {
      const res = await fetch(`${API_BASE}/users/favorites/${eventId}`, {
        method: isFav ? 'DELETE' : 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setFavorites(prev => isFav ? prev.filter(id => id !== eventId) : [...prev, eventId]);
        if (viewMode === 'favorites' && isFav) {
           setEvents(prev => prev.filter(e => e._id !== eventId));
        }
      }
    } catch (err) { alert('Action failed'); }
  };

  const clearAllFilters = () => {
    setSearchQuery(""); setTypeFilter(""); setSortOption("none");
    setCreatorNameFilter(""); setLocationFilter(""); setStartDateFilter(""); setEndDateFilter("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements (Consistent Theme) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-10">
        
        {/* Header - Updated to match new theme */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 animate-fadeIn">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark">
              Explore Events
            </h1>
            <p className="text-lg text-gray-600 font-medium">Discover what's happening on campus</p>
          </div>
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        {/* View Toggles */}
        <div className="flex justify-center mb-8 animate-slideInUp">
          <div className="bg-white/80 backdrop-blur-sm p-2 rounded-2xl shadow-md inline-flex gap-2">
            {['upcoming', 'all', 'past', 'favorites'].map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-5 py-2.5 rounded-xl font-bold transition-all duration-200 capitalize ${
                  viewMode === mode
                    ? 'bg-gradient-to-r from-primary to-primary-dark text-white shadow-lg'
                    : 'text-gray-600 hover:bg-blue-50 hover:text-primary'
                }`}
              >
                {mode === 'favorites' ? 'My Favorites' : `${mode} Events`}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <EventFilters
          {...{ searchQuery, setSearchQuery, typeFilter, setTypeFilter, sortOption, setSortOption, 
               creatorNameFilter, setCreatorNameFilter, locationFilter, setLocationFilter, 
               startDateFilter, setStartDateFilter, endDateFilter, setEndDateFilter }}
          onClearFilters={clearAllFilters}
        />

        {/* Content Area */}
        {loading ? (
          <div className="min-h-[400px] flex justify-center items-center">
            <div className="loading loading-spinner loading-lg text-primary"></div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl text-red-700 animate-shake">
            <p className="font-bold">Error loading events</p>
            <p>{error}</p>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-20 bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl border border-white/20">
            <FaInbox className="mx-auto text-6xl text-gray-200 mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-2">No events found</h3>
            <p className="text-gray-500">Try adjusting your filters or search query</p>
            <button onClick={clearAllFilters} className="mt-6 btn btn-primary btn-outline rounded-xl">
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-fadeIn">
            {events.map(event => (
              <EventCard
                key={event._id}
                event={event}
                isFavorite={favorites.includes(event._id)}
                onToggleFavorite={toggleFavorite}
                onClick={() => navigate(`/events/${event._id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}