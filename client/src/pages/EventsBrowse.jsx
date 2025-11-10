import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:4000/api";

export default function EventsBrowse() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem('browse_searchQuery') || "");
  const [typeFilter, setTypeFilter] = useState(() => sessionStorage.getItem('browse_typeFilter') || "");
  const navigate = useNavigate();
  const [sortOption, setSortOption] = useState('none');
  const [creatorNameFilter, setCreatorNameFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [startDateFilter, setStartDateFilter] = useState("");
  const [endDateFilter, setEndDateFilter] = useState("");
  const [viewMode, setViewMode] = useState('upcoming'); // 'all', 'upcoming', 'past', or 'favorites'
  const [favorites, setFavorites] = useState([]);
  const [sortOption, setSortOption] = useState(() => sessionStorage.getItem('browse_sortOption') || 'none');
  const [creatorNameFilter, setCreatorNameFilter] = useState(() => sessionStorage.getItem('browse_creatorNameFilter') || "");
  const [locationFilter, setLocationFilter] = useState(() => sessionStorage.getItem('browse_locationFilter') || "");
  const [startDateFilter, setStartDateFilter] = useState(() => sessionStorage.getItem('browse_startDateFilter') || "");
  const [endDateFilter, setEndDateFilter] = useState(() => sessionStorage.getItem('browse_endDateFilter') || "");
  const [showPastEvents, setShowPastEvents] = useState(() => sessionStorage.getItem('browse_showPastEvents') === 'true');
  
  // Save filters to sessionStorage whenever they change
  useEffect(() => {
    sessionStorage.setItem('browse_searchQuery', searchQuery);
    sessionStorage.setItem('browse_typeFilter', typeFilter);
    sessionStorage.setItem('browse_sortOption', sortOption);
    sessionStorage.setItem('browse_creatorNameFilter', creatorNameFilter);
    sessionStorage.setItem('browse_locationFilter', locationFilter);
    sessionStorage.setItem('browse_startDateFilter', startDateFilter);
    sessionStorage.setItem('browse_endDateFilter', endDateFilter);
    sessionStorage.setItem('browse_showPastEvents', showPastEvents);
  }, [searchQuery, typeFilter, sortOption, creatorNameFilter, locationFilter, startDateFilter, endDateFilter, showPastEvents]);
  
  useEffect(() => {
    if (viewMode === 'favorites') {
      fetchFavoritesWithEvents();
    } else {
      fetchEvents();
      fetchFavorites(); // Still fetch favorites for heart icons
    }
  }, [viewMode, searchQuery, typeFilter, sortOption, creatorNameFilter, locationFilter, startDateFilter, endDateFilter]);

  const fetchEvents = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (viewMode === 'upcoming') {
        params.append('upcoming', 'true');
      } else if (viewMode === 'past') {
        params.append('upcoming', 'false');
      }
      if (searchQuery) params.append("q", searchQuery);
      if (typeFilter) params.append("type", typeFilter);
      if (creatorNameFilter) params.append("creatorName", creatorNameFilter);
      if (locationFilter) params.append("location", locationFilter);
      if (startDateFilter) params.append("startDate", startDateFilter);
      if (endDateFilter) params.append("endDate", endDateFilter);
      if (sortOption === 'date-asc') {
        params.append("sortBy", "startAt");
        params.append("order", "asc");
      } else if (sortOption === 'date-desc') {
        params.append("sortBy", "startAt");
        params.append("order", "desc");
      }

      const response = await fetch(`${API_BASE}/events?${params}`);
      if (!response.ok) throw new Error("Failed to fetch events");

      const data = await response.json();
      let merged = data || [];

      // Ensure workshops created by professors appear in browse results.
      // If no explicit type filter is set (or user requested workshops), fetch workshops and merge any missing ones.
      // if (!typeFilter || typeFilter === "workshop") {
      //   try {
      //     const wParams = new URLSearchParams({
      //       upcoming: "true",
      //       type: "workshop",
      //     });
      //     if (searchQuery) wParams.append("q", searchQuery);
      //     const wRes = await fetch(`${API_BASE}/events?${wParams}`);
      //     if (wRes.ok) {
      //       const wData = await wRes.json();
      //       const existingIds = new Set(merged.map((e) => e._id));
      //       const toAdd = (wData || []).filter((e) => !existingIds.has(e._id));
      //       if (toAdd.length) merged = merged.concat(toAdd);
      //     }
      //   } catch (err) {
      //     // ignore secondary fetch errors — main list remains shown
      //     console.warn("Failed to fetch workshops for merge", err);
      //   }
      // }

      setEvents(merged);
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
      
      const response = await fetch(`${API_BASE}/users/favorites`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setFavorites(data.favorites.map(e => e._id));
      }
    } catch (err) {
      console.error('Failed to fetch favorites:', err);
    }
  };

  const fetchFavoritesWithEvents = async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Please login to view favorites');
        setEvents([]);
        return;
      }
      
      const response = await fetch(`${API_BASE}/users/favorites`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setFavorites(data.favorites.map(e => e._id));
        
        // Apply filters to favorites
        let filtered = data.favorites || [];
        
        // Search filter
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          filtered = filtered.filter(e => 
            e.title?.toLowerCase().includes(query) ||
            e.description?.toLowerCase().includes(query) ||
            e.location?.toLowerCase().includes(query)
          );
        }
        
        // Type filter
        if (typeFilter) {
          filtered = filtered.filter(e => e.type === typeFilter);
        }
        
        // Creator name filter
        if (creatorNameFilter) {
          const creatorQuery = creatorNameFilter.toLowerCase();
          filtered = filtered.filter(e => 
            e.createdBy && 
            (`${e.createdBy.firstName} ${e.createdBy.lastName}`.toLowerCase().includes(creatorQuery))
          );
        }
        
        // Location filter
        if (locationFilter) {
          const locQuery = locationFilter.toLowerCase();
          filtered = filtered.filter(e => e.location?.toLowerCase().includes(locQuery));
        }
        
        // Date range filters
        if (startDateFilter) {
          const startDate = new Date(startDateFilter);
          filtered = filtered.filter(e => new Date(e.startAt) >= startDate);
        }
        if (endDateFilter) {
          const endDate = new Date(endDateFilter);
          endDate.setHours(23, 59, 59, 999); // Include events on end date
          filtered = filtered.filter(e => new Date(e.startAt) <= endDate);
        }
        
        // Sort
        if (sortOption === 'date-asc') {
          filtered.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
        } else if (sortOption === 'date-desc') {
          filtered.sort((a, b) => new Date(b.startAt) - new Date(a.startAt));
        }
        
        setEvents(filtered);
      } else {
        setError('Failed to fetch favorites');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = async (eventId, e) => {
    e.stopPropagation(); // Prevent card click
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please login to add favorites');
        return;
      }

      const isFavorite = favorites.includes(eventId);
      const method = isFavorite ? 'DELETE' : 'POST';
      
      const response = await fetch(`${API_BASE}/users/favorites/${eventId}`, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        if (isFavorite) {
          setFavorites(favorites.filter(id => id !== eventId));
        } else {
          setFavorites([...favorites, eventId]);
        }
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to update favorites');
      }
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
      alert('Failed to update favorites');
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getEventTypeColor = (type) => {
    const colors = {
      bazaar: "badge-primary",
      conference: "badge-secondary",
      trip: "badge-accent",
      workshop: "badge-info",
      booth: "badge-success",
      other: "badge-ghost",
    };
    return colors[type] || "badge-ghost";
  };

  const getVendorCount = (event) => {
    if (event.type !== 'bazaar' || !event.vendors) return 0;
    return event.vendors.length;
  };

  return (
    <div className="min-h-screen bg-base-200">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2 text-base-content">
              Browse Events
            </h1>
            <p className="text-base-content opacity-70">
              Discover upcoming events on campus
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="text-blue-600 hover:underline bg-transparent p-0 border-none shadow-none outline-none focus:outline-none active:outline-none appearance-none cursor-pointer"
          >
            ← Back to Dashboard
          </button>
        </div>
        {/* upcoming/all/past/favorites toggle */}
        <div className="flex justify-center mb-6">
          <div className="btn-group">
            <button 
              className={`btn ${viewMode === 'upcoming' ? 'btn-active' : ''}`}
              onClick={() => setViewMode('upcoming')}
            >
              Upcoming
            </button>
            <button 
              className={`btn ${viewMode === 'all' ? 'btn-active' : ''}`}
              onClick={() => setViewMode('all')}
            >
              All Events
            </button>
            <button 
              className={`btn ${viewMode === 'past' ? 'btn-active' : ''}`}
              onClick={() => setViewMode('past')}
            >
              Past Events
            </button>
            <button 
              className={`btn ${viewMode === 'favorites' ? 'btn-active' : ''}`}
              onClick={() => setViewMode('favorites')}
            >
              My Favorites
            </button>
          </div>
        </div>
        {/* Search and Filter Section */}
        <div className="card bg-base-100 shadow-xl mb-8">
          <div className="card-body">
            <h2 className="card-title text-base-content mb-4">
              Search & Filter
            </h2>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <label className="label">
                  <span className="label-text font-semibold text-base-content">
                    Search Events
                  </span>
                </label>
                <input
                  type="text"
                  placeholder="Search by name, description, or location..."
                  className="input input-bordered w-full bg-base-100 h-12 text-sm px-4"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="md:w-64">
                <label className="label">
                  <span className="label-text font-semibold text-base-content">
                    Event Type
                  </span>
                </label>
                <select
                  className="select select-bordered w-full bg-base-100 h-12 text-sm px-4"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="">All Types</option>
                  <option value="bazaar">Bazaar</option>
                  <option value="conference">Conference</option>
                  <option value="trip">Trip</option>
                  <option value="workshop">Workshop</option>
                  <option value="booth">Booth</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="md:w-64">
                <label className="label">
                  <span className="label-text font-semibold text-base-content">
                    Sort By
                  </span>
                </label>
                <select
                  className="select select-bordered w-full bg-base-100 h-12 text-sm px-4"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                >
                  <option value="none">Default Order</option>
                  <option value="date-asc">Date: Earliest First</option>
                  <option value="date-desc">Date: Latest First</option>
                </select>
              </div>
            </div>
            <div className="divider">Advanced Filters</div>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <label className="label">
                    <span className="label-text font-semibold text-base-content">
                      Creator Name (Professor/Staff)
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., John Smith"
                    className="input input-bordered w-full bg-base-100 h-12 text-sm px-4"
                    value={creatorNameFilter}
                    onChange={(e) => setCreatorNameFilter(e.target.value)}
                  />
                </div>
                <div className="flex-1">
                  <label className="label">
                    <span className="label-text font-semibold text-base-content">
                      Specific Location
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Main Hall"
                    className="input input-bordered w-full bg-base-100 h-12 text-sm px-4"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-col md:flex-row gap-4 mt-4">
                <div className="flex-1">
                  <label className="label">
                    <span className="label-text font-semibold text-base-content">
                      From Date
                    </span>
                  </label>
                  <input
                    type="date"
                    className="input input-bordered w-full bg-base-100 h-12 text-sm px-4"
                    value={startDateFilter}
                    onChange={(e) => setStartDateFilter(e.target.value)}
                  />
                </div>
                <div className="flex-1">
                  <label className="label">
                    <span className="label-text font-semibold text-base-content">
                      To Date
                    </span>
                  </label>
                  <input
                    type="date"
                    className="input input-bordered w-full bg-base-100 h-12 text-sm px-4"
                    value={endDateFilter}
                    onChange={(e) => setEndDateFilter(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end mt-4">
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setSearchQuery("");
                    setTypeFilter("");
                    setSortOption("none");
                    setCreatorNameFilter("");
                    setLocationFilter("");
                    setStartDateFilter("");
                    setEndDateFilter("");
                  }}
                >
                  Clear All Filters
                </button>
              </div>
          </div>
        </div>

        {/* Events Display */}
        {loading ? (
          <div className="flex justify-center items-center min-h-[400px]">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : error ? (
          <div className="alert alert-error">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="stroke-current shrink-0 h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{error}</span>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-16">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-24 w-24 mx-auto text-base-content opacity-30 mb-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
            <p className="text-xl text-base-content opacity-70 mb-2">
              No events found
            </p>
            <p className="text-base-content opacity-50">
              Try adjusting your search or filters
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => (
              <div
                key={event._id}
                className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow cursor-pointer"
                onClick={() => navigate(`/events/${event._id}`)}
              >
                <div className="card-body p-6 md:p-7">
                  <div className="flex justify-between items-start mb-2">
                    <h2 className="card-title text-base-content">
                      {event.title}
                    </h2>
                    <span className={`badge ${getEventTypeColor(event.type)}`}>
                      {event.type}
                    </span>
                  </div>

                  {event.description && (
                    <p className="text-sm text-base-content opacity-70 mb-4 line-clamp-3">
                      {event.description}
                    </p>
                  )}

                  <div className="space-y-2">
                    {event.location && (
                      <div className="flex items-center gap-2 text-sm text-base-content opacity-80">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                        <span>{event.location}</span>
                      </div>
                    )}
                    {event.createdBy && (
                      <div className="flex items-center gap-2 text-sm text-base-content opacity-80">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                        <span>
                          Created by: {event.createdBy.firstName} {event.createdBy.lastName}
                        </span>
                      </div>
                    )}
                    {event.averageRating > 0 && (
                      <div className="flex items-center gap-2 text-sm text-base-content opacity-80">
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map(star => (
                            <span key={star} className="text-yellow-500 text-base">
                              {star <= Math.round(event.averageRating) ? '⭐' : '☆'}
                            </span>
                          ))}
                        </div>
                        <span>
                          {event.averageRating} ({event.ratings?.length || 0} {event.ratings?.length === 1 ? 'rating' : 'ratings'})
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-sm text-base-content opacity-80">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <span>{formatDate(event.startAt)}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-base-content opacity-80">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span>{formatTime(event.startAt)}</span>
                    </div>

                    {event.registrationDeadline &&
                      new Date(event.registrationDeadline) > new Date() && (
                        <div className="flex items-center gap-2 text-sm text-warning font-medium">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          <span>
                            Register by {formatDate(event.registrationDeadline)}
                          </span>
                        </div>
                      )}

                    {event.capacity && (
                      <div className="flex items-center gap-2 text-sm text-base-content opacity-80">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                          />
                        </svg>
                        <span>
                          {event.attendees?.length || 0} / {event.capacity}{" "}
                          registered
                        </span>
                      </div>
                    )}

                    {event.type === "bazaar" &&
                      event.vendors &&
                      event.vendors.length > 0 && (
                        <div className="flex items-center gap-2 text-sm text-base-content opacity-80">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                            />
                          </svg>
                          <span>
                            {getVendorCount(event)} vendor
                            {getVendorCount(event) !== 1 ? "s" : ""}{" "}
                            participating
                          </span>
                        </div>
                      )}
                  </div>

                  <div className="card-actions justify-end mt-6">
                    <button className="btn btn-primary btn-md px-5">
                      View Details
                    </button>
                    <button
                      onClick={(e) => toggleFavorite(event._id, e)}
                      className="btn btn-ghost btn-circle"
                      title={favorites.includes(event._id) ? "Remove from favorites" : "Add to favorites"}
                    >
                      {favorites.includes(event._id) ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                      )}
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
