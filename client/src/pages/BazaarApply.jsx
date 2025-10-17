import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

export default function BazaarApply() {
  const { bazaarId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const [bazaar, setBazaar] = useState(null);
  const [boothSize, setBoothSize] = useState('2x2');
  const [attendees, setAttendees] = useState([
    { name: '', email: '' }
  ]);

  useEffect(() => {
    fetchBazaar();
  }, [bazaarId]);

  const fetchBazaar = async () => {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_BASE}/events/${bazaarId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch bazaar details');
      }

      const data = await response.json();
      
      if (data.type !== 'bazaar') {
        setError('This event is not a bazaar');
        return;
      }

      setBazaar(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAttendee = () => {
    if (attendees.length < 5) {
      setAttendees([...attendees, { name: '', email: '' }]);
    }
  };

  const handleRemoveAttendee = (index) => {
    if (attendees.length > 1) {
      setAttendees(attendees.filter((_, i) => i !== index));
    }
  };

  const handleAttendeeChange = (index, field, value) => {
    const newAttendees = [...attendees];
    newAttendees[index][field] = value;
    setAttendees(newAttendees);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      // Filter out empty attendees
      const validAttendees = attendees.filter(a => a.name.trim() && a.email.trim());

      if (validAttendees.length === 0) {
        setError('Please add at least one attendee');
        setSubmitting(false);
        return;
      }

      const response = await fetch(`${API_BASE}/bazaars/${bazaarId}/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          attendees: validAttendees,
          boothSize
        })
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit application');
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/bazaars/my-applications');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      </div>
    );
  }

  if (!bazaar) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="alert alert-error">
          <span>Bazaar not found</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <button 
            className="btn btn-ghost btn-sm mb-4"
            onClick={() => navigate('/bazaars')}
          >
            ← Back to Bazaars
          </button>
          <h1 className="text-4xl font-bold mb-2">Apply to Bazaar</h1>
          <h2 className="text-2xl text-base-content opacity-70">{bazaar.title}</h2>
        </div>

        {success && (
          <div className="alert alert-success mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Application submitted successfully! Redirecting...</span>
          </div>
        )}

        {error && (
          <div className="alert alert-error mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Bazaar Information */}
          <div className="card bg-base-100 shadow-xl mb-6">
            <div className="card-body">
              <h3 className="card-title">Bazaar Information</h3>
              
              {bazaar.description && (
                <p className="text-sm text-base-content opacity-70">{bazaar.description}</p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                {bazaar.location && (
                  <div>
                    <span className="font-semibold">Location:</span> {bazaar.location}
                  </div>
                )}
                {bazaar.startAt && (
                  <div>
                    <span className="font-semibold">Date:</span> {new Date(bazaar.startAt).toLocaleDateString()}
                  </div>
                )}
                {bazaar.registrationDeadline && (
                  <div className="col-span-2 text-warning">
                    <span className="font-semibold">Application Deadline:</span> {new Date(bazaar.registrationDeadline).toLocaleString()}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Booth Size Selection */}
          <div className="card bg-base-100 shadow-xl mb-6">
            <div className="card-body">
              <h3 className="card-title mb-4">Booth Size *</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div 
                  className={`card bg-base-200 cursor-pointer border-2 transition-all ${boothSize === '2x2' ? 'border-primary' : 'border-transparent'}`}
                  onClick={() => setBoothSize('2x2')}
                >
                  <div className="card-body items-center text-center">
                    <input
                      type="radio"
                      name="boothSize"
                      className="radio radio-primary"
                      checked={boothSize === '2x2'}
                      onChange={() => setBoothSize('2x2')}
                    />
                    <h4 className="card-title">2x2</h4>
                    <p className="text-sm opacity-70">Small booth (4 sq meters)</p>
                  </div>
                </div>

                <div 
                  className={`card bg-base-200 cursor-pointer border-2 transition-all ${boothSize === '4x4' ? 'border-primary' : 'border-transparent'}`}
                  onClick={() => setBoothSize('4x4')}
                >
                  <div className="card-body items-center text-center">
                    <input
                      type="radio"
                      name="boothSize"
                      className="radio radio-primary"
                      checked={boothSize === '4x4'}
                      onChange={() => setBoothSize('4x4')}
                    />
                    <h4 className="card-title">4x4</h4>
                    <p className="text-sm opacity-70">Large booth (16 sq meters)</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Attendees */}
          <div className="card bg-base-100 shadow-xl mb-6">
            <div className="card-body">
              <div className="flex justify-between items-center mb-4">
                <h3 className="card-title">Attendees (Max 5) *</h3>
                {attendees.length < 5 && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleAddAttendee}
                  >
                    + Add Attendee
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {attendees.map((attendee, index) => (
                  <div key={index} className="border rounded-lg p-4 bg-base-200">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-semibold">Attendee {index + 1}</h4>
                      {attendees.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-error"
                          onClick={() => handleRemoveAttendee(index)}
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Name *</span>
                        </label>
                        <input
                          type="text"
                          className="input input-bordered"
                          value={attendee.name}
                          onChange={(e) => handleAttendeeChange(index, 'name', e.target.value)}
                          required
                          placeholder="Full name"
                        />
                      </div>

                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Email *</span>
                        </label>
                        <input
                          type="email"
                          className="input input-bordered"
                          value={attendee.email}
                          onChange={(e) => handleAttendeeChange(index, 'email', e.target.value)}
                          required
                          placeholder="email@example.com"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-sm text-base-content opacity-70 mt-4">
                <strong>Note:</strong> You must provide at least 1 attendee and can add up to 5 attendees total.
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-4">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => navigate('/bazaars')}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="loading loading-spinner"></span>
                  Submitting...
                </>
              ) : (
                'Submit Application'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
