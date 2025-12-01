import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaTrash, FaStore, FaCalendarAlt, FaPoll, FaSave } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorPollCreate() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('23:59');
  const [options, setOptions] = useState([
    { vendorId: '', description: '' },
    { vendorId: '', description: '' }
  ]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [vendorsLoading, setVendorsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const token = getToken();
    const userData = localStorage.getItem('user') || sessionStorage.getItem('user');
    
    if (!token || !userData) {
      navigate('/login');
      return;
    }

    try {
      const user = JSON.parse(userData);
      if (user.role !== 'event_office' && user.role !== 'admin') {
        navigate('/dashboard');
        return;
      }
    } catch (e) {
      navigate('/login');
      return;
    }

    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/vendor-polls/vendors`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setVendors(data);
      }
    } catch (err) {
      console.error('Failed to fetch vendors:', err);
    } finally {
      setVendorsLoading(false);
    }
  };

  const addOption = () => {
    if (options.length >= 5) {
      setError('Maximum 5 options allowed');
      return;
    }
    setOptions([...options, { vendorId: '', description: '' }]);
    setError('');
  };

  const removeOption = (index) => {
    if (options.length <= 2) {
      setError('Minimum 2 options required');
      return;
    }
    setOptions(options.filter((_, i) => i !== index));
    setError('');
  };

  const updateOption = (index, field, value) => {
    const newOptions = [...options];
    newOptions[index][field] = value;
    setOptions(newOptions);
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
    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    if (!endDate) {
      setError('End date is required');
      return;
    }

    const emptyOptions = options.filter(opt => !opt.vendorId);
    if (emptyOptions.length > 0) {
      setError('Please select a vendor for each option');
      return;
    }

    // Check for duplicate vendors
    const vendorIds = options.map(opt => opt.vendorId);
    const uniqueIds = new Set(vendorIds);
    if (uniqueIds.size !== vendorIds.length) {
      setError('Each vendor can only appear once in the poll');
      return;
    }

    setLoading(true);

    try {
      const token = getToken();
      const endDateTime = new Date(`${endDate}T${endTime}`).toISOString();

      const response = await fetch(`${API_BASE}/vendor-polls`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          endDate: endDateTime,
          options: options.map(opt => ({
            vendorId: opt.vendorId,
            description: opt.description.trim()
          }))
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Poll created successfully!');
        setTimeout(() => {
          navigate('/vendor-polls');
        }, 1500);
      } else {
        setError(data.message || 'Failed to create poll');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getAvailableVendors = (currentIndex) => {
    const selectedIds = options
      .filter((_, i) => i !== currentIndex)
      .map(opt => opt.vendorId);
    return vendors.filter(v => !selectedIds.includes(v._id));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50">
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => navigate('/vendor-polls')}
            className="btn btn-ghost btn-circle"
          >
            <FaArrowLeft className="text-xl" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <FaPoll className="text-purple-600" />
              Create Vendor Poll
            </h1>
            <p className="text-gray-600 mt-1">Create a poll for campus community to vote on vendors</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-lg p-8">
          {/* Error/Success Messages */}
          {error && (
            <div className="alert alert-error mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="alert alert-success mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{success}</span>
            </div>
          )}

          {/* Title */}
          <div className="form-control mb-6">
            <label className="label">
              <span className="label-text font-semibold text-gray-700">Poll Title *</span>
            </label>
            <input
              type="text"
              placeholder="e.g., Which vendor should set up a booth next week?"
              className="input input-bordered w-full focus:input-primary"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
            />
            <label className="label">
              <span className="label-text-alt text-gray-500">{title.length}/200 characters</span>
            </label>
          </div>

          {/* Description */}
          <div className="form-control mb-6">
            <label className="label">
              <span className="label-text font-semibold text-gray-700">Description (Optional)</span>
            </label>
            <textarea
              placeholder="Add more details about this poll..."
              className="textarea textarea-bordered w-full h-24 focus:textarea-primary"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
            />
            <label className="label">
              <span className="label-text-alt text-gray-500">{description.length}/500 characters</span>
            </label>
          </div>

          {/* End Date & Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold text-gray-700 flex items-center gap-2">
                  <FaCalendarAlt className="text-purple-500" />
                  End Date *
                </span>
              </label>
              <input
                type="date"
                className="input input-bordered w-full focus:input-primary"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={getMinDate()}
              />
            </div>
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold text-gray-700">End Time *</span>
              </label>
              <input
                type="time"
                className="input input-bordered w-full focus:input-primary"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          {/* Options */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <label className="label-text font-semibold text-gray-700 flex items-center gap-2">
                <FaStore className="text-purple-500" />
                Vendor Options ({options.length}/5) *
              </label>
              <button
                type="button"
                onClick={addOption}
                disabled={options.length >= 5}
                className={`btn btn-sm gap-1 ${
                  options.length >= 5 
                    ? 'btn-disabled' 
                    : 'btn-primary btn-outline'
                }`}
              >
                <FaPlus /> Add Option
              </button>
            </div>

            {vendorsLoading ? (
              <div className="flex justify-center py-8">
                <span className="loading loading-spinner loading-md text-purple-600"></span>
              </div>
            ) : vendors.length === 0 ? (
              <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
                No verified vendors available. Please add vendors first.
              </div>
            ) : (
              <div className="space-y-4">
                {options.map((option, index) => (
                  <div
                    key={index}
                    className="p-4 border-2 border-gray-200 rounded-xl hover:border-purple-200 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold">
                        {index + 1}
                      </div>
                      <div className="flex-1 space-y-3">
                        <select
                          className="select select-bordered w-full focus:select-primary"
                          value={option.vendorId}
                          onChange={(e) => updateOption(index, 'vendorId', e.target.value)}
                        >
                          <option value="">Select a vendor...</option>
                          {getAvailableVendors(index).map(vendor => (
                            <option key={vendor._id} value={vendor._id}>
                              {vendor.name} ({vendor.email})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Brief description (optional)"
                          className="input input-bordered input-sm w-full focus:input-primary"
                          value={option.description}
                          onChange={(e) => updateOption(index, 'description', e.target.value)}
                          maxLength={200}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeOption(index)}
                        disabled={options.length <= 2}
                        className={`btn btn-ghost btn-sm btn-circle ${
                          options.length <= 2 ? 'opacity-30' : 'text-red-500 hover:bg-red-50'
                        }`}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Preview */}
          <div className="bg-purple-50 rounded-xl p-6 mb-6">
            <h4 className="font-semibold text-purple-800 mb-3">Poll Preview</h4>
            <div className="bg-white rounded-lg p-4 border border-purple-100">
              <h5 className="font-bold text-gray-800">{title || 'Poll Title'}</h5>
              {description && <p className="text-sm text-gray-600 mt-1">{description}</p>}
              <div className="mt-3 text-sm text-gray-500">
                {endDate ? (
                  <>Ends: {new Date(`${endDate}T${endTime}`).toLocaleString()}</>
                ) : (
                  'Select an end date'
                )}
              </div>
              <div className="mt-3 space-y-2">
                {options.map((opt, idx) => {
                  const vendor = vendors.find(v => v._id === opt.vendorId);
                  return (
                    <div key={idx} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                      <div className="w-4 h-4 rounded-full border-2 border-gray-300"></div>
                      <span className="text-gray-700">{vendor?.name || `Option ${idx + 1}`}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/vendor-polls')}
              className="btn btn-ghost flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary flex-1 gap-2"
            >
              {loading ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Creating...
                </>
              ) : (
                <>
                  <FaSave />
                  Create Poll
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
