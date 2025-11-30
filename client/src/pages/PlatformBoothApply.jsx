import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function PlatformBoothApply() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form state
  const [duration, setDuration] = useState(1);
  const [boothSize, setBoothSize] = useState('2x2');
  const [startDate, setStartDate] = useState('');
  const createEmptyAttendee = () => ({
    name: '',
    email: '',
    phoneNumber: '',
    idType: 'nationalId',
    idNumber: '',
    notes: ''
  });

  const [attendees, setAttendees] = useState([createEmptyAttendee()]);
  const [selectedArea, setSelectedArea] = useState('');
  const [coordinates, setCoordinates] = useState({ x: 0, y: 0 });

  // Platform areas (predefined locations)
  const platformAreas = [
    { name: 'North Wing', x: 10, y: 90 },
    { name: 'South Plaza', x: 50, y: 10 },
    { name: 'Main Corridor', x: 50, y: 50 },
    { name: 'East Garden', x: 90, y: 50 },
    { name: 'West Courtyard', x: 10, y: 50 },
    { name: 'Central Hub', x: 50, y: 70 },
  ];

  const handleAddAttendee = () => {
    if (attendees.length < 5) {
      setAttendees([...attendees, createEmptyAttendee()]);
    }
  };

  const handleRemoveAttendee = (index) => {
    if (attendees.length > 1) {
      setAttendees(attendees.filter((_, i) => i !== index));
    }
  };

  const handleAttendeeChange = (index, field, value) => {
    const updated = [...attendees];
    updated[index][field] = value;
    setAttendees(updated);
  };

  const handleAreaSelect = (area) => {
    setSelectedArea(area.name);
    setCoordinates({ x: area.x, y: area.y });
  };

  const handleMapClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCoordinates({ x: Math.round(x), y: Math.round(y) });
    setSelectedArea('Custom Location');
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (!selectedArea) {
      setError('Please select a location on the platform');
      return;
    }

    const preparedAttendees = [];
    for (const attendee of attendees) {
      const name = attendee.name.trim();
      const email = attendee.email.trim().toLowerCase();
      const phoneNumber = attendee.phoneNumber.trim();
      const idType = attendee.idType;
      const idNumber = attendee.idNumber.trim();
      const notes = attendee.notes ? attendee.notes.trim() : '';

      if (!name || !email || !phoneNumber || !idType || !idNumber) {
        setError('Please complete all attendee fields before submitting.');
        return;
      }

      if (!/^\d{11}$/.test(phoneNumber)) {
        setError('Phone numbers must contain exactly 11 digits.');
        return;
      }

      if (idType === 'nationalId') {
        if (!/^\d{14}$/.test(idNumber)) {
          setError('National ID numbers must contain exactly 14 digits.');
          return;
        }
      } else if (idNumber.length < 6) {
        setError('Passport numbers must contain at least 6 characters.');
        return;
      }

      preparedAttendees.push({
        name,
        email,
        phoneNumber,
        idType,
        idNumber,
        notes
      });
    }

    if (preparedAttendees.length === 0) {
      setError('Please add at least one attendee');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4000/api/platform-booth/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          attendees: preparedAttendees,
          duration,
          startDate,
          location: {
            area: selectedArea,
            coordinates,
          },
          boothSize,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit application');
      }

      setSuccess('Platform booth application submitted successfully!');
      setTimeout(() => {
        navigate('/vendor/applications');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="btn btn-ghost btn-sm"
        >
          ← Back
        </button>
      </div>

      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <h2 className="card-title text-2xl mb-4">Apply for Platform Booth</h2>
          <p className="text-sm text-gray-600 mb-6">
            Apply for a booth space on our platform. Select your preferred location, duration, and booth size.
          </p>

          {error && (
            <div className="alert alert-error mb-4">
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="alert alert-success mb-4">
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Duration Selection */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">Duration (weeks)</span>
              </label>
              <select
                className="select select-bordered w-full"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                required
              >
                <option value={1}>1 Week</option>
                <option value={2}>2 Weeks</option>
                <option value={3}>3 Weeks</option>
                <option value={4}>4 Weeks</option>
              </select>
            </div>

            {/* Start Date - NEW */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">Start Date *</span>
              </label>
              <input
                type="date"
                min={getMinDate()}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input input-bordered w-full"
                required
              />
              <label className="label">
                <span className="label-text-alt">When do you want your booth to start? (Must be in the future)</span>
              </label>
            </div>

            {/* Booth Size Selection */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">Booth Size</span>
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setBoothSize('2x2')}
                  className={`btn transition-all duration-300 ${
                    boothSize === '2x2' 
                      ? 'btn-primary bg-gradient-to-r from-blue-600 to-blue-700 text-white border-blue-700 shadow-lg scale-105' 
                      : 'btn-outline btn-neutral hover:scale-105'
                  }`}
                  style={boothSize === '2x2' ? {
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)'
                  } : {}}
                >
                  <div className="text-center">
                    <div className="text-lg font-bold flex items-center justify-center gap-2">
                      {boothSize === '2x2' && <span>✓</span>}
                      2x2
                    </div>
                    <div className="text-xs">Standard (100 EGP)</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setBoothSize('4x4')}
                  className={`btn transition-all duration-300 ${
                    boothSize === '4x4' 
                      ? 'btn-primary bg-gradient-to-r from-purple-600 to-purple-700 text-white border-purple-700 shadow-lg scale-105' 
                      : 'btn-outline btn-neutral hover:scale-105'
                  }`}
                  style={boothSize === '4x4' ? {
                    boxShadow: '0 4px 12px rgba(147, 51, 234, 0.4)'
                  } : {}}
                >
                  <div className="text-center">
                    <div className="text-lg font-bold flex items-center justify-center gap-2">
                      {boothSize === '4x4' && <span>✓</span>}
                      4x4
                    </div>
                    <div className="text-xs">Large (500 EGP)</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Location Selection */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">Location on Platform</span>
                <span className="label-text-alt">
                  {selectedArea && `Selected: ${selectedArea} (${coordinates.x}, ${coordinates.y})`}
                </span>
              </label>

              {/* Predefined Areas */}
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">Quick Select:</p>
                <div className="flex flex-wrap gap-2">
                  {platformAreas.map((area) => (
                    <button
                      key={area.name}
                      type="button"
                      onClick={() => handleAreaSelect(area)}
                      className={`btn btn-sm ${
                        selectedArea === area.name ? 'btn-primary' : 'btn-outline'
                      }`}
                    >
                      {area.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Map */}
              <div className="border-2 border-gray-300 rounded-lg overflow-hidden">
                <p className="text-sm text-center py-2 bg-gray-100">
                  Platform Map (Click to select custom location)
                </p>
                <div
                  onClick={handleMapClick}
                  className="relative bg-gradient-to-br from-blue-50 to-green-50 cursor-crosshair"
                  style={{ height: '400px' }}
                >
                  {/* Grid lines */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                    {[...Array(10)].map((_, i) => (
                      <g key={i}>
                        <line
                          x1={`${(i + 1) * 10}%`}
                          y1="0"
                          x2={`${(i + 1) * 10}%`}
                          y2="100%"
                          stroke="#ddd"
                          strokeWidth="1"
                        />
                        <line
                          x1="0"
                          y1={`${(i + 1) * 10}%`}
                          x2="100%"
                          y2={`${(i + 1) * 10}%`}
                          stroke="#ddd"
                          strokeWidth="1"
                        />
                      </g>
                    ))}
                  </svg>

                  {/* Predefined area markers */}
                  {platformAreas.map((area) => (
                    <div
                      key={area.name}
                      className="absolute w-3 h-3 bg-blue-400 rounded-full border-2 border-white shadow-lg pointer-events-none"
                      style={{
                        left: `${area.x}%`,
                        top: `${area.y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      title={area.name}
                    />
                  ))}

                  {/* Selected location marker */}
                  {selectedArea && (
                    <div
                      className="absolute w-6 h-6 bg-red-500 rounded-full border-4 border-white shadow-xl pointer-events-none animate-pulse"
                      style={{
                        left: `${coordinates.x}%`,
                        top: `${coordinates.y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Attendees */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">
                  Attendees ({attendees.length}/5)
                </span>
              </label>

              <div className="space-y-3">
                {attendees.map((attendee, index) => (
                  <div key={index} className="border border-gray-300 rounded-lg p-4 bg-base-200">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-semibold">Attendee {index + 1}</h4>
                      {attendees.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAttendee(index)}
                          className="btn btn-error btn-xs"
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

                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Phone Number *</span>
                        </label>
                        <input
                          type="tel"
                          className="input input-bordered"
                          value={attendee.phoneNumber}
                          onChange={(e) => handleAttendeeChange(index, 'phoneNumber', e.target.value)}
                          required
                          placeholder="11-digit mobile number"
                          pattern="\d{11}"
                        />
                      </div>

                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">ID Type *</span>
                        </label>
                        <select
                          className="select select-bordered"
                          value={attendee.idType}
                          onChange={(e) => handleAttendeeChange(index, 'idType', e.target.value)}
                          required
                        >
                          <option value="nationalId">National ID</option>
                          <option value="passport">Passport</option>
                        </select>
                      </div>

                      <div className="form-control md:col-span-2">
                        <label className="label">
                          <span className="label-text">ID Number *</span>
                        </label>
                        <input
                          type="text"
                          className="input input-bordered"
                          value={attendee.idNumber}
                          onChange={(e) => handleAttendeeChange(index, 'idNumber', e.target.value)}
                          required
                          placeholder={attendee.idType === 'nationalId' ? '14-digit national ID' : 'Passport number'}
                        />
                      </div>

                      <div className="form-control md:col-span-2">
                        <label className="label">
                          <span className="label-text">Notes (optional)</span>
                        </label>
                        <textarea
                          className="textarea textarea-bordered"
                          rows={2}
                          value={attendee.notes}
                          onChange={(e) => handleAttendeeChange(index, 'notes', e.target.value)}
                          placeholder="Any additional information for this attendee"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {attendees.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddAttendee}
                  className="btn btn-outline btn-sm mt-2"
                >
                  + Add Attendee
                </button>
              )}

              <p className="text-xs text-gray-500 mt-3">
                Provide 1-5 attendees. Phone numbers must contain 11 digits. National IDs require 14 digits; passport numbers need at least 6 characters.
              </p>
            </div>

            {/* Submit Button - FIXED SPACING */}
            <div className="card-actions justify-end mt-8 gap-6">
              <button
                type="button"
                onClick={() => navigate('/vendor/dashboard')}
                className="btn btn-ghost btn-lg"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={loading}
              >
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
