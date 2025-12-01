import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  FaUpload, FaFile, FaTimes, FaIdCard, FaStore, 
  FaCalendarAlt, FaMapMarkerAlt, FaUser, FaEnvelope, 
  FaPhone, FaStickyNote, FaCheck, FaArrowLeft, FaTrash 
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// --- HELPER COMPONENTS (Defined outside to fix focus issues) ---

const InputField = ({ label, icon: Icon, type = "text", value, onChange, placeholder, required = false, pattern }) => (
  <div className="form-control group">
    <label className="label">
      <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
    </label>
    <div className="relative">
      <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10">
        <Icon size={18} />
      </div>
      <input
        type={type}
        placeholder={placeholder}
        className="input input-bordered w-full pl-12 pr-4 py-7 text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 hover:border-gray-300 bg-white"
        value={value}
        onChange={onChange}
        required={required}
        pattern={pattern}
      />
    </div>
  </div>
);

const TextAreaField = ({ label, icon: Icon, value, onChange, placeholder, rows = 3 }) => (
  <div className="form-control group">
    <label className="label">
      <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">{label}</span>
    </label>
    <div className="relative">
      <Icon className="absolute left-4 top-6 text-gray-400 group-focus-within:text-primary transition-colors z-10" size={18} />
      <textarea 
        className="textarea textarea-bordered w-full pl-12 pr-4 py-4 text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 min-h-[100px] bg-white"
        rows={rows}
        value={value} 
        onChange={onChange}
        placeholder={placeholder}
      />
    </div>
  </div>
);

const SelectField = ({ label, icon: Icon, value, onChange, options, required = false }) => (
  <div className="form-control group">
    <label className="label">
      <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
    </label>
    <div className="relative">
      <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10">
        <Icon size={18} />
      </div>
      <select
        className="select select-bordered w-full pl-12 pr-4 py-4 h-auto min-h-[3.5rem] text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 bg-white"
        value={value}
        onChange={onChange}
        required={required}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  </div>
);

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
    idDocuments: [] 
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
      if (!token) { navigate('/login'); return; }

      const response = await fetch(`${API_BASE}/events/${bazaarId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) throw new Error('Failed to fetch bazaar details');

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
    const filesToAdd = Array.from(files).slice(0, 2 - currentFiles.length);
    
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
      if (!token) { navigate('/login'); return; }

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
          setSubmitting(false); return;
        }

        if (!attendee.idDocuments || attendee.idDocuments.length === 0) {
          setError(`Please upload at least one ID document for ${name || 'each attendee'}.`);
          setSubmitting(false); return;
        }

        if (!/^\d{11}$/.test(phoneNumber)) {
          setError('Phone numbers must contain exactly 11 digits.');
          setSubmitting(false); return;
        }

        if (idType === 'nationalId') {
          if (!/^\d{14}$/.test(idNumber)) {
            setError('National ID numbers must contain exactly 14 digits.');
            setSubmitting(false); return;
          }
        } else if (idNumber.length < 6) {
          setError('Passport numbers must contain at least 6 characters.');
          setSubmitting(false); return;
        }

        preparedAttendees.push({ name, email, phoneNumber, idType, idNumber, notes, idDocuments: attendee.idDocuments });
      }

      if (preparedAttendees.length === 0) {
        setError('Please add at least one attendee');
        setSubmitting(false); return;
      }

      const response = await fetch(`${API_BASE}/bazaars/${bazaarId}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          attendees: preparedAttendees.map(a => ({
            name: a.name, email: a.email, phoneNumber: a.phoneNumber, idType: a.idType, idNumber: a.idNumber, notes: a.notes
          })),
          boothSize
        })
      });

      if (response.status === 401) { localStorage.removeItem('token'); navigate('/login'); return; }

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to submit application');

      const applicationId = data._id;
      
      for (let i = 0; i < preparedAttendees.length; i++) {
        const attendee = preparedAttendees[i];
        const attendeeId = data.attendees[i]._id;
        
        if (attendee.idDocuments && attendee.idDocuments.length > 0) {
          const formData = new FormData();
          attendee.idDocuments.forEach(file => formData.append('idDocuments', file));

          await fetch(`${API_BASE}/documents/attendee-ids/bazaar/${applicationId}/${attendeeId}`, {
            method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: formData,
          });
        }
      }

      setSuccess(true);
      setTimeout(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          const user = JSON.parse(userStr);
          if (user.role === 'vendor') navigate('/vendor/applications', { replace: true });
          else navigate('/bazaars/my-applications', { replace: true });
        } else navigate('/bazaars/my-applications', { replace: true });
      }, 2000);
    } catch (err) { setError(err.message); } 
    finally { setSubmitting(false); }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  if (!bazaar) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="alert alert-error max-w-md shadow-lg"><span>Bazaar not found</span></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-12 px-4 sm:px-6 relative overflow-hidden">
      
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 max-w-4xl relative z-10">
        
        {/* Header */}
        <div className="mb-8 animate-fadeIn">
          <button 
            onClick={() => navigate(-1)} 
            className="flex items-center gap-2 px-4 py-2 text-gray-600 bg-white/50 backdrop-blur-sm rounded-xl hover:bg-white transition-all shadow-sm mb-6 font-semibold"
          >
            <FaArrowLeft /> Back
          </button>
          
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark pb-2">
            Apply to Bazaar
          </h1>
          <h2 className="text-2xl font-bold text-gray-600">{bazaar.title}</h2>
        </div>

        {/* Status Messages */}
        {success && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-xl mb-8 animate-shake shadow-sm flex items-center gap-3">
            <FaCheck className="text-green-500" />
            <span className="text-green-700 font-bold">Application submitted successfully! Redirecting...</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake shadow-sm flex items-center gap-3">
            <FaTimes className="text-red-500" />
            <span className="text-red-700 font-bold">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8 animate-slideInUp">
          
          {/* Bazaar Info Card */}
          <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-xl p-8 border border-white/20">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <FaStore className="text-primary" /> Bazaar Information
            </h3>
            
            {bazaar.description && (
              <p className="text-gray-600 mb-6 leading-relaxed">{bazaar.description}</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-blue-50/50 p-6 rounded-2xl border border-blue-100">
              <div className="flex items-center gap-3">
                <FaMapMarkerAlt className="text-red-400 text-xl" />
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase">Location</p>
                  <p className="font-semibold text-gray-800">{bazaar.location || 'TBA'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <FaCalendarAlt className="text-primary text-xl" />
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase">Date</p>
                  <p className="font-semibold text-gray-800">
                    {bazaar.startAt ? new Date(bazaar.startAt).toLocaleDateString() : 'TBA'}
                  </p>
                </div>
              </div>
              {bazaar.registrationDeadline && (
                <div className="md:col-span-2 flex items-center gap-3 text-orange-600 bg-orange-50 p-3 rounded-xl border border-orange-100">
                  <FaTimes className="text-lg" />
                  <div>
                    <p className="text-xs font-bold uppercase opacity-80">Deadline</p>
                    <p className="font-bold">{new Date(bazaar.registrationDeadline).toLocaleString()}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Booth Selection */}
          <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-xl p-8 border border-white/20">
            <h3 className="text-xl font-bold text-gray-800 mb-6">Select Booth Size *</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { id: '2x2', label: '2x2 Booth', sub: '4 sq meters', icon: 'S' },
                { id: '4x4', label: '4x4 Booth', sub: '16 sq meters', icon: 'L' }
              ].map((option) => (
                <div 
                  key={option.id}
                  onClick={() => setBoothSize(option.id)}
                  className={`cursor-pointer rounded-2xl p-6 border-2 transition-all duration-300 flex items-center gap-4 hover:shadow-lg ${
                    boothSize === option.id 
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/20' 
                      : 'border-gray-200 hover:border-primary/50 bg-white'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-xl ${
                    boothSize === option.id ? 'bg-primary text-white' : 'bg-gray-100 text-gray-400'
                  }`}>
                    {option.icon}
                  </div>
                  <div>
                    <h4 className={`font-bold text-lg ${boothSize === option.id ? 'text-primary' : 'text-gray-700'}`}>{option.label}</h4>
                    <p className="text-sm text-gray-500">{option.sub}</p>
                  </div>
                  <div className="ml-auto">
                    <input type="radio" checked={boothSize === option.id} onChange={() => setBoothSize(option.id)} className="radio radio-primary" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Attendees Section */}
          <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-xl p-8 border border-white/20">
            <div className="flex justify-between items-center mb-6 border-b pb-4 border-gray-100">
              <h3 className="text-xl font-bold text-gray-800">Attendees ({attendees.length}/5)</h3>
              {attendees.length < 5 && (
                <button type="button" onClick={handleAddAttendee} className="btn btn-sm btn-primary rounded-lg shadow-md">
                  + Add Attendee
                </button>
              )}
            </div>

            <div className="space-y-8">
              {attendees.map((attendee, index) => (
                <div key={index} className="bg-gray-50/80 rounded-2xl p-6 border-2 border-dashed border-gray-200 relative group">
                  
                  {/* Remove Button */}
                  {attendees.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveAttendee(index)}
                      className="absolute top-4 right-4 btn btn-xs btn-circle btn-error btn-outline opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Remove Attendee"
                    >
                      <FaTrash size={12} />
                    </button>
                  )}

                  <h4 className="font-bold text-gray-500 uppercase text-xs tracking-wider mb-4 flex items-center gap-2">
                    <FaUser /> Attendee #{index + 1}
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputField 
                      label="Full Name" icon={FaUser} 
                      value={attendee.name} onChange={(e) => handleAttendeeChange(index, 'name', e.target.value)} 
                      required={true} placeholder="Name"
                    />
                    <InputField 
                      label="Email" icon={FaEnvelope} type="email"
                      value={attendee.email} onChange={(e) => handleAttendeeChange(index, 'email', e.target.value)} 
                      required={true} placeholder="email@example.com"
                    />
                    <InputField 
                      label="Phone (11 digits)" icon={FaPhone} type="tel"
                      value={attendee.phoneNumber} onChange={(e) => handleAttendeeChange(index, 'phoneNumber', e.target.value)} 
                      required={true} pattern="\d{11}" placeholder="01xxxxxxxxx"
                    />
                    
                    <SelectField 
                      label="ID Type" icon={FaIdCard}
                      value={attendee.idType} onChange={(e) => handleAttendeeChange(index, 'idType', e.target.value)}
                      required={true}
                      options={[
                        { value: 'nationalId', label: 'National ID' },
                        { value: 'passport', label: 'Passport' }
                      ]}
                    />

                    <div className="md:col-span-2">
                      <InputField 
                        label="ID Number" icon={FaIdCard}
                        value={attendee.idNumber} onChange={(e) => handleAttendeeChange(index, 'idNumber', e.target.value)} 
                        required={true} placeholder={attendee.idType === 'nationalId' ? '14-digit National ID' : 'Passport Number'}
                      />
                    </div>

                    {/* ID Document Upload */}
                    <div className="md:col-span-2">
                      <label className="label">
                        <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">
                          ID Document(s) <span className="text-red-500">*</span>
                        </span>
                      </label>
                      
                      <div className="bg-white p-4 rounded-xl border-2 border-gray-200">
                        {attendee.idDocuments && attendee.idDocuments.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-3">
                            {attendee.idDocuments.map((file, fileIdx) => (
                              <div key={fileIdx} className="flex items-center gap-2 bg-green-50 border border-green-200 px-3 py-2 rounded-lg text-sm text-green-700">
                                <FaFile /> <span className="truncate max-w-[150px]">{file.name}</span>
                                <button type="button" onClick={() => handleRemoveFile(index, fileIdx)} className="text-red-500 hover:text-red-700 ml-1"><FaTimes /></button>
                              </div>
                            ))}
                          </div>
                        )}

                        {(!attendee.idDocuments || attendee.idDocuments.length < 2) && (
                          <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-blue-50 hover:border-blue-300 transition-all group/upload">
                            <div className="flex flex-col items-center justify-center pt-2 pb-3">
                              <FaUpload className="w-6 h-6 mb-1 text-gray-400 group-hover/upload:text-primary transition-colors" />
                              <p className="text-sm text-gray-500 font-semibold">Click to upload ID (Front/Back)</p>
                            </div>
                            <input 
                              type="file" className="hidden" 
                              accept="image/*,application/pdf" multiple={!attendee.idDocuments || attendee.idDocuments.length === 0}
                              onChange={(e) => handleFileUpload(index, e.target.files)} 
                            />
                          </label>
                        )}
                        <p className="text-xs text-gray-400 mt-2 text-center">Max 2 files (Front/Back) • Images or PDF • Max 5MB</p>
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <TextAreaField 
                        label="Notes (Optional)" icon={FaStickyNote}
                        value={attendee.notes} onChange={(e) => handleAttendeeChange(index, 'notes', e.target.value)}
                        placeholder="Any additional info..." rows={2}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col md:flex-row gap-4 pt-4">
            <button 
              type="button" 
              onClick={() => navigate(-1)} 
              className="btn btn-ghost text-gray-600 hover:bg-white/50 h-14 rounded-xl font-bold flex-1"
              disabled={submitting}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={submitting}
              className={`btn flex-[2] h-14 rounded-xl text-white font-bold text-lg shadow-lg transition-all ${
                submitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-primary to-primary-dark hover:shadow-primary/40 hover:-translate-y-1'
              }`}
            >
              {submitting ? <span className="loading loading-spinner"></span> : 'Submit Application'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}