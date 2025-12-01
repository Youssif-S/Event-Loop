import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  FaStore, FaMicrophone, FaBus, FaDumbbell, FaArrowLeft, 
  FaEdit, FaMapMarkerAlt, FaCalendarAlt, FaUsers, FaMoneyBillWave, 
  FaList, FaGlobe, FaUniversity, FaTools, FaPlus, FaTrash, 
  FaCheck, FaUserShield, FaClock
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// --- HELPER COMPONENTS (Defined outside to fix focus issues) ---

const InputField = ({ label, icon: Icon, type = "text", value, onChange, placeholder, required = false, min, step }) => (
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
        step={step}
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

export default function EventCreate() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [eventType, setEventType] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userRole, setUserRole] = useState('');
  
  // Common fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [capacity, setCapacity] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [allowedRoles, setAllowedRoles] = useState([]); 
  
  // Trip-specific field
  const [price, setPrice] = useState('');
  
  // Bazaar-specific fields
  const [vendors, setVendors] = useState([{ name: '', description: '', contact: '' }]);
  
  // Conference-specific fields
  const [fullAgenda, setFullAgenda] = useState('');
  const [website, setWebsite] = useState('');
  const [requiredBudget, setRequiredBudget] = useState('');
  const [fundingSource, setFundingSource] = useState('');
  const [extraResources, setExtraResources] = useState(['']);

  // Gym-specific fields
  const [gymType, setGymType] = useState('');            
  const [gymDate, setGymDate] = useState('');            
  const [gymStartTime, setGymStartTime] = useState('');  
  const [gymDuration, setGymDuration] = useState(60);
  const [gymMaxParticipants, setGymMaxParticipants] = useState(20);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setUserRole(payload.role || '');
      
      const typeParam = searchParams.get('type');
      
      // For Gym sessions, only event_office is allowed
      if (typeParam === 'Gym' && payload.role !== 'event_office') {
        setError('Only Event Office members can create gym sessions');
        setTimeout(() => navigate('/dashboard'), 2000);
        return;
      }
      
      // For other events, event_office and admin are allowed
      if (typeParam !== 'Gym' && payload.role !== 'event_office' && payload.role !== 'admin') {
        setError('Only Event Office members can create events');
        setTimeout(() => navigate('/dashboard'), 2000);
        return;
      }
      
      if (typeParam && ['bazaar', 'trip', 'conference', 'workshop', 'seminar', 'other', 'Gym'].includes(typeParam)) {
        setEventType(typeParam);
      }
    } catch (e) {
      console.error('Failed to decode token', e);
      navigate('/login');
    }
  }, [navigate, searchParams]);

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

  const handleAddResource = () => setExtraResources([...extraResources, '']);
  const handleRemoveResource = (index) => setExtraResources(extraResources.filter((_, i) => i !== index));
  const handleResourceChange = (index, value) => {
    const newResources = [...extraResources];
    newResources[index] = value;
    setExtraResources(newResources);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      // Gym session creation flow
      if (eventType === 'Gym') {
        if (!gymType || !gymDate || !gymStartTime) {
          throw new Error('Type, date and start time are required');
        }
        const payload = {
          name: gymType,
          type: gymType, 
          date: gymDate,
          startTime: gymStartTime,
          durationMinutes: Number(gymDuration),
          maxParticipants: Number(gymMaxParticipants)
        };

        const res = await fetch(`${API_BASE}/sessions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });

        const text = await res.text();
        let data; try { data = JSON.parse(text); } catch { data = { message: text }; }

        if (res.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
          return;
        }
        if (res.status === 409) {
          throw new Error(data.message || 'Scheduling conflict with an existing session');
        }
        if (!res.ok) {
          throw new Error(data.message || `Failed (${res.status})`);
        }

        navigate('/gym-schedule');
        return;
      }

      // Original events creation flow
      const eventData = {
        title,
        description,
        location,
        startAt,
        endAt,
        type: eventType,
        registrationDeadline: registrationDeadline || undefined,
        allowedRoles: allowedRoles.length > 0 ? allowedRoles : undefined 
      };

      if (eventType === 'trip') {
        eventData.price = price ? parseFloat(price) : undefined;
        eventData.capacity = capacity ? parseInt(capacity) : undefined; 
      } else if (eventType === 'bazaar') {
        eventData.vendors = vendors.filter(v => v.name.trim());
      } else if (eventType === 'conference') {
        eventData.fullAgenda = fullAgenda;
        eventData.website = website;
        eventData.requiredBudget = requiredBudget ? parseFloat(requiredBudget) : undefined;
        eventData.fundingSource = fundingSource;
        eventData.extraResources = extraResources.filter(r => r.trim());
      }

      const response = await fetch(`${API_BASE}/events`, {
        method: 'POST',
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
        throw new Error(data.message || 'Failed to create event');
      }

      const createdEvent = await response.json();
      navigate(`/events/${createdEvent._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // --- SELECTION MODE RENDER ---
  if (!eventType) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-12 px-4 sm:px-6 relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
          <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
        </div>

        <div className="max-w-5xl mx-auto relative z-10">
          <div className="text-center mb-12 animate-fadeIn">
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-4 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark pb-2">
              Create New Event
            </h1>
            <p className="text-lg text-gray-600 font-medium">Choose the type of event you want to organize</p>
          </div>

          {userRole === 'event_office' && (
            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-xl mb-8 max-w-3xl mx-auto shadow-sm">
              <div className="flex items-center gap-3">
                <FaUserShield className="text-blue-600 text-xl" />
                <span className="text-blue-800 font-medium">You are authorized as <strong>Event Office</strong> to create campus events</span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 max-w-3xl mx-auto animate-shake">
              <div className="flex items-center gap-3">
                <span className="text-red-700 font-bold">{error}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-slideInUp">
            {[
              { id: 'bazaar', label: 'Bazaar', icon: FaStore, desc: 'Marketplace with vendors', color: 'text-orange-500', bg: 'bg-orange-50' },
              { id: 'conference', label: 'Conference', icon: FaMicrophone, desc: 'Professional talks & agenda', color: 'text-purple-500', bg: 'bg-purple-50' },
              { id: 'trip', label: 'Trip', icon: FaBus, desc: 'Organized travel & pricing', color: 'text-green-500', bg: 'bg-green-50' },
              { id: 'Gym', label: 'Gym Session', icon: FaDumbbell, desc: 'Fitness class scheduling', color: 'text-red-500', bg: 'bg-red-50' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setEventType(item.id)}
                className="group bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 border border-gray-100 flex flex-col items-center text-center"
              >
                <div className={`w-20 h-20 rounded-2xl ${item.bg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <item.icon className={`text-4xl ${item.color}`} />
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">{item.label}</h3>
                <p className="text-gray-500 font-medium">{item.desc}</p>
              </button>
            ))}
          </div>

          <div className="text-center mt-12">
            <button 
              onClick={() => navigate('/events')}
              className="btn btn-ghost text-gray-500 hover:bg-white/50"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- FORM MODE RENDER ---
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-12 px-4 sm:px-6 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8 animate-fadeIn">
          <div>
            <h1 className="text-4xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark pb-2">
              {eventType === 'bazaar' ? 'Create Bazaar' 
               : eventType === 'conference' ? 'Create Conference' 
               : eventType === 'trip' ? 'Create Trip'
               : eventType === 'Gym' ? 'Schedule Gym Class'
               : 'Create Event'}
            </h1>
            <p className="text-lg text-gray-600 font-medium">Fill in the details below</p>
          </div>
          <button 
            onClick={() => {
              const typeParam = searchParams.get('type');
              if (typeParam) {
                if (userRole === 'event_office') navigate('/events-office/dashboard');
                else if (userRole === 'admin') navigate('/admin/dashboard');
                else navigate('/dashboard');
              } else {
                setEventType('');
              }
            }}
            className="btn btn-ghost bg-white/50 backdrop-blur-sm shadow-sm hover:shadow-md rounded-xl"
          >
            <FaArrowLeft className="mr-2" /> Back
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake text-red-700 font-bold">
            {error}
          </div>
        )}

        {/* Main Form Card */}
        <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-2xl p-8 md:p-10 border border-white/20 animate-slideInUp">
          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* --- GYM FORM --- */}
            {eventType === 'Gym' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <SelectField 
                    label="Class Type"
                    icon={FaDumbbell}
                    value={gymType}
                    onChange={(e) => setGymType(e.target.value)}
                    required={true}
                    options={[
                      { value: '', label: 'Select Type...' },
                      { value: 'Yoga', label: 'Yoga' },
                      { value: 'Pilates', label: 'Pilates' },
                      { value: 'Aerobics', label: 'Aerobics' },
                      { value: 'Zumba', label: 'Zumba' },
                      { value: 'Cross Circuit', label: 'Cross Circuit' },
                      { value: 'Kick-boxing', label: 'Kick-boxing' }
                    ]}
                  />
                  <InputField 
                    label="Date"
                    icon={FaCalendarAlt}
                    type="date"
                    value={gymDate}
                    onChange={(e) => setGymDate(e.target.value)}
                    required={true}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <InputField 
                    label="Start Time"
                    icon={FaClock}
                    type="time"
                    value={gymStartTime}
                    onChange={(e) => setGymStartTime(e.target.value)}
                    required={true}
                  />
                  <InputField 
                    label="Duration (minutes)"
                    icon={FaClock}
                    type="number"
                    min="15"
                    value={gymDuration}
                    onChange={(e) => setGymDuration(parseInt(e.target.value || '0', 10))}
                    required={true}
                  />
                </div>

                <InputField 
                  label="Max Participants"
                  icon={FaUsers}
                  type="number"
                  min="1"
                  value={gymMaxParticipants}
                  onChange={(e) => setGymMaxParticipants(parseInt(e.target.value || '0', 10))}
                  required={true}
                />
              </div>
            )}

            {/* --- STANDARD EVENT FORM --- */}
            {eventType !== 'Gym' && (
              <div className="space-y-8">
                
                {/* Basic Info */}
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-gray-800 border-b pb-2">Basic Information</h3>
                  
                  <InputField 
                    label="Event Title"
                    icon={FaEdit}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required={true}
                    placeholder="Enter event title"
                  />

                  <TextAreaField 
                    label="Description"
                    icon={FaList}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your event..."
                  />

                  <InputField 
                    label="Location"
                    icon={FaMapMarkerAlt}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Building C, Hall 5"
                  />
                </div>

                {/* Role Restrictions */}
                <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100">
                  <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-4 flex items-center gap-2">
                    <FaUserShield /> Role Restrictions (Optional)
                  </h4>
                  <div className="flex flex-wrap gap-4">
                    {['student', 'professor', 'ta', 'staff', 'vendor'].map((role) => (
                      <label key={role} className="cursor-pointer flex items-center gap-2 bg-white px-4 py-2 rounded-lg border border-gray-200 shadow-sm hover:border-primary transition-colors">
                        <input
                          type="checkbox"
                          className="checkbox checkbox-primary checkbox-sm"
                          checked={allowedRoles.includes(role)}
                          onChange={(e) => {
                            if (e.target.checked) setAllowedRoles([...allowedRoles, role]);
                            else setAllowedRoles(allowedRoles.filter(r => r !== role));
                          }}
                        />
                        <span className="label-text capitalize font-semibold">{role.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-3 ml-1">
                    * Admin and Event Office always have access. Leave unchecked to allow everyone.
                  </p>
                </div>

                {/* Timing */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <InputField 
                    label="Start Date & Time"
                    icon={FaCalendarAlt}
                    type="datetime-local"
                    value={startAt}
                    onChange={(e) => setStartAt(e.target.value)}
                    required={true}
                  />
                  <InputField 
                    label="End Date & Time"
                    icon={FaClock}
                    type="datetime-local"
                    value={endAt}
                    onChange={(e) => setEndAt(e.target.value)}
                  />
                </div>

                {/* Trip Specifics */}
                {eventType === 'trip' && (
                  <div className="space-y-6 pt-4 border-t border-gray-100">
                    <h3 className="text-xl font-bold text-gray-800 border-b pb-2 flex items-center gap-2">
                      <FaBus className="text-green-500" /> Trip Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <InputField 
                        label="Capacity"
                        icon={FaUsers}
                        type="number"
                        min="1"
                        value={capacity}
                        onChange={(e) => setCapacity(e.target.value)}
                        required={true}
                      />
                      <InputField 
                        label="Price (EGP)"
                        icon={FaMoneyBillWave}
                        type="number"
                        min="0"
                        step="0.01"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="0 for free"
                      />
                    </div>
                    <InputField 
                        label="Registration Deadline"
                        icon={FaCalendarAlt}
                        type="datetime-local"
                        value={registrationDeadline}
                        onChange={(e) => setRegistrationDeadline(e.target.value)}
                      />
                  </div>
                )}

                {/* General Deadline (Non-Trip) */}
                {eventType !== 'trip' && (
                   <InputField 
                      label="Registration Deadline"
                      icon={FaCalendarAlt}
                      type="datetime-local"
                      value={registrationDeadline}
                      onChange={(e) => setRegistrationDeadline(e.target.value)}
                    />
                )}

                {/* Bazaar Vendors */}
                {eventType === 'bazaar' && (
                  <div className="space-y-6 pt-4 border-t border-gray-100">
                    <div className="flex justify-between items-center border-b pb-2">
                      <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                        <FaStore className="text-orange-500" /> Vendors
                      </h3>
                      <button type="button" onClick={handleAddVendor} className="btn btn-sm btn-primary rounded-lg gap-2">
                        <FaPlus /> Add Vendor
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      {vendors.map((vendor, index) => (
                        <div key={index} className="bg-gray-50 rounded-xl p-6 border-2 border-dashed border-gray-200">
                          <div className="flex justify-between items-center mb-4">
                            <span className="font-bold text-gray-500 uppercase text-xs tracking-wider">Vendor #{index + 1}</span>
                            {vendors.length > 1 && (
                              <button type="button" onClick={() => handleRemoveVendor(index)} className="btn btn-xs btn-circle btn-error btn-outline">
                                <FaTrash size={12} />
                              </button>
                            )}
                          </div>
                          <div className="space-y-4">
                            <InputField 
                              label="Vendor Name"
                              icon={FaStore}
                              value={vendor.name}
                              onChange={(e) => handleVendorChange(index, 'name', e.target.value)}
                              required={true}
                            />
                            <TextAreaField 
                              label="Description"
                              icon={FaList}
                              value={vendor.description}
                              onChange={(e) => handleVendorChange(index, 'description', e.target.value)}
                              rows={2}
                            />
                            <InputField 
                              label="Contact"
                              icon={FaUsers}
                              value={vendor.contact}
                              onChange={(e) => handleVendorChange(index, 'contact', e.target.value)}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Conference Details */}
                {eventType === 'conference' && (
                  <div className="space-y-6 pt-4 border-t border-gray-100">
                    <h3 className="text-xl font-bold text-gray-800 border-b pb-2 flex items-center gap-2">
                      <FaMicrophone className="text-purple-500" /> Conference Details
                    </h3>
                    
                    <TextAreaField 
                      label="Full Agenda"
                      icon={FaList}
                      value={fullAgenda}
                      onChange={(e) => setFullAgenda(e.target.value)}
                      rows={5}
                      placeholder="Detailed schedule..."
                    />
                    
                    <InputField 
                      label="Website URL"
                      icon={FaGlobe}
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://..."
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <InputField 
                        label="Required Budget"
                        icon={FaMoneyBillWave}
                        type="number"
                        min="0"
                        step="0.01"
                        value={requiredBudget}
                        onChange={(e) => setRequiredBudget(e.target.value)}
                      />
                      <SelectField 
                        label="Funding Source"
                        icon={FaUniversity}
                        value={fundingSource}
                        onChange={(e) => setFundingSource(e.target.value)}
                        options={[
                          { value: '', label: 'Select source...' },
                          { value: 'GUC', label: 'GUC' },
                          { value: 'external', label: 'External' }
                        ]}
                      />
                    </div>

                    <div className="form-control">
                      <label className="label flex justify-between items-center">
                        <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Extra Resources</span>
                        <button type="button" onClick={handleAddResource} className="btn btn-xs btn-primary gap-1">
                          <FaPlus size={10} /> Add
                        </button>
                      </label>
                      <div className="space-y-3 bg-gray-50 p-4 rounded-xl border-2 border-dashed border-gray-200">
                        {extraResources.map((r, idx) => (
                          <div key={idx} className="flex gap-2 items-center">
                            <div className="relative flex-1">
                              <FaTools className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                              <input 
                                className="input input-bordered w-full pl-10 pr-4 py-2 rounded-lg text-sm border-gray-200 focus:border-primary"
                                value={r} 
                                onChange={e => handleResourceChange(idx, e.target.value)} 
                                placeholder="Resource description..." 
                              />
                            </div>
                            {extraResources.length > 1 && (
                              <button type="button" onClick={() => handleRemoveResource(idx)} className="btn btn-square btn-ghost btn-sm text-red-500 hover:bg-red-50">
                                <FaTrash size={14} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col md:flex-row gap-4 pt-8 border-t border-gray-100">
              <button 
                type="button" 
                className="btn btn-ghost text-gray-600 hover:bg-gray-100 text-lg h-auto py-4 rounded-xl flex-1 font-bold order-2 md:order-1"
                onClick={() => navigate('/events')}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading}
                className={`btn text-white text-lg h-auto py-4 rounded-xl flex-[2] font-bold shadow-lg transition-all duration-300 group relative overflow-hidden order-1 md:order-2 ${
                  loading ? 'bg-gray-300' : 'bg-gradient-to-r from-primary to-primary-dark hover:shadow-2xl hover:shadow-primary/50 hover:-translate-y-1 border-0'
                }`}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {loading ? <span className="loading loading-spinner"></span> : <><FaCheck /> Create Event</>}
                </span>
                {!loading && (
                   <div className="absolute inset-0 bg-gradient-to-r from-primary-dark to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}