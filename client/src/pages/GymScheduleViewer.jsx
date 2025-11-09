import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { FaCalendarAlt, FaClock, FaTag, FaArrowLeft, FaArrowRight, FaUsers, FaCheckCircle } from 'react-icons/fa';

const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

export default function GymScheduleViewer() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingLoading, setBookingLoading] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    // Get user ID from token
    const token = getToken();
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setCurrentUserId(payload.id || payload._id || payload.userId);
      } catch (e) {
        console.error('Failed to decode token', e);
      }
    }
  }, []);

  useEffect(() => {
    const fetchSessions = async () => {
      setLoading(true);
      setError('');
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1; // API expects 1-12
      const token = getToken();

      try {
        const res = await fetch(`/api/sessions?year=${year}&month=${month}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({ message: 'Failed to fetch schedule' }));
          throw new Error(errData.message);
        }
        const data = await res.json();
        setSessions(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || 'An error occurred while fetching the schedule.');
        setSessions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, [currentDate]);

  const groupedSessions = useMemo(() => {
    return sessions.reduce((acc, session) => {
      const sessionDate = new Date(session.date).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      if (!acc[sessionDate]) {
        acc[sessionDate] = [];
      }
      acc[sessionDate].push(session);
      return acc;
    }, {});
  }, [sessions]);

  const handleMonthChange = (offset) => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate);
      newDate.setMonth(newDate.getMonth() + offset);
      return newDate;
    });
  };

  const handleBookSession = async (sessionId) => {
    const token = getToken();
    if (!token) {
      alert('Please log in to book a session');
      return;
    }

    setBookingLoading(sessionId);
    
    try {
      const res = await fetch(`/api/sessions/${sessionId}/book`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.message || 'Failed to book session');
      }

      alert('✓ Successfully booked gym session!');
      
      // Refresh sessions to update booking counts
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      const refreshRes = await fetch(`/api/sessions?year=${year}&month=${month}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        setSessions(Array.isArray(refreshData) ? refreshData : []);
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setBookingLoading(null);
    }
  };

  const isSessionFull = (session) => {
    return session.bookings?.length >= session.maxParticipants;
  };

  const isUserBooked = (session) => {
    if (!currentUserId || !session.bookings) return false;
    return session.bookings.some(booking => 
      booking === currentUserId || booking.toString() === currentUserId.toString()
    );
  };

  const isSessionPast = (session) => {
    const sessionDate = new Date(session.date);
    sessionDate.setUTCHours(0, 0, 0, 0);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    return sessionDate < today;
  };

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Gym Schedule</h1>
              <p className="text-gray-500">Browse and book upcoming gym sessions.</p>
            </div>
            <Link to="/dashboard" className="text-primary hover:underline mt-4 sm:mt-0">
              &larr; Back to Dashboard
            </Link>
          </div>

          <div className="flex justify-between items-center bg-gray-100 rounded-lg p-4">
            <button onClick={() => handleMonthChange(-1)} className="btn btn-ghost">
              <FaArrowLeft className="mr-2" /> Previous Month
            </button>
            <h2 className="text-xl font-semibold text-gray-700 text-center">{monthName}</h2>
            <button onClick={() => handleMonthChange(1)} className="btn btn-ghost">
              Next Month <FaArrowRight className="ml-2" />
            </button>
          </div>
        </div>

        {loading && (
          <div className="text-center py-10">
            <span className="loading loading-spinner loading-lg text-primary"></span>
            <p className="mt-2 text-gray-600">Loading schedule...</p>
          </div>
        )}

        {error && (
          <div className="alert alert-error shadow-lg">
            <div>
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span>Error: {error}</span>
            </div>
          </div>
        )}

        {!loading && !error && sessions.length === 0 && (
          <div className="text-center py-10 bg-white rounded-lg shadow">
            <FaCalendarAlt className="mx-auto text-5xl text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-700">No Sessions Found</h3>
            <p className="text-gray-500">There are no scheduled sessions for {monthName}.</p>
          </div>
        )}

        {!loading && !error && Object.keys(groupedSessions).length > 0 && (
          <div className="space-y-8">
            {Object.entries(groupedSessions).map(([date, daySessions]) => (
              <div key={date}>
                <h3 className="text-2xl font-bold text-gray-800 mb-4 border-b-2 border-primary pb-2">{date}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {daySessions.map(session => {
                    const isFull = isSessionFull(session);
                    const isBooked = isUserBooked(session);
                    const isPast = isSessionPast(session);
                    const canBook = !isFull && !isBooked && !isPast;
                    
                    return (
                      <div key={session._id} className="bg-white rounded-lg shadow-lg overflow-hidden transform hover:scale-105 transition-transform duration-300">
                        <div className="p-6">
                          <h4 className="text-xl font-bold text-gray-900 mb-2">{session.name}</h4>
                          <div className="flex items-center text-gray-600 mb-2">
                            <FaTag className="mr-2 text-primary" />
                            <span>{session.type}</span>
                          </div>
                          <div className="flex items-center text-gray-600 mb-2">
                            <FaClock className="mr-2 text-primary" />
                            <span>{session.startTime} - {session.endTime}</span>
                          </div>
                          <div className="flex items-center text-gray-600 mb-4">
                            <FaUsers className="mr-2 text-primary" />
                            <span className={isFull ? 'text-red-600 font-semibold' : ''}>
                              {session.bookings?.length || 0} / {session.maxParticipants} participants
                            </span>
                          </div>
                          
                          {isBooked && (
                            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-3 flex items-center">
                              <FaCheckCircle className="mr-2" />
                              <span className="font-semibold">You're registered!</span>
                            </div>
                          )}
                          
                          {isPast && !isBooked && (
                            <div className="bg-gray-100 border border-gray-400 text-gray-600 px-4 py-3 rounded mb-3">
                              <span>Session has passed</span>
                            </div>
                          )}
                          
                          <button 
                            onClick={() => handleBookSession(session._id)}
                            disabled={!canBook || bookingLoading === session._id}
                            className={`btn w-full ${
                              isBooked 
                                ? 'btn-success' 
                                : isFull 
                                ? 'btn-disabled' 
                                : isPast
                                ? 'btn-disabled'
                                : 'btn-primary'
                            }`}
                            title={
                              isBooked 
                                ? 'Already booked' 
                                : isFull 
                                ? 'Session is full' 
                                : isPast
                                ? 'Session has passed'
                                : 'Click to book'
                            }
                          >
                            {bookingLoading === session._id ? (
                              <span className="loading loading-spinner"></span>
                            ) : isBooked ? (
                              <>
                                <FaCheckCircle className="mr-2" />
                                Registered
                              </>
                            ) : isFull ? (
                              'Full'
                            ) : isPast ? (
                              'Past Session'
                            ) : (
                              'Book Now'
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
