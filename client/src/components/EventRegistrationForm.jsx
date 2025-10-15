import React, { useState } from 'react';
import axios from 'axios';
import './EventRegistrationForm.css';

const EventRegistrationForm = ({ eventId, eventTitle, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    universityId: '',
    role: 'student'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError(''); // Clear error when user types
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(
        `http://localhost:4000/api/events/${eventId}/register`,
        formData
      );

      setSuccess(true);
      
      // Call success callback if provided
      if (onSuccess) {
        onSuccess(response.data);
      }

      // Reset form after successful registration
      setTimeout(() => {
        setFormData({
          name: '',
          email: '',
          universityId: '',
          role: 'student'
        });
        setSuccess(false);
      }, 3000);

    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="registration-form-container">
      <div className="registration-form-header">
        <h2>Register for Event</h2>
        {eventTitle && <p className="event-title">{eventTitle}</p>}
      </div>

      {success && (
        <div className="alert alert-success">
          ✓ Successfully registered for the event!
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="registration-form">
        <div className="form-group">
          <label htmlFor="name">
            Full Name <span className="required">*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter your full name"
            required
            disabled={loading}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">
            Email Address <span className="required">*</span>
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="your.email@example.com"
            required
            disabled={loading}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="universityId">
            University ID <span className="required">*</span>
          </label>
          <input
            type="text"
            id="universityId"
            name="universityId"
            value={formData.universityId}
            onChange={handleChange}
            placeholder="Enter your student/staff ID"
            required
            disabled={loading}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="role">
            Role <span className="required">*</span>
          </label>
          <select
            id="role"
            name="role"
            value={formData.role}
            onChange={handleChange}
            required
            disabled={loading}
            className="form-select"
          >
            <option value="student">Student</option>
            <option value="staff">Staff</option>
            <option value="ta">Teaching Assistant (TA)</option>
            <option value="professor">Professor</option>
          </select>
        </div>

        <div className="form-actions">
          <button 
            type="submit" 
            disabled={loading}
            className="btn btn-primary"
          >
            {loading ? 'Registering...' : 'Register'}
          </button>
          
          {onCancel && (
            <button 
              type="button" 
              onClick={onCancel}
              disabled={loading}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default EventRegistrationForm;
