import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './CourtListing.css';

const CourtListing = () => {
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [selectedDate, setSelectedDate] = useState({});    // courtId -> 'YYYY-MM-DD'
  const [selectedStart, setSelectedStart] = useState({});  // courtId -> 'HH:mm'
  const [selectedEnd, setSelectedEnd] = useState({});      // courtId -> 'HH:mm'

  const getToken = () =>
    localStorage.getItem('token') || sessionStorage.getItem('token') || '';

  const fetchCourts = async () => {
    setLoading(true);
    setErr('');
    try {
      const res = await fetch('/api/courts');
      if (!res.ok) throw new Error('Failed to load courts');
      const data = await res.json();
      setCourts(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(e.message || 'Failed to load courts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourts();
  }, []);

  const handleReserve = async (courtId) => {
    setErr(''); setMsg('');
    const date = selectedDate[courtId];
    const startAt = selectedStart[courtId];
    const endAt = selectedEnd[courtId];
    if (!date || !startAt || !endAt) {
      setErr('Please select date, start time, and end time.');
      return;
    }
    if (startAt >= endAt) {
      setErr('End time must be after start time.');
      return;
    }
    try {
      const res = await fetch(`/api/courts/${courtId}/reserve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ date, startAt, endAt })
      });
      if (res.status === 409) { setErr('Time slot already reserved.'); return; }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Reservation failed');
      }
      await fetchCourts();
      setMsg('Reservation successful.');
    } catch (e) { setErr(e.message || 'Reservation failed'); }
  };

  if (loading) return <div className="loading">Loading courts...</div>;

  return (
    <div className="court-listing-container">
      <div className="court-header">
        <h1>Campus Courts</h1>
        <Link to="/dashboard" className="back-link">← Back to Dashboard</Link>
      </div>

      {err && <div className="error" style={{ color: '#b91c1c', padding: 12 }}>{err}</div>}
      {msg && <div className="success" style={{ color: '#0b5cff', padding: 12 }}>{msg}</div>}

      <div className="courts-grid">
        {courts.map((court) => {
          const cid = court._id || court.id;
          const date = selectedDate[cid] || '';
          const minTime = court.operatingHours?.open || '00:00';
          const maxTime = court.operatingHours?.close || '23:59';
          const reservations = (court.reservations || []).filter(r => r.date === date);

          return (
            <div key={cid} className={`court-card ${(court.type || '').toLowerCase()}`}>
              <h2>{court.name}</h2>
              <p className="court-location">
                Type: {court.type} • Hours: {court.operatingHours?.open} - {court.operatingHours?.close}
              </p>

              <div className="availability">
                <h3>Reserve</h3>
                <div className="row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label>Select date</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setSelectedDate((s) => ({ ...s, [cid]: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label>Start time</label>
                    <input
                      type="time"
                      min={minTime}
                      max={maxTime}
                      step="1800"
                      value={selectedStart[cid] || ''}
                      onChange={(e) => setSelectedStart((s) => ({ ...s, [cid]: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label>End time</label>
                    <input
                      type="time"
                      min={minTime}
                      max={maxTime}
                      step="1800"
                      value={selectedEnd[cid] || ''}
                      onChange={(e) => setSelectedEnd((s) => ({ ...s, [cid]: e.target.value }))}
                    />
                  </div>
                </div>

                {date && (
                  <div style={{ marginTop: 12 }}>
                    <h4>Booked intervals for {date}:</h4>
                    {reservations.length === 0 ? (
                      <div className="small">No reservations yet.</div>
                    ) : (
                      <ul>
                        {reservations.map((r, i) => (
                          <li key={i}>{r.startAt} - {r.endAt}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <button
                className="reserve-btn"
                onClick={() => handleReserve(cid)}
                disabled={!selectedDate[cid] || !selectedStart[cid] || !selectedEnd[cid] || (selectedStart[cid] >= selectedEnd[cid])}
              >
                Reserve Court
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CourtListing;
