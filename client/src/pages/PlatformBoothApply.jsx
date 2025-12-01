import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaUpload, FaFile, FaTimes, FaIdCard, FaArrowLeft, 
  FaMapMarkerAlt, FaClock, FaCalendarAlt, FaStore, 
  FaUser, FaEnvelope, FaPhone, FaStickyNote, FaTrash, 
  FaCheck
} from 'react-icons/fa';

// --- HELPER COMPONENTS (Defined outside to fix focus/typing issues) ---

const InputField = ({ label, icon: Icon, type = "text", value, onChange, placeholder, required = false, min, disabled }) => (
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
        min={min}
        disabled={disabled}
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
    notes: '',
    idDocuments: [] 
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

      if (!attendee.idDocuments || attendee.idDocuments.length === 0) {
        setError(`Please upload at least one ID document for ${name || 'each attendee'}.`);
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

      preparedAttendees.push({ name, email, phoneNumber, idType, idNumber, notes, idDocuments: attendee.idDocuments });
    }

    if (preparedAttendees.length === 0) {
      setError('Please add at least one attendee');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      
      const applicationData = {
        attendees: preparedAttendees.map(a => ({
          name: a.name, email: a.email, phoneNumber: a.phoneNumber, idType: a.idType, idNumber: a.idNumber, notes: a.notes
        })),
        duration,
        startDate,
        location: { area: selectedArea, coordinates },
        boothSize,
      };

      const response = await fetch('http://localhost:4000/api/platform-booth/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(applicationData),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to submit application');

      const applicationId = data._id;
      
      for (let i = 0; i < preparedAttendees.length; i++) {
        const attendee = preparedAttendees[i];
        const attendeeId = data.attendees[i]._id;
        
        if (attendee.idDocuments && attendee.idDocuments.length > 0) {
          const formData = new FormData();
          attendee.idDocuments.forEach(file => formData.append('idDocuments', file));

          await fetch(
            `http://localhost:4000/api/documents/attendee-ids/platform/${applicationId}/${attendeeId}`,
            { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: formData }
          );
        }
      }

      setSuccess('Platform booth application submitted successfully!');
      setTimeout(() => { navigate('/vendor/applications'); }, 2000);
    } catch (err) { setError(err.message); } 
    finally { setLoading(false); }
  };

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
            Apply for Platform Booth
          </h1>
          <p className="text-lg text-gray-600 font-medium">
            Select your preferred location, duration, and booth details.
          </p>
        </div>

        {/* Status Messages */}
        {success && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-xl mb-8 animate-shake shadow-sm flex items-center gap-3">
            <FaCheck className="text-green-500" />
            <span className="text-green-700 font-bold">{success}</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake shadow-sm flex items-center gap-3">
            <FaTimes className="text-red-500" />
            <span className="text-red-700 font-bold">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8 animate-slideInUp">
          
          {/* Booth Details */}
          <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-xl p-8 border border-white/20">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <FaStore className="text-primary" /> Booth Details
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SelectField 
                label="Duration (Weeks)" icon={FaClock}
                value={duration} onChange={(e) => setDuration(Number(e.target.value))}
                required={true}
                options={[
                  { value: 1, label: '1 Week' },
                  { value: 2, label: '2 Weeks' },
                  { value: 3, label: '3 Weeks' },
                  { value: 4, label: '4 Weeks' }
                ]}
              />
              <InputField 
                label="Start Date" icon={FaCalendarAlt} type="date"
                value={startDate} onChange={(e) => setStartDate(e.target.value)}
                required={true} min={getMinDate()}
              />
            </div>

            <div className="mt-6">
              <label className="label">
                <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Booth Size</span>
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  { id: '2x2', label: '2x2 Booth', sub: 'Standard (100 EGP)', icon: 'S' },
                  { id: '4x4', label: '4x4 Booth', sub: 'Large (500 EGP)', icon: 'L' }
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
          </div>

          {/* Location Selection */}
          <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-xl p-8 border border-white/20">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <FaMapMarkerAlt className="text-primary" /> Location Selection
              </h3>
              {selectedArea && (
                <span className="badge badge-primary badge-lg">{selectedArea}</span>
              )}
            </div>

            <div className="mb-6">
              <p className="text-sm font-bold text-gray-500 uppercase mb-3">Quick Select Areas:</p>
              <div className="flex flex-wrap gap-2">
                {platformAreas.map((area) => (
                  <button
                    key={area.name}
                    type="button"
                    onClick={() => handleAreaSelect(area)}
                    className={`btn btn-sm rounded-lg ${
                      selectedArea === area.name 
                        ? 'btn-primary text-white' 
                        : 'bg-white border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
                    }`}
                  >
                    {area.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Map Container */}
            <div className="relative rounded-2xl overflow-hidden shadow-inner border-2 border-gray-200 bg-gray-50">
              <div className="absolute top-2 left-2 bg-white/80 backdrop-blur px-3 py-1 rounded-lg text-xs font-bold text-gray-500 z-10 border border-gray-200">
                Interactive Map: Click to select custom spot
              </div>
              <div
                onClick={handleMapClick}
                className="relative cursor-crosshair bg-gradient-to-br from-gray-100 to-white"
                style={{ height: '400px' }}
              >
                {/* Grid Lines */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
                  <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="gray" strokeWidth="1"/>
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                </svg>

                {/* Predefined Areas */}
                {platformAreas.map((area) => (
                  <div
                    key={area.name}
                    className="absolute w-4 h-4 bg-blue-400/50 rounded-full border-2 border-blue-500 pointer-events-none transition-transform"
                    style={{
                      left: `${area.x}%`,
                      top: `${area.y}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    title={area.name}
                  />
                ))}

                {/* Selected Marker */}
                {selectedArea && (
                  <div
                    className="absolute w-8 h-8 pointer-events-none animate-bounce"
                    style={{
                      left: `${coordinates.x}%`,
                      top: `${coordinates.y}%`,
                      transform: 'translate(-50%, -100%)', // Anchor bottom-center
                    }}
                  >
                    <FaMapMarkerAlt className="text-red-500 text-4xl drop-shadow-md" />
                  </div>
                )}
              </div>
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
                      required={true} placeholder="01xxxxxxxxx"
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
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading}
              className={`btn flex-[2] h-14 rounded-xl text-white font-bold text-lg shadow-lg transition-all ${
                loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-primary to-primary-dark hover:shadow-primary/40 hover:-translate-y-1'
              }`}
            >
              {loading ? <span className="loading loading-spinner"></span> : 'Submit Application'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}