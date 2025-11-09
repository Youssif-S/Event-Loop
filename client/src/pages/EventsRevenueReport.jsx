import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaDollarSign, FaChartLine, FaFileDownload, FaSearch, FaFilter } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

export default function EventsRevenueReport() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' for least to greatest, 'desc' for greatest to least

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

  const getEventRevenue = (event) => {
    if (!event) return 0;
    const attendeeCount = event.registeredUsers?.length || event.attendees?.length || 0;
    const ticketPrice = event.ticketPrice || event.price || 0;
    return attendeeCount * ticketPrice;
  };

  const filteredEvents = events.filter(event => {
    if (!event) return false;
    
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      const title = (event.title || '').toLowerCase();
      if (!title.includes(search)) return false;
    }
    
    if (typeFilter !== 'all' && event.type !== typeFilter) return false;
    
    if (dateFrom || dateTo) {
      const eventDate = event.startAt ? new Date(event.startAt) : null;
      if (!eventDate) return false;
      if (dateFrom && eventDate < new Date(dateFrom)) return false;
      if (dateTo && eventDate > new Date(dateTo)) return false;
    }
    
    return true;
  });

  // Sort filtered events by revenue
  const sortedEvents = [...filteredEvents].sort((a, b) => {
    const revenueA = getEventRevenue(a);
    const revenueB = getEventRevenue(b);
    
    if (sortOrder === 'asc') {
      return revenueA - revenueB; // Least to greatest
    } else {
      return revenueB - revenueA; // Greatest to least
    }
  });

  const totalRevenue = filteredEvents.reduce((sum, event) => sum + getEventRevenue(event), 0);
  const totalEvents = filteredEvents.length;
  const avgRevenuePerEvent = totalEvents > 0 ? (totalRevenue / totalEvents).toFixed(2) : 0;

  const revenueByType = filteredEvents.reduce((acc, event) => {
    const type = event.type || 'other';
    if (!acc[type]) {
      acc[type] = { count: 0, revenue: 0 };
    }
    acc[type].count++;
    acc[type].revenue += getEventRevenue(event);
    return acc;
  }, {});

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-EG', {
      style: 'currency',
      currency: 'EGP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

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
    const headers = ['Event Name', 'Event Type', 'Date', 'Ticket Price', 'Attendees', 'Total Revenue'];
    const rows = filteredEvents.map(event => {
      const attendees = event.registeredUsers?.length || event.attendees?.length || 0;
      const ticketPrice = event.ticketPrice || event.price || 0;
      const revenue = getEventRevenue(event);
      return [
        event.title || 'N/A',
        event.type || 'N/A',
        formatDate(event.startAt),
        ticketPrice,
        attendees,
        revenue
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
    a.download = `revenue-report-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-success"></span>
          <p className="mt-4 text-gray-600 font-medium">Loading revenue data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      {/* Header */}
      <div style={{
        background: '#ffffff',
        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
        borderBottom: '3px solid #10b981',
        padding: '0'
      }}>
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div style={{
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <FaDollarSign style={{ fontSize: '40px', color: '#ffffff' }} />
              </div>
              <div>
                <h1 style={{
                  fontSize: '32px',
                  fontWeight: '700',
                  color: '#059669',
                  margin: '0',
                  lineHeight: '1.2',
                  letterSpacing: '-0.5px'
                }}>
                  Revenue Analytics
                </h1>
                <p style={{
                  fontSize: '16px',
                  fontWeight: '500',
                  color: '#10b981',
                  margin: '4px 0 0 0',
                  lineHeight: '1.4'
                }}>
                  Sales report containing all revenue from different events (EGP)
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate('/events-office/dashboard')}
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                border: 'none',
                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.4)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(16, 185, 129, 0.3)';
              }}
              title="Back to Dashboard"
            >
              <FaArrowLeft style={{ fontSize: '24px', color: '#ffffff' }} />
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <span>{error}</span>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-green-500 transform hover:scale-105 transition-transform duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Total Revenue</p>
                <p className="text-4xl font-bold text-green-600">{formatCurrency(totalRevenue)}</p>
                <p className="text-xs text-gray-500 mt-2">Across all events</p>
              </div>
              <div className="bg-green-100 rounded-full p-4">
                <FaDollarSign className="text-4xl text-green-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-emerald-500 transform hover:scale-105 transition-transform duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Total Events</p>
                <p className="text-4xl font-bold text-emerald-600">{totalEvents}</p>
                <p className="text-xs text-gray-500 mt-2">Revenue generating</p>
              </div>
              <div className="bg-emerald-100 rounded-full p-4">
                <FaChartLine className="text-4xl text-emerald-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-teal-500 transform hover:scale-105 transition-transform duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Avg per Event</p>
                <p className="text-4xl font-bold text-teal-600">{formatCurrency(avgRevenuePerEvent)}</p>
                <p className="text-xs text-gray-500 mt-2">Average revenue</p>
              </div>
              <div className="bg-teal-100 rounded-full p-4">
                <FaChartLine className="text-4xl text-teal-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Revenue by Type */}
        {Object.keys(revenueByType).length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <span className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-4 py-2 rounded-lg">
                💰 Revenue by Event Type
              </span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(revenueByType).map(([type, data]) => (
                <div key={type} className="bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-200 rounded-xl p-5 hover:shadow-lg transition-shadow duration-300">
                  <div className="flex justify-between items-start mb-3">
                    <span className="font-bold capitalize text-xl text-gray-800">{type}</span>
                    <span className="badge badge-success badge-lg">{data.count}</span>
                  </div>
                  <div className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mb-2">
                    {formatCurrency(data.revenue)}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">Total Revenue</div>
                  <div className="bg-white rounded-lg px-3 py-2">
                    <div className="text-xs text-gray-500">Avg per Event</div>
                    <div className="text-lg font-semibold text-green-600">
                      {formatCurrency(data.revenue / data.count)}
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
              <FaFilter className="text-green-600" /> 
              <span>Filters & Sorting</span>
            </h2>
            <button 
              className="btn btn-success gap-2 shadow-lg hover:shadow-xl"
              onClick={exportToCSV}
            >
              <FaFileDownload /> Export to CSV
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold text-gray-700 flex items-center gap-2">
                  <FaSearch className="text-green-600" /> Filter by Event Name
                </span>
              </label>
              <input
                type="text"
                placeholder="Search events..."
                className="input input-bordered focus:input-success"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold text-gray-700">Filter by Event Type</span>
              </label>
              <select
                className="select select-bordered focus:select-success"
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
                className="input input-bordered focus:input-success"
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
                className="input input-bordered focus:input-success"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold text-gray-700">Sort by Revenue</span>
              </label>
              <select
                className="select select-bordered focus:select-success"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="desc">💰 Highest to Lowest</option>
                <option value="asc">📉 Lowest to Highest</option>
              </select>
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
                setSortOrder('desc');
              }}
            >
              ✕ Clear All Filters
            </button>
            <div className="flex gap-2 items-center">
              <div className="badge badge-lg badge-success gap-2">
                📊 Showing {filteredEvents.length} of {events.length} events
              </div>
              <div className="badge badge-lg badge-info gap-2">
                {sortOrder === 'desc' ? '⬇️ Sorted: High → Low' : '⬆️ Sorted: Low → High'}
              </div>
            </div>
          </div>
        </div>

        {/* Revenue Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4">
            <h2 className="text-2xl font-bold text-white flex items-center justify-between">
              <span>💵 Detailed Revenue Breakdown</span>
              <span className="text-sm font-normal">
                {sortOrder === 'desc' ? 'Sorted: Highest Revenue First' : 'Sorted: Lowest Revenue First'}
              </span>
            </h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="text-left font-bold text-gray-700">Rank</th>
                  <th className="text-left font-bold text-gray-700">Event Name</th>
                  <th className="text-center font-bold text-gray-700">Type</th>
                  <th className="text-center font-bold text-gray-700">Date</th>
                  <th className="text-center font-bold text-gray-700">Ticket Price</th>
                  <th className="text-center font-bold text-gray-700">Attendees</th>
                  <th className="text-center font-bold text-gray-700">Total Revenue</th>
                </tr>
              </thead>
              <tbody>
                {sortedEvents.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12">
                      <div className="flex flex-col items-center gap-3">
                        <FaDollarSign className="text-6xl text-gray-300" />
                        <p className="text-xl text-gray-500 font-medium">No revenue data matches your filters</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  sortedEvents.map((event, index) => {
                    const attendees = event.registeredUsers?.length || event.attendees?.length || 0;
                    const ticketPrice = event.ticketPrice || event.price || 0;
                    const revenue = getEventRevenue(event);
                    
                    return (
                      <tr key={event._id || index} className="hover:bg-green-50 transition-colors duration-200">
                        <td className="text-center">
                          <div className="flex items-center justify-center">
                            <span className={`badge badge-lg ${
                              index === 0 ? 'badge-warning' : 
                              index === 1 ? 'badge-neutral' : 
                              index === 2 ? 'badge-accent' : 
                              'badge-ghost'
                            }`}>
                              {sortOrder === 'desc' ? (
                                index < 3 ? ['🥇', '🥈', '🥉'][index] : `#${index + 1}`
                              ) : (
                                `#${index + 1}`
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="font-semibold text-gray-800">{event.title || 'Untitled'}</td>
                        <td className="text-center">
                          <span className="badge badge-success badge-lg capitalize">
                            {event.type || 'N/A'}
                          </span>
                        </td>
                        <td className="text-center text-sm text-gray-600">{formatDate(event.startAt)}</td>
                        <td className="text-center text-gray-700 font-semibold">
                          {formatCurrency(ticketPrice)}
                        </td>
                        <td className="text-center">
                          <span className="badge badge-lg badge-info">{attendees}</span>
                        </td>
                        <td className="text-center">
                          <span className={`font-bold text-xl px-4 py-2 rounded-full shadow-lg ${
                            index === 0 && sortOrder === 'desc' 
                              ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white'
                              : 'bg-gradient-to-r from-green-500 to-emerald-500 text-white'
                          }`}>
                            {formatCurrency(revenue)}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
