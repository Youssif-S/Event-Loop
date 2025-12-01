import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FaUpload, FaFile, FaTimes, FaIdCard } from 'react-icons/fa';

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

  const createEmptyAttendee = () => ({
    name: '',
    email: '',
    phoneNumber: '',
    idType: 'nationalId',
    idNumber: '',
    notes: '',
    idDocuments: [] // Array of File objects
  });

  const [attendees, setAttendees] = useState([createEmptyAttendee()]);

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
      setAttendees([...attendees, createEmptyAttendee()]);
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

  const handleFileUpload = (index, files) => {
    const updated = [...attendees];
    const currentFiles = updated[index].idDocuments || [];
    
    // Limit to 2 files total
    const filesToAdd = Array.from(files).slice(0, 2 - currentFiles.length);
    
    // Validate file types
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
    const validFiles = filesToAdd.filter(file => {
      if (!allowedTypes.includes(file.type)) {
        setError(`Invalid file type: ${file.name}. Only images and PDFs are allowed.`);
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(`File too large: ${file.name}. Maximum size is 5MB.`);
        return false;
      }
      return true;
    });

    updated[index].idDocuments = [...currentFiles, ...validFiles];
    setAttendees(updated);
  };

  const handleRemoveFile = (attendeeIndex, fileIndex) => {
    const updated = [...attendees];
    updated[attendeeIndex].idDocuments.splice(fileIndex, 1);
    setAttendees(updated);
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
          setSubmitting(false);
          return;
        }

        // Validate ID documents - at least 1 required
        if (!attendee.idDocuments || attendee.idDocuments.length === 0) {
          setError(`Please upload at least one ID document for ${name || 'each attendee'}.`);
          setSubmitting(false);
          return;
        }

        if (!/^\d{11}$/.test(phoneNumber)) {
          setError('Phone numbers must contain exactly 11 digits.');
          setSubmitting(false);
          return;
        }

        if (idType === 'nationalId') {
          if (!/^\d{14}$/.test(idNumber)) {
            setError('National ID numbers must contain exactly 14 digits.');
            setSubmitting(false);
            return;
          }
        } else if (idNumber.length < 6) {
          setError('Passport numbers must contain at least 6 characters.');
          setSubmitting(false);
          return;
        }

        preparedAttendees.push({
          name,
          email,
          phoneNumber,
          idType,
          idNumber,
          notes,
          idDocuments: attendee.idDocuments
        });
      }

      if (preparedAttendees.length === 0) {
        setError('Please add at least one attendee');
        setSubmitting(false);
        return;
      }

      // First, create the application without documents
      const response = await fetch(`${API_BASE}/bazaars/${bazaarId}/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          attendees: preparedAttendees.map(a => ({
            name: a.name,
            email: a.email,
            phoneNumber: a.phoneNumber,
            idType: a.idType,
            idNumber: a.idNumber,
            notes: a.notes
          })),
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

      // Now upload documents for each attendee
      const applicationId = data._id;
      
      for (let i = 0; i < preparedAttendees.length; i++) {
        const attendee = preparedAttendees[i];
        const attendeeId = data.attendees[i]._id;
        
        if (attendee.idDocuments && attendee.idDocuments.length > 0) {
          const formData = new FormData();
          attendee.idDocuments.forEach(file => {
            formData.append('idDocuments', file);
          });

          const uploadResponse = await fetch(
            `${API_BASE}/documents/attendee-ids/bazaar/${applicationId}/${attendeeId}`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
              },
              body: formData,
            }
          );

          if (!uploadResponse.ok) {
            const uploadData = await uploadResponse.json();
            console.error('Failed to upload documents for attendee:', attendee.name, uploadData.message);
          }
        }
      }

      setSuccess(true);
      setTimeout(() => {
        // Check user role from localStorage to determine redirect
        const userStr = localStorage.getItem('user');
        if (userStr) {
          const user = JSON.parse(userStr);
          if (user.role === 'vendor') {
            navigate('/vendor/applications', { replace: true });
          } else {
            navigate('/bazaars/my-applications', { replace: true });
          }
        } else {
          navigate('/bazaars/my-applications', { replace: true });
        }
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
            onClick={() => navigate(-1)}
          >
            ← Back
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

                      {/* ID Document Upload */}
                      <div className="form-control md:col-span-2">
                        <label className="label">
                          <span className="label-text flex items-center gap-2">
                            <FaIdCard className="text-purple-500" />
                            ID Document(s) * <span className="text-xs text-gray-500">(1 required, max 2 - front/back)</span>
                          </span>
                        </label>
                        
                        {/* Uploaded Files Display */}
                        {attendee.idDocuments && attendee.idDocuments.length > 0 && (
                          <div className="mb-3 space-y-2">
                            {attendee.idDocuments.map((file, fileIdx) => (
                              <div key={fileIdx} className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                                <FaFile className="text-green-600" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-green-800 truncate">{file.name}</p>
                                  <p className="text-xs text-green-600">
                                    {fileIdx === 0 ? 'Front' : 'Back'} • {(file.size / 1024).toFixed(1)} KB
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFile(index, fileIdx)}
                                  className="btn btn-ghost btn-xs btn-circle text-red-500 hover:bg-red-100"
                                >
                                  <FaTimes />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Upload Button */}
                        {(!attendee.idDocuments || attendee.idDocuments.length < 2) && (
                          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                              <FaUpload className="w-8 h-8 mb-2 text-gray-400" />
                              <p className="mb-1 text-sm text-gray-500">
                                <span className="font-semibold">Click to upload</span> ID document
                              </p>
                              <p className="text-xs text-gray-400">
                                {attendee.idDocuments?.length === 1 
                                  ? 'Upload back of ID (optional)' 
                                  : 'PNG, JPG, GIF, WebP or PDF (Max 5MB each)'}
                              </p>
                            </div>
                            <input
                              type="file"
                              className="hidden"
                              accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
                              multiple={!attendee.idDocuments || attendee.idDocuments.length === 0}
                              onChange={(e) => handleFileUpload(index, e.target.files)}
                            />
                          </label>
                        )}
                        
                        {attendee.idDocuments?.length === 2 && (
                          <p className="text-xs text-green-600 mt-2">✓ Both front and back uploaded</p>
                        )}
                      </div>

                      <div className="form-control md:col-span-2">
                        <label className="label">
                          <span className="label-text">Notes (optional)</span>
                        </label>
                        <textarea
                          className="textarea textarea-bordered"
                          value={attendee.notes}
                          onChange={(e) => handleAttendeeChange(index, 'notes', e.target.value)}
                          rows={2}
                          placeholder="Any additional info for this attendee"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-sm text-base-content opacity-70 mt-4">
                <strong>Note:</strong> List 1-5 attendees. Phone numbers must contain 11 digits. National IDs require 14 digits; passport numbers must have at least 6 characters. At least one ID document is required per attendee.
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-4">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => navigate(-1)}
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
