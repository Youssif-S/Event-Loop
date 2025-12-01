import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCertificate, FaCalendarAlt, FaHistory, FaInbox } from 'react-icons/fa';
import EventCard from '../components/EventCard';
import toast from 'react-hot-toast';

const API_BASE = 'http://localhost:4000/api';

export default function MyEvents() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [events, setEvents] = useState({ upcoming: [], past: [] });
  const [requestingCert, setRequestingCert] = useState({});

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE}/events/my-registrations`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });

        if (!res.ok) throw new Error('Failed to load events');

        const data = await res.json();
        setEvents({
          upcoming: data.upcoming || [],
          past: data.past || []
        });
      } catch (e) {
        toast.error('Failed to load your events');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleRequestCertificate = async (eventId, eventTitle, e) => {
    e.stopPropagation();

    if (!window.confirm(`Request Certificate for "${eventTitle}"?`)) return;

    setRequestingCert(prev => ({ ...prev, [eventId]: true }));
    const toastId = toast.loading('Requesting certificate...');

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/events/${eventId}/request-certificate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(`Certificate sent to ${data.email}`, { id: toastId });
      } else {
        toast.error(data.message || 'Failed to request certificate', { id: toastId });
      }
    } catch (err) {
      toast.error('Error requesting certificate', { id: toastId });
    } finally {
      setRequestingCert(prev => ({ ...prev, [eventId]: false }));
    }
  };

  // Helper to adapt API response to EventCard props if needed
  // The API returns event objects directly in upcoming/past arrays usually
  // If structure differs, we map it here. Assuming structure is compatible for now.

  const currentEvents = activeTab === 'upcoming' ? events.upcoming : events.past;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
          <h1 className="text-4xl font-black mb-2">My Events</h1>
          <p className="text-base-content/60 text-lg">Manage your registrations and history</p>
        </div>

        <div className="tabs tabs-boxed bg-base-100 p-2 rounded-2xl shadow-sm">
          <a
            className={`tab tab-lg rounded-xl transition-all duration-300 ${activeTab === 'upcoming' ? 'tab-active bg-primary text-white shadow-md' : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            <FaCalendarAlt className="mr-2" /> Upcoming
            <span className="ml-2 badge badge-sm bg-white/20 border-0 text-current">{events.upcoming.length}</span>
          </a>
          <a
            className={`tab tab-lg rounded-xl transition-all duration-300 ${activeTab === 'past' ? 'tab-active bg-secondary text-white shadow-md' : ''}`}
            onClick={() => setActiveTab('past')}
          >
            <FaHistory className="mr-2" /> Past
            <span className="ml-2 badge badge-sm bg-white/20 border-0 text-current">{events.past.length}</span>
          </a>
        </div>
      </div>

      {loading ? (
        <div className="min-h-[400px] flex justify-center items-center">
          <span className="loading loading-spinner loading-lg text-primary"></span>
        </div>
      ) : currentEvents.length === 0 ? (
        <div className="card bg-base-100 shadow-xl border border-base-200 rounded-[2.5rem] py-20 text-center">
          <div className="card-body items-center">
            <div className="w-24 h-24 bg-base-200 rounded-full flex items-center justify-center mb-6">
              <FaInbox className="text-4xl text-base-content/20" />
            </div>
            <h3 className="text-2xl font-bold mb-2">No events found</h3>
            <p className="text-base-content/60 mb-8">You haven't registered for any {activeTab} events yet.</p>
            <button onClick={() => navigate('/events/browse')} className="btn btn-primary btn-lg rounded-full px-8">
              Browse Events
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {currentEvents.map((event) => {
            // Check certificate eligibility
            const isWorkshop = event.type === 'workshop';
            const eventEnd = event.endAt ? new Date(event.endAt) : new Date(event.startAt);
            const hasEnded = eventEnd < new Date();
            const canGetCertificate = activeTab === 'past' && isWorkshop && hasEnded;

            return (
              <div key={event._id} className="relative group h-full">
                <EventCard
                  event={event}
                  isFavorite={false} // Favorites handled in browse page, or we can fetch here too
                  onToggleFavorite={(id, e) => { e.stopPropagation(); /* Optional: implement fav toggle */ }}
                  onClick={() => navigate(`/events/${event._id}`)}
                />

                {/* Certificate Overlay/Button for Past Events */}
                {canGetCertificate && (
                  <div className="absolute top-4 right-4 z-10">
                    <button
                      onClick={(e) => handleRequestCertificate(event._id, event.title, e)}
                      disabled={requestingCert[event._id]}
                      className="btn btn-sm btn-success shadow-lg gap-2 rounded-full border-2 border-white"
                      title="Get Certificate"
                    >
                      {requestingCert[event._id] ? (
                        <span className="loading loading-spinner loading-xs"></span>
                      ) : (
                        <>
                          <FaCertificate /> Certificate
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}