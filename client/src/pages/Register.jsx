import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUserGraduate, FaChalkboardTeacher, FaStore, FaEnvelope, FaLock, FaUser, FaIdCard, FaBuilding, FaFileUpload, FaEye, FaEyeSlash, FaArrowRight, FaCheckCircle } from 'react-icons/fa';
import { postJson, API } from '../utils/api';

const USER_TYPES = {
  STUDENT: 'student',
  FACULTY: 'faculty',
  VENDOR: 'vendor'
};

export default function Register() {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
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
  const [role, setRole] = useState('student');
  
  // Vendor fields
  const [companyName, setCompanyName] = useState('');
  const [taxCard, setTaxCard] = useState(null);
  const [logo, setLogo] = useState(null);
  
  const taxCardInputRef = useRef(null);
  const logoInputRef = useRef(null);

  useEffect(() => {
    if (selectedType === USER_TYPES.FACULTY) {
      setRole('staff');
    } else if (selectedType === USER_TYPES.STUDENT) {
      setRole('student');
    }
  }, [selectedType]);

  const isFormValid = () => {
    if (!email || !password || !confirmPassword) return false;
    if (password !== confirmPassword) return false;
    
    if (selectedType === USER_TYPES.STUDENT || selectedType === USER_TYPES.FACULTY) {
      if (!firstName || !lastName || !gucId) return false;
      if (!email.endsWith('guc.edu.eg')) return false;
    }
    
    if (selectedType === USER_TYPES.VENDOR) {
      if (!companyName) return false;
    }
    
    return true;
  };

  const handleFileChange = (e, setter) => {
    const file = e.target.files[0];
    if (file) setter(file);
  };

  const clearTaxCard = () => {
    setTaxCard(null);
    if (taxCardInputRef.current) taxCardInputRef.current.value = '';
  };

  const clearLogo = () => {
    setLogo(null);
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!isFormValid()) {
      setError('Please fill in all required fields correctly');
      return;
    }

    setIsLoading(true);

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
          setSuccess('Vendor registration submitted! Redirecting...');
          setTimeout(() => navigate('/login'), 2000);
        } else {
          setError(data.message || 'Registration failed');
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
          setSuccess('Registration successful! Redirecting...');
          setTimeout(() => navigate('/login'), 2000);
        } else {
          setError(result.body?.message || 'Registration failed');
        }
      }
    } catch (err) {
      setError(err.message || 'An error occurred during registration');
    } finally {
      setIsLoading(false);
    }
  };

  // Helper component for styled inputs to match Login.jsx
  const InputField = ({ label, icon: Icon, type = "text", value, onChange, placeholder, error: fieldError, rightElement }) => (
    <div className="form-control group">
      <label className="label">
        <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">{label}</span>
      </label>
      <div className="relative">
        <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-primary group-focus-within:scale-110 transition-transform">
          <Icon size={18} />
        </div>
        <input
          type={type}
          placeholder={placeholder}
          className={`input input-bordered w-full pl-12 pr-4 py-7 text-base rounded-xl border-2 
            ${fieldError ? 'border-red-400 focus:border-red-500' : 'border-gray-200 focus:border-primary'} 
            focus:ring-4 focus:ring-primary/10 transition-all duration-300 hover:border-gray-300`}
          value={value}
          onChange={onChange}
          required
        />
        {rightElement}
      </div>
      {fieldError && (
        <label className="label">
          <span className="label-text-alt text-red-500 font-medium">{fieldError}</span>
        </label>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      
      {/* Animated Background Elements (Same as Login) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float"></div>
        <div className="absolute top-40 right-20 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
        <div className="absolute -bottom-20 left-40 w-72 h-72 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{animationDelay: '4s'}}></div>
      </div>

      {/* Back Button */}
      <button
        onClick={() => navigate('/')}
        className="fixed top-6 right-6 btn btn-ghost btn-sm gap-2 z-50 hover:bg-white/80 transition-all duration-300 shadow-md"
      >
        <FaArrowRight className="transform rotate-180" /> Back
      </button>

      <div className="max-w-5xl w-full space-y-8 relative z-10">
        
        {/* Header */}
        <div className="text-center animate-fadeIn space-y-2">
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark">
            Join Event Loop
          </h1>
          <p className="text-lg text-gray-600 font-medium">
            Create your account to get started
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-2xl p-8 md:p-10 space-y-8 border border-white/20 animate-slideInUp">
          
          {/* User Type Selection */}
          <div className="space-y-4">
             <label className="label justify-center">
                <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">I am a...</span>
             </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { type: USER_TYPES.STUDENT, icon: FaUserGraduate, label: 'Student', desc: 'Discover events' },
                { type: USER_TYPES.FACULTY, icon: FaChalkboardTeacher, label: 'Faculty', desc: 'Staff & Professors' },
                { type: USER_TYPES.VENDOR, icon: FaStore, label: 'Vendor', desc: 'Partner with us' }
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setSelectedType(item.type)}
                  className={`relative p-6 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center space-y-3 group hover:-translate-y-1 hover:shadow-lg
                    ${selectedType === item.type 
                      ? 'border-primary bg-primary/5 ring-4 ring-primary/10' 
                      : 'border-gray-200 hover:border-primary/60 bg-white'}`}
                >
                  <div className={`text-4xl transition-colors duration-300 ${selectedType === item.type ? 'text-primary' : 'text-gray-400 group-hover:text-primary'}`}>
                    <item.icon />
                  </div>
                  <div className="text-center">
                    <h3 className={`font-bold text-lg ${selectedType === item.type ? 'text-gray-900' : 'text-gray-700'}`}>{item.label}</h3>
                    <p className="text-sm text-gray-500">{item.desc}</p>
                  </div>
                  {selectedType === item.type && (
                    <div className="absolute top-3 right-3 text-primary animate-scaleIn">
                      <FaCheckCircle />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Form */}
          {selectedType && (
            <form onSubmit={handleSubmit} className="space-y-8 animate-fadeIn">
              <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent"></div>

              {/* Alerts */}
              {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl animate-shake">
                  <div className="flex items-center">
                    <span className="text-red-700 font-medium">{error}</span>
                  </div>
                </div>
              )}

              {success && (
                <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-xl">
                  <div className="flex items-center">
                    <span className="text-green-700 font-medium">{success}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                {/* Student/Faculty Specific Fields */}
                {(selectedType === USER_TYPES.STUDENT || selectedType === USER_TYPES.FACULTY) && (
                  <>
                    <InputField 
                      label="First Name" 
                      icon={FaUser} 
                      placeholder="John"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                    <InputField 
                      label="Last Name" 
                      icon={FaUser} 
                      placeholder="Doe"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                    <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                      <InputField 
                        label="GUC Email" 
                        icon={FaEnvelope} 
                        type="email"
                        placeholder="name@guc.edu.eg"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        error={email && !email.endsWith('guc.edu.eg') ? "Must be a valid GUC email" : ""}
                      />
                      <InputField 
                        label="GUC ID" 
                        icon={FaIdCard} 
                        placeholder="XX-XXXX"
                        value={gucId}
                        onChange={(e) => setGucId(e.target.value)}
                      />
                    </div>
                    {selectedType === USER_TYPES.FACULTY && (
                      <div className="form-control group md:col-span-2">
                        <label className="label">
                          <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Role</span>
                        </label>
                        <div className="relative">
                          <FaChalkboardTeacher className="absolute left-4 top-1/2 transform -translate-y-1/2 text-primary z-10" size={18} />
                          <select
                            className="select select-bordered w-full pl-12 pr-4 py-4 h-auto min-h-[3.5rem] text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                          >
                            <option value="staff">Staff</option>
                            <option value="ta">Teaching Assistant</option>
                            <option value="professor">Professor</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Vendor Specific Fields */}
                {selectedType === USER_TYPES.VENDOR && (
                  <>
                    <div className="md:col-span-2">
                      <InputField 
                        label="Company Name" 
                        icon={FaBuilding} 
                        placeholder="Your Company Name"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <InputField 
                        label="Business Email" 
                        icon={FaEnvelope} 
                        type="email"
                        placeholder="company@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </>
                )}

                {/* Password Fields (Common) */}
                <InputField 
                  label="Password" 
                  icon={FaLock} 
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
                    >
                      {showPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
                    </button>
                  }
                />
                <InputField 
                  label="Confirm Password" 
                  icon={FaLock} 
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={password && confirmPassword && password !== confirmPassword ? "Passwords do not match" : ""}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
                    >
                      {showConfirmPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
                    </button>
                  }
                />

                {/* Vendor Files */}
                {selectedType === USER_TYPES.VENDOR && (
                  <>
                     <div className="form-control group">
                        <label className="label">
                            <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Tax Card</span>
                        </label>
                        <div className="relative border-2 border-dashed border-gray-300 rounded-xl p-4 hover:border-primary transition-colors bg-gray-50/50">
                            <input
                                ref={taxCardInputRef}
                                type="file"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                onChange={(e) => handleFileChange(e, setTaxCard)}
                                accept=".pdf,.jpg,.jpeg,.png"
                            />
                            <div className="flex items-center justify-center space-x-2 text-gray-500">
                                <FaFileUpload className="text-primary" />
                                <span className="text-sm truncate max-w-[200px]">
                                    {taxCard ? taxCard.name : "Upload Tax Card"}
                                </span>
                            </div>
                            {taxCard && (
                                <button
                                    type="button"
                                    onClick={(e) => {e.preventDefault(); clearTaxCard();}}
                                    className="absolute top-2 right-2 text-red-500 hover:bg-red-50 rounded-full p-1 z-10"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="form-control group">
                        <label className="label">
                            <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Company Logo</span>
                        </label>
                        <div className="relative border-2 border-dashed border-gray-300 rounded-xl p-4 hover:border-primary transition-colors bg-gray-50/50">
                            <input
                                ref={logoInputRef}
                                type="file"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                onChange={(e) => handleFileChange(e, setLogo)}
                                accept=".jpg,.jpeg,.png,.svg"
                            />
                            <div className="flex items-center justify-center space-x-2 text-gray-500">
                                <FaFileUpload className="text-primary" />
                                <span className="text-sm truncate max-w-[200px]">
                                    {logo ? logo.name : "Upload Logo"}
                                </span>
                            </div>
                            {logo && (
                                <button
                                    type="button"
                                    onClick={(e) => {e.preventDefault(); clearLogo();}}
                                    className="absolute top-2 right-2 text-red-500 hover:bg-red-50 rounded-full p-1 z-10"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    </div>
                  </>
                )}
              </div>

              {selectedType === USER_TYPES.VENDOR && (
                <div className="alert bg-blue-50 border-blue-200 text-blue-800 rounded-xl">
                  <FaStore className="flex-shrink-0" />
                  <span className="text-sm">Tax card and logo can also be uploaded later from your profile.</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!isFormValid() || isLoading}
                className={`btn w-full text-white text-lg py-7 h-auto rounded-xl font-bold shadow-lg transition-all duration-300 group relative overflow-hidden mt-8 ${
                  isFormValid() && !isLoading
                    ? 'bg-gradient-to-r from-primary to-primary-dark hover:shadow-2xl hover:shadow-primary/50 hover:-translate-y-1 border-0'
                    : 'btn-disabled bg-gray-300'
                }`}
              >
                <span className="relative z-10 flex items-center justify-center">
                  {isLoading ? (
                    <>
                      <span className="loading loading-spinner mr-2"></span>
                      Processing...
                    </>
                  ) : (
                    <>
                      Create Account
                      <FaArrowRight className="ml-2 group-hover:translate-x-2 transition-transform duration-300" />
                    </>
                  )}
                </span>
                {!isLoading && isFormValid() && (
                  <div className="absolute inset-0 bg-gradient-to-r from-primary-dark to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                )}
              </button>

              <div className="text-center">
                <p className="text-gray-600 font-medium">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="text-primary hover:text-primary-dark font-bold hover:underline transition-colors"
                  >
                    Log In
                  </button>
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}