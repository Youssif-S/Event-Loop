import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaTrash, FaPlus, FaUpload, FaFileAlt, FaExclamationTriangle, FaCheckCircle } from 'react-icons/fa';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

export default function VendorUploadAttendeeIds() {
  const { applicationType, applicationId } = useParams();
  const navigate = useNavigate();
  
  const [canUpload, setCanUpload] = useState(null);
  const [checkingPermission, setCheckingPermission] = useState(true);
  const [existingIds, setExistingIds] = useState([]);
  const [attendees, setAttendees] = useState([
    { individualName: '', idType: 'National ID', idNumber: '', document: null }
  ]);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState('');

  const idTypes = ['National ID', 'Passport', 'Driver\'s License'];
  const fileInputRefs = React.useRef([]);

  useEffect(() => {
    checkUploadPermission();
    fetchExistingIds();
  }, [applicationId, applicationType]);

  const checkUploadPermission = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/vendor-attendee-ids/check/${applicationType}/${applicationId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setCanUpload(data);
    } catch (error) {
      console.error('Permission check error:', error);
      setCanUpload({ allowed: false, reason: 'Error checking permissions' });
    } finally {
      setCheckingPermission(false);
    }
  };

  const fetchExistingIds = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/vendor-attendee-ids/${applicationType}/${applicationId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setExistingIds(data.attendees || []);
      }
    } catch (error) {
      console.error('Fetch existing IDs error:', error);
    }
  };

  const addAttendee = () => {
    setAttendees([...attendees, { 
      individualName: '', 
      idType: 'National ID', 
      idNumber: '', 
      document: null 
    }]);
  };

  const removeAttendee = (index) => {
    if (attendees.length === 1) return;
    setAttendees(attendees.filter((_, i) => i !== index));
    if (fileInputRefs.current[index]) {
      fileInputRefs.current[index].value = '';
    }
  };

  const updateAttendee = (index, field, value) => {
    const updated = [...attendees];
    updated[index][field] = value;
    setAttendees(updated);
    
    if (errors[`${index}-${field}`]) {
      const newErrors = { ...errors };
      delete newErrors[`${index}-${field}`];
      setErrors(newErrors);
    }
  };

  const handleFileChange = (index, file) => {
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setErrors({
        ...errors,
        [`${index}-document`]: 'Only PDF, JPG, and PNG files are allowed'
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors({
        ...errors,
        [`${index}-document`]: 'File size must be less than 5MB'
      });
      return;
    }

    updateAttendee(index, 'document', file);
  };

  const removeDocument = (index) => {
    updateAttendee(index, 'document', null);
    if (fileInputRefs.current[index]) {
      fileInputRefs.current[index].value = '';
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    attendees.forEach((attendee, index) => {
      if (!attendee.individualName.trim()) {
        newErrors[`${index}-individualName`] = 'Name is required';
      }
      if (!attendee.idNumber.trim()) {
        newErrors[`${index}-idNumber`] = 'ID number is required';
      }
      if (!attendee.document) {
        newErrors[`${index}-document`] = 'Document upload is required';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setUploading(true);
    setSuccess('');

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const formData = new FormData();

      formData.append('attendees', JSON.stringify(
        attendees.map(({ individualName, idType, idNumber }) => ({
          individualName,
          idType,
          idNumber
        }))
      ));

      attendees.forEach((attendee) => {
        formData.append('documents', attendee.document);
      });

      const res = await fetch(`${API_BASE}/vendor-attendee-ids/${applicationType}/${applicationId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Upload failed');
      }

      const data = await res.json();
      setSuccess(data.message);
      
      // Reset form
      setAttendees([{ individualName: '', idType: 'National ID', idNumber: '', document: null }]);
      fileInputRefs.current = [];
      
      // Refresh existing IDs
      await fetchExistingIds();
      
      setTimeout(() => {
        navigate('/vendor/applications');
      }, 2000);
    } catch (error) {
      console.error('Upload error:', error);
      setErrors({ general: error.message });
    } finally {
      setUploading(false);
    }
  };

  const deleteExistingId = async (idToDelete) => {
    if (!window.confirm('Are you sure you want to delete this attendee ID?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/vendor-attendee-ids/${idToDelete}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        await fetchExistingIds();
      }
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  if (checkingPermission) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      </div>
    );
  }

  if (!canUpload?.allowed) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate(-1)} className="btn btn-ghost mb-4">← Back</button>
          
          <div className="alert alert-warning">
            <FaExclamationTriangle />
            <div>
              <h3 className="font-bold">Cannot Upload Attendee IDs</h3>
              <div className="text-sm">{canUpload?.reason}</div>
            </div>
          </div>

          <div className="mt-6 bg-white p-6 rounded-lg shadow">
            <h3 className="font-bold text-lg mb-4">Requirements:</h3>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <span className="badge badge-sm">1</span>
                Application must be <strong>approved</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="badge badge-sm">2</span>
                Participation fees must be <strong>paid</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="badge badge-sm">3</span>
                Event has not started yet
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Upload Attendee IDs</h1>
          <button onClick={() => navigate(-1)} className="btn btn-ghost">Back</button>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> Upload identification documents for all individuals who will be attending this {applicationType} for its entire duration.
          </p>
        </div>

        {errors.general && (
          <div className="alert alert-error mb-6">
            <FaExclamationTriangle />
            <span>{errors.general}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success mb-6">
            <FaCheckCircle />
            <span>{success}</span>
          </div>
        )}

        {/* Existing IDs */}
        {existingIds.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-bold mb-4">Uploaded Attendee IDs ({existingIds.length})</h2>
            <div className="space-y-3">
              {existingIds.map((attendee) => (
                <div key={attendee._id} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <p className="font-semibold">{attendee.individualName}</p>
                    <p className="text-sm text-gray-600">{attendee.idType}: {attendee.idNumber}</p>
                    <p className="text-xs text-gray-500">Uploaded: {new Date(attendee.uploadedAt).toLocaleString()}</p>
                  </div>
                  <button
                    onClick={() => deleteExistingId(attendee._id)}
                    className="btn btn-sm btn-error btn-outline"
                  >
                    <FaTrash />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upload Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {attendees.map((attendee, index) => (
            <div key={index} className="card bg-white shadow-lg p-6 border">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Attendee {index + 1}</h3>
                {attendees.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeAttendee(index)}
                    className="btn btn-error btn-sm"
                  >
                    <FaTrash className="mr-1" /> Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-medium">Full Name *</span>
                  </label>
                  <input
                    type="text"
                    value={attendee.individualName}
                    onChange={(e) => updateAttendee(index, 'individualName', e.target.value)}
                    className={`input input-bordered ${errors[`${index}-individualName`] ? 'input-error' : ''}`}
                    placeholder="John Doe"
                  />
                  {errors[`${index}-individualName`] && (
                    <label className="label">
                      <span className="label-text-alt text-error">{errors[`${index}-individualName`]}</span>
                    </label>
                  )}
                </div>

                {/* ID Type */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-medium">ID Type *</span>
                  </label>
                  <select
                    value={attendee.idType}
                    onChange={(e) => updateAttendee(index, 'idType', e.target.value)}
                    className="select select-bordered"
                  >
                    {idTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                {/* ID Number */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-medium">ID Number *</span>
                  </label>
                  <input
                    type="text"
                    value={attendee.idNumber}
                    onChange={(e) => updateAttendee(index, 'idNumber', e.target.value)}
                    className={`input input-bordered ${errors[`${index}-idNumber`] ? 'input-error' : ''}`}
                    placeholder="123456789"
                  />
                  {errors[`${index}-idNumber`] && (
                    <label className="label">
                      <span className="label-text-alt text-error">{errors[`${index}-idNumber`]}</span>
                    </label>
                  )}
                </div>

                {/* Document Upload */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-medium">ID Document * (PDF/JPG/PNG, max 5MB)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      ref={(el) => (fileInputRefs.current[index] = el)}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleFileChange(index, e.target.files[0])}
                      className="file-input file-input-bordered w-full"
                    />
                    {attendee.document && (
                      <button
                        type="button"
                        onClick={() => removeDocument(index)}
                        className="btn btn-error btn-outline"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  {attendee.document && (
                    <div className="flex items-center mt-2 text-sm text-success">
                      <FaFileAlt className="mr-2" />
                      {attendee.document.name}
                    </div>
                  )}
                  {errors[`${index}-document`] && (
                    <label className="label">
                      <span className="label-text-alt text-error">{errors[`${index}-document`]}</span>
                    </label>
                  )}
                </div>
              </div>
            </div>
          ))}

          <div className="flex gap-4">
            <button
              type="button"
              onClick={addAttendee}
              className="btn btn-outline"
            >
              <FaPlus className="mr-2" /> Add Another Attendee
            </button>

            <button
              type="submit"
              disabled={uploading}
              className="btn btn-primary flex-1"
            >
              {uploading ? (
                <>
                  <span className="loading loading-spinner"></span>
                  Uploading...
                </>
              ) : (
                <>
                  <FaUpload className="mr-2" /> Upload All IDs
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
