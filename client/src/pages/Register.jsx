import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUserGraduate, FaChalkboardTeacher, FaStore, FaEnvelope, FaLock, FaUser, FaIdCard, FaBuilding, FaEye, FaEyeSlash, FaArrowRight } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { postJson, API } from '../utils/api';

const USER_TYPES = {
  STUDENT: 'student',
  FACULTY: 'faculty',
  VENDOR: 'vendor'
};

export default function Register() {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState(USER_TYPES.STUDENT);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Common fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Student/Faculty fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gucId, setGucId] = useState('');
  const [role, setRole] = useState('staff');

  // Vendor fields
  const [companyName, setCompanyName] = useState('');
  const [taxCard, setTaxCard] = useState(null);
  const [logo, setLogo] = useState(null);

  const taxCardInputRef = useRef(null);
  const logoInputRef = useRef(null);

  const handleFileChange = (e, setter) => {
    const file = e.target.files[0];
    if (file) setter(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if ((selectedType === USER_TYPES.STUDENT || selectedType === USER_TYPES.FACULTY) && !email.endsWith('guc.edu.eg')) {
      toast.error('Must use a GUC email address');
      return;
    }

    setIsLoading(true);
    const toastId = toast.loading('Creating account...');

    try {
      if (selectedType === USER_TYPES.VENDOR) {
        const formData = new FormData();
        formData.append('email', email);
        formData.append('password', password);
        formData.append('companyName', companyName);
        if (taxCard) formData.append('taxCard', taxCard);
        if (logo) formData.append('logo', logo);

        const response = await fetch(`${API}/register/vendor`, {
          method: 'POST',
          body: formData
        });

        const data = await response.json();

        if (response.ok) {
          toast.success('Registration submitted! Please wait for admin approval.', { id: toastId });
          setTimeout(() => navigate('/login'), 2000);
        } else {
          toast.error(data.message || 'Registration failed', { id: toastId });
        }
      } else {
        const userData = {
          email,
          password,
          firstName,
          lastName,
          uniId: gucId,
          role: selectedType === USER_TYPES.STUDENT ? 'student' : role
        };

        const result = await postJson(`${API}/register`, userData);

        if (result.status === 201) {
          toast.success('Registration successful! Please check your email.', { id: toastId });
          setTimeout(() => navigate('/login'), 2000);
        } else {
          toast.error(result.body?.message || 'Registration failed', { id: toastId });
        }
      }
    } catch (err) {
      toast.error('Network error. Please try again.', { id: toastId });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Blobs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-secondary/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="card w-full max-w-4xl bg-base-100/80 backdrop-blur-xl shadow-2xl border border-white/20 rounded-[2.5rem]">
        <div className="card-body p-8 sm:p-12">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary mb-2">
              Join Event Loop
            </h1>
            <p className="text-base-content/60 font-medium">Create your account to get started</p>
          </div>

          {/* User Type Selection */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {[
              { type: USER_TYPES.STUDENT, icon: FaUserGraduate, label: 'Student' },
              { type: USER_TYPES.FACULTY, icon: FaChalkboardTeacher, label: 'Faculty' },
              { type: USER_TYPES.VENDOR, icon: FaStore, label: 'Vendor' }
            ].map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => setSelectedType(item.type)}
                className={`btn h-auto py-6 flex-col gap-3 rounded-[2rem] border-2 transition-all duration-300 ${selectedType === item.type
                    ? 'btn-primary border-primary shadow-lg scale-105'
                    : 'btn-outline border-base-300 hover:border-primary hover:bg-primary/5'
                  }`}
              >
                <item.icon className="text-3xl" />
                <span className="text-lg font-bold">{item.label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(selectedType === USER_TYPES.STUDENT || selectedType === USER_TYPES.FACULTY) && (
                <>
                  <div className="form-control">
                    <label className="label pl-4"><span className="label-text font-bold text-base-content/70">First Name</span></label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40 group-focus-within:text-primary transition-colors"><FaUser /></div>
                      <input type="text" className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg" placeholder="John" value={firstName} onChange={e => setFirstName(e.target.value)} required />
                    </div>
                  </div>
                  <div className="form-control">
                    <label className="label pl-4"><span className="label-text font-bold text-base-content/70">Last Name</span></label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40 group-focus-within:text-primary transition-colors"><FaUser /></div>
                      <input type="text" className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg" placeholder="Doe" value={lastName} onChange={e => setLastName(e.target.value)} required />
                    </div>
                  </div>
                  <div className="form-control">
                    <label className="label pl-4"><span className="label-text font-bold text-base-content/70">GUC Email</span></label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40 group-focus-within:text-primary transition-colors"><FaEnvelope /></div>
                      <input type="email" className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg" placeholder="name@guc.edu.eg" value={email} onChange={e => setEmail(e.target.value)} required />
                    </div>
                  </div>
                  <div className="form-control">
                    <label className="label pl-4"><span className="label-text font-bold text-base-content/70">GUC ID</span></label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40 group-focus-within:text-primary transition-colors"><FaIdCard /></div>
                      <input type="text" className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg" placeholder="xx-xxxx" value={gucId} onChange={e => setGucId(e.target.value)} required />
                    </div>
                  </div>
                </>
              )}

              {selectedType === USER_TYPES.FACULTY && (
                <div className="form-control md:col-span-2">
                  <label className="label pl-4"><span className="label-text font-bold text-base-content/70">Role</span></label>
                  <select className="select select-bordered w-full h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg px-6" value={role} onChange={e => setRole(e.target.value)}>
                    <option value="staff">Staff</option>
                    <option value="ta">Teaching Assistant</option>
                    <option value="professor">Professor</option>
                  </select>
                </div>
              )}

              {selectedType === USER_TYPES.VENDOR && (
                <>
                  <div className="form-control md:col-span-2">
                    <label className="label pl-4"><span className="label-text font-bold text-base-content/70">Company Name</span></label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40 group-focus-within:text-primary transition-colors"><FaBuilding /></div>
                      <input type="text" className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg" placeholder="Company Name" value={companyName} onChange={e => setCompanyName(e.target.value)} required />
                    </div>
                  </div>
                  <div className="form-control md:col-span-2">
                    <label className="label pl-4"><span className="label-text font-bold text-base-content/70">Email</span></label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40 group-focus-within:text-primary transition-colors"><FaEnvelope /></div>
                      <input type="email" className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg" placeholder="company@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
                    </div>
                  </div>
                </>
              )}

              <div className="form-control">
                <label className="label pl-4"><span className="label-text font-bold text-base-content/70">Password</span></label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40 group-focus-within:text-primary transition-colors"><FaLock /></div>
                  <input type={showPassword ? "text" : "password"} className="input input-bordered w-full pl-12 pr-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
                  <button type="button" className="absolute inset-y-0 right-0 pr-4 flex items-center text-base-content/40 hover:text-primary transition-colors" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
                  </button>
                </div>
              </div>

              <div className="form-control">
                <label className="label pl-4"><span className="label-text font-bold text-base-content/70">Confirm Password</span></label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-base-content/40 group-focus-within:text-primary transition-colors"><FaLock /></div>
                  <input type={showConfirmPassword ? "text" : "password"} className="input input-bordered w-full pl-12 pr-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg" placeholder="••••••••" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
                  <button type="button" className="absolute inset-y-0 right-0 pr-4 flex items-center text-base-content/40 hover:text-primary transition-colors" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                    {showConfirmPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
                  </button>
                </div>
              </div>

              {selectedType === USER_TYPES.VENDOR && (
                <>
                  <div className="form-control">
                    <label className="label pl-4"><span className="label-text font-bold text-base-content/70">Tax Card</span></label>
                    <input type="file" ref={taxCardInputRef} className="file-input file-input-bordered w-full h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg pt-3 px-6" onChange={e => handleFileChange(e, setTaxCard)} accept=".pdf,.jpg,.jpeg,.png" />
                  </div>
                  <div className="form-control">
                    <label className="label pl-4"><span className="label-text font-bold text-base-content/70">Company Logo</span></label>
                    <input type="file" ref={logoInputRef} className="file-input file-input-bordered w-full h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg pt-3 px-6" onChange={e => handleFileChange(e, setLogo)} accept=".jpg,.jpeg,.png,.svg" />
                  </div>
                </>
              )}
            </div>

            <button
              type="submit"
              className={`btn btn-primary w-full h-14 rounded-full text-lg font-bold shadow-lg hover:shadow-primary/40 hover:-translate-y-1 transition-all duration-300 mt-8 ${isLoading ? 'loading' : ''}`}
              disabled={isLoading}
            >
              {!isLoading && 'Create Account'}
              {!isLoading && <FaArrowRight className="ml-2" />}
            </button>
          </form>

          <div className="divider my-8 font-medium text-base-content/40">OR</div>

          <div className="text-center space-y-4">
            <p className="text-base-content/60">Already have an account?</p>
            <button
              onClick={() => navigate('/login')}
              className="btn btn-outline btn-secondary w-full h-12 rounded-full font-bold border-2 hover:bg-secondary hover:border-secondary hover:text-white transition-all"
            >
              Log In
            </button>
          </div>

          <div className="text-center mt-6">
            <button onClick={() => navigate('/')} className="btn btn-ghost btn-sm rounded-full text-base-content/50 hover:text-primary">
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}