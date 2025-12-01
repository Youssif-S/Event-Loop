import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  FaEdit, FaMapMarkerAlt, FaCalendarAlt, FaClock, FaUsers, 
  FaAlignLeft, FaMoneyBillWave, FaStore, FaList, FaGlobe, 
  FaTools, FaPlus, FaTrash, FaArrowLeft, FaSave, FaUniversity 
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// --- HELPER COMPONENTS MOVED OUTSIDE ---
const InputField = ({ label, icon: Icon, type = "text", value, onChange, placeholder, required = false, min, step }) => (
  <div className="form-control group">
    <label className="label">
      <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
    </label>
    <div className="relative">
      <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-primary group-focus-within:scale-110 transition-transform z-10">
        <Icon size={18} />
      </div>
      <input
        type={type}
        placeholder={placeholder}
        className="input input-bordered w-full pl-12 pr-4 py-7 text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 hover:border-gray-300"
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
      <Icon className="absolute left-4 top-6 text-primary z-10" size={18} />
      <textarea 
        className="textarea textarea-bordered w-full pl-12 pr-4 py-4 text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 min-h-[100px]"
        rows={rows}
        value={value} 
        onChange={onChange}
        placeholder={placeholder}
      />
    </div>
  </div>
);

export default function EventEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  
  // Event fields
  const [eventType, setEventType] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [capacity, setCapacity] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  
  // Trip-specific
  const [price, setPrice] = useState('');
  
  // Bazaar-specific
  const [vendors, setVendors] = useState([{ name: '', description: '', contact: '' }]);
  
  // Conference-specific
  const [fullAgenda, setFullAgenda] = useState('');
  const [website, setWebsite] = useState('');
  const [requiredBudget, setRequiredBudget] = useState('');
  const [fundingSource, setFundingSource] = useState('');
  const [extraResources, setExtraResources] = useState(['']);

  useEffect(() => {
    fetchEvent();
  }, [id]);

  const fetchEvent = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_BASE}/events/${id}`, {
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
        throw new Error('Failed to fetch event');
      }

      const event = await response.json();
      
      // Populate fields
      setEventType(event.type || 'other');
      setTitle(event.title || '');
      setDescription(event.description || '');
      setLocation(event.location || '');
      setStartAt(event.startAt ? new Date(event.startAt).toISOString().slice(0, 16) : '');
      setEndAt(event.endAt ? new Date(event.endAt).toISOString().slice(0, 16) : '');
      setCapacity(event.capacity || '');
      setRegistrationDeadline(event.registrationDeadline ? new Date(event.registrationDeadline).toISOString().slice(0, 16) : '');
      
      if (event.type === 'trip') {
        setPrice(event.price || '');
      }
      
      if (event.type === 'bazaar' && event.vendors?.length > 0) {
        setVendors(event.vendors);
      }
      
      if (event.type === 'conference') {
        setFullAgenda(event.fullAgenda || '');
        setWebsite(event.website || '');
        setRequiredBudget(event.requiredBudget || '');
        setFundingSource(event.fundingSource || '');
        setExtraResources(event.extraResources?.length > 0 ? event.extraResources : ['']);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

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

  const handleAddResource = () => {
    setExtraResources([...extraResources, '']);
  };

  const handleRemoveResource = (index) => {
    setExtraResources(extraResources.filter((_, i) => i !== index));
  };

  const handleResourceChange = (index, value) => {
    const newResources = [...extraResources];
    newResources[index] = value;
    setExtraResources(newResources);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const eventData = {
        title,
        description,
        location,
        startAt,
        endAt,
        capacity: capacity ? parseInt(capacity) : undefined,
        registrationDeadline: registrationDeadline || undefined
      };

      if (eventType === 'trip') {
        eventData.price = price ? parseFloat(price) : undefined;
      } else if (eventType === 'bazaar') {
        eventData.vendors = vendors.filter(v => v.name.trim());
      } else if (eventType === 'conference') {
        eventData.fullAgenda = fullAgenda;
        eventData.website = website;
        eventData.requiredBudget = requiredBudget ? parseFloat(requiredBudget) : undefined;
        eventData.fundingSource = fundingSource;
        eventData.extraResources = extraResources.filter(r => r.trim());
      }

      const response = await fetch(`${API_BASE}/events/${id}`, {
        method: 'PATCH',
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
        throw new Error(data.message || 'Failed to update event');
      }

      navigate(`/events/${id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-12 px-4 sm:px-6 relative overflow-hidden">
       {/* Background */}
       <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      {/* Back Button */}
      <button
        onClick={() => navigate(`/events/${id}`)}
        className="fixed top-6 right-6 btn btn-ghost btn-sm gap-2 z-50 hover:bg-white/80 transition-all duration-300 shadow-md rounded-xl"
      >
        <FaArrowLeft /> Back
      </button>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-10 animate-fadeIn">
          <div className="inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-md mb-4 text-primary">
            <FaEdit size={32} />
          </div>
          <h1 className="text-4xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark">
            Edit Event
          </h1>
          <p className="text-lg text-gray-600 font-medium">
            Update details for <span className="font-bold text-primary">{title || 'your event'}</span>
          </p>
        </div>

        <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-2xl p-8 md:p-10 border border-white/20 animate-slideInUp">
           {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-6 animate-shake">
              <span className="text-red-700 font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Basic Info */}
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2 flex items-center gap-2">
                Basic Information
              </h3>
              
              <InputField 
                label="Event Title" 
                icon={FaEdit} 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                required={true}
              />

              <TextAreaField 
                label="Description" 
                icon={FaAlignLeft} 
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
              />
              
              <InputField 
                label="Location" 
                icon={FaMapMarkerAlt} 
                value={location} 
                onChange={(e) => setLocation(e.target.value)} 
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <InputField 
                    label="Start Date & Time"
                    icon={FaClock}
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <InputField 
                    label="Capacity"
                    icon={FaUsers}
                    type="number"
                    min="1"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                 />
                 <InputField 
                    label="Registration Deadline"
                    icon={FaCalendarAlt}
                    type="datetime-local"
                    value={registrationDeadline}
                    onChange={(e) => setRegistrationDeadline(e.target.value)}
                 />
              </div>
            </div>

            {/* Trip Specific */}
            {eventType === 'trip' && (
              <div className="space-y-6 pt-4 border-t border-gray-100">
                <h3 className="text-xl font-bold text-gray-800 border-b pb-2 flex items-center gap-2">
                  <FaMoneyBillWave className="text-green-500" /> Trip Details
                </h3>
                <InputField 
                  label="Price (EGP) - Leave empty for free"
                  icon={FaMoneyBillWave}
                  type="number"
                  step="0.01"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
            )}

            {/* Bazaar Specific */}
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
                    <div key={index} className="bg-gray-50 rounded-xl p-6 border-2 border-dashed border-gray-200 group-hover:border-primary/50 transition-colors">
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
                            icon={FaAlignLeft}
                            value={vendor.description}
                            onChange={(e) => handleVendorChange(index, 'description', e.target.value)}
                            rows={2}
                         />
                         <InputField 
                            label="Contact Info"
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

            {/* Conference Specific */}
            {eventType === 'conference' && (
              <div className="space-y-6 pt-4 border-t border-gray-100">
                <h3 className="text-xl font-bold text-gray-800 border-b pb-2 flex items-center gap-2">
                  <FaList className="text-purple-500" /> Conference Details
                </h3>

                <TextAreaField 
                   label="Full Agenda"
                   icon={FaList}
                   value={fullAgenda}
                   onChange={(e) => setFullAgenda(e.target.value)}
                   rows={5}
                />
                
                <InputField 
                   label="Website URL"
                   icon={FaGlobe}
                   type="url"
                   value={website}
                   onChange={(e) => setWebsite(e.target.value)}
                   placeholder="https://..."
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <InputField 
                      label="Required Budget"
                      icon={FaMoneyBillWave}
                      type="number"
                      step="0.01"
                      min="0"
                      value={requiredBudget}
                      onChange={(e) => setRequiredBudget(e.target.value)}
                   />
                   <div className="form-control group">
                      <label className="label">
                         <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Funding Source</span>
                      </label>
                      <div className="relative">
                         <FaUniversity className="absolute left-4 top-1/2 transform -translate-y-1/2 text-primary z-10" size={18} />
                         <select 
                            className="select select-bordered w-full pl-12 pr-4 py-4 h-auto min-h-[3.5rem] text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300"
                            value={fundingSource}
                            onChange={(e) => setFundingSource(e.target.value)}
                         >
                            <option value="">Select source...</option>
                            <option value="GUC">GUC</option>
                            <option value="external">External</option>
                         </select>
                      </div>
                   </div>
                </div>

                <div className="form-control">
                   <label className="label flex justify-between items-center">
                      <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Extra Resources</span>
                      <button type="button" onClick={handleAddResource} className="btn btn-xs btn-primary gap-1">
                        <FaPlus size={10} /> Add
                      </button>
                   </label>
                   <div className="space-y-3 bg-gray-50 p-4 rounded-xl border-2 border-dashed border-gray-200">
                      {extraResources.map((resource, index) => (
                         <div key={index} className="flex gap-2 items-center">
                            <div className="relative flex-1">
                               <FaTools className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                               <input 
                                  className="input input-bordered w-full pl-10 pr-4 py-2 rounded-lg text-sm border-gray-200 focus:border-primary"
                                  value={resource}
                                  onChange={(e) => handleResourceChange(index, e.target.value)}
                                  placeholder="Resource description..."
                               />
                            </div>
                            {extraResources.length > 1 && (
                               <button type="button" onClick={() => handleRemoveResource(index)} className="btn btn-square btn-ghost btn-sm text-red-500 hover:bg-red-50">
                                  <FaTrash size={14} />
                               </button>
                            )}
                         </div>
                      ))}
                   </div>
                </div>
              </div>
            )}

            {/* Buttons */}
            <div className="flex flex-col md:flex-row gap-4 pt-8 border-t border-gray-100">
              <button 
                type="button" 
                className="btn btn-ghost text-gray-600 hover:bg-gray-100 text-lg h-auto py-4 rounded-xl flex-1 font-bold order-2 md:order-1"
                onClick={() => navigate(`/events/${id}`)}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={saving}
                className={`btn text-white text-lg h-auto py-4 rounded-xl flex-[2] font-bold shadow-lg transition-all duration-300 group relative overflow-hidden order-1 md:order-2 ${
                  saving ? 'bg-gray-300' : 'bg-gradient-to-r from-primary to-primary-dark hover:shadow-2xl hover:shadow-primary/50 hover:-translate-y-1 border-0'
                }`}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                   {saving ? (
                      <>
                        <span className="loading loading-spinner"></span> Saving...
                      </>
                   ) : (
                      <>
                        <FaSave /> Save Changes
                      </>
                   )}
                </span>
                {!saving && (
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