import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token from localStorage or sessionStorage
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

// Platform map areas
const PLATFORM_AREAS = [
  { id: 'north', name: 'North Wing', color: '#3B82F6' },
  { id: 'south', name: 'South Wing', color: '#10B981' },
  { id: 'east', name: 'East Wing', color: '#F59E0B' },
  { id: 'west', name: 'West Wing', color: '#EF4444' },
  { id: 'central', name: 'Central Plaza', color: '#8B5CF6' }
];

export default function VendorPlatformApply() {
  const navigate = useNavigate();
  
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [boothSize, setBoothSize] = useState('2x2');
  const [duration, setDuration] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [coordinates, setCoordinates] = useState({ x: 0, y: 0 });
  const [attendees, setAttendees] = useState([{ name: '', email: '', idDocument: null }]);

  // Add refs for file inputs
  const fileInputRefs = React.useRef([]);

  const addAttendee = () => {
    if (attendees.length < 5) {
      setAttendees([...attendees, { name: '', email: '', idDocument: null }]);
    }
  };

  const removeAttendee = (index) => {
    if (attendees.length > 1) {
      setAttendees(attendees.filter((_, i) => i !== index));
    }
  };

  const updateAttendee = (index, field, value) => {
    const updated = [...attendees];
    updated[index][field] = value;
    setAttendees(updated);
  };

  const handleIdUpload = (index, file) => {
    const updated = [...attendees];
    updated[index].idDocument = file;
    setAttendees(updated);
  };

  const removeIdDocument = (index) => {
    const updated = [...attendees];
    updated[index].idDocument = null;
    setAttendees(updated);
    
    // Clear the file input
    if (fileInputRefs.current[index]) {
      fileInputRefs.current[index].value = '';
    }
  };

  const handleMapClick = (e) => {
    if (!selectedArea) {
      setError('Please select an area first');
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setCoordinates({ x: Math.round(x), y: Math.round(y) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    // Validate attendees
    const validAttendees = attendees.filter(a => a.name.trim() && a.email.trim());
    if (validAttendees.length === 0) {
      setError('Please add at least one attendee');
      setSubmitting(false);
      return;
    }

    // Check if all attendees have ID documents
    const missingIds = validAttendees.some(a => !a.idDocument);
    if (missingIds) {
      setError('Please upload ID documents for all attendees');
      setSubmitting(false);
      return;
    }

    if (!selectedArea) {
      setError('Please select a platform area');
      setSubmitting(false);
      return;
    }

    if (coordinates.x === 0 && coordinates.y === 0) {
      setError('Please select a location on the map');
      setSubmitting(false);
      return;
    }

    if (!startDate) {
      setError('Please select a start date for your booth');
      setSubmitting(false);
      return;
    }

    // Validate that start date is in the future
    const selectedDate = new Date(startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      setError('Start date must be in the future');
      setSubmitting(false);
      return;
    }

    try {
      const token = getToken();
      
      // Create a regular object to send as JSON
      const applicationData = {
        attendees: validAttendees.map(a => ({ 
          name: a.name, 
          email: a.email 
        })),
        duration: parseInt(duration),
        startDate: startDate,
        location: {
          area: selectedArea,
          coordinates: coordinates
        },
        boothSize: boothSize
      };

      // First, submit the application without files
      const response = await fetch(`${API_BASE}/platform-booth/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(applicationData)
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit application');
      }

      // Then upload ID documents if we have the application ID
      if (data.application && data.application._id) {
        const formData = new FormData();
        validAttendees.forEach((attendee) => {
          if (attendee.idDocument) {
            formData.append('idDocuments', attendee.idDocument);
          }
        });

        // Upload the ID documents to a separate endpoint
        await fetch(`${API_BASE}/platform-booth/applications/${data.application._id}/upload-ids`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });
      }

      setSuccess('Platform booth application submitted successfully!');
      setTimeout(() => {
        navigate('/vendor/applications');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-purple-50 overflow-auto">
      <div className="container mx-auto px-6 py-8 max-w-6xl min-h-screen">
        <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost mb-4 h-12 min-h-12 px-6">
          ← Back to Dashboard
        </button>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Apply for Platform Booth</h1>
          <p className="text-gray-600 mb-6 text-lg">
            Set up a booth on the platform for 1-4 weeks. Select your preferred location and provide attendee details.
          </p>

          {error && (
            <div className="alert alert-error mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="alert alert-success mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left Column - Form Fields */}
              <div>
                {/* Booth Size */}
                <div className="form-control mb-4">
                  <label className="label">
                    <span className="label-text font-semibold text-gray-900">Booth Size *</span>
                  </label>
                  <select
                    className="select select-bordered bg-white"
                    value={boothSize}
                    onChange={(e) => setBoothSize(e.target.value)}
                    required
                  >
                    <option value="2x2">2x2 meters</option>
                    <option value="4x4">4x4 meters</option>
                  </select>
                </div>

                {/* Duration */}
                <div className="form-control mb-4">
                  <label className="label">
                    <span className="label-text font-semibold text-gray-900">Duration (weeks) *</span>
                  </label>
                  <select
                    className="select select-bordered bg-white"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    required
                  >
                    <option value="1">1 week</option>
                    <option value="2">2 weeks</option>
                    <option value="3">3 weeks</option>
                    <option value="4">4 weeks</option>
                  </select>
                </div>

                {/* Start Date */}
                <div className="form-control mb-4">
                  <label className="label">
                    <span className="label-text font-semibold text-gray-900">Start Date *</span>
                  </label>
                  <input
                    type="date"
                    className="input input-bordered bg-white"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                  <label className="label">
                    <span className="label-text-alt text-gray-600">Select when you want your booth duration to begin</span>
                  </label>
                </div>

                {/* Platform Area */}
                <div className="form-control mb-6">
                  <label className="label">
                    <span className="label-text font-semibold text-gray-900">Platform Area *</span>
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {PLATFORM_AREAS.map(area => (
                      <label key={area.id} className="label cursor-pointer border border-gray-300 rounded-lg p-3 hover:bg-gray-50">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-6 h-6 rounded" 
                            style={{ backgroundColor: area.color }}
                          ></div>
                          <span className="label-text font-medium text-gray-900">{area.name}</span>
                        </div>
                        <input
                          type="radio"
                          name="area"
                          className="radio radio-primary"
                          value={area.id}
                          checked={selectedArea === area.id}
                          onChange={(e) => setSelectedArea(e.target.value)}
                          required
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Attendees */}
                <div className="mb-6">
                  <label className="label">
                    <span className="label-text font-semibold text-gray-900">Attendees (1-5) *</span>
                  </label>
                  
                  {attendees.map((attendee, index) => (
                    <div key={index} className="border border-gray-300 rounded-lg p-4 mb-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-semibold text-gray-700">Attendee {index + 1}</h4>
                        {attendees.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeAttendee(index)}
                            className="btn btn-md btn-error btn-outline h-10 min-h-10"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      
                      <div className="space-y-3">
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text text-gray-700">Name *</span>
                          </label>
                          <input
                            type="text"
                            className="input input-bordered bg-white h-14 text-base"
                            value={attendee.name}
                            onChange={(e) => updateAttendee(index, 'name', e.target.value)}
                            placeholder="John Doe"
                            required
                          />
                        </div>
                        
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text text-gray-700">Email *</span>
                          </label>
                          <input
                            type="email"
                            className="input input-bordered bg-white h-14 text-base"
                            value={attendee.email}
                            onChange={(e) => updateAttendee(index, 'email', e.target.value)}
                            placeholder="john@example.com"
                            required
                          />
                        </div>

                        {/* ID Document Upload */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text text-gray-700">ID Document * (PDF, JPG, PNG - Max 5MB)</span>
                          </label>
                          <div className="flex gap-2">
                            <input
                              ref={(el) => (fileInputRefs.current[index] = el)}
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(e) => handleIdUpload(index, e.target.files[0])}
                              className="file-input file-input-bordered w-full bg-white h-14"
                              required={!attendee.idDocument}
                            />
                            {attendee.idDocument && (
                              <button
                                type="button"
                                onClick={() => removeIdDocument(index)}
                                className="btn btn-error btn-outline h-14 min-h-14 px-6"
                                title="Remove ID"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                          {attendee.idDocument && (
                            <label className="label">
                              <span className="label-text-alt text-success flex items-center gap-1">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                                {attendee.idDocument.name}
                              </span>
                            </label>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {attendees.length < 5 && (
                    <button
                      type="button"
                      onClick={addAttendee}
                      className="btn btn-outline btn-primary h-12 min-h-12 px-6"
                    >
                      + Add Another Attendee
                    </button>
                  )}
                </div>
              </div>

              {/* Right Column - Map */}
              <div>
                <div className="form-control mb-4">
                  <label className="label">
                    <span className="label-text font-semibold text-gray-900">Booth Location *</span>
                  </label>
                  <p className="text-sm text-gray-600 mb-3">
                    First select an area, then click on the map to choose your booth location
                  </p>
                  
                  <div 
                    className="border-4 border-gray-300 rounded-lg bg-gray-100 relative cursor-crosshair"
                    style={{ height: '400px' }}
                    onClick={handleMapClick}
                  >
                    {!selectedArea ? (
                      <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                        Select an area first
                      </div>
                    ) : (
                      <>
                        {/* Map background */}
                        <div className="absolute inset-0" style={{ 
                          backgroundColor: PLATFORM_AREAS.find(a => a.id === selectedArea)?.color || '#gray',
                          opacity: 0.3
                        }}></div>
                        
                        {/* Grid lines */}
                        <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: 'none' }}>
                          {[...Array(10)].map((_, i) => (
                            <React.Fragment key={i}>
                              <line x1={`${i * 10}%`} y1="0" x2={`${i * 10}%`} y2="100%" stroke="#999" strokeWidth="1" opacity="0.3" />
                              <line x1="0" y1={`${i * 10}%`} x2="100%" y2={`${i * 10}%`} stroke="#999" strokeWidth="1" opacity="0.3" />
                            </React.Fragment>
                          ))}
                        </svg>

                        {/* Selected location marker */}
                        {coordinates.x > 0 && coordinates.y > 0 && (
                          <div 
                            className="absolute w-8 h-8 bg-red-600 rounded-full border-4 border-white shadow-lg"
                            style={{ 
                              left: `${coordinates.x}%`, 
                              top: `${coordinates.y}%`,
                              transform: 'translate(-50%, -50%)',
                              zIndex: 10
                            }}
                          >
                            <div className="absolute inset-0 bg-red-600 rounded-full animate-ping opacity-75"></div>
                          </div>
                        )}

                        {/* Area name overlay */}
                        <div className="absolute top-4 left-4 bg-white px-4 py-2 rounded-lg shadow-md">
                          <span className="font-bold text-gray-900">
                            {PLATFORM_AREAS.find(a => a.id === selectedArea)?.name}
                          </span>
                        </div>

                        {/* Coordinates display */}
                        {coordinates.x > 0 && coordinates.y > 0 && (
                          <div className="absolute bottom-4 right-4 bg-white px-4 py-2 rounded-lg shadow-md">
                            <span className="text-sm font-mono text-gray-700">
                              X: {coordinates.x}, Y: {coordinates.y}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4 justify-end mt-6">
              <button
                type="button"
                onClick={() => navigate('/vendor/dashboard')}
                className="btn btn-ghost h-12 min-h-12 px-6"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary h-12 min-h-12 px-6"
                disabled={submitting}
              >
                {submitting ? <span className="loading loading-spinner"></span> : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
