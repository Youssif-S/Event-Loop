import React from 'react';
import { FaSearch, FaFilter, FaCalendarAlt, FaTimes, FaMapMarkerAlt, FaUser } from 'react-icons/fa';

export default function EventFilters({
  searchQuery, setSearchQuery,
  typeFilter, setTypeFilter,
  sortOption, setSortOption,
  creatorNameFilter, setCreatorNameFilter,
  locationFilter, setLocationFilter,
  startDateFilter, setStartDateFilter,
  endDateFilter, setEndDateFilter,
  onClearFilters
}) {
  const inputStyle = "w-full px-5 py-3 bg-base-100 border-2 border-transparent focus:border-primary rounded-full shadow-sm focus:shadow-md transition-all outline-none text-base-content placeholder:text-base-content/40";
  const iconStyle = "absolute left-5 top-1/2 transform -translate-y-1/2 text-base-content/40";

  return (
    <div className="bg-white/50 backdrop-blur-xl border border-white/20 rounded-[2.5rem] shadow-xl p-8 mb-10">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <FaFilter />
        </div>
        <h2 className="text-xl font-black text-base-content">Search & Filters</h2>
      </div>

      <div className="space-y-6">
        {/* Top Row: Search & Main Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Search Bar */}
          <div className="md:col-span-6 relative group">
            <FaSearch className={`${iconStyle} group-focus-within:text-primary transition-colors`} />
            <input
              type="text"
              placeholder="Search events by name or description..."
              className={`${inputStyle} pl-12`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {/* Type Select */}
          <div className="md:col-span-3">
            <select
              className={`${inputStyle} appearance-none cursor-pointer`}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">All Event Types</option>
              <option value="bazaar">🎪 Bazaar</option>
              <option value="conference">🎤 Conference</option>
              <option value="trip">🚌 Trip</option>
              <option value="workshop">💻 Workshop</option>
              <option value="booth">🏪 Booth</option>
              <option value="other">✨ Other</option>
            </select>
          </div>
          {/* Sort Select */}
          <div className="md:col-span-3">
            <select
              className={`${inputStyle} appearance-none cursor-pointer`}
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
            >
              <option value="none">Sort by: Default</option>
              <option value="date-asc">📅 Earliest First</option>
              <option value="date-desc">📅 Latest First</option>
            </select>
          </div>
        </div>

        {/* Advanced Filters Divider */}
        <details className="group">
          <summary className="flex items-center gap-2 text-sm font-bold text-primary cursor-pointer hover:text-primary-focus transition-colors w-fit p-2 rounded-lg hover:bg-primary/5 select-none list-none">
            <span>Advanced Options</span>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </summary>

          <div className="pt-6 grid grid-cols-1 md:grid-cols-4 gap-4 animate-fadeIn">
            <div className="relative group">
              <label className="text-xs font-bold text-base-content/50 uppercase ml-4 mb-1 block">Creator</label>
              <div className="relative">
                <FaUser className={`${iconStyle} group-focus-within:text-primary transition-colors`} />
                <input
                  type="text"
                  placeholder="e.g. Dr. Smith"
                  className={`${inputStyle} pl-12`}
                  value={creatorNameFilter}
                  onChange={(e) => setCreatorNameFilter(e.target.value)}
                />
              </div>
            </div>
            <div className="relative group">
              <label className="text-xs font-bold text-base-content/50 uppercase ml-4 mb-1 block">Location</label>
              <div className="relative">
                <FaMapMarkerAlt className={`${iconStyle} group-focus-within:text-primary transition-colors`} />
                <input
                  type="text"
                  placeholder="e.g. Building C"
                  className={`${inputStyle} pl-12`}
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                />
              </div>
            </div>
            <div className="relative group">
              <label className="text-xs font-bold text-base-content/50 uppercase ml-4 mb-1 block">From Date</label>
              <div className="relative">
                <FaCalendarAlt className={`${iconStyle} group-focus-within:text-primary transition-colors`} />
                <input
                  type="date"
                  className={`${inputStyle} pl-12`}
                  value={startDateFilter}
                  onChange={(e) => setStartDateFilter(e.target.value)}
                />
              </div>
            </div>
            <div className="relative group">
              <label className="text-xs font-bold text-base-content/50 uppercase ml-4 mb-1 block">To Date</label>
              <div className="relative">
                <FaCalendarAlt className={`${iconStyle} group-focus-within:text-primary transition-colors`} />
                <input
                  type="date"
                  className={`${inputStyle} pl-12`}
                  value={endDateFilter}
                  onChange={(e) => setEndDateFilter(e.target.value)}
                />
              </div>
            </div>
          </div>
        </details>

        {/* Clear Filters */}
        {(searchQuery || typeFilter || creatorNameFilter || locationFilter || startDateFilter || endDateFilter || sortOption !== 'none') && (
          <div className="flex justify-end mt-2">
            <button
              onClick={onClearFilters}
              className="btn btn-ghost btn-sm text-error hover:bg-error/10 gap-2 rounded-full"
            >
              <FaTimes /> Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}