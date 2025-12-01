import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FaEdit, FaSave, FaArrowLeft, FaInfoCircle, FaCalendarAlt, FaMapMarkerAlt, FaUsers, FaMoneyBillWave, FaStore, FaChalkboardTeacher } from 'react-icons/fa';
import toast from 'react-hot-toast';

const API_BASE = 'http://localhost:4000/api';

export default function EventEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
    try {
      const token = localStorage.getItem('token');
      if (!token) { navigate('/login'); return; }

      const response = await fetch(`${API_BASE}/events/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) throw new Error('Failed to fetch event');

      const event = await response.json();

      setEventType(event.type || 'other');
      setTitle(event.title || '');
      setDescription(event.description || '');
      setLocation(event.location || '');
      setStartAt(event.startAt ? new Date(event.startAt).toISOString().slice(0, 16) : '');
      setEndAt(event.endAt ? new Date(event.endAt).toISOString().slice(0, 16) : '');
      setCapacity(event.capacity || '');
      setRegistrationDeadline(event.registrationDeadline ? new Date(event.registrationDeadline).toISOString().slice(0, 16) : '');

      if (event.type === 'trip') setPrice(event.price || '');
      if (event.type === 'bazaar' && event.vendors?.length > 0) setVendors(event.vendors);
      if (event.type === 'conference') {
        setFullAgenda(event.fullAgenda || '');
        setWebsite(event.website || '');
        setRequiredBudget(event.requiredBudget || '');
        setFundingSource(event.fundingSource || '');
        setExtraResources(event.extraResources?.length > 0 ? event.extraResources : ['']);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddVendor = () => setVendors([...vendors, { name: '', description: '', contact: '' }]);
  const handleRemoveVendor = (index) => setVendors(vendors.filter((_, i) => i !== index));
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
    setSaving(true);
    const toastId = toast.loading('Saving changes...');

    try {
      const token = localStorage.getItem('token');
      if (!token) { navigate('/login'); return; }

      const eventData = {
        title, description, location, startAt, endAt,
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
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(eventData)
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to update event');
      }

      toast.success('Event updated successfully!', { id: toastId });
      navigate(`/events/${id}`);
    } catch (err) {
      toast.error(err.message, { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="min-h-screen flex justify-center items-center"><span className="loading loading-spinner loading-lg text-primary"></span></div>;

  return (
    <div className="min-h-screen bg-base-200/50 py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm gap-2 mb-2 rounded-full">
              <FaArrowLeft /> Back
            </button>
            <h1 className="text-4xl font-black text-base-content flex items-center gap-3">
              <FaEdit className="text-primary" /> Edit Event
            </h1>
            <p className="text-base-content/60 ml-1">Update details for <span className="font-bold text-primary">{title}</span></p>
          </div>
          <div className="badge badge-lg badge-primary badge-outline font-bold uppercase tracking-wider">{eventType}</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Info */}
          <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
            <div className="card-body p-8 space-y-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <FaInfoCircle className="text-primary" /> Basic Information
              </h2>

              <div className="form-control">
                <label className="label font-bold">Event Title</label>
                <input type="text" className="input input-bordered w-full" value={title} onChange={e => setTitle(e.target.value)} required />
              </div>

              <div className="form-control">
                <label className="label font-bold">Description</label>
                <textarea className="textarea textarea-bordered h-32" value={description} onChange={e => setDescription(e.target.value)} />
              </div>

              <div className="form-control">
                <label className="label font-bold">Location</label>
                <div className="relative">
                  <FaMapMarkerAlt className="absolute left-4 top-1/2 -translate-y-1/2 text-base-content/40" />
                  <input type="text" className="input input-bordered w-full pl-10" value={location} onChange={e => setLocation(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="form-control">
                  <label className="label font-bold">Start Date & Time</label>
                  <input type="datetime-local" className="input input-bordered" value={startAt} onChange={e => setStartAt(e.target.value)} required />
                </div>
                <div className="form-control">
                  <label className="label font-bold">End Date & Time</label>
                  <input type="datetime-local" className="input input-bordered" value={endAt} onChange={e => setEndAt(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="form-control">
                  <label className="label font-bold">Capacity</label>
                  <div className="relative">
                    <FaUsers className="absolute left-4 top-1/2 -translate-y-1/2 text-base-content/40" />
                    <input type="number" className="input input-bordered w-full pl-10" value={capacity} onChange={e => setCapacity(e.target.value)} min="1" />
                  </div>
                </div>
                <div className="form-control">
                  <label className="label font-bold">Registration Deadline</label>
                  <input type="datetime-local" className="input input-bordered" value={registrationDeadline} onChange={e => setRegistrationDeadline(e.target.value)} />
                </div>
              </div>
            </div>
          </div>

          {/* Type Specific Fields */}
          {eventType === 'trip' && (
            <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
              <div className="card-body p-8">
                <h2 className="text-2xl font-bold flex items-center gap-2 mb-4">
                  <FaMoneyBillWave className="text-accent" /> Trip Details
                </h2>
                <div className="form-control">
                  <label className="label font-bold">Price (EGP)</label>
                  <input type="number" className="input input-bordered" value={price} onChange={e => setPrice(e.target.value)} min="0" step="0.01" />
                </div>
              </div>
            </div>
          )}

          {eventType === 'bazaar' && (
            <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
              <div className="card-body p-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <FaStore className="text-secondary" /> Vendors
                  </h2>
                  <button type="button" className="btn btn-sm btn-outline rounded-full" onClick={handleAddVendor}>+ Add Vendor</button>
                </div>
                {vendors.map((vendor, index) => (
                  <div key={index} className="bg-base-200/50 p-6 rounded-2xl mb-4 space-y-4 relative group hover:bg-base-200 transition-colors">
                    <button type="button" className="btn btn-xs btn-circle btn-ghost absolute top-2 right-2 text-error opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveVendor(index)}>✕</button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input type="text" className="input input-bordered" placeholder="Vendor Name" value={vendor.name} onChange={e => handleVendorChange(index, 'name', e.target.value)} required />
                      <input type="text" className="input input-bordered" placeholder="Contact Info" value={vendor.contact} onChange={e => handleVendorChange(index, 'contact', e.target.value)} />
                    </div>
                    <textarea className="textarea textarea-bordered w-full" placeholder="Description" value={vendor.description} onChange={e => handleVendorChange(index, 'description', e.target.value)} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {eventType === 'conference' && (
            <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
              <div className="card-body p-8 space-y-6">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <FaChalkboardTeacher className="text-info" /> Conference Details
                </h2>
                <div className="form-control">
                  <label className="label font-bold">Full Agenda</label>
                  <textarea className="textarea textarea-bordered h-32" value={fullAgenda} onChange={e => setFullAgenda(e.target.value)} />
                </div>
                <div className="form-control">
                  <label className="label font-bold">Website URL</label>
                  <input type="url" className="input input-bordered" value={website} onChange={e => setWebsite(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="form-control">
                    <label className="label font-bold">Required Budget</label>
                    <input type="number" className="input input-bordered" value={requiredBudget} onChange={e => setRequiredBudget(e.target.value)} min="0" step="0.01" />
                  </div>
                  <div className="form-control">
                    <label className="label font-bold">Funding Source</label>
                    <select className="select select-bordered" value={fundingSource} onChange={e => setFundingSource(e.target.value)}>
                      <option value="">Select source...</option>
                      <option value="GUC">GUC</option>
                      <option value="external">External</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-4 pt-4">
            <button type="button" className="btn btn-ghost btn-lg rounded-full" onClick={() => navigate(`/events/${id}`)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-lg rounded-full px-12 shadow-xl shadow-primary/20" disabled={saving}>
              {saving ? <span className="loading loading-spinner"></span> : <><FaSave /> Save Changes</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}