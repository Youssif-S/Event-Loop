import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

export default function EventCreate() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [eventType, setEventType] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userRole, setUserRole] = useState('');
  
  // Common fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [capacity, setCapacity] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [allowedRoles, setAllowedRoles] = useState([]); // Role-based restrictions
  
  // Trip-specific field
  const [price, setPrice] = useState('');
  
  // Bazaar-specific fields
  const [vendors, setVendors] = useState([{ name: '', description: '', contact: '' }]);
  
  // Conference-specific fields
  const [fullAgenda, setFullAgenda] = useState('');
  const [website, setWebsite] = useState('');
  const [requiredBudget, setRequiredBudget] = useState('');
  const [fundingSource, setFundingSource] = useState('');
  const [extraResources, setExtraResources] = useState(['']);

  // Gym-specific fields
  const [gymType, setGymType] = useState('');            // Yoga, Pilates, ...
  const [gymDate, setGymDate] = useState('');            // YYYY-MM-DD
  const [gymStartTime, setGymStartTime] = useState('');  // HH:mm
  const [gymDuration, setGymDuration] = useState(60);
  const [gymMaxParticipants, setGymMaxParticipants] = useState(20);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setUserRole(payload.role || '');
      
      const typeParam = searchParams.get('type');
      
      // For Gym sessions, only event_office is allowed
      if (typeParam === 'Gym' && payload.role !== 'event_office') {
        setError('Only Event Office members can create gym sessions');
        setTimeout(() => navigate('/dashboard'), 2000);
        return;
      }
      
      // For other events, event_office and admin are allowed
      if (typeParam !== 'Gym' && payload.role !== 'event_office' && payload.role !== 'admin') {
        setError('Only Event Office members can create events');
        setTimeout(() => navigate('/dashboard'), 2000);
        return;
      }
      
      if (typeParam && ['bazaar', 'trip', 'conference', 'workshop', 'seminar', 'other', 'Gym'].includes(typeParam)) {
        setEventType(typeParam);
      }
    } catch (e) {
      console.error('Failed to decode token', e);
      navigate('/login');
    }
  }, [navigate, searchParams]);

  const handleAddVendor = () => {
    setVendors([...vendors, { name: '', description: '', contact: '' }]);
  };

  const handleRemoveVendor = (index) => {
    setVendors(vendors.filter((_, i) => i !== index));
  };

  const handleVendorChange = (index, field, value) => {
    const newVendors = [...vendors];
    newVendors[index][field] = value;
    setVendors(newVendors);
  };

  const handleAddResource = () => setExtraResources([...extraResources, '']);
  const handleRemoveResource = (index) => setExtraResources(extraResources.filter((_, i) => i !== index));
  const handleResourceChange = (index, value) => {
    const newResources = [...extraResources];
    newResources[index] = value;
    setExtraResources(newResources);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      // Gym session creation flow
      if (eventType === 'Gym') {
        if (!gymType || !gymDate || !gymStartTime) {
          throw new Error('Type, date and start time are required');
        }
        const payload = {
          name: gymType,
          type: gymType, // aligns with backend required string
          date: gymDate,
          startTime: gymStartTime,
          durationMinutes: Number(gymDuration),
          maxParticipants: Number(gymMaxParticipants)
        };

        const res = await fetch(`${API_BASE}/sessions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });

        const text = await res.text();
        let data; try { data = JSON.parse(text); } catch { data = { message: text }; }

        if (res.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
          return;
        }
        if (res.status === 409) {
          throw new Error(data.message || 'Scheduling conflict with an existing session');
        }
        if (!res.ok) {
          throw new Error(data.message || `Failed (${res.status})`);
        }

        // Success: redirect to gym schedule for easier testing
        navigate('/gym-schedule');
        return;
      }

      // Original events creation flow (bazaar/trip/conference)
      const eventData = {
        title,
        description,
        location,
        startAt,
        endAt,
        type: eventType,
        registrationDeadline: registrationDeadline || undefined,
        allowedRoles: allowedRoles.length > 0 ? allowedRoles : undefined // Include role restrictions
      };

      if (eventType === 'trip') {
        eventData.price = price ? parseFloat(price) : undefined;
        eventData.capacity = capacity ? parseInt(capacity) : undefined; // Only trips have capacity
      } else if (eventType === 'bazaar') {
        eventData.vendors = vendors.filter(v => v.name.trim());
      } else if (eventType === 'conference') {
        eventData.fullAgenda = fullAgenda;
        eventData.website = website;
        eventData.requiredBudget = requiredBudget ? parseFloat(requiredBudget) : undefined;
        eventData.fundingSource = fundingSource;
        eventData.extraResources = extraResources.filter(r => r.trim());
      }

      const response = await fetch(`${API_BASE}/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(eventData)
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to create event');
      }

      const createdEvent = await response.json();
      navigate(`/events/${createdEvent._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!eventType) {
    return (
      <div className="min-h-screen bg-base-200">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            {/* Event Office Badge */}
            {userRole === 'event_office' && (
              <div className="alert alert-info mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span>You are authorized as <strong>Event Office</strong> to create campus events</span>
              </div>
            )}

            <h1 className="text-4xl font-bold mb-2 text-base-content">Create New Event</h1>
            <p className="text-base-content opacity-70 mb-8">Choose the type of event you want to create</p>

            {error && (
              <div className="alert alert-error mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div 
                className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow cursor-pointer border-2 border-transparent hover:border-primary"
                onClick={() => setEventType('bazaar')}
              >
                <div className="card-body items-center text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-primary mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <h2 className="card-title text-base-content">Bazaar</h2>
                  <p className="text-sm text-base-content opacity-70">Marketplace event with vendors</p>
                </div>
              </div>

              <div 
                className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow cursor-pointer border-2 border-transparent hover:border-secondary"
                onClick={() => setEventType('conference')}
              >
                <div className="card-body items-center text-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-secondary mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <h2 className="card-title text-base-content">Conference</h2>
                <p className="text-sm text-base-content opacity-70">Professional conference with agenda</p>
                </div>
              </div>

              <div 
                className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow cursor-pointer border-2 border-transparent hover:border-accent"
                onClick={() => setEventType('trip')}
              >
                <div className="card-body items-center text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-accent mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  <h2 className="card-title text-base-content">Trip</h2>
                  <p className="text-sm text-base-content opacity-70">Organized trip with pricing</p>
              </div>
            </div>

            <div 
              className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow cursor-pointer border-2 border-transparent hover:border-success"
              onClick={() => setEventType('Gym')}
            >
              <div className="card-body items-center text-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-success mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <h2 className="card-title text-base-content">Gym Session</h2>
                <p className="text-sm text-base-content opacity-70">Fitness session with scheduling</p>
            </div>
          </div>
        </div>

        <button 
          className="btn btn-ghost mt-8"
          onClick={() => navigate('/events')}
        >
          Cancel
        </button>
        </div>
      </div>
    </div>
  );
  }

  return (
    <div className="min-h-screen bg-base-200">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <button 
              className="btn btn-ghost btn-sm"
              onClick={() => {
                // If user came from a direct link with type parameter, go back to their dashboard
                // Otherwise, clear the type to show selection
                const typeParam = searchParams.get('type');
                if (typeParam) {
                  // They came from a direct link, go to dashboard
                  if (userRole === 'event_office') {
                    navigate('/events-office/dashboard');
                  } else if (userRole === 'admin') {
                    navigate('/admin/dashboard');
                  } else {
                    navigate('/dashboard');
                  }
                } else {
                  // They selected from this page, go back to selection
                  setEventType('');
                }
              }}
            >
              ← Back
            </button>
            <div>
              <h1 className="text-4xl font-bold text-base-content">
                {eventType === 'bazaar' ? 'Create Bazaar' 
                  : eventType === 'conference' ? 'Create Conference' 
                  : eventType === 'trip' ? 'Create Trip'
                  : eventType === 'Gym' ? 'Create Gym Session'
                  : 'Create Event'}
              </h1>
              <p className="text-base-content opacity-70">Fill in the details below</p>
            </div>
          </div>

          {userRole === 'event_office' && (
            <div className="alert alert-success mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <span>Creating as <strong>Event Office</strong></span>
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
          {/* Gym-specific form */}
          {eventType === 'Gym' && (
            <div className="card bg-base-100 shadow-xl mb-6">
              <div className="card-body">
                <h2 className="card-title mb-4">Gym Session Details</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label"><span className="label-text font-semibold">Type *</span></label>
                    <select
                      className="select select-bordered"
                      value={gymType}
                      onChange={(e) => setGymType(e.target.value)}
                      required
                    >
                      <option value="">Select...</option>
                      <option value="Yoga">Yoga</option>
                      <option value="Pilates">Pilates</option>
                      <option value="Aerobics">Aerobics</option>
                      <option value="Zumba">Zumba</option>
                      <option value="Cross Circuit">Cross Circuit</option>
                      <option value="Kick-boxing">Kick-boxing</option>
                    </select>
                  </div>

                  <div className="form-control">
                    <label className="label"><span className="label-text font-semibold">Date *</span></label>
                    <input
                      type="date"
                      className="input input-bordered"
                      value={gymDate}
                      onChange={(e) => setGymDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-control">
                    <label className="label"><span className="label-text font-semibold">Start Time *</span></label>
                    <input
                      type="time"
                      className="input input-bordered"
                      value={gymStartTime}
                      onChange={(e) => setGymStartTime(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-control">
                    <label className="label"><span className="label-text font-semibold">Duration (minutes) *</span></label>
                    <input
                      type="number"
                      min="15"
                      className="input input-bordered"
                      value={gymDuration}
                      onChange={(e) => setGymDuration(parseInt(e.target.value || '0', 10))}
                      required
                    />
                  </div>

                  <div className="form-control md:col-span-2">
                    <label className="label"><span className="label-text font-semibold">Max Participants *</span></label>
                    <input
                      type="number"
                      min="1"
                      className="input input-bordered"
                      value={gymMaxParticipants}
                      onChange={(e) => setGymMaxParticipants(parseInt(e.target.value || '0', 10))}
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Common Fields for other event types */}
          {eventType !== 'Gym' && (
            <div className="card bg-base-100 shadow-xl mb-6">
              <div className="card-body">
                <h2 className="card-title mb-4">Basic Information</h2>
                
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Event Title *</span>
                  </label>
                  <input
                    type="text"
                    className="input input-bordered"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Description</span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered h-24"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Location</span>
                  </label>
                  <input
                    type="text"
                    className="input input-bordered"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>

                {/* Role-based Restrictions */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Restrict to Specific Roles (Optional)</span>
                  </label>
                  <div className="space-y-2">
                    <div className="text-sm text-base-content opacity-70 mb-2">
                      Select which user roles can register for this event. Leave empty to allow all users.
                      <br />
                      <span className="text-xs italic">Note: Admin and Event Office always have access to all events.</span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {['student', 'professor', 'ta', 'staff', 'vendor'].map((role) => (
                        <label key={role} className="cursor-pointer flex items-center gap-2">
                          <input
                            type="checkbox"
                            className="checkbox checkbox-primary checkbox-sm"
                            checked={allowedRoles.includes(role)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setAllowedRoles([...allowedRoles, role]);
                              } else {
                                setAllowedRoles(allowedRoles.filter(r => r !== role));
                              }
                            }}
                          />
                          <span className="label-text capitalize">{role.replace('_', ' ').toUpperCase()}</span>
                        </label>
                      ))}
                    </div>
                    {allowedRoles.length > 0 && (
                      <div className="alert alert-info mt-2">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <span className="text-sm">Only users with roles: {allowedRoles.map(r => r.replace('_', ' ').toUpperCase()).join(', ')} can register</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Start Date & Time *</span>
                    </label>
                    <input
                      type="datetime-local"
                      className="input input-bordered"
                      value={startAt}
                      onChange={(e) => setStartAt(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">End Date & Time</span>
                    </label>
                    <input
                      type="datetime-local"
                      className="input input-bordered"
                      value={endAt}
                      onChange={(e) => setEndAt(e.target.value)}
                    />
                  </div>
                </div>

                {/* Capacity only for trips */}
                {eventType === 'trip' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="form-control">
                      <label className="label">
                        <span className="label-text font-semibold">Capacity *</span>
                      </label>
                      <input
                        type="number"
                        className="input input-bordered"
                        value={capacity}
                        onChange={(e) => setCapacity(e.target.value)}
                        min="1"
                        required
                        placeholder="Maximum number of participants"
                      />
                      <label className="label">
                        <span className="label-text-alt">Maximum number of people who can register</span>
                      </label>
                    </div>

                    <div className="form-control">
                      <label className="label">
                        <span className="label-text font-semibold">Registration Deadline</span>
                      </label>
                      <input
                        type="datetime-local"
                        className="input input-bordered"
                        value={registrationDeadline}
                        onChange={(e) => setRegistrationDeadline(e.target.value)}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Registration Deadline</span>
                    </label>
                    <input
                      type="datetime-local"
                      className="input input-bordered"
                      value={registrationDeadline}
                      onChange={(e) => setRegistrationDeadline(e.target.value)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Trip-specific Fields */}
          {eventType === 'trip' && (
            <div className="card bg-base-100 shadow-xl mb-6">
              <div className="card-body">
                <h2 className="card-title mb-4">Trip Details</h2>
                
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Price (EGP)</span>
                  </label>
                  <input
                    type="number"
                    className="input input-bordered"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    min="0"
                    step="0.01"
                    placeholder="Enter trip price"
                  />
                  <label className="label">
                    <span className="label-text-alt">Leave empty for free trips</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Bazaar-specific Fields */}
          {eventType === 'bazaar' && (
            <div className="card bg-base-100 shadow-xl mb-6">
              <div className="card-body">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="card-title">Vendors</h2>
                  <button 
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleAddVendor}
                  >
                    Add Vendor
                  </button>
                </div>

                {vendors.map((vendor, index) => (
                  <div key={index} className="border rounded-lg p-4 mb-4">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-semibold">Vendor {index + 1}</h3>
                      {vendors.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-error"
                          onClick={() => handleRemoveVendor(index)}
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Vendor Name *</span>
                        </label>
                        <input
                          type="text"
                          className="input input-bordered input-sm"
                          value={vendor.name}
                          onChange={(e) => handleVendorChange(index, 'name', e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Description</span>
                        </label>
                        <textarea
                          className="textarea textarea-bordered textarea-sm"
                          value={vendor.description}
                          onChange={(e) => handleVendorChange(index, 'description', e.target.value)}
                        />
                      </div>

                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Contact</span>
                        </label>
                        <input
                          type="text"
                          className="input input-bordered input-sm"
                          value={vendor.contact}
                          onChange={(e) => handleVendorChange(index, 'contact', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Conference-specific Fields */}
          {eventType === 'conference' && (
            <div className="card bg-base-100 shadow-xl mb-6">
              <div className="card-body">
                <h2 className="card-title mb-4">Conference Details</h2>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Full Agenda</span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered h-32"
                    value={fullAgenda}
                    onChange={(e) => setFullAgenda(e.target.value)}
                    placeholder="Detailed agenda of the conference..."
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Website</span>
                  </label>
                  <input
                    type="url"
                    className="input input-bordered"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Required Budget</span>
                    </label>
                    <input
                      type="number"
                      className="input input-bordered"
                      value={requiredBudget}
                      onChange={(e) => setRequiredBudget(e.target.value)}
                      min="0"
                      step="0.01"
                    />
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Funding Source</span>
                    </label>
                    <select
                      className="select select-bordered"
                      value={fundingSource}
                      onChange={(e) => setFundingSource(e.target.value)}
                    >
                      <option value="">Select source...</option>
                      <option value="GUC">GUC</option>
                      <option value="external">External</option>
                    </select>
                  </div>
                </div>

                <div className="form-control">
                  <div className="flex justify-between items-center mb-2">
                    <label className="label">
                      <span className="label-text font-semibold">Extra Resources</span>
                    </label>
                    <button
                      type="button"
                      className="btn btn-primary btn-xs"
                      onClick={handleAddResource}
                    >
                      Add Resource
                    </button>
                  </div>

                  {extraResources.map((resource, index) => (
                    <div key={index} className="flex gap-2 mb-2">
                      <input
                        type="text"
                        className="input input-bordered input-sm flex-1"
                        value={resource}
                        onChange={(e) => handleResourceChange(index, e.target.value)}
                        placeholder="Resource description..."
                      />
                      {extraResources.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm text-error"
                          onClick={() => handleRemoveResource(index)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-4">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => navigate('/events')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? <span className="loading loading-spinner"></span> : 'Create Event'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}