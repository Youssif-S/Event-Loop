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

      const response = await fetch(`${API_BASE}/events?${params}`);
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
      const res = await fetch(`${API_BASE}/users/favorites`, { headers: { 'Authorization': `Bearer ${token}` } });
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

      const res = await fetch(`${API_BASE}/users/favorites`, { headers: { 'Authorization': `Bearer ${token}` } });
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
    <div className="min-h-screen bg-base-200 py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-base-content">Explore Events</h1>
            <p className="text-base-content/60 text-lg">Discover what's happening on campus</p>
          </div>
          <button
            onClick={() => navigate("/dashboard")}
            className="btn btn-ghost gap-2"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        {/* View Toggles */}
        <div className="tabs tabs-boxed justify-center bg-base-100 p-2 mb-8 shadow-sm rounded-xl">
          {['upcoming', 'all', 'past', 'favorites'].map((mode) => (
            <a
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`tab tab-lg ${viewMode === mode ? 'tab-active' : ''} capitalize`}
            >
              {mode === 'favorites' ? 'My Favorites' : `${mode} Events`}
            </a>
          ))}
        </div>

        {/* Filters */}
        <EventFilters
          {...{
            searchQuery, setSearchQuery, typeFilter, setTypeFilter, sortOption, setSortOption,
            creatorNameFilter, setCreatorNameFilter, locationFilter, setLocationFilter,
            startDateFilter, setStartDateFilter, endDateFilter, setEndDateFilter
          }}
          onClearFilters={clearAllFilters}
        />

        {/* Content Area */}
        {loading ? (
          <div className="min-h-[400px] flex justify-center items-center">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        ) : error ? (
          <div className="alert alert-error">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span>{error}</span>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-20 bg-base-100 rounded-3xl shadow-xl">
            <FaInbox className="mx-auto text-6xl text-base-content/20 mb-4" />
            <h3 className="text-2xl font-bold mb-2">No events found</h3>
            <p className="text-base-content/60">Try adjusting your filters or search query</p>
            <button onClick={clearAllFilters} className="mt-6 btn btn-primary btn-outline">
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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