import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './CourtListing.css';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token from either storage
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function CourtListing() {
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [reserving, setReserving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCourts();
  }, []);

  const fetchCourts = async () => {
    setLoading(true);
    setError('');
    const token = getToken();
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/courts`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) throw new Error('Failed to fetch courts');
      const data = await response.json();
      setCourts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCourtDetails = async (courtId) => {
    const token = getToken();
    try {
      const response = await fetch(`${API_BASE}/courts/${courtId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch court details');
      const data = await response.json();
      setSelectedCourt(data);
      setShowModal(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const generateTimeSlots = (court) => {
    if (!court?.operatingHours) return [];
    const slots = [];
    const [startHour] = court.operatingHours.open.split(':').map(Number);
    const [endHour] = court.operatingHours.close.split(':').map(Number);
    
    for (let i = startHour; i < endHour; i++) {
      slots.push({
        start: `${String(i).padStart(2, '0')}:00`,
        end: `${String(i + 1).padStart(2, '0')}:00`,
      });
    }
    return slots;
  };

  const isSlotBooked = (slot) => {
    if (!selectedCourt?.reservations) return false;
    return selectedCourt.reservations.find(
      r => r.date === selectedDate && r.startAt === slot.start
    );
  };

  const handleReserve = async (slot) => {
    if (!window.confirm(`Reserve ${selectedCourt.name} on ${selectedDate} from ${slot.start} to ${slot.end}?`)) {
      return;
    }

    setReserving(true);
    setError('');
    const token = getToken();

    try {
      const response = await fetch(`${API_BASE}/courts/${selectedCourt._id}/reserve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          date: selectedDate,
          startAt: slot.start,
          endAt: slot.end
        })
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Reservation failed');

      alert(`✓ Reserved from ${slot.start} to ${slot.end}`);
      await fetchCourtDetails(selectedCourt._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setReserving(false);
    }
  };

  if (loading) {
    return (
      <div className="court-listing-container">
        <div className="loading-spinner">Loading courts...</div>
      </div>
    );
  }

  return (
    <div className="court-listing-container">
      <div className="court-header">
        <h1>Campus Courts</h1>
        <Link to="/dashboard" className="back-link">← Back to Dashboard</Link>
      </div>

      {error && <div className="error-message">{error}</div>}

      {courts.length === 0 ? (
        <div className="no-courts">No courts available at the moment.</div>
      ) : (
        <div className="courts-grid">
          {courts.map((court) => (
            <div key={court._id} className={`court-card ${court.type}`}>
              <h2>{court.name}</h2>
              <p className="court-type">{court.type.toUpperCase()}</p>
              <div className="court-hours">
                <strong>Hours:</strong> {court.operatingHours.open} - {court.operatingHours.close}
              </div>
              <button 
                className="reserve-btn" 
                onClick={() => fetchCourtDetails(court._id)}
              >
                View & Reserve
              </button>
            </div>
          ))}
        </div>
      )}

      {showModal && selectedCourt && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{selectedCourt.name}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>

            <div className="modal-body">
              <div className="date-picker">
                <label>Select Date:</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <h3>Available Slots for {selectedDate}</h3>
              <div className="time-slots">
                {generateTimeSlots(selectedCourt).map((slot, index) => {
                  const reservation = isSlotBooked(slot);
                  const booked = !!reservation;
                  return (
                    <button
                      key={index}
                      className={`time-slot ${booked ? 'booked' : ''}`}
                      onClick={() => !booked && handleReserve(slot)}
                      disabled={booked || reserving}
                      title={booked && reservation ? `Reserved by ${reservation.studentName} (${reservation.studentUniId})` : ''}
                    >
                      {slot.start} - {slot.end}
                      {booked && reservation && (
                        <span className="booked-label">
                          Booked
                          <br />
                          <small style={{ fontSize: '0.75em' }}>
                            {reservation.studentName}
                            <br />
                            ID: {reservation.studentUniId}
                          </small>
                        </span>
                      )}
                      {booked && !reservation && <span className="booked-label">Booked</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
