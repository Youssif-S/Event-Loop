import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaChevronLeft, FaChevronRight, FaCalendarAlt, FaMapMarkerAlt, FaClock, FaUsers } from 'react-icons/fa';
import toast from 'react-hot-toast';

const API_BASE = 'http://localhost:4000/api';

export default function EventCalendar() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState(null);

  useEffect(() => {
    fetchEvents();
  }, [currentMonth, currentYear]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/events?upcoming=true`);
      if (!response.ok) throw new Error('Failed to fetch events');

      const data = await response.json();
      setEvents(data);
    } catch (err) {
      toast.error('Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (month, year) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (month, year) => new Date(year, month, 1).getDay();

  const getEventsForDate = (date) => {
    return events.filter(event => {
      const eventDate = new Date(event.startAt);
      return eventDate.getDate() === date &&
        eventDate.getMonth() === currentMonth &&
        eventDate.getFullYear() === currentYear;
    });
  };

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
    setSelectedDate(null);
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
    setSelectedDate(null);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysInMonth = getDaysInMonth(currentMonth, currentYear);
  const firstDay = getFirstDayOfMonth(currentMonth, currentYear);

  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : [];

  const getEventTypeColor = (type) => {
    const colors = {
      bazaar: 'bg-primary text-primary-content',
      conference: 'bg-secondary text-secondary-content',
      trip: 'bg-accent text-accent-content',
      workshop: 'bg-info text-info-content',
      booth: 'bg-success text-success-content',
      other: 'bg-neutral text-neutral-content'
    };
    return colors[type] || 'bg-neutral text-neutral-content';
  };

  return (
    <div className="min-h-screen bg-base-200/50 py-10">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
          <div>
            <h1 className="text-4xl font-black text-base-content mb-2">Event Calendar</h1>
            <p className="text-base-content/60 text-lg">Plan your schedule ahead</p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="btn btn-ghost gap-2 rounded-full hover:bg-base-200"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Calendar Card */}
          <div className="lg:col-span-2 card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200 overflow-hidden">
            <div className="card-body p-8">
              {/* Calendar Header */}
              <div className="flex justify-between items-center mb-8">
                <button className="btn btn-circle btn-ghost hover:bg-base-200" onClick={prevMonth}>
                  <FaChevronLeft />
                </button>
                <h2 className="text-2xl font-black text-base-content">
                  {monthNames[currentMonth]} <span className="text-primary">{currentYear}</span>
                </h2>
                <button className="btn btn-circle btn-ghost hover:bg-base-200" onClick={nextMonth}>
                  <FaChevronRight />
                </button>
              </div>

              {loading ? (
                <div className="flex justify-center items-center min-h-[400px]">
                  <span className="loading loading-spinner loading-lg text-primary"></span>
                </div>
              ) : (
                <>
                  {/* Day Labels */}
                  <div className="grid grid-cols-7 gap-2 mb-4">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="text-center font-bold text-sm text-base-content/40 uppercase tracking-wider">
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-2 md:gap-4">
                    {calendarDays.map((day, index) => {
                      if (day === null) {
                        return <div key={index} className="aspect-square"></div>;
                      }

                      const dayEvents = getEventsForDate(day);
                      const isToday = day === new Date().getDate() &&
                        currentMonth === new Date().getMonth() &&
                        currentYear === new Date().getFullYear();
                      const isSelected = day === selectedDate;

                      return (
                        <div
                          key={index}
                          onClick={() => setSelectedDate(day)}
                          className={`
                            aspect-square rounded-2xl p-2 cursor-pointer transition-all duration-300 relative group
                            ${isToday ? 'ring-2 ring-primary ring-offset-2' : 'border border-base-200'}
                            ${isSelected ? 'bg-primary text-white shadow-lg scale-105 z-10' : 'bg-base-100 hover:shadow-md hover:border-primary/30'}
                          `}
                        >
                          <div className={`text-sm font-bold mb-1 ${isSelected ? 'text-white' : 'text-base-content'}`}>{day}</div>

                          {/* Event Dots */}
                          <div className="flex flex-wrap gap-1 content-end h-[calc(100%-1.5rem)]">
                            {dayEvents.slice(0, 4).map((event, i) => (
                              <div
                                key={event._id}
                                className={`w-2 h-2 rounded-full ${getEventTypeColor(event.type).split(' ')[0]}`}
                                title={event.title}
                              />
                            ))}
                            {dayEvents.length > 4 && (
                              <div className="w-2 h-2 rounded-full bg-base-content/20" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Side Panel: Selected Date Events */}
          <div className="lg:col-span-1 space-y-6">
            <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200 h-full">
              <div className="card-body p-6">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <FaCalendarAlt className="text-primary" />
                  {selectedDate
                    ? `${monthNames[currentMonth]} ${selectedDate}`
                    : 'Select a date'}
                </h3>

                {!selectedDate ? (
                  <div className="flex flex-col items-center justify-center h-64 text-center opacity-50">
                    <FaCalendarAlt className="text-6xl mb-4" />
                    <p>Click on a date to view events</p>
                  </div>
                ) : selectedDateEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-center opacity-50">
                    <div className="text-4xl mb-2">😴</div>
                    <p>No events scheduled</p>
                  </div>
                ) : (
                  <div className="space-y-4 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
                    {selectedDateEvents.map(event => (
                      <div
                        key={event._id}
                        className="group bg-base-200/50 hover:bg-white p-4 rounded-2xl transition-all hover:shadow-lg border border-transparent hover:border-base-200 cursor-pointer"
                        onClick={() => navigate(`/events/${event._id}`)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <span className={`badge badge-sm border-0 ${getEventTypeColor(event.type)}`}>
                            {event.type}
                          </span>
                          <span className="text-xs font-bold text-base-content/40">
                            {new Date(event.startAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <h4 className="font-bold text-base-content mb-2 group-hover:text-primary transition-colors">
                          {event.title}
                        </h4>

                        <div className="space-y-1 text-xs text-base-content/60">
                          {event.location && (
                            <div className="flex items-center gap-2">
                              <FaMapMarkerAlt /> {event.location}
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <FaUsers /> {event.attendees?.length || 0} / {event.capacity}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Legend */}
            <div className="card bg-base-100 shadow-lg rounded-[2rem] border border-base-200">
              <div className="card-body p-6">
                <h4 className="text-sm font-bold uppercase text-base-content/40 mb-4">Event Types</h4>
                <div className="flex flex-wrap gap-2">
                  {['bazaar', 'conference', 'trip', 'workshop', 'booth', 'other'].map(type => (
                    <div key={type} className="flex items-center gap-2 bg-base-200 rounded-full px-3 py-1">
                      <div className={`w-2 h-2 rounded-full ${getEventTypeColor(type).split(' ')[0]}`}></div>
                      <span className="text-xs font-bold capitalize">{type}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
