import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function MyEvents() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [upcoming, setUpcoming] = useState([]);
  const [past, setPast] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
        if (userStr) {
          try { setEmail(JSON.parse(userStr)?.email || ''); } catch {}
        }
        const res = await fetch('http://localhost:4000/api/events/my-registrations', {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.message || 'Failed to load your events');
        }
        const data = await res.json();
        setUpcoming(data.upcoming || []);
        setPast(data.past || []);
      } catch (e) {
        setError(e.message || 'Failed to load your events');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const formatDate = (dateString) => new Date(dateString).toLocaleString('en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const EventCard = ({ item }) => (
    <div className="rounded-xl border border-gray-200 p-4 shadow-sm bg-white">
      <div className="flex items-start justify-between">
        <h3 className="text-lg font-semibold">{item.title}</h3>
        {item.type && <span className="badge badge-sm">{item.type}</span>}
      </div>
      <div className="mt-2 text-sm text-gray-600">
        <div><span className="font-medium">Date:</span> {formatDate(item.startAt)}</div>
        {item.endAt && <div><span className="font-medium">Ends:</span> {formatDate(item.endAt)}</div>}
        <div><span className="font-medium">Location:</span> {item.location || 'TBA'}</div>
      </div>
      <div className="mt-3">
        <button className="btn btn-primary btn-sm" onClick={() => navigate(`/events/${item._id || item.id}`)}>View Event</button>
      </div>
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">My Events</h1>
          <p className="text-gray-600">{email ? `Showing events for: ${email}` : 'View and manage your registered events'}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="text-blue-600 hover:underline bg-transparent p-0 border-none shadow-none outline-none focus:outline-none active:outline-none appearance-none cursor-pointer"
        >
          ← Back to Dashboard
        </button>
      </div>

      {error && (
        <div className="alert alert-error mb-6">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-gray-500">Loading your events…</div>
      ) : (
        <div>
          <section className="mb-10">
            <h2 className="text-2xl font-semibold mb-3">
              Upcoming <span className="badge badge-outline align-middle ml-2">{upcoming.length}</span>
            </h2>
            {upcoming.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {upcoming.map((item) => (
                  <EventCard key={item._id || item.id} item={item} />
                ))}
              </div>
            ) : (
              <div className="text-gray-500">No upcoming events registered.</div>
            )}
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3">
              Past <span className="badge badge-outline align-middle ml-2">{past.length}</span>
            </h2>
            {past.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {past.map((item) => (
                  <EventCard key={item._id || item.id} item={item} />
                ))}
              </div>
            ) : (
              <div className="text-gray-500">No past events.</div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}