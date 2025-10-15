import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { FaCalendarAlt, FaClock, FaTag, FaArrowLeft, FaArrowRight } from 'react-icons/fa';

export default function GymScheduleViewer() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSessions = async () => {
      setLoading(true);
      setError('');
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1; // API expects 1-12

      try {
        const res = await fetch(`/api/sessions?year=${year}&month=${month}`);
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
                  {daySessions.map(session => (
                    <div key={session._id} className="bg-white rounded-lg shadow-lg overflow-hidden transform hover:scale-105 transition-transform duration-300">
                      <div className="p-6">
                        <h4 className="text-xl font-bold text-gray-900 mb-2">{session.name}</h4>
                        <div className="flex items-center text-gray-600 mb-2">
                          <FaTag className="mr-2 text-primary" />
                          <span>{session.type}</span>
                        </div>
                        <div className="flex items-center text-gray-600 mb-4">
                          <FaClock className="mr-2 text-primary" />
                          <span>{session.startTime} - {session.endTime}</span>
                        </div>
                        <button className="btn btn-primary w-full">
                          Book Now
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
