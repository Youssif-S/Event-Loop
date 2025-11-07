import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUserGraduate, FaChalkboardTeacher, FaStore, FaEnvelope, FaLock, FaUser, FaIdCard, FaBuilding, FaFileUpload, FaImage, FaEye, FaEyeSlash } from 'react-icons/fa';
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
  
  // Add refs for file inputs
  const taxCardInputRef = React.useRef(null);
  const logoInputRef = React.useRef(null);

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
      // Allow any email ending with guc.edu.eg (including subdomains like @student.guc.edu.eg)
      if (!email.endsWith('guc.edu.eg')) return false;
    }
    
    if (selectedType === USER_TYPES.VENDOR) {
      if (!companyName) return false;
      // Tax card and logo are now optional during registration
    }
    
    return true;
  };

  const handleFileChange = (e, setter) => {
    const file = e.target.files[0];
    if (file) {
      setter(file);
    }
  };

  const clearTaxCard = () => {
    setTaxCard(null);
    if (taxCardInputRef.current) {
      taxCardInputRef.current.value = '';
    }
  };

  const clearLogo = () => {
    setLogo(null);
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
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
        // Handle vendor registration with file upload
        const formData = new FormData();
        formData.append('email', email);
        formData.append('password', password);
        formData.append('companyName', companyName);
        
        // Only append files if they were actually selected
        if (taxCard) {
          formData.append('taxCard', taxCard);
        }
        if (logo) {
          formData.append('logo', logo);
        }

        const response = await fetch(`${API}/register/vendor`, {
          method: 'POST',
          body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
          setSuccess('Vendor registration submitted! Please wait for admin approval.');
          setTimeout(() => navigate('/login'), 2000);
        } else {
          setError(data.message || 'Registration failed');
        }
      } else {
        // Handle student/faculty registration
        const userData = {
          email,
          password,
          firstName,
          lastName,
          uniId: gucId, // Backend expects 'uniId', frontend uses 'gucId'
          role: selectedType === USER_TYPES.STUDENT ? 'student' : role
        };

        const result = await postJson(`${API}/register`, userData);
        
        if (result.status === 201) {
          setSuccess(selectedType === USER_TYPES.STUDENT 
            ? 'Registration successful! Please check your email to verify your account.' 
            : 'Registration submitted! Please wait for admin verification.');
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

  const getButtonText = () => {
    if (selectedType === USER_TYPES.STUDENT) return 'Join as a Student';
    if (selectedType === USER_TYPES.FACULTY) return 'Join as Faculty Member';
    if (selectedType === USER_TYPES.VENDOR) return 'Apply as a Vendor';
    return 'Continue';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Join Event Loop
          </h1>
          <p className="text-lg text-gray-600">
            I am a <span className="text-primary font-semibold">_____</span>
          </p>
        </div>

        {/* User Type Selection */}
        <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Student Card */}
            <button
              type="button"
              onClick={() => setSelectedType(USER_TYPES.STUDENT)}
              className={`relative p-6 rounded-xl border-2 transition-all duration-300 transform hover:scale-105 ${
                selectedType === USER_TYPES.STUDENT
                  ? 'border-primary bg-green-50 shadow-lg'
                  : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
              }`}
            >
              {selectedType === USER_TYPES.STUDENT && (
                <div className="absolute top-3 right-3">
                  <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              )}
              <div className="flex flex-col items-center space-y-3">
                <FaUserGraduate className={`text-5xl ${selectedType === USER_TYPES.STUDENT ? 'text-primary' : 'text-gray-400'}`} />
                <h3 className="font-semibold text-lg text-gray-900">Student</h3>
                <p className="text-sm text-gray-500 text-center">Join to discover campus events</p>
              </div>
            </button>

            {/* Faculty Card */}
            <button
              type="button"
              onClick={() => setSelectedType(USER_TYPES.FACULTY)}
              className={`relative p-6 rounded-xl border-2 transition-all duration-300 transform hover:scale-105 ${
                selectedType === USER_TYPES.FACULTY
                  ? 'border-primary bg-green-50 shadow-lg'
                  : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
              }`}
            >
              {selectedType === USER_TYPES.FACULTY && (
                <div className="absolute top-3 right-3">
                  <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              )}
              <div className="flex flex-col items-center space-y-3">
                <FaChalkboardTeacher className={`text-5xl ${selectedType === USER_TYPES.FACULTY ? 'text-primary' : 'text-gray-400'}`} />
                <h3 className="font-semibold text-lg text-gray-900">Faculty</h3>
                <p className="text-sm text-gray-500 text-center">Staff, TAs & Professors</p>
              </div>
            </button>

            {/* Vendor Card */}
            <button
              type="button"
              onClick={() => setSelectedType(USER_TYPES.VENDOR)}
              className={`relative p-6 rounded-xl border-2 transition-all duration-300 transform hover:scale-105 ${
                selectedType === USER_TYPES.VENDOR
                  ? 'border-primary bg-green-50 shadow-lg'
                  : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
              }`}
            >
              {selectedType === USER_TYPES.VENDOR && (
                <div className="absolute top-3 right-3">
                  <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              )}
              <div className="flex flex-col items-center space-y-3">
                <FaStore className={`text-5xl ${selectedType === USER_TYPES.VENDOR ? 'text-primary' : 'text-gray-400'}`} />
                <h3 className="font-semibold text-lg text-gray-900">Vendor</h3>
                <p className="text-sm text-gray-500 text-center">Partner with our campus</p>
              </div>
            </button>
          </div>

          {/* Dynamic Form */}
          {selectedType && (
            <form onSubmit={handleSubmit} className="space-y-6 animate-fadeIn">
              <div className="h-px bg-gray-200 my-8"></div>

              {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg animate-shake">
                  <div className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-500 mr-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-red-700 font-medium">{error}</span>
                  </div>
                </div>
              )}

              {success && (
                <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg">
                  <div className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-500 mr-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-green-700 font-medium">{success}</span>
                  </div>
                </div>
              )}

              {/* Student/Faculty Form */}
              {(selectedType === USER_TYPES.STUDENT || selectedType === USER_TYPES.FACULTY) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">First Name</span>
                    </label>
                    <div className="relative">
                      <FaUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="John"
                        className="input input-bordered w-full pl-10"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Last Name</span>
                    </label>
                    <div className="relative">
                      <FaUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Doe"
                        className="input input-bordered w-full pl-10"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">GUC Email</span>
                    </label>
                    <div className="relative">
                      <FaEnvelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="email"
                        placeholder="name@guc.edu.eg"
                        className="input input-bordered w-full pl-10"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    {email && !email.endsWith('guc.edu.eg') && (
                      <label className="label">
                        <span className="label-text-alt text-error">Must end with guc.edu.eg (e.g., name@guc.edu.eg or name@student.guc.edu.eg)</span>
                      </label>
                    )}
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">GUC ID</span>
                    </label>
                    <div className="relative">
                      <FaIdCard className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="12-3456"
                        className="input input-bordered w-full pl-10"
                        value={gucId}
                        onChange={(e) => setGucId(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  {selectedType === USER_TYPES.FACULTY && (
                    <div className="form-control md:col-span-2">
                      <label className="label">
                        <span className="label-text font-semibold">Role</span>
                      </label>
                      <select
                        className="select select-bordered w-full"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        required
                      >
                        <option value="staff">Staff</option>
                        <option value="ta">Teaching Assistant</option>
                        <option value="professor">Professor</option>
                      </select>
                    </div>
                  )}

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Password</span>
                    </label>
                    <div className="relative">
                      <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="input input-bordered w-full pl-10 pr-10"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Confirm Password</span>
                    </label>
                    <div className="relative">
                      <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="input input-bordered w-full pl-10 pr-10"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showConfirmPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                      </button>
                    </div>
                    {password && confirmPassword && password !== confirmPassword && (
                      <label className="label">
                        <span className="label-text-alt text-error">Passwords do not match</span>
                      </label>
                    )}
                  </div>
                </div>
              )}

              {/* Vendor Form */}
              {selectedType === USER_TYPES.VENDOR && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="form-control md:col-span-2">
                    <label className="label">
                      <span className="label-text font-semibold">Company Name</span>
                    </label>
                    <div className="relative">
                      <FaBuilding className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Your Company Name"
                        className="input input-bordered w-full pl-10"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Email</span>
                    </label>
                    <div className="relative">
                      <FaEnvelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="email"
                        placeholder="company@example.com"
                        className="input input-bordered w-full pl-10"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Password</span>
                    </label>
                    <div className="relative">
                      <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="input input-bordered w-full pl-10 pr-10"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="form-control md:col-span-2">
                    <label className="label">
                      <span className="label-text font-semibold">Confirm Password</span>
                    </label>
                    <div className="relative">
                      <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="input input-bordered w-full pl-10 pr-10"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showConfirmPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                      </button>
                    </div>
                    {password && confirmPassword && password !== confirmPassword && (
                      <label className="label">
                        <span className="label-text-alt text-error">Passwords do not match</span>
                      </label>
                    )}
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Tax Card</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        ref={taxCardInputRef}
                        type="file"
                        className="file-input file-input-bordered w-full"
                        onChange={(e) => handleFileChange(e, setTaxCard)}
                        accept=".pdf,.jpg,.jpeg,.png"
                      />
                      {taxCard && (
                        <button
                          type="button"
                          onClick={clearTaxCard}
                          className="btn btn-error btn-outline"
                          title="Clear file"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    {taxCard && (
                      <label className="label">
                        <span className="label-text-alt text-success flex items-center gap-1">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          {taxCard.name}
                        </span>
                      </label>
                    )}
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Company Logo</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        ref={logoInputRef}
                        type="file"
                        className="file-input file-input-bordered w-full"
                        onChange={(e) => handleFileChange(e, setLogo)}
                        accept=".jpg,.jpeg,.png,.svg"
                      />
                      {logo && (
                        <button
                          type="button"
                          onClick={clearLogo}
                          className="btn btn-error btn-outline"
                          title="Clear file"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    {logo && (
                      <label className="label">
                        <span className="label-text-alt text-success flex items-center gap-1">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          {logo.name}
                        </span>
                      </label>
                    )}
                  </div>
                </div>
              )}

              {/* Vendor Document Info */}
              {selectedType === USER_TYPES.VENDOR && (
                <div className="alert alert-info">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                  </svg>
                  <div>
                    <p className="text-sm">
                      <strong>Important:</strong> To complete verification and gain full access, 
                      please upload your tax card and company logo from your vendor profile after registration.
                    </p>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!isFormValid() || isLoading}
                className={`btn w-full text-white text-lg py-3 h-auto transition-all duration-300 ${
                  isFormValid() && !isLoading
                    ? 'bg-primary hover:bg-primary-dark border-primary hover:border-primary-dark'
                    : 'btn-disabled bg-gray-300'
                }`}
              >
                {isLoading ? (
                  <>
                    <span className="loading loading-spinner"></span>
                    Processing...
                  </>
                ) : (
                  getButtonText()
                )}
              </button>

              <div className="text-center pt-4">
                <p className="text-gray-600">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="text-primary hover:text-primary-dark font-semibold hover:underline"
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