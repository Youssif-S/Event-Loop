import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaEnvelope, FaLock, FaArrowRight, FaEye, FaEyeSlash } from 'react-icons/fa';
import { postJson, API } from '../utils/api';

const API_BASE = 'http://localhost:4000/api';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isFormValid = () => {
    return email && password && email.includes('@');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!isFormValid()) {
      setError('Please enter valid credentials');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        // Store token
        const token = data.token;
        const user = data.user;
        
        // Write to BOTH storages to avoid inconsistent reads
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        sessionStorage.setItem('token', token);
        sessionStorage.setItem('user', JSON.stringify(user));
        // Optionally rememberMe flag if you need it later
        if (rememberMe) localStorage.setItem('rememberMe', '1'); else localStorage.removeItem('rememberMe');

        // Navigate based on role
        const role = user.role;
        if (role === 'admin') {
          navigate('/admin/dashboard');
        } else if (role === 'event_office') {
          navigate('/events-office/dashboard');
        } else if (role === 'vendor') {
          navigate('/vendor/dashboard');
        } else if (role === 'professor' || role === 'staff' || role === 'ta') {
          // Professors, staff, and TAs use the main dashboard which renders StaffDashboard
          navigate('/dashboard');
        } else {
          navigate('/dashboard');
        }
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float"></div>
        <div className="absolute top-40 right-20 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
        <div className="absolute -bottom-20 left-40 w-72 h-72 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{animationDelay: '4s'}}></div>
      </div>

      {/* Back to Main Page Button - Fixed Position */}
      <button
        onClick={() => navigate('/')}
        className="fixed top-6 right-6 btn btn-ghost btn-sm gap-2 z-50 hover:bg-white/80 transition-all duration-300 shadow-md"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
        Back to Main
      </button>

      <div className="max-w-md w-full space-y-8 relative z-10">
        {/* Header */}
        <div className="text-center animate-fadeIn">
          <div className="inline-block mb-4">
            <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary-dark rounded-2xl flex items-center justify-center shadow-xl transform hover:rotate-6 transition-transform duration-300">
              <FaLock className="text-white text-3xl" />
            </div>
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-gray-900 mb-3 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark">
            Welcome Back
          </h1>
          <p className="text-lg text-gray-600 font-medium">
            Sign in to continue your journey with Event Loop
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-2xl p-8 space-y-6 border border-white/20 animate-slideInUp">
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

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="form-control group">
              <label className="label">
                <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Email Address</span>
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-primary group-focus-within:scale-110 transition-transform">
                  <FaEnvelope size={18} />
                </div>
                <input
                  type="email"
                  placeholder="your.email@guc.edu.eg"
                  className="input input-bordered w-full pl-12 pr-4 py-7 text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 hover:border-gray-300"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-control group">
              <label className="label">
                <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Password</span>
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-primary group-focus-within:scale-110 transition-transform">
                  <FaLock size={18} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className="input input-bordered w-full pl-12 pr-12 py-7 text-base rounded-xl border-2 border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 hover:border-gray-300"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-primary transition-all duration-200 hover:scale-110"
                >
                  {showPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="form-control">
                <label className="label cursor-pointer space-x-2">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-primary checkbox-sm"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span className="label-text text-gray-600">Remember me</span>
                </label>
              </div>
              <button
                type="button"
                className="text-sm text-primary hover:text-primary-dark font-semibold hover:underline"
                onClick={() => {/* TODO: Implement forgot password */}}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={!isFormValid() || isLoading}
              className={`btn w-full text-white text-lg py-7 h-auto rounded-xl font-bold shadow-lg transition-all duration-300 group relative overflow-hidden ${
                isFormValid() && !isLoading
                  ? 'bg-gradient-to-r from-primary to-primary-dark hover:shadow-2xl hover:shadow-primary/50 hover:-translate-y-1 border-0'
                  : 'btn-disabled bg-gray-300'
              }`}
            >
              <span className="relative z-10 flex items-center justify-center">
                {isLoading ? (
                  <>
                    <span className="loading loading-spinner mr-2"></span>
                    Signing you in...
                  </>
                ) : (
                  <>
                    Sign In
                    <FaArrowRight className="ml-2 group-hover:translate-x-2 transition-transform duration-300" />
                  </>
                )}
              </span>
              {!isLoading && isFormValid() && (
                <div className="absolute inset-0 bg-gradient-to-r from-primary-dark to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t-2 border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-gray-500 font-semibold">OR</span>
            </div>
          </div>

          {/* Register Link */}
          <div className="text-center space-y-4">
            <p className="text-gray-600 font-medium">
              Don't have an account?
            </p>
            <button
              onClick={() => navigate('/register')}
              className="btn btn-outline border-2 border-primary text-primary w-full text-base py-6 h-auto rounded-xl font-bold hover:bg-primary hover:text-white hover:border-primary transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
            >
              Create New Account
            </button>
          </div>
        </div>

        {/* Footer Info */}
        <div className="text-center text-sm text-gray-600 animate-fadeIn">
          <p className="bg-white/50 backdrop-blur-sm rounded-full px-6 py-3 inline-block">
            🔒 By signing in, you agree to our <span className="font-semibold text-primary cursor-pointer hover:underline">Terms</span> and <span className="font-semibold text-primary cursor-pointer hover:underline">Privacy Policy</span>
          </p>
        </div>
      </div>
    </div>
  );
}