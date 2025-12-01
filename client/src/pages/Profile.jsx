import React, { useState, useEffect } from 'react';
import { FaUser, FaEnvelope, FaIdCard, FaSave, FaCamera } from 'react-icons/fa';
import toast from 'react-hot-toast';

const API_BASE = 'http://localhost:4000/api';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    uniId: ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        // In a real app, we might fetch fresh data here. 
        // For now, we'll use localStorage as the source of truth + mock fetch
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        setUser(storedUser);
        setFormData({
          firstName: storedUser.firstName || '',
          lastName: storedUser.lastName || '',
          email: storedUser.email || '',
          uniId: storedUser.uniId || '' // Assuming uniId is stored
        });
      } catch (error) {
        toast.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const toastId = toast.loading('Updating profile...');

    try {
      // Mock update - in real app, PUT to /users/profile
      // const res = await fetch(`${API_BASE}/users/profile`, { ... });

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      const updatedUser = { ...user, ...formData };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      setIsEditing(false);

      toast.success('Profile updated successfully!', { id: toastId });
    } catch (error) {
      toast.error('Failed to update profile', { id: toastId });
    }
  };

  if (loading) return (
    <div className="min-h-[50vh] flex justify-center items-center">
      <span className="loading loading-spinner loading-lg text-primary"></span>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-black mb-2">My Profile</h1>
        <p className="text-base-content/60 text-lg">Manage your personal information</p>
      </div>

      <div className="card bg-base-100 shadow-2xl border border-base-200 rounded-[2.5rem] overflow-hidden">
        {/* Cover Image / Header Background */}
        <div className="h-48 bg-gradient-to-r from-primary to-secondary relative">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute -bottom-16 left-10">
            <div className="avatar placeholder relative group">
              <div className="bg-neutral text-neutral-content rounded-full w-32 ring ring-base-100 ring-offset-base-100 ring-offset-2 shadow-xl">
                <span className="text-5xl font-bold">{user?.firstName?.[0]}</span>
              </div>
              <button className="absolute bottom-0 right-0 btn btn-circle btn-sm btn-primary shadow-lg group-hover:scale-110 transition-transform">
                <FaCamera />
              </button>
            </div>
          </div>
        </div>

        <div className="card-body pt-20 px-10 pb-10">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h2 className="text-3xl font-bold">{user?.firstName} {user?.lastName}</h2>
              <p className="text-base-content/60 font-medium capitalize flex items-center gap-2">
                <span className="badge badge-primary badge-outline font-bold">{user?.role}</span>
                {user?.uniId && <span className="text-sm">ID: {user.uniId}</span>}
              </p>
            </div>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="btn btn-outline rounded-full px-6 border-2 font-bold"
              >
                Edit Profile
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="form-control">
                <label className="label pl-4">
                  <span className="label-text font-bold text-base-content/70">First Name</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40">
                    <FaUser />
                  </div>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary"
                  />
                </div>
              </div>

              <div className="form-control">
                <label className="label pl-4">
                  <span className="label-text font-bold text-base-content/70">Last Name</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40">
                    <FaUser />
                  </div>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary"
                  />
                </div>
              </div>

              <div className="form-control">
                <label className="label pl-4">
                  <span className="label-text font-bold text-base-content/70">Email Address</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40">
                    <FaEnvelope />
                  </div>
                  <input
                    type="email"
                    value={formData.email}
                    disabled={true} // Email usually not editable directly
                    className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/30 text-base-content/60 cursor-not-allowed border-transparent"
                  />
                </div>
                <label className="label pl-4">
                  <span className="label-text-alt text-warning">Contact admin to change email</span>
                </label>
              </div>

              <div className="form-control">
                <label className="label pl-4">
                  <span className="label-text font-bold text-base-content/70">GUC ID</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40">
                    <FaIdCard />
                  </div>
                  <input
                    type="text"
                    value={formData.uniId}
                    disabled={true}
                    className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/30 text-base-content/60 cursor-not-allowed border-transparent"
                  />
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="flex justify-end gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setFormData({
                      firstName: user.firstName,
                      lastName: user.lastName,
                      email: user.email,
                      uniId: user.uniId
                    });
                  }}
                  className="btn btn-ghost rounded-full px-8"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary rounded-full px-8 shadow-lg hover:shadow-primary/30"
                >
                  <FaSave className="mr-2" /> Save Changes
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}