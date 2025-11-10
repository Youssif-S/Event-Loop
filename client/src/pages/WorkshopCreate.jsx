import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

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

      // Client-side required field checks (server enforces these too)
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
  // extraResources is optional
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
        fullAgenda: fullAgenda || '',
        facultyResponsible,
        professors: profList,
        requiredBudget: Number(requiredBudget),
        fundingSource: fundingSource,
        extraResources: extraResources.filter(r => r && r.trim()),
        capacity: Number(capacity)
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
    <div className="min-h-screen bg-base-200">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/dashboard')}>← Back</button>
            <div>
              <h1 className="text-3xl font-bold">Create Workshop</h1>
              <p className="text-sm opacity-70">Professors can create workshops for their faculty</p>
            </div>
          </div>

          {error && (
            <div className="alert alert-error mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="card bg-base-100 shadow-xl p-6">
            <div className="mb-4">
              <label className="label"><span className="label-text font-semibold">Title *</span></label>
              <input className="input input-bordered w-full" value={title} onChange={e => setTitle(e.target.value)} required />
            </div>

            <div className="mb-4">
              <label className="label"><span className="label-text font-semibold">Short description *</span></label>
              <textarea className="textarea textarea-bordered w-full" rows={4} value={description} onChange={e => setDescription(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="label"><span className="label-text font-semibold">Location *</span></label>
                <select className="select select-bordered w-full" value={location} onChange={e => setLocation(e.target.value)}>
                  <option>GUC Cairo</option>
                  <option>GUC Berlin</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text font-semibold">Faculty Responsible *</span></label>
                <select className="select select-bordered w-full" value={facultyResponsible} onChange={e => setFacultyResponsible(e.target.value)}>
                  <option value="MET">MET</option>
                  <option value="IET">IET</option>
                  <option value="others">others</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="label"><span className="label-text font-semibold">Start Date & Time *</span></label>
                <input type="datetime-local" className="input input-bordered w-full" value={startAt} onChange={e => setStartAt(e.target.value)} required />
              </div>
              <div>
                <label className="label"><span className="label-text font-semibold">End Date & Time *</span></label>
                <input type="datetime-local" className="input input-bordered w-full" value={endAt} onChange={e => setEndAt(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="label"><span className="label-text font-semibold">Registration Deadline *</span></label>
                <input type="datetime-local" className="input input-bordered w-full" value={registrationDeadline} onChange={e => setRegistrationDeadline(e.target.value)} />
              </div>
              <div>
                <label className="label"><span className="label-text font-semibold">Capacity *</span></label>
                <input type="number" min="1" className="input input-bordered w-full" value={capacity} onChange={e => setCapacity(e.target.value)} />
              </div>
            </div>

            <div className="mb-4">
              <label className="label"><span className="label-text font-semibold">Full agenda / details</span></label>
              <textarea className="textarea textarea-bordered w-full h-36" value={fullAgenda} onChange={e => setFullAgenda(e.target.value)} />
            </div>

            <div className="mb-4">
              <label className="label"><span className="label-text font-semibold">Professors (comma-separated) *</span></label>
              <input className="input input-bordered w-full" value={professors} onChange={e => setProfessors(e.target.value)} placeholder="Prof. A, Prof. B" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="label"><span className="label-text font-semibold">Required Budget *</span></label>
                <input type="number" min="0" className="input input-bordered w-full" value={requiredBudget} onChange={e => setRequiredBudget(e.target.value)} />
              </div>

              <div>
                <label className="label"><span className="label-text font-semibold">Funding Source *</span></label>
                <select className="select select-bordered w-full" value={fundingSource} onChange={e => setFundingSource(e.target.value)}>
                  <option value="GUC">GUC</option>
                  <option value="external">external</option>
                </select>
              </div>

              <div>
                <label className="label"><span className="label-text font-semibold">Extra Resources</span></label>
                <div className="space-y-2">
                  {extraResources.map((r, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input className="input input-bordered flex-1" value={r} onChange={e => handleResourceChange(idx, e.target.value)} placeholder="Projector, microphones..." />
                      {extraResources.length > 1 && (
                        <button type="button" className="btn btn-ghost" onClick={() => handleRemoveResource(idx)}>Remove</button>
                      )}
                    </div>
                  ))}
                  <button type="button" className="btn btn-primary btn-sm mt-2" onClick={handleAddResource}>Add Resource</button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-4">
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/dashboard')}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Creating…' : 'Create Workshop'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
