import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

export default function EventEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  
  // Event fields
  const [eventType, setEventType] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [capacity, setCapacity] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  
  // Trip-specific
  const [price, setPrice] = useState('');
  
  // Bazaar-specific
  const [vendors, setVendors] = useState([{ name: '', description: '', contact: '' }]);
  
  // Conference-specific
  const [fullAgenda, setFullAgenda] = useState('');
  const [website, setWebsite] = useState('');
  const [requiredBudget, setRequiredBudget] = useState('');
  const [fundingSource, setFundingSource] = useState('');
  const [extraResources, setExtraResources] = useState(['']);

  // Workshop approval fields (for event_office/admin)
  const [pendingApproval, setPendingApproval] = useState('');
  const [adminFeedback, setAdminFeedback] = useState('');
  const [requestedEdits, setRequestedEdits] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    fetchCurrentUser();
    fetchEvent();
  }, [id]);

  const fetchCurrentUser = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${API_BASE}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data.user);
      }
    } catch (err) {
      console.error('Failed to fetch user:', err);
    }
  };

  // read optional returnTo from query string so callers can override where cancel/back go
  const searchParams = new URLSearchParams(routerLocation.search);
  const returnTo = searchParams.get('returnTo');

  const fetchEvent = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_BASE}/events/${id}`, {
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
        throw new Error('Failed to fetch event');
      }

      const event = await response.json();
      
      // Populate fields
      setEventType(event.type || 'other');
      setTitle(event.title || '');
      setDescription(event.description || '');
      setLocation(event.location || '');
      setStartAt(event.startAt ? new Date(event.startAt).toISOString().slice(0, 16) : '');
      setEndAt(event.endAt ? new Date(event.endAt).toISOString().slice(0, 16) : '');
      setCapacity(event.capacity || '');
      setRegistrationDeadline(event.registrationDeadline ? new Date(event.registrationDeadline).toISOString().slice(0, 16) : '');
      
      if (event.type === 'trip') {
        setPrice(event.price || '');
      }
      
      if (event.type === 'bazaar' && event.vendors?.length > 0) {
        setVendors(event.vendors);
      }
      
      if (event.type === 'conference') {
        setFullAgenda(event.fullAgenda || '');
        setWebsite(event.website || '');
        setRequiredBudget(event.requiredBudget || '');
        setFundingSource(event.fundingSource || '');
        setExtraResources(event.extraResources?.length > 0 ? event.extraResources : ['']);
      }

      // Populate approval fields for workshops
      if (event.type === 'workshop') {
        setPendingApproval(event.pendingApproval || 'Pending');
        setAdminFeedback(event.adminFeedback || '');
        setRequestedEdits(event.requestedEdits || '');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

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

  const handleAddResource = () => {
    setExtraResources([...extraResources, '']);
  };

  const handleRemoveResource = (index) => {
    setExtraResources(extraResources.filter((_, i) => i !== index));
  };

  const handleResourceChange = (index, value) => {
    const newResources = [...extraResources];
    newResources[index] = value;
    setExtraResources(newResources);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const eventData = {
        title,
        description,
        location,
        startAt,
        endAt,
        capacity: capacity ? parseInt(capacity) : undefined,
        registrationDeadline: registrationDeadline || undefined
      };

      if (eventType === 'trip') {
        eventData.price = price ? parseFloat(price) : undefined;
      } else if (eventType === 'bazaar') {
        eventData.vendors = vendors.filter(v => v.name.trim());
      } else if (eventType === 'conference') {
        eventData.fullAgenda = fullAgenda;
        eventData.website = website;
        eventData.requiredBudget = requiredBudget ? parseFloat(requiredBudget) : undefined;
        eventData.fundingSource = fundingSource;
        eventData.extraResources = extraResources.filter(r => r.trim());
      }

      // Include approval fields for workshops (event_office/admin only)
      if (eventType === 'workshop' && currentUser && (currentUser.role === 'event_office' || currentUser.role === 'admin')) {
        eventData.pendingApproval = pendingApproval;
        eventData.adminFeedback = adminFeedback;
        eventData.requestedEdits = requestedEdits;
      }

      const response = await fetch(`${API_BASE}/events/${id}`, {
        method: 'PATCH',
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
        throw new Error(data.message || 'Failed to update event');
      }

  // After saving, return to caller if provided, otherwise go to event detail
  if (returnTo) navigate(returnTo);
  else navigate(`/events/${id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <button
            type="button"
            className="btn btn-ghost btn-sm mb-4"
            onClick={() => {
              if (returnTo) navigate(returnTo);
              else navigate(-1);
            }}
          >
            ← Back
          </button>
          <h1 className="text-4xl font-bold">Edit Event</h1>
          <p className="text-gray-600">Update the event details below</p>
        </div>

        {error && (
          <div className="alert alert-error mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Basic Information */}
          <div className="card bg-base-100 shadow-xl mb-6">
            <div className="card-body">
              <h2 className="card-title mb-4">Basic Information</h2>
              
              {/* Event type is loaded from the server and not editable here */}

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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Capacity</span>
                  </label>
                  <input
                    type="number"
                    className="input input-bordered"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    min="1"
                  />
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
            </div>
          </div>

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

          {/* Workshop Approval Section (for event_office/admin only) */}
          {eventType === 'workshop' && currentUser && (currentUser.role === 'event_office' || currentUser.role === 'admin') && (
            <div className="card bg-base-100 shadow-xl mb-6">
              <div className="card-body">
                <h2 className="card-title mb-4 text-green-600">Workshop Approval</h2>
                
                <div className="alert alert-info mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                  </svg>
                  <span>Changing the approval status will send a notification to the professor</span>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Approval Status *</span>
                  </label>
                  <select
                    className="select select-bordered"
                    value={pendingApproval}
                    onChange={(e) => setPendingApproval(e.target.value)}
                  >
                    <option value="Pending">Pending Review</option>
                    <option value="Accepted">Accepted ✅</option>
                    <option value="Rejected">Needs Changes ⚠️</option>
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Admin Feedback</span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered h-24"
                    value={adminFeedback}
                    onChange={(e) => setAdminFeedback(e.target.value)}
                    placeholder="Provide general feedback about the workshop..."
                  />
                  <label className="label">
                    <span className="label-text-alt">This message will be visible to the professor</span>
                  </label>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Requested Edits</span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered h-24"
                    value={requestedEdits}
                    onChange={(e) => setRequestedEdits(e.target.value)}
                    placeholder="Specify any changes or improvements needed..."
                  />
                  <label className="label">
                    <span className="label-text-alt">List specific changes the professor should make</span>
                  </label>
                </div>

                <div className="divider"></div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-success flex-1"
                    onClick={() => {
                      setPendingApproval('Accepted');
                      setAdminFeedback('Your workshop has been approved! Looking forward to seeing it take place.');
                    }}
                  >
                    ✅ Quick Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-warning flex-1"
                    onClick={() => {
                      setPendingApproval('Rejected');
                    }}
                  >
                    ⚠️ Request Changes
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-4">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                if (returnTo) navigate(returnTo);
                else navigate(-1);
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? <span className="loading loading-spinner"></span> : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}