import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaChalkboardTeacher, 
  FaMapMarkerAlt, 
  FaClock, 
  FaCalendarAlt, 
  FaUsers, 
  FaMoneyBillWave, 
  FaTools, 
  FaArrowRight, 
  FaArrowLeft, 
  FaAlignLeft, 
  FaUniversity,
  FaList,
  FaPlus,
  FaTrash
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// --- HELPER COMPONENTS MOVED OUTSIDE ---
const InputField = ({ label, icon: Icon, type = "text", value, onChange, placeholder, required = false, min }) => (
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
      />
    </div>
  </div>
);

const SelectField = ({ label, icon: Icon, value, onChange, options }) => (
  <div className="form-control group">
    <label className="label">
      <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">{label} *</span>
    </label>
    <div className="relative">
      <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-primary z-10">
        <Icon size={18} />
      </div>
      <select
        className="select select-bordered w-full pl-12 pr-4 py-4 h-auto min-h-[3.5rem] text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300"
        value={value}
        onChange={onChange}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  </div>
);

export default function WorkshopCreate() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userRole, setUserRole] = useState('');

  // workshop fields
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('GUC Cairo');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [fullAgenda, setFullAgenda] = useState('');
  const [facultyResponsible, setFacultyResponsible] = useState('MET');
  const [professors, setProfessors] = useState('');
  const [requiredBudget, setRequiredBudget] = useState('');
  const [fundingSource, setFundingSource] = useState('GUC');
  const [extraResources, setExtraResources] = useState(['']);
  const [capacity, setCapacity] = useState('');
  const [price, setPrice] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setUserRole(payload.role || '');
      if (!['professor','event_office','admin'].includes(payload.role)) {
        setError('Only professors or event-office/admin may create workshops');
        setTimeout(() => navigate('/dashboard'), 2000);
      }
    } catch (e) {
      console.error('Failed to decode token', e);
      navigate('/login');
    }
  }, [navigate]);

  function handleAddResource() {
    setExtraResources([...extraResources, '']);
  }

  function handleRemoveResource(idx) {
    setExtraResources(extraResources.filter((_, i) => i !== idx));
  }

  function handleResourceChange(idx, value) {
    const r = [...extraResources];
    r[idx] = value;
    setExtraResources(r);
  }

  function parseList(text) {
    return text.split(',').map(s => s.trim()).filter(Boolean);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');

      // Client-side required field checks
      if (!title || !startAt) {
        setError('Title and start date/time are required');
        setLoading(false);
        return;
      }

      if (!description) { setError('Short description is required'); setLoading(false); return; }
      if (!endAt) { setError('End date/time is required'); setLoading(false); return; }
      if (!registrationDeadline) { setError('Registration deadline is required'); setLoading(false); return; }
      if (!facultyResponsible) { setError('Faculty responsible is required'); setLoading(false); return; }
      const profList = parseList(professors);
      if (profList.length === 0) { setError('At least one professor is required'); setLoading(false); return; }
      
      if (!requiredBudget && requiredBudget !== 0) { setError('Required budget is required'); setLoading(false); return; }
      if (isNaN(Number(requiredBudget)) || Number(requiredBudget) < 0) { setError('Required budget must be a positive number'); setLoading(false); return; }
      if (!fundingSource) { setError('Funding source is required'); setLoading(false); return; }
      if (!capacity && capacity !== 0) { setError('Capacity is required'); setLoading(false); return; }
      if (!Number.isInteger(Number(capacity)) || Number(capacity) < 1) { setError('Capacity must be an integer >= 1'); setLoading(false); return; }

      const body = {
        title,
        description,
        location,
        startAt: startAt ? new Date(startAt).toISOString() : undefined,
        endAt: endAt ? new Date(endAt).toISOString() : undefined,
        registrationDeadline: registrationDeadline ? new Date(registrationDeadline).toISOString() : undefined,
        
        facultyResponsible,
        professors: profList,
        requiredBudget: Number(requiredBudget),
        fundingSource: fundingSource,
        extraResources: extraResources.filter(r => r && r.trim()),
        capacity: Number(capacity),
        price: Number(price)
      };

      const res = await fetch(`${API_BASE}/events/workshop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        return navigate('/login');
      }

      const text = await res.text();
      let json;
      try { json = JSON.parse(text); } catch (e) { json = { message: text }; }

      if (!res.ok) {
        throw new Error(json.message || `Failed (${res.status})`);
      }

      const id = json._id || json.id;
      if (id) navigate(`/events/${id}`);
      else navigate('/events');
    } catch (err) {
      setError(err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float"></div>
        <div className="absolute top-40 right-20 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
        <div className="absolute -bottom-20 left-40 w-72 h-72 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{animationDelay: '4s'}}></div>
      </div>

      {/* Back Button */}
      <button
        onClick={() => navigate('/dashboard')}
        className="fixed top-6 right-6 btn btn-ghost btn-sm gap-2 z-50 hover:bg-white/80 transition-all duration-300 shadow-md"
      >
        <FaArrowLeft /> Back
      </button>

      <div className="max-w-4xl w-full relative z-10">
        
        {/* Header */}
        <div className="text-center mb-8 animate-fadeIn">
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark">
            Create Workshop
          </h1>
          <p className="text-lg text-gray-600 font-medium">
            Set up a new learning experience for your faculty
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-2xl p-8 md:p-10 border border-white/20 animate-slideInUp">
          
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-6 animate-shake">
              <div className="flex items-center gap-3">
                <span className="text-red-700 font-medium">{error}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* Basic Info Section */}
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2">Basic Information</h3>
              
              <InputField 
                label="Workshop Title" 
                icon={FaChalkboardTeacher} 
                value={title} 
                onChange={e => setTitle(e.target.value)} 
                placeholder="e.g. Advanced React Patterns"
                required={true}
              />

              <div className="form-control group">
                <label className="label">
                  <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Short Description *</span>
                </label>
                <div className="relative">
                  <FaAlignLeft className="absolute left-4 top-6 text-primary z-10" size={18} />
                  <textarea 
                    className="textarea textarea-bordered w-full pl-12 pr-4 py-4 text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 min-h-[100px]"
                    rows={3} 
                    value={description} 
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Brief overview of the workshop..."
                  />
                </div>
              </div>
            </div>

            {/* Logistics Section */}
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mt-8">Logistics</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SelectField 
                  label="Location"
                  icon={FaMapMarkerAlt}
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  options={[
                    { value: 'GUC Cairo', label: 'GUC Cairo' },
                    { value: 'GUC Berlin', label: 'GUC Berlin' },
                    { value: 'Other', label: 'Other' }
                  ]}
                />
                
                <SelectField 
                  label="Faculty Responsible"
                  icon={FaUniversity}
                  value={facultyResponsible}
                  onChange={e => setFacultyResponsible(e.target.value)}
                  options={[
                    { value: 'MET', label: 'MET' },
                    { value: 'IET', label: 'IET' },
                    { value: 'others', label: 'Others' }
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField 
                  label="Start Date & Time"
                  icon={FaClock}
                  type="datetime-local"
                  value={startAt}
                  onChange={e => setStartAt(e.target.value)}
                  required={true}
                />
                <InputField 
                  label="End Date & Time"
                  icon={FaClock}
                  type="datetime-local"
                  value={endAt}
                  onChange={e => setEndAt(e.target.value)}
                  required={true}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField 
                  label="Registration Deadline"
                  icon={FaCalendarAlt}
                  type="datetime-local"
                  value={registrationDeadline}
                  onChange={e => setRegistrationDeadline(e.target.value)}
                  required={true}
                />
                <InputField 
                  label="Capacity"
                  icon={FaUsers}
                  type="number"
                  min="1"
                  value={capacity}
                  onChange={e => setCapacity(e.target.value)}
                  required={true}
                  placeholder="Max attendees"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField 
                  label="Price (EGP)"
                  icon={FaMoneyBillWave}
                  type="number"
                  min="0"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  placeholder="0 for free"
                />
              </div>
            </div>

            {/* Details Section */}
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mt-8">Workshop Details</h3>
              
              <div className="form-control group">
                <label className="label">
                  <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Full Agenda</span>
                </label>
                <div className="relative">
                  <FaList className="absolute left-4 top-6 text-primary z-10" size={18} />
                  <textarea 
                    className="textarea textarea-bordered w-full pl-12 pr-4 py-4 text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 min-h-[150px]"
                    value={fullAgenda} 
                    onChange={e => setFullAgenda(e.target.value)}
                    placeholder="Detailed schedule and topics..."
                  />
                </div>
              </div>

              <InputField 
                label="Professors (comma-separated)"
                icon={FaChalkboardTeacher}
                value={professors}
                onChange={e => setProfessors(e.target.value)}
                placeholder="Prof. Smith, Dr. Doe"
                required={true}
              />
            </div>

            {/* Resources Section */}
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mt-8">Budget & Resources</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField 
                  label="Required Budget (EGP)"
                  icon={FaMoneyBillWave}
                  type="number"
                  min="0"
                  value={requiredBudget}
                  onChange={e => setRequiredBudget(e.target.value)}
                  required={true}
                />
                
                <SelectField 
                  label="Funding Source"
                  icon={FaUniversity}
                  value={fundingSource}
                  onChange={e => setFundingSource(e.target.value)}
                  options={[
                    { value: 'GUC', label: 'GUC' },
                    { value: 'external', label: 'External' }
                  ]}
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Extra Resources</span>
                </label>
                <div className="space-y-3 bg-gray-50/50 p-4 rounded-xl border-2 border-dashed border-gray-200">
                  {extraResources.map((r, idx) => (
                    <div key={idx} className="flex gap-2 items-center group">
                      <div className="relative flex-1">
                         <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors">
                           <FaTools size={16} />
                         </div>
                         <input 
                           className="input input-bordered w-full pl-10 pr-4 py-2 rounded-lg text-sm border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/10" 
                           value={r} 
                           onChange={e => handleResourceChange(idx, e.target.value)} 
                           placeholder="e.g. Projector, Microphones..." 
                         />
                      </div>
                      {extraResources.length > 1 && (
                        <button 
                          type="button" 
                          className="btn btn-square btn-outline btn-error btn-sm rounded-lg" 
                          onClick={() => handleRemoveResource(idx)}
                        >
                          <FaTrash size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button 
                    type="button" 
                    className="btn btn-ghost btn-sm text-primary hover:bg-primary/10 gap-2 w-full mt-2 font-bold" 
                    onClick={handleAddResource}
                  >
                    <FaPlus size={12} /> Add Resource
                  </button>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col md:flex-row gap-4 pt-8">
              <button 
                type="button" 
                className="btn btn-ghost text-gray-600 hover:bg-gray-100 text-lg h-auto py-4 rounded-xl flex-1 font-bold order-2 md:order-1" 
                onClick={() => navigate('/dashboard')}
              >
                Cancel
              </button>
              
              <button
                type="submit"
                disabled={loading}
                className={`btn text-white text-lg h-auto py-4 rounded-xl flex-[2] font-bold shadow-lg transition-all duration-300 group relative overflow-hidden order-1 md:order-2 ${
                  loading
                    ? 'bg-gray-300 cursor-not-allowed'
                    : 'bg-gradient-to-r from-primary to-primary-dark hover:shadow-2xl hover:shadow-primary/50 hover:-translate-y-1 border-0'
                }`}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {loading ? (
                    <>
                      <span className="loading loading-spinner"></span>
                      Creating...
                    </>
                  ) : (
                    <>
                      Create Workshop
                      <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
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