import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token from localStorage or sessionStorage
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorBazaarApply() {
  const { bazaarId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [bazaar, setBazaar] = useState(null);
  const [boothSize, setBoothSize] = useState('2x2');
  const [attendees, setAttendees] = useState([
    { name: '', email: '', idDocument: null }
  ]);

  // Add refs for file inputs
  const fileInputRefs = React.useRef([]);

  useEffect(() => {
    fetchBazaar();
  }, [bazaarId]);

  const fetchBazaar = async () => {
    setLoading(true);
    setError('');
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/events/${bazaarId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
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

    try {
      const token = localStorage.getItem('token');
      
      // Create a regular object to send as JSON
      const applicationData = {
        boothSize: boothSize,
        attendees: validAttendees.map(a => ({ 
          name: a.name, 
          email: a.email 
        }))
      };

      // First, submit the application without files
      const response = await fetch(`${API_BASE}/bazaars/${bazaarId}/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(applicationData)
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

      // Then upload ID documents if we have the application ID
      if (data.application && data.application._id) {
        const formData = new FormData();
        validAttendees.forEach((attendee) => {
          if (attendee.idDocument) {
            formData.append('idDocuments', attendee.idDocument);
          }
        });

        // Upload the ID documents to a separate endpoint
        await fetch(`${API_BASE}/bazaars/applications/${data.application._id}/upload-ids`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });
      }

      setSuccess('Application submitted successfully!');
      setTimeout(() => {
        navigate('/vendor/applications');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (error && !bazaar) {
    return (
      <div className="min-h-screen bg-base-200 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="alert alert-error">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
          <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-primary mt-4">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-purple-50 overflow-auto">
      <div className="container mx-auto px-6 py-8 max-w-5xl min-h-screen">
        <button onClick={() => navigate(-1)} className="btn btn-ghost mb-4 h-12 min-h-12 px-6">
          ← Back
        </button>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">{bazaar?.title}</h1>
          <p className="text-gray-600 mb-4 text-lg">{bazaar?.description}</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-base">
            <div>
              <span className="font-semibold text-gray-700">Date:</span>
              <p className="text-gray-600">
                {bazaar?.startAt ? new Date(bazaar.startAt).toLocaleDateString() : 'TBA'}
              </p>
            </div>
            <div>
              <span className="font-semibold text-gray-700">Location:</span>
              <p className="text-gray-600">{bazaar?.location || 'TBA'}</p>
            </div>
            <div>
              <span className="font-semibold text-gray-700">Registration Deadline:</span>
              <p className="text-gray-600">
                {bazaar?.registrationDeadline ? new Date(bazaar.registrationDeadline).toLocaleDateString() : 'TBA'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Apply to Join Bazaar</h2>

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
            {/* Booth Size */}
            <div className="form-control mb-6">
              <label className="label">
                <span className="label-text font-semibold text-gray-900 text-base">Booth Size *</span>
              </label>
              <select
                className="select select-bordered bg-white h-14 text-base"
                value={boothSize}
                onChange={(e) => setBoothSize(e.target.value)}
                required
              >
                <option value="2x2">2x2 meters</option>
                <option value="4x4">4x4 meters</option>
              </select>
            </div>

            {/* Attendees */}
            <div className="mb-6">
              <label className="label">
                <span className="label-text font-semibold text-gray-900">Attendees (1-5) *</span>
              </label>
              
              {attendees.map((attendee, index) => (
                <div key={index} className="border border-gray-300 rounded-lg p-4 mb-4 bg-white">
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
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  </div>

                  {/* ID Document Upload */}
                  <div className="form-control mt-4">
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

            <div className="flex gap-4 justify-end">
              <button
                type="button"
                onClick={() => navigate(-1)}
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
