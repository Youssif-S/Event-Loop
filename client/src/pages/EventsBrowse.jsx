import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FaArrowLeft, FaInbox, FaHeart, FaCalendarAlt, FaHistory, FaCompass } from 'react-icons/fa';
import EventCard from "../components/EventCard";
import EventFilters from "../components/EventFilters";
import toast from 'react-hot-toast';

const API_BASE = "http://localhost:4000/api";

export default function EventsBrowse() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);
  const [viewMode, setViewMode] = useState(searchParams.get('view') || 'upcoming');

  // Filter States
  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem('browse_searchQuery') || "");
  const [typeFilter, setTypeFilter] = useState(() => sessionStorage.getItem('browse_typeFilter') || "");
  const [sortOption, setSortOption] = useState(() => sessionStorage.getItem('browse_sortOption') || 'none');
  const [creatorNameFilter, setCreatorNameFilter] = useState(() => sessionStorage.getItem('browse_creatorNameFilter') || "");
  const [locationFilter, setLocationFilter] = useState(() => sessionStorage.getItem('browse_locationFilter') || "");
  const [startDateFilter, setStartDateFilter] = useState(() => sessionStorage.getItem('browse_startDateFilter') || "");
  const [endDateFilter, setEndDateFilter] = useState(() => sessionStorage.getItem('browse_endDateFilter') || "");

  useEffect(() => {
    // Sync viewMode with URL
    const currentView = searchParams.get('view');
    if (currentView && currentView !== viewMode) {
      setViewMode(currentView);
    }
  }, [searchParams]);

  useEffect(() => {
    // Update URL when viewMode changes
    setSearchParams({ view: viewMode });
  }, [viewMode, setSearchParams]);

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
      toast.error(err.message);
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
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) { toast.error('Please login to view favorites'); setEvents([]); return; }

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
      } else { toast.error('Failed to fetch favorites'); }
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  const toggleFavorite = async (eventId, e) => {
    e.stopPropagation();
    const token = localStorage.getItem('token');
    if (!token) return toast.error('Please login to manage favorites');

    const isFav = favorites.includes(eventId);
    // Optimistic update
    setFavorites(prev => isFav ? prev.filter(id => id !== eventId) : [...prev, eventId]);
    if (viewMode === 'favorites' && isFav) {
      setEvents(prev => prev.filter(e => e._id !== eventId));
    }

    try {
      const res = await fetch(`${API_BASE}/users/favorites/${eventId}`, {
        method: isFav ? 'DELETE' : 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Action failed');
    } catch (err) {
      toast.error('Action failed');
      // Revert on error
      setFavorites(prev => isFav ? [...prev, eventId] : prev.filter(id => id !== eventId));
    }
  };

  const clearAllFilters = () => {
    setSearchQuery(""); setTypeFilter(""); setSortOption("none");
    setCreatorNameFilter(""); setLocationFilter(""); setStartDateFilter(""); setEndDateFilter("");
  };

  const tabs = [
    { id: 'upcoming', label: 'Upcoming', icon: FaCalendarAlt, color: 'text-primary' },
    { id: 'all', label: 'All Events', icon: FaCompass, color: 'text-secondary' },
    { id: 'past', label: 'Past', icon: FaHistory, color: 'text-neutral' },
    { id: 'favorites', label: 'Favorites', icon: FaHeart, color: 'text-error' },
  ];

  return (
    <div className="min-h-screen bg-base-200/50 py-10">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
          <div>
            <h1 className="text-5xl font-black text-base-content mb-2 tracking-tight">Explore Events</h1>
            <p className="text-base-content/60 text-xl font-medium">Discover what's happening on campus</p>
          </div>
          <button
            onClick={() => navigate("/dashboard")}
            className="btn btn-ghost gap-2 rounded-full hover:bg-base-200"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        {/* View Toggles */}
        <div className="flex justify-center mb-10">
          <div className="bg-base-100 p-2 rounded-full shadow-lg inline-flex gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setViewMode(tab.id)}
                className={`
                  flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-all duration-300
                  ${viewMode === tab.id
                    ? 'bg-base-content text-base-100 shadow-md scale-105'
                    : 'hover:bg-base-200 text-base-content/60'
                  }
                `}
              >
                <tab.icon className={viewMode === tab.id ? 'text-base-100' : tab.color} />
                {tab.label}
              </button>
            ))}
          </div>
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
        ) : events.length === 0 ? (
          <div className="text-center py-24 bg-base-100 rounded-[3rem] shadow-xl border border-base-200">
            <div className="w-24 h-24 bg-base-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <FaInbox className="text-5xl text-base-content/20" />
            </div>
            <h3 className="text-3xl font-black mb-3">No events found</h3>
            <p className="text-base-content/60 text-lg mb-8">Try adjusting your filters or search query</p>
            <button onClick={clearAllFilters} className="btn btn-primary btn-outline rounded-full px-8">
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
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