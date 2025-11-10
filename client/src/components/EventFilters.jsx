import React from 'react';
import { FaSearch, FaFilter, FaCalendarAlt, FaTimes } from 'react-icons/fa';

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
  // Common input styles for consistent high contrast
  const inputStyle = "w-full px-4 py-3 bg-white border-2 border-gray-300 rounded-xl focus:border-primary focus:ring-0 transition-colors text-gray-700";
  const iconStyle = "absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400";

  return (
    <div className="bg-white rounded-3xl shadow-xl p-6 mb-8">
      <div className="flex items-center gap-2 mb-6 text-gray-800">
        <FaFilter className="text-primary" />
        <h2 className="text-xl font-bold">Search & Filters</h2>
      </div>

      <div className="space-y-4">
        {/* Top Row: Search & Main Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Search Bar */}
          <div className="md:col-span-6 relative">
            <FaSearch className={iconStyle} />
            <input
              type="text"
              placeholder="Search events by name or description..."
              className={`${inputStyle} pl-11`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {/* Type Select */}
          <div className="md:col-span-3">
            <select
              className={`${inputStyle} appearance-none`}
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
              className={`${inputStyle} appearance-none`}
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
          <summary className="flex items-center gap-2 text-sm font-semibold text-primary cursor-pointer hover:text-primary-dark transition-colors w-fit p-2 rounded-lg hover:bg-blue-50">
            <span>Advanced Options</span>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </summary>
          
          <div className="pt-4 grid grid-cols-1 md:grid-cols-4 gap-4 animate-fadeIn">
            <div>
               <label className="text-xs font-bold text-gray-500 uppercase ml-1 mb-1 block">Creator</label>
               <input
                 type="text"
                 placeholder="e.g. Dr. Smith"
                 className={inputStyle}
                 value={creatorNameFilter}
                 onChange={(e) => setCreatorNameFilter(e.target.value)}
               />
            </div>
            <div>
               <label className="text-xs font-bold text-gray-500 uppercase ml-1 mb-1 block">Location</label>
               <input
                 type="text"
                 placeholder="e.g. Building C"
                 className={inputStyle}
                 value={locationFilter}
                 onChange={(e) => setLocationFilter(e.target.value)}
               />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase ml-1 mb-1 block">From Date</label>
              <div className="relative">
                <FaCalendarAlt className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="date"
                  className={`${inputStyle} pl-11`}
                  value={startDateFilter}
                  onChange={(e) => setStartDateFilter(e.target.value)}
                />
              </div>
            </div>
             <div>
              <label className="text-xs font-bold text-gray-500 uppercase ml-1 mb-1 block">To Date</label>
              <div className="relative">
                <FaCalendarAlt className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="date"
                  className={`${inputStyle} pl-11`}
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
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
            >
              <FaTimes /> Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}