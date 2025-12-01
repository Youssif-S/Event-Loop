import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  FaCalendarAlt, FaMapMarkerAlt, FaStore, FaChalkboardTeacher,
  FaPlane, FaDumbbell, FaArrowRight, FaArrowLeft, FaCheck, FaInfoCircle
} from 'react-icons/fa';
import toast from 'react-hot-toast';

const API_BASE = 'http://localhost:4000/api';

export default function EventCreate() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Wizard State
  const [step, setStep] = useState(1);
  const [eventType, setEventType] = useState('');
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState('');

  // Form Data
  const [formData, setFormData] = useState({
    title: '', description: '', location: '',
    startAt: '', endAt: '',
    capacity: '', price: '', registrationDeadline: '',
    allowedRoles: [],
    vendors: [{ name: '', description: '', contact: '' }],
    fullAgenda: '', website: '', requiredBudget: '', fundingSource: '', extraResources: [''],
    gymType: '', gymDate: '', gymStartTime: '', gymDuration: 60, gymMaxParticipants: 20
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { navigate('/login'); return; }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setUserRole(payload.role || '');

      const typeParam = searchParams.get('type');
      if (typeParam) {
        if (typeParam === 'Gym' && payload.role !== 'event_office') {
          toast.error('Unauthorized access');
          navigate('/dashboard');
          return;
        }
        setEventType(typeParam);
        setStep(2); // Skip selection if type provided
      }
    } catch (e) { navigate('/login'); }
  }, [navigate, searchParams]);

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (step === 2) {
      if (eventType === 'Gym') {
        if (!formData.gymType || !formData.gymDate || !formData.gymStartTime) return toast.error('Please fill all required fields');
      } else {
        if (!formData.title || !formData.startAt) return toast.error('Title and Start Date are required');
      }
    }
    setStep(prev => prev + 1);
  };

  const handleBack = () => setStep(prev => prev - 1);

  const handleSubmit = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');

    try {
      let payload = {};
      let endpoint = `${API_BASE}/events`;

      if (eventType === 'Gym') {
        endpoint = `${API_BASE}/sessions`;
        payload = {
          name: formData.gymType,
          type: formData.gymType,
          date: formData.gymDate,
          startTime: formData.gymStartTime,
          durationMinutes: Number(formData.gymDuration),
          maxParticipants: Number(formData.gymMaxParticipants)
        };
      } else {
        payload = {
          title: formData.title,
          description: formData.description,
          location: formData.location,
          startAt: formData.startAt,
          endAt: formData.endAt,
          type: eventType,
          registrationDeadline: formData.registrationDeadline || undefined,
          allowedRoles: formData.allowedRoles.length > 0 ? formData.allowedRoles : undefined
        };

        if (eventType === 'trip') {
          payload.price = formData.price ? parseFloat(formData.price) : undefined;
          payload.capacity = formData.capacity ? parseInt(formData.capacity) : undefined;
        } else if (eventType === 'bazaar') {
          payload.vendors = formData.vendors.filter(v => v.name.trim());
        } else if (eventType === 'conference') {
          payload.fullAgenda = formData.fullAgenda;
          payload.website = formData.website;
          payload.requiredBudget = formData.requiredBudget ? parseFloat(formData.requiredBudget) : undefined;
          payload.fundingSource = formData.fundingSource;
          payload.extraResources = formData.extraResources.filter(r => r.trim());
        }
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Creation failed');
      }

      const data = await res.json();
      toast.success('Event created successfully!');

      if (eventType === 'Gym') navigate('/gym-schedule');
      else navigate(`/events/${data._id}`);

    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // --- Step Components ---

  const StepSelection = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[
        { id: 'bazaar', label: 'Bazaar', icon: FaStore, color: 'text-primary', desc: 'Marketplace with vendors' },
        { id: 'conference', label: 'Conference', icon: FaChalkboardTeacher, color: 'text-secondary', desc: 'Professional talks & agenda' },
        { id: 'trip', label: 'Trip', icon: FaPlane, color: 'text-accent', desc: 'Organized travel event' },
        { id: 'Gym', label: 'Gym Session', icon: FaDumbbell, color: 'text-success', desc: 'Fitness class scheduling' },
      ].map(type => (
        <div
          key={type.id}
          onClick={() => { setEventType(type.id); setStep(2); }}
          className={`card bg-base-100 shadow-xl hover:shadow-2xl transition-all cursor-pointer border-2 ${eventType === type.id ? 'border-primary' : 'border-transparent hover:border-base-300'}`}
        >
          <div className="card-body items-center text-center p-8">
            <type.icon className={`text-5xl mb-4 ${type.color}`} />
            <h3 className="font-bold text-lg">{type.label}</h3>
            <p className="text-sm opacity-60">{type.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );

  const StepBasicInfo = () => (
    <div className="card bg-base-100 shadow-xl border border-base-200">
      <div className="card-body p-8 space-y-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <FaInfoCircle className="text-primary" /> Basic Details
        </h2>

        {eventType === 'Gym' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-control">
              <label className="label font-bold">Session Type</label>
              <select className="select select-bordered w-full" value={formData.gymType} onChange={e => updateField('gymType', e.target.value)}>
                <option value="">Select Type...</option>
                {['Yoga', 'Pilates', 'Aerobics', 'Zumba', 'Cross Circuit', 'Kick-boxing'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-control">
              <label className="label font-bold">Date</label>
              <input type="date" className="input input-bordered" value={formData.gymDate} onChange={e => updateField('gymDate', e.target.value)} />
            </div>
            <div className="form-control">
              <label className="label font-bold">Start Time</label>
              <input type="time" className="input input-bordered" value={formData.gymStartTime} onChange={e => updateField('gymStartTime', e.target.value)} />
            </div>
            <div className="form-control">
              <label className="label font-bold">Duration (mins)</label>
              <input type="number" className="input input-bordered" value={formData.gymDuration} onChange={e => updateField('gymDuration', e.target.value)} />
            </div>
          </div>
        ) : (
          <>
            <div className="form-control">
              <label className="label font-bold">Event Title</label>
              <input type="text" className="input input-bordered w-full" value={formData.title} onChange={e => updateField('title', e.target.value)} placeholder="e.g. Annual Tech Summit" />
            </div>
            <div className="form-control">
              <label className="label font-bold">Description</label>
              <textarea className="textarea textarea-bordered h-32" value={formData.description} onChange={e => updateField('description', e.target.value)} placeholder="What is this event about?" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="form-control">
                <label className="label font-bold">Start Date & Time</label>
                <input type="datetime-local" className="input input-bordered" value={formData.startAt} onChange={e => updateField('startAt', e.target.value)} />
              </div>
              <div className="form-control">
                <label className="label font-bold">End Date & Time</label>
                <input type="datetime-local" className="input input-bordered" value={formData.endAt} onChange={e => updateField('endAt', e.target.value)} />
              </div>
            </div>
            <div className="form-control">
              <label className="label font-bold">Location</label>
              <div className="relative">
                <FaMapMarkerAlt className="absolute left-4 top-1/2 -translate-y-1/2 text-base-content/40" />
                <input type="text" className="input input-bordered w-full pl-10" value={formData.location} onChange={e => updateField('location', e.target.value)} placeholder="e.g. Building C, Hall 5" />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );

  const StepSpecifics = () => (
    <div className="card bg-base-100 shadow-xl border border-base-200">
      <div className="card-body p-8 space-y-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <FaCheck className="text-primary" /> Specific Details
        </h2>

        {eventType === 'Gym' && (
          <div className="form-control">
            <label className="label font-bold">Max Participants</label>
            <input type="number" className="input input-bordered" value={formData.gymMaxParticipants} onChange={e => updateField('gymMaxParticipants', e.target.value)} />
          </div>
        )}

        {eventType === 'trip' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-control">
              <label className="label font-bold">Price (EGP)</label>
              <input type="number" className="input input-bordered" value={formData.price} onChange={e => updateField('price', e.target.value)} placeholder="0.00" />
            </div>
            <div className="form-control">
              <label className="label font-bold">Capacity</label>
              <input type="number" className="input input-bordered" value={formData.capacity} onChange={e => updateField('capacity', e.target.value)} placeholder="Max attendees" />
            </div>
          </div>
        )}

        {eventType === 'bazaar' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold">Vendors List</h3>
              <button className="btn btn-sm btn-outline" onClick={() => updateField('vendors', [...formData.vendors, { name: '', description: '', contact: '' }])}>+ Add Vendor</button>
            </div>
            {formData.vendors.map((v, i) => (
              <div key={i} className="bg-base-200 p-4 rounded-xl mb-4 space-y-3">
                <input type="text" className="input input-sm w-full" placeholder="Vendor Name" value={v.name} onChange={e => {
                  const newV = [...formData.vendors]; newV[i].name = e.target.value; updateField('vendors', newV);
                }} />
                <input type="text" className="input input-sm w-full" placeholder="Description" value={v.description} onChange={e => {
                  const newV = [...formData.vendors]; newV[i].description = e.target.value; updateField('vendors', newV);
                }} />
              </div>
            ))}
          </div>
        )}

        {eventType === 'conference' && (
          <div className="space-y-4">
            <div className="form-control">
              <label className="label font-bold">Full Agenda</label>
              <textarea className="textarea textarea-bordered h-32" value={formData.fullAgenda} onChange={e => updateField('fullAgenda', e.target.value)} placeholder="Detailed schedule..." />
            </div>
            <div className="form-control">
              <label className="label font-bold">Website URL</label>
              <input type="url" className="input input-bordered" value={formData.website} onChange={e => updateField('website', e.target.value)} placeholder="https://" />
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const StepReview = () => (
    <div className="card bg-base-100 shadow-xl border border-base-200">
      <div className="card-body p-8 text-center">
        <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6 text-success text-4xl">
          <FaCheck />
        </div>
        <h2 className="text-3xl font-black mb-2">Ready to Launch?</h2>
        <p className="text-base-content/60 mb-8">Review your details before publishing.</p>

        <div className="bg-base-200/50 p-6 rounded-2xl text-left max-w-lg mx-auto mb-8">
          <p><strong>Type:</strong> <span className="capitalize">{eventType}</span></p>
          {eventType === 'Gym' ? (
            <>
              <p><strong>Session:</strong> {formData.gymType}</p>
              <p><strong>Date:</strong> {formData.gymDate} at {formData.gymStartTime}</p>
            </>
          ) : (
            <>
              <p><strong>Title:</strong> {formData.title}</p>
              <p><strong>Date:</strong> {new Date(formData.startAt).toLocaleString()}</p>
              <p><strong>Location:</strong> {formData.location || 'TBA'}</p>
            </>
          )}
        </div>

        <button onClick={handleSubmit} className={`btn btn-primary btn-lg rounded-full px-12 ${loading ? 'loading' : ''}`}>
          {loading ? 'Creating...' : 'Publish Event'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-base-200/50 py-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-black text-base-content mb-2">Create New Event</h1>
          <p className="text-base-content/60">Follow the steps to set up your event</p>
        </div>

        {/* Stepper */}
        <ul className="steps w-full mb-12">
          <li className={`step ${step >= 1 ? 'step-primary' : ''}`}>Type</li>
          <li className={`step ${step >= 2 ? 'step-primary' : ''}`}>Basics</li>
          <li className={`step ${step >= 3 ? 'step-primary' : ''}`}>Details</li>
          <li className={`step ${step >= 4 ? 'step-primary' : ''}`}>Review</li>
        </ul>

        {/* Content */}
        <div className="mb-8">
          {step === 1 && <StepSelection />}
          {step === 2 && <StepBasicInfo />}
          {step === 3 && <StepSpecifics />}
          {step === 4 && <StepReview />}
        </div>

        {/* Navigation */}
        <div className="flex justify-between">
          {step > 1 && (
            <button onClick={handleBack} className="btn btn-ghost gap-2">
              <FaArrowLeft /> Back
            </button>
          )}
          {step < 4 && step > 1 && (
            <button onClick={handleNext} className="btn btn-primary gap-2 ml-auto">
              Next Step <FaArrowRight />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}